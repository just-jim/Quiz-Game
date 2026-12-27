import importlib.util
import json
import os
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location("quiz_server", ROOT / "quiz-server.py")
qs = importlib.util.module_from_spec(spec)
spec.loader.exec_module(qs)

FAKE = [sys.executable, str(ROOT / "tests" / "fake_claude.py")]


def sample_set(name="Test Set"):
    cats = [{"name": "Name That Tune", "type": "music", "qs": [{"a": f"Song {i}", "h": "Artist"} for i in range(5)]}]
    cats += [{"name": f"Cat {c}", "qs": [{"q": f"Q{c}{i}?", "a": f"A{c}{i}"} for i in range(5)]} for c in range(5)]
    return {"name": name, "categories": cats}


class StoreTests(unittest.TestCase):
    def setUp(self):
        self.dir = Path(tempfile.mkdtemp())
        self.store = qs.Store(self.dir)

    def tearDown(self):
        shutil.rmtree(self.dir)

    def test_validate_rejects_wrong_counts(self):
        bad = sample_set()
        bad["categories"] = bad["categories"][:2]
        self.assertTrue(qs.validate_set(bad))
        bad = sample_set()
        bad["categories"][2]["qs"].pop()
        self.assertTrue(qs.validate_set(bad))

    def test_validate_music_needs_no_q(self):
        self.assertEqual(qs.validate_set(sample_set()), [])
        bad = sample_set()
        del bad["categories"][1]["qs"][0]["q"]
        self.assertTrue(qs.validate_set(bad))

    def test_save_list_get_roundtrip(self):
        sid = self.store.save_set(sample_set("My Quiz"))
        self.assertEqual(sid, "my-quiz")
        self.assertEqual(self.store.get_set(sid)["name"], "My Quiz")
        self.assertEqual([s["id"] for s in self.store.list_sets()], ["my-quiz"])

    def test_saving_same_name_twice_gets_new_id(self):
        a = self.store.save_set(sample_set("Quiz"))
        b = self.store.save_set(sample_set("Quiz"))
        self.assertNotEqual(a, b)

    def test_greek_names_get_readable_ids(self):
        self.assertEqual(qs.slugify("Πόλυ & Νάζετ"), "poly-nazet")
        self.assertEqual(qs.slugify("Ψυχή Χαράς"), "psychi-charas")

    def test_slug_is_safe(self):
        self.assertEqual(qs.slugify("Ünï Quiz/../x"), "uni-quiz-x")
        self.assertEqual(qs.slugify("!!!"), "set")

    def test_get_set_rejects_path_tricks(self):
        self.assertIsNone(self.store.get_set("../quiz-server"))
        self.assertIsNone(self.store.get_set("index"))

    def test_set_file_is_a_loadable_script(self):
        sid = self.store.save_set(sample_set("My Quiz"))
        text = (self.dir / f"{sid}.js").read_text()
        self.assertTrue(text.startswith('(window.QUIZ_SETS = window.QUIZ_SETS || {})["my-quiz"] = {'))
        self.assertTrue(text.rstrip().endswith("};"))

    def test_index_lists_every_set(self):
        self.store.save_set(sample_set("Bravo"))
        self.store.save_set(sample_set("Alpha"))
        text = (self.dir / "index.js").read_text()
        self.assertTrue(text.startswith("window.QUIZ_SET_INDEX = "))
        listing = json.loads(text[len("window.QUIZ_SET_INDEX = "):].rstrip().rstrip(";"))
        self.assertEqual([x["name"] for x in listing], ["Alpha", "Bravo"])

    def test_updating_keeps_the_id(self):
        sid = self.store.save_set(sample_set("Quiz"))
        changed = sample_set("Quiz renamed")
        self.assertEqual(self.store.save_set(changed, sid), sid)
        self.assertEqual(self.store.get_set(sid)["name"], "Quiz renamed")
        self.assertEqual(len(self.store.list_sets()), 1)

    def test_last_set_cannot_be_deleted(self):
        sid = self.store.save_set(sample_set())
        with self.assertRaises(qs.ApiError):
            self.store.delete(sid)

    def test_rename_keeps_id(self):
        sid = self.store.save_set(sample_set("Old"))
        self.store.rename(sid, "New name")
        self.assertEqual(self.store.get_set(sid)["name"], "New name")


class ClaudeTests(unittest.TestCase):
    def setUp(self):
        os.environ["QUIZ_CLAUDE_CMD"] = json.dumps(FAKE)
        self.dir = Path(tempfile.mkdtemp())
        self.app = qs.App(self.dir)

    def tearDown(self):
        os.environ.pop("QUIZ_CLAUDE_CMD", None)
        os.environ.pop("FAKE_CLAUDE_MODE", None)
        os.environ.pop("FAKE_CLAUDE_ROOT", None)
        shutil.rmtree(self.dir)

    def test_other_languages_keep_original_names(self):
        text = qs.describe_group({"group": "friends", "language": "Greek"})
        self.assertIn("in Greek", text)
        self.assertIn("Hogwarts", text)
        self.assertNotIn("Hogwarts", qs.describe_group({"group": "friends", "language": "English"}))

    def test_extract_json_from_fenced_text(self):
        self.assertEqual(qs.extract_json('Sure!\n```json\n{"a": 1}\n```'), {"a": 1})
        self.assertEqual(qs.extract_json('{"a": {"b": 2}}'), {"a": {"b": 2}})
        with self.assertRaises(ValueError):
            qs.extract_json("no json here")

    def test_ai_categories_uses_fake_claude(self):
        out = self.app.ai_categories({"group": "friends", "language": "English"})
        self.assertGreaterEqual(len(out["categories"]), 20)

    def test_ideas_always_start_with_the_song_and_estimation_categories(self):
        out = self.app.ai_categories({"group": "friends", "language": "English"})["categories"]
        self.assertEqual([(c["name"], c.get("type")) for c in out[:2]], [("Name That Tune", "music"), ("Ballpark It", "ballpark")])
        self.assertTrue(all(not c.get("type") for c in out[2:]))

    def test_more_ideas_do_not_offer_them_again(self):
        out = self.app.ai_categories({"group": "friends", "exclude": ["Name That Tune", "Ballpark It"]})["categories"]
        self.assertNotIn("Name That Tune", [c["name"] for c in out])
        self.assertNotIn("Ballpark It", [c["name"] for c in out])

    def test_category_instructions_decide_the_ideas(self):
        out = self.app.ai_categories({"group": "friends", "wish": "only music categories, one per decade"})["categories"]
        self.assertEqual(len(out), 20)
        self.assertTrue(all(c["type"] == "music" and c["name"].startswith("Decade") for c in out))

    def test_category_instructions_go_in_the_prompt(self):
        seen = []
        run = self.app._ask
        self.app._ask = lambda task, body, shape, quality=None: seen.append(body) or run(task, body, shape, quality)
        self.app.ai_categories({"group": "friends", "wish": "only music, different decades"})
        self.assertIn("only music, different decades", seen[0])
        self.assertNotIn("Don't suggest song", seen[0])

    def test_answers_keep_only_the_answer(self):
        cases = [
            ({"a": "Hedwig (also accept Hedwig the owl)"}, "Hedwig", "Also accept Hedwig the owl"),
            ({"a": "Venus, not Mercury", "h": "Hottest planet"}, "Venus", "Hottest planet · Not Mercury"),
            ({"a": "Ravenclaw (Δεκτό και «Ράβενκλο»)"}, "Ravenclaw", "Δεκτό και «Ράβενκλο»"),
            ({"a": "1912 (the Titanic)"}, "1912", "The Titanic"),
            ({"a": "8 minutes — light is fast"}, "8 minutes", "Light is fast"),
            ({"a": "Paris; accept Lutetia"}, "Paris", "Accept Lutetia"),
        ]
        for q, a, h in cases:
            out = qs.answer_only(q)
            self.assertEqual((out["a"], out["h"]), (a, h), q)
        # Answers that are only the answer stay as they are
        for a in ("Romeo and Juliet", "Spider-Man", "Wingardium Leviosa", "Alpha Centauri", "Rock, Paper, Scissors"):
            self.assertEqual(qs.answer_only({"a": a}), {"a": a})

    def test_song_titles_keep_their_brackets(self):
        self.assertEqual(qs.answer_only({"a": "(I Can't Get No) Satisfaction"}, "music")["a"], "(I Can't Get No) Satisfaction")
        out = qs.answer_only({"a": "Last Christmas (or Last Xmas)", "h": "Wham!"}, "music")
        self.assertEqual((out["a"], out["h"]), ("Last Christmas", "Wham! · Or Last Xmas"))

    def test_suggestions_and_drafts_get_pure_answers(self):
        self.app._ask = lambda task, body, shape, quality=None: (
            {"options": [{"q": "Owl?", "a": "Hedwig (accept Hedwig)", "points": 200}]} if task == "suggestions"
            else {"name": "x", "categories": [{"name": f"C{c}", "qs": [{"q": f"Q{c}{i}?", "a": f"A{c}{i} (not B)"} for i in range(5)]} for c in range(3)]})
        sugg = self.app.ai_suggestions({"category": {"name": "Cat"}, "count": 1, "points": 200})["options"][0]
        self.assertEqual((sugg["a"], sugg["h"]), ("Hedwig", "Accept Hedwig"))
        cats = self.app.ai_questions({"categories": [{"name": f"C{c}"} for c in range(3)]})["categories"]
        self.assertEqual((cats[0]["qs"][0]["a"], cats[0]["qs"][0]["h"]), ("A00", "Not B"))
        self.assertIn("nothing else", qs.ALT_QUALITY)

    def test_suggestions_give_ten_at_each_difficulty(self):
        out = self.app.ai_suggestions({"category": {"name": "Cat"}})["options"]
        self.assertEqual([sum(o["points"] == v for o in out) for v in qs.VALUES], [10] * 5)

    def test_repeats_across_difficulties_are_topped_up(self):
        calls = []
        def suggest(req, count, points):
            calls.append((points, count))
            # Every difficulty first suggests the same three songs
            same = [{"a": f"Shared {i}", "points": points} for i in range(3)] if len(calls) <= 5 else []
            return same + [{"a": f"Song {points}-{len(calls)}-{i}", "points": points} for i in range(count - len(same))]
        self.app._suggest = suggest
        out = self.app.ai_suggestions({"category": {"name": "Hits", "type": "music"}})["options"]
        self.assertEqual([sum(o["points"] == v for o in out) for v in qs.VALUES], [10] * 5)
        self.assertEqual(len({o["a"] for o in out}), 50)
        # Only the difficulties left short are asked again
        self.assertEqual(sorted(p for p, _ in calls[5:]), [400, 600, 800, 1000])

    def test_a_failed_difficulty_is_asked_again(self):
        failed = []
        def suggest(req, count, points):
            if points == 600 and not failed:
                failed.append(points)
                raise qs.ApiError(502, "busy")
            return [{"q": f"Q {points}-{len(failed)}-{i}?", "a": "a", "points": points} for i in range(count)]
        self.app._suggest = suggest
        out = self.app.ai_suggestions({"category": {"name": "Cat"}})["options"]
        self.assertEqual(sum(o["points"] == 600 for o in out), 10)

    def test_suggestions_take_a_count_and_skip_shown_ones(self):
        out = self.app.ai_suggestions({"category": {"name": "Cat"}, "count": 2, "avoid": ["Idea 400-1?"]})["options"]
        self.assertEqual(len(out), 10)
        self.assertNotIn("Idea 400-1?", [o["q"] for o in out])

    def test_suggestions_ask_each_difficulty_on_its_own(self):
        prompts = []
        run = qs.run_claude
        qs.run_claude = lambda prompt, tools, **kw: prompts.append((prompt, kw)) or run(prompt, tools, **kw)
        try:
            out = self.app.ai_suggestions({"category": {"name": "Cat"}})["options"]
        finally:
            qs.run_claude = run
        self.assertEqual(len(prompts), 5)
        self.assertEqual(sorted(o["points"] for o in out), sorted([200, 400, 600, 800, 1000] * 10))
        self.assertTrue(all(kw["model"] == "opus" and kw["effort"] == "low" for _, kw in prompts))

    def test_claude_starts_without_plugins_mcp_or_tools(self):
        seen = []
        real = qs.subprocess.run
        qs.subprocess.run = lambda cmd, **kw: seen.append(cmd) or real(cmd, **kw)
        try:
            self.app.ai_categories({"group": "x"})
        finally:
            qs.subprocess.run = real
        cmd = seen[0]
        for flag in ("--strict-mcp-config", "--no-session-persistence", "--system-prompt"):
            self.assertIn(flag, cmd)
        self.assertEqual(cmd[cmd.index("--setting-sources") + 1], "project,local")
        self.assertEqual(cmd[cmd.index("--tools") + 1], "")
        self.assertEqual(cmd[cmd.index("--model") + 1], "sonnet")

    def test_suggestions_route(self):
        out = self.app.ai_suggestions({"category": {"name": "Songs", "type": "music"}, "count": 5})["options"]
        self.assertTrue(all("q" not in o for o in out))

    def test_suggestions_for_one_difficulty(self):
        calls = []
        run = qs.run_claude
        qs.run_claude = lambda prompt, tools, **kw: calls.append(prompt) or run(prompt, tools, **kw)
        try:
            out = self.app.ai_suggestions({"category": {"name": "Cat"}, "count": 5, "points": 600})["options"]
        finally:
            qs.run_claude = run
        self.assertTrue(all(o["points"] == 600 for o in out))
        self.assertIn("All of them are for 600 points", calls[0])

    def test_suggestions_follow_the_hosts_direction(self):
        prompts = []
        run = qs.run_claude
        qs.run_claude = lambda prompt, tools, **kw: prompts.append(prompt) or run(prompt, tools, **kw)
        try:
            self.app.ai_suggestions({"category": {"name": "Songs", "type": "music"}, "count": 3, "points": 400,
                                     "steer": "songs from the 90s and 2000s"})
        finally:
            qs.run_claude = run
        self.assertIn("follow it for every one: songs from the 90s and 2000s", prompts[0])

    def test_suggestions_request_is_routed(self):
        import io
        body = json.dumps({"category": {"name": "Cat"}, "count": 5, "points": 400}).encode()
        handler = qs.Handler.__new__(qs.Handler)
        handler.app, handler.path = self.app, "/api/ai/suggestions"
        handler.headers = {"X-Quiz": "1", "Content-Length": str(len(body))}
        handler.rfile = io.BytesIO(body)
        out = handler._api("POST")
        self.assertEqual(len(out["options"]), 5)

    def test_alternatives_brief_says_not_to_search(self):
        self.assertIn("don't search", qs.ALT_QUALITY)

    def test_ai_questions_returns_valid_set(self):
        cats = [{"name": f"C{i}"} for i in range(6)]
        out = self.app.ai_questions({"group": "x", "language": "English", "categories": cats})
        self.assertEqual(qs.validate_set({"name": "x", "categories": out["categories"]}), [])

    def test_ai_questions_follows_the_category_count(self):
        out = self.app.ai_questions({"group": "x", "language": "English", "categories": [{"name": f"C{i}"} for i in range(8)]})
        self.assertEqual(len(out["categories"]), 8)

    def test_ai_questions_asks_claude_for_the_chosen_count(self):
        prompts = []
        ask = self.app._ask
        self.app._ask = lambda task, body, shape: prompts.append((body, shape)) or ask(task, body, shape)
        self.app.ai_questions({"group": "x", "language": "English", "categories": [{"name": f"C{i}"} for i in range(8)]})
        self.assertIn("these 8 categories", prompts[0][0])
        self.assertIn('"categories": [8 x', prompts[0][1])

    def test_ai_questions_needs_3_to_12_categories(self):
        for n in (2, 13):
            with self.assertRaises(qs.ApiError) as ctx:
                self.app.ai_questions({"group": "x", "language": "English", "categories": [{"name": f"C{i}"} for i in range(n)]})
            self.assertEqual(ctx.exception.status, 400)

    def test_sets_can_have_3_to_12_categories(self):
        cat = {"name": "C", "qs": [{"q": "Q?", "a": "A"}] * 5}
        for n, ok in ((2, False), (3, True), (8, True), (12, True), (13, False)):
            errors = qs.validate_set({"name": "x", "categories": [dict(cat, name=f"C{i}") for i in range(n)]})
            self.assertEqual(errors == [], ok, (n, errors))

    def test_ai_questions_invalid_json_gives_error(self):
        os.environ["FAKE_CLAUDE_MODE"] = "garbage"
        with self.assertRaises(qs.ApiError) as ctx:
            self.app.ai_questions({"group": "x", "language": "English", "categories": [{"name": "C"}] * 6})
        self.assertEqual(ctx.exception.status, 502)

    def test_ai_alternatives_gives_ten(self):
        out = self.app.ai_alternatives({"category": {"name": "C"}, "points": 400, "current": {"q": "Q", "a": "A"}})
        self.assertEqual(len(out["options"]), 10)

    def _saved_with(self, questions):
        data = sample_set("Old Set")
        for c, cat in enumerate(data["categories"][1:], 1):
            cat["qs"] = [{"q": f"Old {c}{i}?", "a": "x"} for i in range(5)]
        for (c, i), q in questions.items():
            data["categories"][c]["qs"][i]["q"] = q
        self.app.store.save_set(data)

    def test_existing_questions_are_listed_for_claude(self):
        self._saved_with({(1, 0): "What is the capital of Peru?"})
        note = self.app.existing_note()
        self.assertIn("What is the capital of Peru?", note)

    def test_alternatives_do_not_check_saved_sets(self):
        self._saved_with({(1, 0): "Option 0?"})
        calls = []
        run = qs.run_claude
        qs.run_claude = lambda prompt, tools, **kw: calls.append((prompt, tools)) or run(prompt, tools, **kw)
        try:
            out = self.app.ai_alternatives({"category": {"name": "Cat"}, "points": 200, "current": {}})
        finally:
            qs.run_claude = run
        self.assertIn("Option 0?", [o["q"] for o in out["options"]])
        self.assertNotIn("Option 0?", calls[0][0])
        self.assertEqual(calls[0][1], [])

    def test_alternatives_still_skip_the_category_questions(self):
        out = self.app.ai_alternatives({"category": {"name": "Cat"}, "points": 200, "current": {}, "avoid": ["Option 3?"]})
        texts = [o["q"] for o in out["options"]]
        self.assertNotIn("Option 3?", texts)
        self.assertEqual(len(texts), 9)

    def test_new_questions_never_repeat_saved_ones(self):
        self._saved_with({(1, 0): "Q00?", (2, 3): "Q13?"})
        out = self.app.ai_questions({"categories": [{"name": f"Category {c}"} for c in range(6)]})
        texts = [q["q"] for cat in out["categories"] for q in cat["qs"]]
        self.assertNotIn("Q00?", texts)
        self.assertNotIn("Q13?", texts)
        self.assertEqual(len(set(texts)), 30)

    def test_surprise_never_repeats_saved_questions(self):
        self._saved_with({(1, 0): "Q00?"})
        sid = self.app.ai_surprise({})["id"]
        texts = [q["q"] for cat in self.app.store.get_set(sid)["categories"] for q in cat["qs"]]
        self.assertNotIn("Q00?", texts)

    def test_ai_surprise_saves_without_returning_questions(self):
        out = self.app.ai_surprise({"group": "x", "language": "English"})
        self.assertEqual(len(out["categoryNames"]), 6)
        self.assertNotIn("categories", out)
        self.assertIsNotNone(self.app.store.get_set(out["id"]))

    def _theme_file(self, tid, name):
        folder = self.dir / "themes"
        folder.mkdir(exist_ok=True)
        (folder / f"{tid}.js").write_text(f'(window.QUIZ_THEMES = window.QUIZ_THEMES || {{}})["{tid}"] = {{\n  name: "{name}",\n  css: ``,\n}};\n')

    def test_new_theme_gets_its_own_file_and_is_used(self):
        page = self.dir / "index.html"
        page.write_text("<title>Old</title><script></script></html>")
        self.app.page = page
        os.environ["FAKE_CLAUDE_MODE"] = "theme"
        os.environ["FAKE_CLAUDE_ROOT"] = str(self.dir)
        out = self.app.theme({"description": "Halloween night"})
        self.assertEqual(out["id"], "halloween-night")
        self.assertEqual(out["name"], "Spooky")
        self.assertTrue((self.dir / "themes" / "halloween-night.js").exists())
        self.assertIn('"halloween-night"', (self.dir / "themes" / "index.js").read_text())
        self.assertEqual(self.app.store.get_settings()["theme"], "halloween-night")
        self.assertEqual(page.read_text(), "<title>Old</title><script></script></html>")

    def test_broken_theme_file_is_removed(self):
        os.environ["FAKE_CLAUDE_MODE"] = "theme-bad"
        os.environ["FAKE_CLAUDE_ROOT"] = str(self.dir)
        with self.assertRaises(qs.ApiError):
            self.app.theme({"description": "Halloween"})
        self.assertFalse((self.dir / "themes" / "halloween.js").exists())

    def test_same_theme_name_twice_gets_new_id(self):
        self._theme_file("party", "Party")
        os.environ["FAKE_CLAUDE_MODE"] = "theme"
        os.environ["FAKE_CLAUDE_ROOT"] = str(self.dir)
        self.assertEqual(self.app.theme({"description": "Party"})["id"], "party-2")

    def test_themes_are_listed_switched_and_deleted(self):
        self._theme_file("christmas", "Christmas")
        self._theme_file("party", "Party")
        self.assertEqual([t["name"] for t in self.app.list_themes()], ["Christmas", "Party"])
        with self.assertRaises(qs.ApiError):
            self.app.set_theme({"theme": "nope"})
        self.app.set_theme({"theme": "party"})
        self.assertEqual(self.app.store.get_settings()["theme"], "party")
        with self.assertRaises(qs.ApiError) as ctx:
            self.app.delete_theme("party")
        self.assertEqual(ctx.exception.status, 400)
        self.app.delete_theme("christmas")
        self.assertEqual([t["id"] for t in self.app.list_themes()], ["party"])
        self.assertNotIn("christmas", (self.dir / "themes" / "index.js").read_text())

    def test_chosen_set_is_saved_and_forgotten_when_deleted(self):
        keep = self.app.save_set(sample_set("Keep"))["id"]
        gone = self.app.save_set(sample_set("Gone"))["id"]
        with self.assertRaises(qs.ApiError):
            self.app.set_active_set({"set": "nope"})
        self.app.set_active_set({"set": gone})
        self.assertEqual(self.app.store.get_settings()["set"], gone)
        self.app.store.delete(gone)
        self.assertNotIn("set", self.app.store.get_settings())
        self.app.set_active_set({"set": keep})
        self.assertEqual(self.app.store.get_settings()["set"], keep)

    def test_christmas_is_in_use_without_a_setting(self):
        self._theme_file("christmas", "Christmas")
        with self.assertRaises(qs.ApiError):
            self.app.delete_theme("christmas")

    def test_quiz_name_is_saved(self):
        sid = self.app.save_set(sample_set("Party"))["id"]
        self.app.set_name({"name": "  Family Quiz Night "})
        self.assertEqual(self.app.quiz_name(), "Family Quiz Night")
        self.assertEqual([s["id"] for s in self.app.store.list_sets()], [sid])

    def test_save_file_is_written_as_a_script(self):
        data = {"version": 1, "players": [{"id": "p1", "name": "Νάζετ"}], "teams": [], "games": []}
        self.app.write_save(data)
        text = (self.dir / "save_file.js").read_text(encoding="utf-8")
        self.assertTrue(text.startswith("window.QUIZ_SAVE = {"))
        self.assertEqual(json.loads(text[text.index("= ") + 2: text.rindex("}") + 1]), data)
        with self.assertRaises(qs.ApiError):
            self.app.write_save({"players": "nope"})

    def test_quiz_name_falls_back_to_page_title(self):
        self.app.page = self.dir / "index.html"
        self.app.page.write_text("<title>Old Quiz</title>")
        self.assertEqual(self.app.quiz_name(), "Old Quiz")

    def test_empty_quiz_name_is_refused(self):
        with self.assertRaises(qs.ApiError) as ctx:
            self.app.set_name({"name": "  "})
        self.assertEqual(ctx.exception.status, 400)

    def test_set_named_settings_gets_another_id(self):
        self.assertNotEqual(self.app.save_set(sample_set("Settings"))["id"], "settings")

    def test_updating_a_missing_set_is_refused(self):
        with self.assertRaises(qs.ApiError) as ctx:
            self.app.save_set(sample_set(), "no-such-set")
        self.assertEqual(ctx.exception.status, 404)

    def test_missing_claude_reports_status(self):
        os.environ["QUIZ_CLAUDE_CMD"] = json.dumps(["/no/such/claude"])
        self.assertFalse(self.app.status()["claude"])


if __name__ == "__main__":
    unittest.main()


class HttpTests(unittest.TestCase):
    """Runs the real HTTP handler on a free local port."""

    @classmethod
    def setUpClass(cls):
        import threading
        cls.dir = Path(tempfile.mkdtemp())
        (cls.dir / "index.html").write_text("<title>Quiz</title><script></script></html>")
        qs.Handler.app = qs.App(cls.dir)
        try:
            cls.server = qs.ThreadingHTTPServer(("127.0.0.1", 0), qs.Handler)
        except OSError as err:
            raise unittest.SkipTest(f"local ports are not available here: {err}")
        cls.base = f"http://127.0.0.1:{cls.server.server_address[1]}"
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        shutil.rmtree(cls.dir)

    def call(self, method, path, body=None, header=True):
        import urllib.error
        import urllib.request
        data = json.dumps(body).encode() if body is not None else None
        req = urllib.request.Request(self.base + path, data=data, method=method)
        req.add_header("Content-Type", "application/json")
        if header:
            req.add_header("X-Quiz", "1")
        try:
            with urllib.request.urlopen(req) as res:
                return res.status, json.loads(res.read())
        except urllib.error.HTTPError as err:
            return err.code, json.loads(err.read())

    def test_suggestions_over_http(self):
        status, out = self.call("POST", "/api/ai/suggestions", {"category": {"name": "Cat"}, "count": 3, "points": 200})
        self.assertEqual(status, 200)
        self.assertEqual(len(out["options"]), 3)

    def test_preview_audio_is_served_as_wav(self):
        import urllib.request
        with urllib.request.urlopen(self.base + "/api/clips/audio?url=https%3A%2F%2Faudio-ssl.itunes.apple.com%2Fx.m4a") as res:
            self.assertEqual(res.headers["Content-Type"], "audio/wav")
            self.assertTrue(res.read(4) == b"RIFF")

    def test_post_without_header_is_refused(self):
        status, _ = self.call("POST", "/api/sets", sample_set(), header=False)
        self.assertEqual(status, 403)

    def test_save_update_and_read(self):
        status, out = self.call("POST", "/api/sets", sample_set("Http Set"))
        self.assertEqual(status, 200)
        status, _ = self.call("PUT", f"/api/sets/{out['id']}", sample_set("Http Set 2"))
        self.assertEqual(status, 200)
        status, data = self.call("GET", f"/api/sets/{out['id']}")
        self.assertEqual(data["name"], "Http Set 2")

    def test_invalid_set_gives_400(self):
        status, out = self.call("POST", "/api/sets", {"name": "x", "categories": []})
        self.assertEqual(status, 400)
        self.assertIn("3 to 12 categories", out["error"])

    def test_static_page_is_served(self):
        import urllib.request
        with urllib.request.urlopen(self.base + "/index.html") as res:
            self.assertIn(b"<title>Quiz</title>", res.read())
