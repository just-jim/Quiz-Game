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

    def test_alternatives_skip_questions_in_saved_sets(self):
        self._saved_with({(1, 0): "option 0", (1, 1): "Option 1?"})
        out = self.app.ai_alternatives({"category": {"name": "Cat"}, "points": 200, "current": {}})
        texts = [o["q"] for o in out["options"]]
        self.assertNotIn("Option 0?", texts)
        self.assertNotIn("Option 1?", texts)
        self.assertIn("Option 2?", texts)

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
