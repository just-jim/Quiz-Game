import html
import importlib.util
import json
import re
import os
import random
import shutil
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location("quiz_server", ROOT / "quiz-server.py")
qs = importlib.util.module_from_spec(spec)
spec.loader.exec_module(qs)

FAKE = [sys.executable, str(ROOT / "tests" / "fake_claude.py")]


def make_wav(path, seconds=30, loud=(10, 12), rate=8000):
    """A quiet stereo WAV with one loud stretch, standing in for a decoded song preview."""
    import math
    import wave
    from array import array
    samples = array("h")
    for n in range(seconds * rate):
        t = n / rate
        level = 12000 if loud[0] <= t < loud[1] else 300
        v = int(level * math.sin(2 * math.pi * 440 * t))
        samples.extend((v, v))
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(rate)
        w.writeframes(samples.tobytes())
    return path


# The tests never reach Apple: every song has the same stand-in preview
OFFLINE = Path(tempfile.mkdtemp())
PREVIEW_WAV = make_wav(OFFLINE / "preview.wav")
qs.find_preview = lambda term: "https://audio-ssl.itunes.apple.com/" + qs.slugify(term) + ".m4a"
qs.preview_wav = lambda url: PREVIEW_WAV


def make_jpeg(folder):
    """A small noisy JPEG, made with sips or ffmpeg from a generated PNG."""
    import random
    import struct
    import subprocess
    import zlib
    rng = random.Random(1)
    w, h = 192, 128
    raw = b"".join(b"\x00" + bytes(rng.randrange(256) for _ in range(3 * w)) for _ in range(h))
    chunk = lambda t, d: struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d))
    png = folder / "still.png"
    png.write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0))
                    + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b""))
    out = folder / "still.jpg"
    for cmd in (["sips", "-s", "format", "jpeg", str(png), "--out", str(out)],
                ["ffmpeg", "-y", "-loglevel", "error", "-i", str(png), "-q:v", "2", str(out)]):
        if shutil.which(cmd[0]) and subprocess.run(cmd, capture_output=True).returncode == 0 and out.exists():
            return out.read_bytes()
    raise RuntimeError("making a test JPEG needs sips or ffmpeg")


# Pictures come from a stand-in fetch: one JPEG for TMDB, a page for .html, and an error for dead links
STILL_JPEG = make_jpeg(OFFLINE)


def make_png(w, h, alpha=False):
    """A noisy PNG of the given size, with an alpha channel when asked."""
    import random
    rng = random.Random(2)
    pixel = (lambda: rng.randbytes(3) + b"\x00") if alpha else (lambda: rng.randbytes(3))
    rows = [b"\x00" + b"".join(pixel() for _ in range(w)) for _ in range(h)]
    return png_bytes(w, 6 if alpha else 2, rows)


def png_bytes(w, kind, rows, depth=8, interlace=0):
    """A PNG of 8-bit rows (each with its filter byte) of the given colour type."""
    import struct
    import zlib
    chunk = lambda t, d: struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d))
    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, len(rows), depth, kind, 0, 0, interlace))
            + chunk(b"IDAT", zlib.compress(b"".join(rows), 1)) + chunk(b"IEND", b""))


BIG_PNG = make_png(800, 500)
qs.IMAGE_CACHE = OFFLINE / "images"


# What the TMDB stand-in answers, and the requests it saw
TMDB = {"search": b'{"results": []}', "images": b'{"backdrops": []}', "calls": []}


MSDB_ITEMS = [{"preview": {"path": f"https://www.moviestillsdb.com/i/500x/f{i}/jaws-lg.jpg"},
               "category": {"name": "Publicity still"}, "has_nudity": False} for i in range(8)]
MSDB_ITEMS[1]["category"]["name"] = "Lobby card"
MSDB_ITEMS[2]["has_nudity"] = True
MSDB_PAGE2 = [{"preview": {"path": f"https://www.moviestillsdb.com/i/500x/g{i}/jaws-lg.jpg"},
               "category": {"name": "Publicity still"}, "has_nudity": False} for i in range(4)]
MSDB_SEARCH = [{"url": "/movies/jaws-2-i77766", "name": "Jaws 2", "meta": "1978 - 98 pictures"},
               {"url": "/movies/jaws-i73195", "name": "Jaws", "meta": "1975 - 274 pictures"}]
# What the MovieStillsDB stand-in answers (search JSON, or an exception to raise), and the requests it saw
MSDB = {"search": json.dumps(MSDB_SEARCH).encode(), "calls": [], "pages": {}, "page_error": None}


def msdb_page(items):
    return ('<div :initial-items="' + html.escape(json.dumps(items)) + '"></div>').encode()


def fake_fetch(url, timeout, headers=None, **_):
    if url.startswith("https://www.moviestillsdb.com/"):
        MSDB["calls"].append((url, headers or {}))
        if "/api/search" in url:
            if isinstance(MSDB["search"], Exception):
                raise MSDB["search"]
            return MSDB["search"]
        if "/i/500x/" in url:
            return STILL_JPEG
        if MSDB["page_error"]:
            raise MSDB["page_error"]
        page = int(url.rsplit("?page=", 1)[1]) if "?page=" in url else 0
        if page in MSDB["pages"]:
            return msdb_page(MSDB["pages"][page])
        if "?page=1" in url:
            return msdb_page(MSDB_ITEMS)
        if "?page=2" in url:
            return msdb_page(MSDB_PAGE2)
        return msdb_page([])
    if url.startswith("https://api.themoviedb.org/"):
        TMDB["calls"].append((url, headers or {}))
        if "/images" in url:
            return TMDB["images"]
        return TMDB["search"](url) if callable(TMDB["search"]) else TMDB["search"]
    if "dead" in url:
        raise qs.ApiError(502, "dead link")
    if url.endswith(".html"):
        return b"<html>"
    if url == "https://img.example/a.jpg":
        return BIG_PNG
    if url.startswith(("https://image.tmdb.org/", "https://img.example/")):
        return STILL_JPEG
    raise OSError(f"no network in tests: {url}")


REAL_FETCH = qs.fetch
qs.fetch = fake_fetch
# MovieStillsDB's rate limit never makes the tests wait
qs.MSDB_BUCKET = qs.TokenBucket(10 ** 6, 1, sleep=lambda s: None)


def sample_set(name="Test Set"):
    cats = [{"name": "Name That Tune", "type": "music", "qs": [{"a": f"Song {i}", "h": "Artist"} for i in range(5)]}]
    cats += [{"name": f"Cat {c}", "qs": [{"q": f"Q{c}{i}?", "a": f"A{c}{i}"} for i in range(5)]} for c in range(5)]
    return {"name": name, "categories": cats}


def draft_body(name="", cats=None):
    return {"name": name, "categories": cats if cats is not None else [{"name": "Cat", "qs": [{"q": "", "a": ""}]}],
            "editor": {"step": "questions", "group": "Family", "panel": {"x": 1}},
            "suggestions": [{"name": "Cat", "list": [{"q": "Q", "a": "A", "points": 100}], "hidden": [], "steer": "easy"}]}


def draft(name="", cats=None):
    return {**draft_body(name, cats), "draft": True}


class StoreTests(unittest.TestCase):
    def setUp(self):
        self.dir = Path(tempfile.mkdtemp())
        self.store = qs.Store(self.dir)

    def tearDown(self):
        shutil.rmtree(self.dir)

    def test_draft_without_name_is_saved_as_unfinished_set(self):
        sid = self.store.save_draft(draft())
        self.assertEqual(sid, "unfinished-set")
        self.assertEqual(self.store.save_draft(draft()), "unfinished-set-2")
        data = self.store.get_draft(sid)
        self.assertIs(data["draft"], True)
        self.assertEqual(data["editor"]["group"], "Family")
        self.assertNotIn("panel", data["editor"])
        self.assertEqual(data["suggestions"][0]["steer"], "easy")
        self.assertIsNone(self.store.get_set(sid))

    def test_draft_rejects_too_many_categories_or_questions(self):
        self.assertTrue(qs.validate_draft(draft(cats=[{"name": "", "qs": []}] * 13)))
        self.assertTrue(qs.validate_draft(draft(cats=[{"name": "C", "qs": [{"a": ""}] * 6}])))
        self.assertFalse(qs.validate_draft(draft(cats=[])))
        self.assertTrue(qs.validate_draft({"draft": True, "name": 5, "categories": []}))

    def test_drafts_are_listed_with_the_draft_mark(self):
        self.store.save_set(sample_set("Done"))
        self.store.save_draft(draft("Half"))
        listed = {s["name"]: s for s in self.store.list_sets()}
        self.assertIs(listed["Half"]["draft"], True)
        self.assertNotIn("draft", listed["Done"])
        self.assertIn('"draft": true', (self.dir / "index.js").read_text())

    def test_finished_sets_are_marked_and_keep_suggestions(self):
        data = sample_set("Done")
        data["suggestions"] = [{"name": "Cat 0", "list": [], "hidden": [{"q": "x", "a": "y"}], "steer": ""}]
        sid = self.store.save_set(data)
        saved = self.store.get_set(sid)
        self.assertIs(saved["draft"], False)
        self.assertEqual(saved["suggestions"][0]["hidden"][0]["a"], "y")

    def test_suggestions_keep_jeopardy_lists_by_points(self):
        jeo = {"200": {"list": [{"q": "Q?", "a": "A", "points": 200, "us": True}, "bad"], "level": 3, "loading": True},
               "400": {"list": [], "level": 0}, "300": {"list": [], "level": 1}, "600": "bad", "800": {"list": [], "level": "x"}}
        data = sample_set("Done")
        data["suggestions"] = [{"name": "Cat 0", "list": [], "hidden": [], "steer": "", "jeo": jeo},
                               {"name": "Cat 1", "list": [{"q": "x", "a": "y"}], "jeo": "bad"}]
        saved = self.store.get_set(self.store.save_set(data))["suggestions"]
        self.assertEqual(saved[0]["jeo"], {"200": {"list": [{"q": "Q?", "a": "A", "points": 200, "us": True}], "level": 3},
                                           "400": {"list": [], "level": 0}, "800": {"list": [], "level": None}})
        self.assertNotIn("jeo", saved[1])

    def test_draft_entries_carry_step_group_and_edited(self):
        self.store.save_set(sample_set("Done"))
        body = draft("Half")
        body["editor"] = {"step": "questions", "group": "  " + "x" * 70 + "  ", "edited": "2026-12-01T10:00:00"}
        self.store.save_draft(body)
        self.store.save_draft({**draft("Odd"), "editor": {"step": 3, "group": None, "edited": 5}})
        listed = {s["name"]: s for s in self.store.list_sets()}
        half = listed["Half"]
        self.assertEqual((half["step"], half["group"], half["edited"]), ("questions", "x" * 60, "2026-12-01T10:00:00"))
        for key in ("step", "group", "edited"):
            self.assertNotIn(key, listed["Odd"])
            self.assertNotIn(key, listed["Done"])

    def test_old_sets_without_draft_mark_are_finished(self):
        sid = self.store.save_set(sample_set("Old"))
        path = self.dir / sid / "set.js"
        path.write_text(path.read_text().replace('"draft": false,', ""))
        self.assertIsNotNone(self.store.get_set(sid))
        self.assertNotIn("draft", next(s for s in self.store.list_sets() if s["id"] == sid))

    def test_rename_keeps_suggestions_and_finished(self):
        data = sample_set("Done")
        data["suggestions"] = [{"name": "Cat 0", "list": [], "hidden": [], "steer": "kids"}]
        sid = self.store.save_set(data)
        self.store.rename(sid, "Renamed")
        saved = self.store.get_set(sid)
        self.assertEqual((saved["name"], saved["draft"], saved["suggestions"][0]["steer"]), ("Renamed", False, "kids"))

    def test_rename_and_delete_drafts(self):
        self.store.save_set(sample_set("Done"))
        sid = self.store.save_draft(draft("Half"))
        self.store.rename(sid, "Half 2")
        self.assertEqual(self.store.get_draft(sid)["name"], "Half 2")
        self.store.delete(sid, keep=True)
        self.assertFalse((self.dir / sid).exists())

    def test_validate_rejects_wrong_counts(self):
        bad = sample_set()
        bad["categories"] = []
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

    def test_sets_in_the_old_place_move_into_their_folders(self):
        sid = self.store.save_set(sample_set("Old Place"))
        (self.dir / sid / "set.js").replace(self.dir / f"{sid}.js")
        (self.dir / sid).rmdir()
        store = qs.Store(self.dir)
        self.assertFalse((self.dir / f"{sid}.js").exists())
        self.assertEqual(store.get_set(sid)["name"], "Old Place")
        # The list and the settings stay where they are
        self.assertTrue((self.dir / "index.js").exists())
        self.assertFalse((self.dir / "index").exists())

    def test_set_file_is_a_loadable_script(self):
        sid = self.store.save_set(sample_set("My Quiz"))
        text = (self.dir / sid / "set.js").read_text()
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


class DraftAppTests(unittest.TestCase):
    def setUp(self):
        self.dir = Path(tempfile.mkdtemp())
        self.app = qs.App(self.dir)

    def tearDown(self):
        shutil.rmtree(self.dir)

    def test_used_questions_skip_drafts(self):
        self.app.save_set(sample_set("Done"))
        self.app.save_set({**draft_body("Half"), "draft": True})
        self.assertIn(qs.question_key({"q": "Q00?", "a": "A00"}), self.app.existing_keys())
        self.assertIn("Q00?", self.app.existing_note())

    def test_draft_copy_of_a_saved_set_is_listed_with_its_set(self):
        sid = self.app.save_set(sample_set("Done"))["id"]
        body = {**draft_body("Done"), "draft": True, "editor": {"editId": sid, "step": "questions"}}
        did = self.app.save_set(body)["id"]
        listed = {x["id"]: x for x in self.app.store.list_sets()}
        self.assertEqual(listed[did].get("editOf"), sid)
        self.assertNotIn("editOf", listed[sid])

    def test_finish_draft_moves_it_to_its_name(self):
        sid = self.app.save_set({**draft_body(""), "draft": True})["id"]
        out = self.app.save_set({**sample_set("Office Party"), "suggestions": []}, sid)
        self.assertEqual(out["id"], "office-party")
        self.assertFalse((self.app.store.root / sid).exists())
        self.assertIs(self.app.store.get_set("office-party")["draft"], False)

    def test_finish_draft_keeps_id_when_name_folder_is_taken(self):
        self.app.save_set(sample_set("Office Party"))
        before = (self.app.store.root / "office-party" / "set.js").read_text()
        sid = self.app.save_set({**draft_body("Office Party"), "draft": True})["id"]
        out = self.app.save_set(sample_set("Office Party"), sid)
        self.assertEqual(out["id"], sid)
        self.assertEqual((self.app.store.root / "office-party" / "set.js").read_text(), before)

    def test_finishing_an_incomplete_draft_leaves_it_a_draft(self):
        sid = self.app.save_set({**draft_body("Half"), "draft": True})["id"]
        with self.assertRaises(qs.ApiError):
            self.app.save_set({"name": "Half", "categories": []}, sid)
        self.assertIsNotNone(self.app.store.get_draft(sid))

    def test_finished_set_cannot_become_a_draft(self):
        sid = self.app.save_set(sample_set("Done"))["id"]
        with self.assertRaises(qs.ApiError):
            self.app.save_set({**draft_body("Done"), "draft": True}, sid)

    def test_draft_cannot_be_the_active_set(self):
        sid = self.app.save_set({**draft_body("Half"), "draft": True})["id"]
        with self.assertRaises(qs.ApiError):
            self.app.set_active_set({"set": sid})


class ClipTests(unittest.TestCase):
    def setUp(self):
        self.dir = Path(tempfile.mkdtemp())
        self.app = qs.App(self.dir)

    def tearDown(self):
        shutil.rmtree(self.dir)

    def test_the_liveliest_stretch_comes_first(self):
        starts, duration = qs.clip_starts(PREVIEW_WAV)
        self.assertAlmostEqual(duration, 30, places=1)
        self.assertTrue(9.5 <= starts[0] <= 10.5, starts)
        self.assertTrue(all(3 <= s <= 28 for s in starts))
        self.assertTrue(all(abs(a - b) >= 3 for i, a in enumerate(starts) for b in starts[i + 1:]))

    def test_a_clip_is_two_seconds(self):
        import wave
        out = self.dir / "clip.wav"
        qs.cut_clip(PREVIEW_WAV, 10, out)
        with wave.open(str(out)) as w:
            self.assertAlmostEqual(w.getnframes() / w.getframerate(), 2.0, places=2)

    def test_categories_and_questions_keep_their_ids_when_renamed_or_edited(self):
        sid = self.app.save_set(sample_set("Party"))["id"]
        saved = self.app.store.get_set(sid)
        ids = [(c["id"], [q["id"] for q in c["qs"]]) for c in saved["categories"]]
        self.assertTrue(all(re.fullmatch(r"[a-z0-9]{8,16}", x) for c, qids in ids for x in [c, *qids]))
        self.assertEqual(len({x for c, qids in ids for x in [c, *qids]}), 6 + 30)
        saved["categories"][1]["name"] = "Renamed"
        saved["categories"][1]["qs"][0].update(q="New question?", a="New answer")
        self.app.save_set(saved, sid)
        again = self.app.store.get_set(sid)
        self.assertEqual([(c["id"], [q["id"] for q in c["qs"]]) for c in again["categories"]], ids)

    def test_suggestions_keep_their_category_id_and_whether_they_were_asked(self):
        out = qs.clean_suggestions([{"name": "Cat", "id": "abcdef1234", "asked": True, "list": []}, {"name": "Other", "id": "BAD id", "asked": "yes"}])
        self.assertEqual(out[0]["id"], "abcdef1234")
        self.assertIs(out[0]["asked"], True)
        self.assertNotIn("id", out[1])
        self.assertNotIn("asked", out[1])

    def test_saving_cuts_a_clip_for_each_song(self):
        sid = self.app.save_set(sample_set("Party"))["id"]
        cat = self.app.store.get_set(sid)["categories"][0]
        self.assertEqual(cat["clips"], "name-that-tune")
        files = sorted(p.name for p in (self.dir / "my-data" / "sets" / sid / "name-that-tune").iterdir())
        self.assertEqual(files, ["1000.wav", "200.wav", "400.wav", "600.wav", "800.wav"])
        self.assertTrue(all(q["clip"]["file"] and q["clip"]["url"] for q in cat["qs"]))

    def test_two_song_categories_get_their_own_folders(self):
        data = sample_set("Two")
        data["categories"][1] = {"name": "Name That Tune", "type": "music", "qs": [{"a": f"Other {i}"} for i in range(5)]}
        sid = self.app.save_set(data)["id"]
        cats = self.app.store.get_set(sid)["categories"]
        self.assertEqual([cats[0]["clips"], cats[1]["clips"]], ["name-that-tune", "name-that-tune-2"])

    def test_the_chosen_start_is_used(self):
        data = sample_set("Chosen")
        data["categories"][0]["qs"][0]["clip"] = {"url": "https://audio-ssl.itunes.apple.com/x.m4a", "start": 4.5}
        sid = self.app.save_set(data)["id"]
        clip = self.app.store.get_set(sid)["categories"][0]["qs"][0]["clip"]
        self.assertEqual((clip["start"], clip["file"]), (4.5, "200.wav"))

    def test_clips_from_other_sites_are_dropped(self):
        self.assertIsNone(qs.clean_clip({"url": "https://example.com/song.m4a", "start": 3}))

    def test_removing_the_song_category_removes_its_clips(self):
        sid = self.app.save_set(sample_set("Gone"))["id"]
        data = self.app.store.get_set(sid)
        data["categories"][0] = {"name": "Plain", "qs": [{"q": f"P{i}?", "a": "a"} for i in range(5)]}
        self.app.save_set(data, sid)
        self.assertEqual([p.name for p in (self.dir / "my-data" / "sets" / sid).iterdir()], ["set.js"])

    def test_deleting_a_set_removes_its_clips(self):
        self.app.save_set(sample_set("Keep"))
        sid = self.app.save_set(sample_set("Bye"))["id"]
        self.app.store.delete(sid)
        self.assertFalse((self.dir / "my-data" / "sets" / sid).exists())

    def test_a_set_in_the_game_history_is_only_marked_deleted(self):
        self.app.save_set(sample_set("Keep"))
        sid = self.app.save_set(sample_set("Played"))["id"]
        self.app.write_save({"players": [], "teams": [], "games": [{"id": "g1", "set": {"id": sid, "name": "Played"}, "teams": []}]})
        self.assertEqual(self.app.delete_set(sid), {"ok": True, "kept": True})
        folder = self.dir / "my-data" / "sets" / sid
        self.assertTrue((folder / "set.js").exists() and (folder / "name-that-tune" / "200.wav").exists())
        self.assertTrue(self.app.store.get_set(sid)["deleted"])
        self.assertNotIn(sid, [x["id"] for x in self.app.store.list_sets()])
        self.assertNotIn(f'"{sid}"', (self.dir / "my-data" / "sets" / "index.js").read_text())
        # It can't be deleted twice, and a new set with the same name gets its own folder
        with self.assertRaises(qs.ApiError):
            self.app.delete_set(sid)
        self.assertNotEqual(self.app.save_set(sample_set("Played"))["id"], sid)

    def test_a_set_not_in_the_history_is_removed(self):
        self.app.save_set(sample_set("Keep"))
        sid = self.app.save_set(sample_set("Unplayed"))["id"]
        self.app.write_save({"players": [], "teams": [], "games": [{"id": "g1", "set": {"id": "other", "name": "x"}, "teams": []}]})
        self.assertEqual(self.app.delete_set(sid), {"ok": True, "kept": False})
        self.assertFalse((self.dir / "my-data" / "sets" / sid).exists())

    def test_last_set_can_be_deleted(self):
        sid = self.app.save_set(sample_set("Only"))["id"]
        self.app.set_active_set({"set": sid})
        self.assertEqual(self.app.delete_set(sid), {"ok": True, "kept": False})
        self.assertEqual(self.app.store.list_sets(), [])
        self.assertNotIn("set", self.app.store.get_settings())

    def test_delete_all_sets_removes_drafts_and_unplayed_sets(self):
        ids = [self.app.save_set(sample_set(n))["id"] for n in ("One", "Two")]
        ids.append(self.app.save_set({**draft_body("Half"), "draft": True})["id"])
        self.assertEqual(self.app.delete_all_sets(), {"deleted": 3, "kept": 0})
        self.assertEqual(self.app.store.list_sets(), [])
        self.assertFalse(any((self.dir / "my-data" / "sets" / sid).exists() for sid in ids))

    def test_delete_all_sets_keeps_sets_the_history_uses(self):
        used = self.app.save_set(sample_set("Played"))["id"]
        other = self.app.save_set(sample_set("Other"))["id"]
        self.app.write_save({"players": [], "teams": [], "games": [{"id": "g1", "set": {"id": used, "name": "Played"}, "teams": []}]})
        self.assertEqual(self.app.delete_all_sets(), {"deleted": 2, "kept": 1})
        self.assertTrue(self.app.store.get_set(used)["deleted"])
        self.assertFalse((self.dir / "my-data" / "sets" / other).exists())
        self.assertEqual(self.app.store.list_sets(), [])

    def test_delete_all_sets_removes_sets_hidden_earlier(self):
        sid = self.app.save_set(sample_set("Hidden"))["id"]
        self.app.write_save({"players": [], "teams": [], "games": [{"id": "g1", "set": {"id": sid, "name": "Hidden"}, "teams": []}]})
        self.assertTrue(self.app.delete_set(sid)["kept"])
        self.app.write_save({"players": [], "teams": [], "games": []})
        self.app.delete_all_sets()
        self.assertFalse((self.dir / "my-data" / "sets" / sid).exists())

    def test_a_kept_file_without_a_preview_stays(self):
        sid = self.app.save_set(sample_set("Old"))["id"]
        data = self.app.store.get_set(sid)
        folder = self.dir / "my-data" / "sets" / sid / "name-that-tune"
        (folder / "200.mp3").write_bytes(b"ID3 old clip")
        data["categories"][0]["qs"][0]["clip"] = {"file": "200.mp3"}
        # The set records the file, as a set with MP3 clips does
        self.app.store.save_set(data, sid)
        self.app.save_set(data, sid)
        self.assertEqual((folder / "200.mp3").read_bytes(), b"ID3 old clip")
        self.assertFalse((folder / "200.wav").exists())

    def test_an_old_file_name_is_not_used_for_another_song(self):
        sid = self.app.save_set(sample_set("Stale"))["id"]
        folder = self.dir / "my-data" / "sets" / sid / "name-that-tune"
        (folder / "200.wav").write_bytes(b"clip of song 0")
        (folder / "400.wav").write_bytes(b"clip of song 1")
        data = self.app.store.get_set(sid)
        qs_ = data["categories"][0]["qs"]
        # The editor still thinks song 1 has 200.wav, which belongs to song 0
        qs_[1]["clip"] = {**qs_[1]["clip"], "file": "200.wav"}
        self.app.save_set(data, sid)
        self.assertEqual((folder / "200.wav").read_bytes(), b"clip of song 0")
        self.assertNotEqual((folder / "400.wav").read_bytes(), b"clip of song 0")

    def test_saving_returns_the_saved_set(self):
        out = self.app.save_set(sample_set("Back"))
        self.assertEqual(out["set"]["categories"][0]["qs"][0]["clip"]["file"], "200.wav")

    def test_unchanged_clips_are_kept_without_the_network(self):
        sid = self.app.save_set(sample_set("Twice"))["id"]
        folder = self.dir / "my-data" / "sets" / sid / "name-that-tune"
        (folder / "200.wav").write_bytes(b"RIFF kept")
        find = qs.find_preview
        qs.find_preview = lambda term: (_ for _ in ()).throw(qs.ApiError(502, "offline"))
        try:
            out = self.app.save_set(self.app.store.get_set(sid), sid)
        finally:
            qs.find_preview = find
        self.assertNotIn("note", out)
        self.assertEqual((folder / "200.wav").read_bytes(), b"RIFF kept")

    def test_moved_clips_follow_their_song(self):
        sid = self.app.save_set(sample_set("Moved"))["id"]
        folder = self.dir / "my-data" / "sets" / sid / "name-that-tune"
        (folder / "200.wav").write_bytes(b"first")
        (folder / "400.wav").write_bytes(b"second")
        data = self.app.store.get_set(sid)
        qs_ = data["categories"][0]["qs"]
        qs_[0], qs_[1] = qs_[1], qs_[0]
        self.app.save_set(data, sid)
        saved = self.app.store.get_set(sid)["categories"][0]["qs"]
        self.assertEqual([saved[0]["a"], saved[0]["clip"]["file"]], ["Song 1", "200.wav"])
        self.assertEqual((folder / "200.wav").read_bytes(), b"second")
        self.assertEqual((folder / "400.wav").read_bytes(), b"first")

    def test_a_song_moved_to_other_points_shifts_the_others(self):
        sid = self.app.save_set(sample_set("Shift"))["id"]
        folder = self.dir / "my-data" / "sets" / sid / "name-that-tune"
        for v in (200, 400, 600, 800, 1000):
            (folder / f"{v}.wav").write_bytes(f"clip {v}".encode())
        data = self.app.store.get_set(sid)
        qs_ = data["categories"][0]["qs"]
        qs_.insert(4, qs_.pop(0))
        self.app.save_set(data, sid)
        saved = self.app.store.get_set(sid)["categories"][0]["qs"]
        self.assertEqual([q["a"] for q in saved], ["Song 1", "Song 2", "Song 3", "Song 4", "Song 0"])
        self.assertEqual([(folder / f"{v}.wav").read_bytes() for v in (200, 400, 600, 800, 1000)],
                         [b"clip 400", b"clip 600", b"clip 800", b"clip 1000", b"clip 200"])

    def test_renamed_song_categories_keep_their_own_clips(self):
        data = sample_set("Swap")
        data["categories"][1] = {"name": "Hits", "type": "music", "qs": [{"a": f"Hit {i}"} for i in range(5)]}
        data["categories"][0]["name"] = "Tunes"
        sid = self.app.save_set(data)["id"]
        base = self.dir / "my-data" / "sets" / sid
        for folder, tag in (("tunes", b"tunes"), ("hits", b"hits")):
            for v in (200, 400, 600, 800, 1000):
                (base / folder / f"{v}.wav").write_bytes(tag + str(v).encode())
        data = self.app.store.get_set(sid)
        data["categories"][0]["name"], data["categories"][1]["name"] = "Hits", "Oldies"
        self.app.save_set(data, sid)
        self.assertEqual((base / "hits" / "200.wav").read_bytes(), b"tunes200")
        self.assertEqual((base / "oldies" / "200.wav").read_bytes(), b"hits200")

    def test_a_failed_new_cut_keeps_the_old_clip(self):
        sid = self.app.save_set(sample_set("Nudged"))["id"]
        folder = self.dir / "my-data" / "sets" / sid / "name-that-tune"
        (folder / "200.wav").write_bytes(b"RIFF before")
        data = self.app.store.get_set(sid)
        clip = data["categories"][0]["qs"][0]["clip"]
        data["categories"][0]["qs"][0]["clip"] = {"url": clip["url"], "start": 7.5, "was": "200.wav"}
        wav = qs.preview_wav
        qs.preview_wav = lambda url: (_ for _ in ()).throw(qs.ApiError(502, "offline"))
        try:
            out = self.app.save_set(data, sid)
        finally:
            qs.preview_wav = wav
        self.assertIn("Song 0", out["note"])
        saved = self.app.store.get_set(sid)["categories"][0]["qs"][0]["clip"]
        self.assertEqual((saved["start"], saved.get("file"), saved["was"]), (7.5, None, "200.wav"))
        self.assertEqual((folder / "200.wav").read_bytes(), b"RIFF before")
        # The next save cuts the new part
        self.app.save_set(self.app.store.get_set(sid), sid)
        saved = self.app.store.get_set(sid)["categories"][0]["qs"][0]["clip"]
        self.assertEqual((saved["start"], saved["file"]), (7.5, "200.wav"))
        self.assertNotEqual((folder / "200.wav").read_bytes(), b"RIFF before")

    def test_preview_audio_route_gives_the_wav(self):
        handler = qs.Handler.__new__(qs.Handler)
        handler.app, handler.headers = self.app, {"X-Quiz": "1"}
        handler.path = "/api/clips/audio?url=https%3A%2F%2Faudio-ssl.itunes.apple.com%2Fx.m4a"
        self.assertEqual(handler._api("GET"), PREVIEW_WAV)
        handler.headers = {"Sec-Fetch-Site": "same-origin"}
        self.assertEqual(handler._api("GET"), PREVIEW_WAV)
        # Other websites and requests without the header get nothing
        for headers in ({}, {"Sec-Fetch-Site": "cross-site"}, {"Sec-Fetch-Site": "same-site"}):
            handler.headers = headers
            with mock.patch.object(qs.App, "preview_audio", side_effect=AssertionError("fetched")):
                with self.assertRaises(qs.ApiError) as ctx:
                    handler._api("GET")
            self.assertEqual(ctx.exception.status, 403, headers)

    def test_a_trimmed_clip_keeps_its_length(self):
        import wave
        data = sample_set("Trim")
        data["categories"][0]["qs"][0]["clip"] = {"url": "https://audio-ssl.itunes.apple.com/x.m4a", "start": 9, "len": 3.5}
        sid = self.app.save_set(data)["id"]
        clip = self.app.store.get_set(sid)["categories"][0]["qs"][0]["clip"]
        self.assertEqual(clip["len"], 3.5)
        with wave.open(str(self.dir / "my-data" / "sets" / sid / "name-that-tune" / "200.wav")) as w:
            self.assertAlmostEqual(w.getnframes() / w.getframerate(), 3.5, places=2)

    def test_a_clip_eases_in_and_out(self):
        from array import array
        import wave
        src, out = self.dir / "loud.wav", self.dir / "clip.wav"
        make_wav(src, seconds=4, loud=(0, 4))
        qs.cut_clip(src, 1.0, out, 2.0)
        with wave.open(str(out)) as w:
            rate, raw = w.getframerate(), array("h", w.readframes(w.getnframes()))
        left = [abs(v) for v in raw[::2]]
        peak = lambda a, b: max(left[int(a * rate):int(b * rate)])
        fade = qs.CLIP_FADE
        # Silent at the very ends, quieter during the fades, full in the middle
        self.assertEqual((left[0], left[-1]), (0, 0))
        self.assertLess(peak(0, fade / 4), 0.25 * peak(0.5, 1.5))
        self.assertLess(peak(2 - fade / 4, 2), 0.25 * peak(0.5, 1.5))
        self.assertGreater(peak(0.5, 1.5), 11000)

    def test_clip_length_stays_within_limits_and_keeps_only_a_trim(self):
        clip = lambda n, kind=None: qs.clean_clip({"url": "https://a.apple.com/x", "start": 1, "len": n}, kind)
        self.assertEqual(clip(30)["len"], qs.CLIP_MAX)
        self.assertNotIn("len", clip(2))
        self.assertNotIn("len", clip(2, "music"))
        self.assertEqual(clip(2, "theme")["len"], 2.0)
        self.assertNotIn("len", clip(5, "theme"))

    def test_older_theme_categories_become_song_clips_that_keep_five_seconds(self):
        url = "https://audio.itunes.apple.com/a.m4a"
        cat = {"name": "TV Themes", "type": "theme", "qs": [{"a": "Friends", "h": "TV series", "clip": {"url": url, "start": 1}}, {"a": "Jaws", "clip": {"url": url, "start": 0, "len": 4}}]}
        out = qs.clean_category(cat)
        self.assertEqual(out["type"], "music")
        self.assertEqual([q["clip"].get("len") for q in out["qs"]], [5.0, 4.0])
        self.assertEqual(out["qs"][0]["h"], "TV series")

    def test_themes_are_searched_as_themes(self):
        self.assertEqual(qs.search_term({"a": "Friends", "h": "TV series, 1994"}, "theme"), "Friends theme")
        self.assertEqual(qs.search_term({"a": "Toxic", "h": "Britney Spears"}, "music"), "Toxic Britney Spears")

    def test_theme_answers_keep_their_brackets(self):
        self.assertEqual(qs.answer_only({"a": "Star Wars (A New Hope)"}, "theme")["a"], "Star Wars (A New Hope)")

    def test_a_theme_without_a_preview_has_no_clip(self):
        data = sample_set("No preview")
        data["categories"][0]["type"] = "theme"
        find = qs.find_preview
        qs.find_preview = lambda term: (_ for _ in ()).throw(qs.ApiError(404, "none"))
        try:
            out = self.app.save_set(data)
        finally:
            qs.find_preview = find
        self.assertIn("No clip could be saved", out["note"])
        self.assertNotIn("file", self.app.store.get_set(out["id"])["categories"][0]["qs"][0].get("clip") or {})

    def test_theme_starts_leave_room_for_five_seconds(self):
        starts, _ = qs.clip_starts(make_wav(self.dir / "late.wav", loud=(27, 30)), seconds=5)
        self.assertTrue(all(s <= 25 for s in starts), starts)
        out = self.app.pick_clip({"term": "Jaws theme", "type": "theme"})
        self.assertTrue(all(s <= 25 for s in out["starts"]), out["starts"])

    def test_a_chosen_preview_without_a_start_gets_one(self):
        data = sample_set("Chosen")
        data["categories"][0]["qs"][0]["clip"] = {"url": "https://audio-ssl.itunes.apple.com/chosen.m4a"}
        sid = self.app.save_set(data)["id"]
        clip = self.app.store.get_set(sid)["categories"][0]["qs"][0]["clip"]
        self.assertEqual(clip["url"], "https://audio-ssl.itunes.apple.com/chosen.m4a")
        self.assertTrue(9.5 <= clip["start"] <= 10.5, clip)
        self.assertEqual(clip["file"], "200.wav")

    def test_sets_with_songs_are_marked(self):
        self.app.save_set(sample_set("Songs"))
        plain = sample_set("Plain")
        plain["categories"][0] = {"name": "Words", "qs": [{"q": f"W{i}?", "a": "a"} for i in range(5)]}
        self.app.save_set(plain)
        marks = {s["name"]: s.get("songs", False) for s in self.app.store.list_sets()}
        self.assertEqual(marks, {"Songs": True, "Plain": False})

    def test_pick_gives_the_preview_and_starts(self):
        out = self.app.pick_clip({"term": "Wonderwall Oasis"})
        self.assertTrue(out["url"].startswith("https://"))
        self.assertEqual(out["start"], out["starts"][0])

    def test_pick_uses_the_chosen_preview(self):
        find = qs.find_preview
        qs.find_preview = lambda term: (_ for _ in ()).throw(AssertionError("searched"))
        try:
            out = self.app.pick_clip({"term": "Friends theme", "url": "https://audio-ssl.itunes.apple.com/friends.m4a", "len": 5})
        finally:
            qs.find_preview = find
        self.assertEqual(out["url"], "https://audio-ssl.itunes.apple.com/friends.m4a")
        self.assertTrue(all(s <= 25 for s in out["starts"]))

    def test_pick_refuses_previews_from_other_sites(self):
        with self.assertRaises(qs.ApiError):
            self.app.pick_clip({"term": "Friends theme", "url": "https://example.com/friends.m4a"})


def still_set(name="Films"):
    data = sample_set(name)
    data["categories"][1] = {"name": "Movie stills", "type": "still",
                             "qs": [{"a": f"Film {i}", "img": {"url": f"https://image.tmdb.org/t/p/original/f{i}.jpg", "checked": True}} for i in range(5)]}
    return data


def logo_set(name="Brands"):
    data = sample_set(name)
    data["categories"][1] = {"name": "Logos", "type": "logo",
                             "qs": [{"a": f"Brand {i}", "img": {"url": f"https://img.example/l{i}.png", "checked": True,
                                                                "cover": [{"x": 0.1, "y": 0.6, "w": 0.8, "h": 0.3}]}} for i in range(5)]}
    return data


class PictureTests(unittest.TestCase):
    def setUp(self):
        self.dir = Path(tempfile.mkdtemp())
        self.app = qs.App(self.dir)
        self.old_key_file = qs.TMDB_KEY_FILE
        qs.TMDB_KEY_FILE = self.dir / "tmdb-key.txt"
        TMDB["calls"].clear()
        MSDB["calls"].clear()
        MSDB["search"] = json.dumps(MSDB_SEARCH).encode()
        MSDB["pages"], MSDB["page_error"] = {}, None
        qs.MSDB_FILMS.clear()
        TMDB["search"] = b'{"results": [{"id": 7}]}'
        TMDB["images"] = json.dumps({"backdrops": [
            {"file_path": "/small.jpg", "width": 1920}, {"file_path": "/big.jpg", "width": 3840}]}).encode()
        os.environ["QUIZ_CLAUDE_CMD"] = json.dumps(FAKE)

    def tearDown(self):
        qs.TMDB_KEY_FILE = self.old_key_file
        os.environ.pop("QUIZ_CLAUDE_CMD", None)
        shutil.rmtree(self.dir)

    def test_stills_come_from_tmdb_with_a_key(self):
        self.app.set_tmdb_key("eyJ.test")
        out = self.app.find_images({"type": "still", "a": "Jaws", "h": "1975", "source": "tmdb"})
        self.assertEqual(out["source"], "tmdb")
        self.assertEqual(out["images"][:2], ["https://image.tmdb.org/t/p/w1280/big.jpg", "https://image.tmdb.org/t/p/w1280/small.jpg"])
        search_url, headers = TMDB["calls"][0]
        self.assertIn("query=Jaws", search_url)
        self.assertIn("year=1975", search_url)
        self.assertEqual(headers.get("Authorization"), "Bearer eyJ.test")

    def test_a_short_key_goes_in_the_address(self):
        self.app.set_tmdb_key("abc123")
        self.app.find_images({"type": "still", "a": "Jaws", "source": "tmdb"})
        url, headers = TMDB["calls"][0]
        self.assertIn("api_key=abc123", url)
        self.assertNotIn("Authorization", headers)

    def test_skipped_and_broken_links_are_left_out(self):
        out = self.app.find_images({"type": "still", "a": "Jaws", "skip": ["https://img.example/a.jpg"], "source": "web"})
        self.assertNotIn("https://img.example/a.jpg", out["images"])
        self.assertFalse([u for u in out["images"] if "dead" in u])
        self.assertIn("https://img.example/b.jpg", out["images"])

    def test_no_working_pictures_is_an_error(self):
        skip = [f"https://img.example/{n}.jpg" for n in "abc"]
        MSDB["search"] = b"[]"
        with self.assertRaises(qs.ApiError) as ctx:
            self.app.find_images({"type": "still", "a": "Jaws", "skip": skip, "source": "web"})
        self.assertEqual(ctx.exception.status, 502)

    def test_the_key_is_kept_out_of_git_and_status_tells_if_it_is_set(self):
        self.assertFalse(self.app.status()["tmdb"])
        self.assertEqual(self.app.set_tmdb_key("abc123"), {"ok": True})
        status = self.app.status()
        self.assertTrue(status["tmdb"])
        self.assertNotIn("abc123", json.dumps(status))
        self.assertIn("tmdb-key.txt", (qs.ROOT / ".gitignore").read_text())
        with self.assertRaises(qs.ApiError):
            self.app.set_tmdb_key("  ")
        with self.assertRaises(qs.ApiError):
            self.app.set_tmdb_key("x" * 501)

    def test_local_and_private_addresses_are_refused(self):
        for host in ("127.0.0.1", "10.1.2.3", "169.254.169.254", "192.168.1.1"):
            with self.assertRaises(qs.ApiError) as ctx:
                REAL_FETCH(f"https://{host}/x.jpg", 5, limit=1000, public_only=True)
            self.assertEqual(str(ctx.exception), "That image couldn't be loaded.")
        orig = qs.socket.getaddrinfo
        qs.socket.getaddrinfo = lambda host, port, *a, **k: [(2, 1, 6, "", ("127.0.0.1", 0))]
        try:
            with self.assertRaises(qs.ApiError) as ctx:
                qs.check_public("https://sneaky.example/x.jpg")
            self.assertEqual(str(ctx.exception), "That image couldn't be loaded.")
        finally:
            qs.socket.getaddrinfo = orig

    def test_the_picture_download_asks_for_the_public_checks(self):
        seen = {}
        orig = qs.fetch
        qs.fetch = lambda url, timeout, headers=None, **kw: seen.update(kw) or STILL_JPEG
        try:
            qs.cached_image("https://img.example/fresh-one.jpg")
        finally:
            qs.fetch = orig
        self.assertEqual(seen, {"limit": qs.IMAGE_MAX_BYTES, "public_only": True})

    def test_a_picture_over_the_size_cap_is_refused(self):
        orig = qs.fetch
        qs.fetch = lambda url, timeout, headers=None, **kw: STILL_JPEG + b"\0" * qs.IMAGE_MAX_BYTES
        try:
            with self.assertRaises(qs.ApiError) as ctx:
                qs.cached_image("https://img.example/huge.jpg")
        finally:
            qs.fetch = orig
        self.assertEqual(str(ctx.exception), "That image couldn't be loaded.")

    def test_the_key_file_is_private(self):
        self.app.set_tmdb_key("abc123")
        self.assertEqual(qs.TMDB_KEY_FILE.stat().st_mode & 0o777, 0o600)

    def test_the_picture_route_serves_the_cached_file(self):
        handler = qs.Handler.__new__(qs.Handler)
        handler.app, handler.headers = self.app, {"X-Quiz": "1"}
        handler.path = "/api/images/file?url=https%3A%2F%2Fimage.tmdb.org%2Ft%2Fp%2Fw1280%2Fbig.jpg"
        out = handler._api("GET")
        self.assertEqual(out.read_bytes(), STILL_JPEG)
        self.assertEqual(qs.picture_type(out), "image/jpeg")

    def test_a_still_category_saves_its_pictures(self):
        data = sample_set("Films")
        data["categories"][1] = {"name": "Movie stills", "type": "still",
                                 "qs": [{"a": f"Film {i}", "img": {"url": f"https://image.tmdb.org/t/p/original/f{i}.jpg", "checked": True}} for i in range(5)]}
        sid = self.app.save_set(data)["id"]
        cat = self.app.store.get_set(sid)["categories"][1]
        self.assertEqual(cat["media"], "movie-stills")
        self.assertEqual([q["img"]["file"] for q in cat["qs"]], ["200.jpg", "400.jpg", "600.jpg", "800.jpg", "1000.jpg"])
        self.assertTrue((self.dir / "my-data" / "sets" / sid / "movie-stills" / "200.jpg").read_bytes().startswith(b"\xff\xd8"))

    def test_a_dead_picture_link_keeps_the_old_file(self):
        sid = self.app.save_set(still_set())["id"]
        path = self.dir / "my-data" / "sets" / sid / "movie-stills" / "200.jpg"
        old = path.read_bytes()
        data = self.app.store.get_set(sid)
        data["categories"][1]["qs"][0]["img"] = {"url": "https://image.tmdb.org/t/p/original/dead.jpg", "was": "200.jpg", "checked": True}
        out = self.app.save_set(data, sid)
        self.assertEqual(path.read_bytes(), old)
        self.assertIn("No image could be saved for Film 0", out["note"])
        img = self.app.store.get_set(sid)["categories"][1]["qs"][0]["img"]
        self.assertEqual((img["was"], img["url"]), ("200.jpg", "https://image.tmdb.org/t/p/original/dead.jpg"))

    def test_a_logo_keeps_its_picture_when_its_answer_changes(self):
        sid = self.app.save_set(logo_set())["id"]
        cat = self.app.store.get_set(sid)["categories"][1]
        path = self.dir / "my-data" / "sets" / sid / cat["media"] / "200.png"
        first = path.read_bytes()
        data = self.app.store.get_set(sid)
        data["categories"][1]["qs"][0]["a"] = "X (formerly Twitter)"
        data["categories"][1]["qs"][0]["img"]["checked"] = False
        # Downloading the picture again would fail, so only the kept file can stay
        with mock.patch.object(qs, "cached_image", side_effect=qs.ApiError(502, "That image couldn't be loaded.")):
            out = self.app.save_set(data, sid)
        self.assertNotIn("No image could be saved", out.get("note", ""))
        img = self.app.store.get_set(sid)["categories"][1]["qs"][0]["img"]
        self.assertEqual(img.get("file"), "200.png")
        self.assertEqual(path.read_bytes(), first)

    def test_a_dead_logo_link_drops_the_old_file(self):
        sid = self.app.save_set(logo_set())["id"]
        cat = self.app.store.get_set(sid)["categories"][1]
        path = self.dir / "my-data" / "sets" / sid / cat["media"] / "200.png"
        self.assertTrue(path.is_file())
        data = self.app.store.get_set(sid)
        data["categories"][1]["qs"][0]["img"] = {"url": "https://img.example/dead.png", "was": "200.png", "checked": True}
        out = self.app.save_set(data, sid)
        self.assertIn("No image could be saved for Brand 0", out["note"])
        img = self.app.store.get_set(sid)["categories"][1]["qs"][0]["img"]
        self.assertNotIn("file", img)
        self.assertNotIn("was", img)
        self.assertEqual(img["url"], "https://img.example/dead.png")
        self.assertFalse(path.exists())

    def test_image_size_reads_picture_headers(self):
        import struct
        self.assertEqual(qs.image_size(STILL_JPEG), (192, 128))
        self.assertEqual(qs.image_size(BIG_PNG), (800, 500))
        self.assertIsNone(qs.image_size(b"not a picture"))
        self.assertEqual(qs.image_size(b"GIF89a" + struct.pack("<HH", 640, 480) + b"\0" * 20), (640, 480))
        vp8x = b"RIFF\0\0\0\0WEBPVP8X" + b"\x0a\0\0\0" + b"\0" * 4 + (999).to_bytes(3, "little") + (599).to_bytes(3, "little")
        self.assertEqual(qs.image_size(vp8x), (1000, 600))
        vp8 = b"RIFF\0\0\0\0WEBPVP8 " + b"\0" * 4 + b"\0" * 3 + b"\x9d\x01\x2a" + struct.pack("<HH", 700, 400)
        self.assertEqual(qs.image_size(vp8), (700, 400))
        bits = 1199 | (799 << 14)
        vp8l = b"RIFF\0\0\0\0WEBPVP8L" + b"\0" * 4 + b"\x2f" + bits.to_bytes(4, "little")
        self.assertEqual(qs.image_size(vp8l), (1200, 800))

    def _serve(self, **pics):
        name = lambda url: url.rsplit("/", 1)[1][0] if url.startswith("https://img.example/") else None
        qs.fetch = lambda url, *a, **k: pics[name(url)] if name(url) in pics else fake_fetch(url, *a, **k)
        self.addCleanup(setattr, qs, "fetch", fake_fetch)
        for f in qs.IMAGE_CACHE.glob("*"):
            f.unlink()
        self.addCleanup(lambda: [f.unlink() for f in qs.IMAGE_CACHE.glob("*")])

    def test_has_alpha_reads_png_and_webp_headers(self):
        import struct
        import zlib
        self.assertTrue(qs.has_alpha(make_png(800, 500, alpha=True)))
        self.assertFalse(qs.has_alpha(make_png(800, 500)))
        self.assertFalse(qs.has_alpha(STILL_JPEG))
        png = make_png(800, 500)
        trns = struct.pack(">I", 1) + b"tRNS" + b"\0" + struct.pack(">I", zlib.crc32(b"tRNS\0"))
        self.assertTrue(qs.has_alpha(png[:33] + trns + png[33:]))
        self.assertFalse(qs.has_alpha(b"RIFF\0\0\0\0WEBPVP8L" + b"\0" * 4 + b"\x2f" + b"\0" * 4))
        self.assertTrue(qs.has_alpha(b"RIFF\0\0\0\0WEBPVP8L" + b"\0" * 4 + b"\x2f" + (1 << 28).to_bytes(4, "little")))
        self.assertTrue(qs.has_alpha(b"RIFF\0\0\0\0WEBPVP8X" + b"\x0a\0\0\0" + b"\x10" + b"\0" * 9))
        self.assertFalse(qs.has_alpha(b"RIFF\0\0\0\0WEBPVP8X" + b"\x0a\0\0\0" + b"\0" * 10))

    def test_has_alpha_checks_the_top_corners_of_rgba_pngs(self):
        clear = b"\x00" + bytes([0, 0, 0, 0]) + bytes([9, 9, 9, 255]) + bytes([0, 0, 0, 0])
        solid = b"\x00" + bytes([200, 10, 10, 255]) * 3
        see_through = png_bytes(3, 6, [clear, solid])
        self.assertIs(qs.top_corners_clear(see_through), True)
        self.assertTrue(qs.has_alpha(see_through))
        self.assertIs(qs.top_corners_clear(png_bytes(3, 6, [solid, solid])), False)
        self.assertFalse(qs.has_alpha(png_bytes(3, 6, [solid, solid])))
        # Grey+alpha: opaque left corner, clear right corner
        self.assertIs(qs.top_corners_clear(png_bytes(2, 4, [b"\x00" + bytes([5, 255, 5, 0])])), True)
        self.assertIs(qs.top_corners_clear(png_bytes(2, 4, [b"\x00" + bytes([5, 255, 5, 255])])), False)
        # 16-bit and interlaced pictures keep the header answer
        self.assertIsNone(qs.top_corners_clear(png_bytes(3, 6, [solid], depth=16)))
        self.assertIsNone(qs.top_corners_clear(png_bytes(3, 6, [solid], interlace=1)))
        self.assertTrue(qs.has_alpha(png_bytes(3, 6, [solid], depth=16)))

    def test_top_corners_clear_skips_pictures_claiming_a_huge_width(self):
        from unittest import mock
        huge = png_bytes(qs.PNG_CHECK_MAX_WIDTH + 1, 6, [b"\x00" + bytes(8)])
        with mock.patch.object(qs.zlib, "decompressobj", side_effect=AssertionError("inflated")):
            self.assertIsNone(qs.top_corners_clear(huge))

    def test_top_corners_clear_undoes_row_filters(self):
        pixels = [(200, 10, 10, 255), (40, 50, 60, 255), (1, 2, 3, 0)]
        flat = bytes(v for p in pixels for v in p)
        sub = bytes((flat[x] - (flat[x - 4] if x >= 4 else 0)) & 0xFF for x in range(len(flat)))
        avg = bytes((flat[x] - (flat[x - 4] // 2 if x >= 4 else 0)) & 0xFF for x in range(len(flat)))
        solid = bytes([200, 10, 10, 255]) * 3
        solid_sub = bytes((solid[x] - (solid[x - 4] if x >= 4 else 0)) & 0xFF for x in range(len(solid)))
        for f, line in ((1, sub), (3, avg), (4, sub), (2, flat)):
            self.assertIs(qs.top_corners_clear(png_bytes(3, 6, [bytes([f]) + line])), True, f)
        for f in (1, 4):
            self.assertIs(qs.top_corners_clear(png_bytes(3, 6, [bytes([f]) + solid_sub])), False, f)
        self.assertIsNone(qs.top_corners_clear(png_bytes(3, 6, [b"\x07" + flat])))

    def test_silhouette_candidates_put_transparent_pictures_first(self):
        self._serve(b=make_png(800, 500, alpha=True))
        out = self.app.find_images({"type": "figure", "a": "Pikachu"})
        self.assertEqual(out["images"][0], "https://img.example/b.jpg")
        self.assertEqual(out["alpha"][0], True)
        self.assertEqual(out["alpha"][1:], [False, False])

    def test_surprise_silhouettes_use_only_transparent_pictures(self):
        data = lambda: {"categories": [{"type": "figure", "qs": [{"a": "Pikachu"}]}]}
        self._serve(b=make_png(800, 500, alpha=True))
        got = data()
        self.app.fill_pictures(got)
        self.assertEqual(got["categories"][0]["qs"][0]["img"], {"url": "https://img.example/b.jpg"})
        self._serve()
        got = data()
        self.app.fill_pictures(got)
        self.assertNotIn("img", got["categories"][0]["qs"][0])

    def test_a_figure_category_in_surprise_does_not_ask_for_covers(self):
        self._serve(b=make_png(800, 500, alpha=True))
        prompts = []
        orig = qs.run_ai
        qs.run_ai = lambda prompt, *a, **k: prompts.append(prompt) or orig(prompt, *a, **k)
        self.addCleanup(setattr, qs, "run_ai", orig)
        self.app.fill_pictures({"categories": [{"type": "figure", "qs": [{"a": "Pikachu"}]}]})
        self.assertFalse([p for p in prompts if p.startswith("TASK: covers")])

    def test_upload_stores_a_picture_and_save_media_uses_it(self):
        import base64
        self._serve()
        out = self.app.upload_image({"data": base64.b64encode(STILL_JPEG).decode(), "name": "frame.jpg"})
        self.assertRegex(out["url"], r"^upload:[0-9a-f]{16}$")
        uploads = self.dir / "my-data" / "sets" / "uploads"
        path = qs.cached_image(out["url"], uploads)
        self.assertEqual((path.parent, path.suffix, path.read_bytes()), (uploads, ".jpg", STILL_JPEG))
        # Uploads are kept with the sets, not in the picture cache
        self.assertEqual(list(qs.IMAGE_CACHE.glob("*")), [])
        with self.assertRaises(qs.ApiError):
            qs.cached_image(out["url"])
        # The same picture again gives the same link
        self.assertEqual(self.app.upload_image({"data": base64.b64encode(STILL_JPEG).decode()})["url"], out["url"])
        data = still_set()
        data["categories"][1]["qs"][0]["img"] = {"url": out["url"], "checked": True}
        sid = self.app.save_set(data)["id"]
        img = self.app.store.get_set(sid)["categories"][1]["qs"][0]["img"]
        self.assertEqual((img["url"], img["file"]), (out["url"], "200.jpg"))
        self.assertTrue((self.dir / "my-data" / "sets" / sid / "movie-stills" / "200.jpg").read_bytes().startswith(b"\xff\xd8"))
        # A picture kept in the browser is saved too, and kept as an upload
        data = self.app.store.get_set(sid)
        data["categories"][1]["qs"][1]["img"] = {"url": "data:image/png;base64," + base64.b64encode(BIG_PNG).decode(), "checked": True}
        self.app.save_set(data, sid)
        img = self.app.store.get_set(sid)["categories"][1]["qs"][1]["img"]
        self.assertRegex(img["url"], r"^upload:[0-9a-f]{16}$")
        self.assertEqual(img["file"], "400.jpg")
        self.assertEqual(qs.cached_image(img["url"], uploads).read_bytes(), BIG_PNG)

    def test_an_upload_outlasts_the_picture_cache_and_is_not_a_set(self):
        import base64
        self._serve()
        url = self.app.upload_image({"data": base64.b64encode(STILL_JPEG).decode()})["url"]
        self.app.save_set({**draft_body("Later"), "draft": True})
        for f in qs.IMAGE_CACHE.glob("*"):
            f.unlink()
        with mock.patch.object(qs, "IMAGE_CACHE_MAX", 0), mock.patch.object(qs, "IMAGE_CACHE_KEEP", 0):
            qs.trim_image_cache()
        self.assertEqual(self.app.store.ids(), ["later"])
        self.assertNotIn("uploads", [s["id"] for s in self.app.store.list_sets()])
        self.assertIn("uploads", qs.RESERVED)
        # The draft is finished later and its picture is still there
        data = still_set("Later")
        data["categories"][1]["qs"][0]["img"] = {"url": url, "checked": True}
        sid = self.app.save_set(data, "later")["id"]
        self.assertEqual(self.app.store.get_set(sid)["categories"][1]["qs"][0]["img"]["file"], "200.jpg")
        # A set named Uploads gets another id
        self.assertNotEqual(self.app.save_set(sample_set("Uploads"))["id"], "uploads")

    def test_upload_rejects_non_images_and_big_files(self):
        import base64
        self._serve()
        b64 = lambda raw: base64.b64encode(raw).decode()
        for body in ({"data": b64(b"hello, not a picture")}, {"data": "%%%not base64"}, {"data": 7}, {}):
            with self.assertRaises(qs.ApiError) as ctx:
                self.app.upload_image(body)
            self.assertEqual(ctx.exception.status, 400, body)
        # Wider than IMAGE_MAX_SIDE
        with self.assertRaises(qs.ApiError) as ctx:
            self.app.upload_image({"data": b64(make_png(qs.IMAGE_MAX_SIDE + 1, 2))})
        self.assertIn("too big", str(ctx.exception))
        with mock.patch.object(qs, "IMAGE_MAX_BYTES", len(STILL_JPEG) - 1):
            with self.assertRaises(qs.ApiError) as ctx:
                self.app.upload_image({"data": b64(STILL_JPEG)})
        self.assertIn("too big", str(ctx.exception))
        self.assertEqual(list(qs.IMAGE_CACHE.glob("*")), [])
        self.assertFalse((self.dir / "my-data" / "sets" / "uploads").exists())
        # Unknown and malformed upload links
        for url in ("upload:0123456789abcdef", "upload:../../x", "data:text/html;base64,aGk="):
            with self.assertRaises(qs.ApiError):
                qs.cached_image(url, self.dir / "my-data" / "sets" / "uploads")
        self.assertIsNone(qs.clean_img({"url": "upload:../../x"}))
        self.assertEqual(qs.clean_img({"url": "upload:0123456789abcdef"}), {"url": "upload:0123456789abcdef"})

    def test_a_dead_zoom_link_drops_the_old_file(self):
        data = sample_set("Zooms")
        data["categories"][1] = {"name": "Zoomed", "type": "zoom",
                                 "qs": [{"a": f"Thing {i}", "img": {"url": f"https://img.example/z{i}.jpg", "checked": True,
                                                                    "crop": {"x": 0.1, "y": 0.1, "w": 0.5, "h": 0.4}}} for i in range(5)]}
        sid = self.app.save_set(data)["id"]
        cat = self.app.store.get_set(sid)["categories"][1]
        path = self.dir / "my-data" / "sets" / sid / cat["media"] / "200.jpg"
        self.assertTrue(path.is_file())
        data = self.app.store.get_set(sid)
        data["categories"][1]["qs"][0]["img"] = {"url": "https://img.example/dead.jpg", "was": "200.jpg", "checked": True,
                                                 "crop": {"x": 0.1, "y": 0.1, "w": 0.5, "h": 0.4}}
        out = self.app.save_set(data, sid)
        self.assertIn("No image could be saved for Thing 0", out["note"])
        img = self.app.store.get_set(sid)["categories"][1]["qs"][0]["img"]
        self.assertNotIn("file", img)
        self.assertNotIn("was", img)
        self.assertEqual(img["crop"], {"x": 0.1, "y": 0.1, "w": 0.5, "h": 0.4})
        self.assertFalse(path.exists())

    def test_zoom_search_asks_for_a_large_photo_with_the_hint(self):
        prompts = self.stub_claude()
        self.app.find_images({"type": "zoom", "a": "Eiffel Tower", "h": "Paris landmark"})
        self.assertIn('a large, sharp photo of "Eiffel Tower" (Paris landmark)', prompts[0])
        self.assertIn("with the subject filling most of the picture", prompts[0])

    def test_unchecked_pictures_are_named_in_the_note(self):
        data = still_set()
        del data["categories"][1]["qs"][3]["img"]["checked"]
        out = self.app.save_set(data)
        self.assertIn("Images not checked yet: Film 3", out["note"])

    def test_not_a_picture_is_refused(self):
        with self.assertRaises(qs.ApiError):
            qs.cached_image("https://example.com/page.html")

    def test_removing_a_still_category_removes_its_pictures(self):
        sid = self.app.save_set(still_set())["id"]
        folder = self.dir / "my-data" / "sets" / sid / "movie-stills"
        self.assertTrue(folder.is_dir())
        data = self.app.store.get_set(sid)
        data["categories"][1] = {"name": "Plain", "qs": [{"q": f"P{i}?", "a": "a"} for i in range(5)]}
        self.app.save_set(data, sid)
        self.assertFalse(folder.exists())

    def test_a_moved_question_keeps_its_picture(self):
        sid = self.app.save_set(still_set())["id"]
        folder = self.dir / "my-data" / "sets" / sid / "movie-stills"
        first = (folder / "200.jpg").read_bytes()
        data = self.app.store.get_set(sid)
        qs_ = data["categories"][1]["qs"]
        qs_[0], qs_[1] = qs_[1], qs_[0]
        # The new link would fail, so only the kept file can fill 400
        qs_[1]["img"]["url"] = "https://image.tmdb.org/t/p/original/dead.jpg"
        out = self.app.save_set(data, sid)
        self.assertNotIn("note", out)
        saved = self.app.store.get_set(sid)["categories"][1]["qs"]
        self.assertEqual([(q["a"], q["img"]["file"]) for q in saved[:2]], [("Film 1", "200.jpg"), ("Film 0", "400.jpg")])
        self.assertEqual((folder / "400.jpg").read_bytes(), first)

    def test_a_stale_file_name_is_not_reused_for_another_question(self):
        sid = self.app.save_set(still_set())["id"]
        data = self.app.store.get_set(sid)
        data["categories"][1]["qs"][0] = {"a": "Other film", "img": {"url": "https://image.tmdb.org/t/p/original/dead.jpg", "file": "200.jpg", "checked": True}}
        out = self.app.save_set(data, sid)
        self.assertIn("No image could be saved for Other film", out["note"])
        q = self.app.store.get_set(sid)["categories"][1]["qs"][0]
        self.assertNotIn("file", q["img"])
        self.assertNotIn("was", q["img"])
        self.assertFalse((self.dir / "my-data" / "sets" / sid / "movie-stills" / "200.jpg").exists())

    def test_a_song_and_a_still_category_with_one_name_get_their_own_folders(self):
        data = still_set("Same")
        data["categories"][0]["name"] = data["categories"][1]["name"] = "Films"
        sid = self.app.save_set(data)["id"]
        cats = self.app.store.get_set(sid)["categories"]
        self.assertEqual((cats[0]["clips"], cats[1]["media"]), ("films", "films-2"))
        folder = self.dir / "my-data" / "sets" / sid
        self.assertTrue((folder / "films" / "200.wav").exists() and (folder / "films-2" / "200.jpg").exists())
        # Saving again keeps both
        self.app.save_set(self.app.store.get_set(sid), sid)
        self.assertTrue((folder / "films" / "200.wav").exists() and (folder / "films-2" / "200.jpg").exists())

    def test_a_picture_without_a_link_is_named_only_as_not_checked(self):
        data = still_set()
        del data["categories"][1]["qs"][2]["img"]
        out = self.app.save_set(data)
        self.assertNotIn("No image could be saved", out["note"])
        self.assertIn("Images not checked yet: Film 2", out["note"])

    def test_the_key_file_is_not_served(self):
        (self.dir / "tmdb-key.txt").write_text("secret-key\n")
        for path in ("/tmdb-key.txt", "/TMDB-Key.txt", "/./tmdb-key.txt?x=1", "/%74mdb-key.txt"):
            handler = qs.Handler.__new__(qs.Handler)
            handler.directory, handler.path, errors = str(self.dir), path, []
            handler.send_error = lambda code, *a, **k: errors.append(code)
            self.assertIsNone(handler.send_head(), path)
            self.assertEqual(errors, [404], path)

    def test_still_answers_keep_the_whole_title(self):
        for a in ("Mission: Impossible – Fallout", "(500) Days of Summer", "Star Wars - The Empire Strikes Back"):
            self.assertEqual(qs.answer_only({"a": a, "h": "2018"}, "still"), {"a": a, "h": "2018"})
        out = qs.answer_only({"a": "Alien (also accept Aliens)", "h": "1979"}, "still")
        self.assertEqual((out["a"], out["h"]), ("Alien", "1979"))

    def test_a_wrong_year_still_finds_the_film(self):
        TMDB["search"] = lambda url: b'{"results": []}' if "year=" in url else b'{"results": [{"id": 7}]}'
        self.app.set_tmdb_key("eyJ.test")
        out = self.app.find_images({"type": "still", "a": "Jaws", "h": "Film, 1976", "source": "tmdb"})
        self.assertEqual(out["source"], "tmdb")
        searches = [url for url, _ in TMDB["calls"] if "search/movie" in url]
        self.assertIn("year=1976", searches[0])
        self.assertNotIn("year=", searches[1])

    def test_stills_default_to_moviestillsdb(self):
        out = self.app.find_images({"type": "still", "a": "Jaws", "h": "1975"})
        self.assertEqual(out["source"], "msdb")
        self.assertEqual(out["images"][0], "https://www.moviestillsdb.com/i/500x/f0/jaws-lg.jpg")
        self.assertNotIn("https://www.moviestillsdb.com/i/500x/f1/jaws-lg.jpg", out["images"])
        self.assertNotIn("https://www.moviestillsdb.com/i/500x/f2/jaws-lg.jpg", out["images"])
        self.assertTrue(all(h.get("User-Agent", "").startswith("Mozilla/5.0") for _, h in MSDB["calls"]))
        self.assertEqual(TMDB["calls"], [])

    def test_moviestillsdb_picks_the_film_by_year_then_exact_name(self):
        self.app.find_images({"type": "still", "a": "Jaws", "h": "1978"})
        self.assertIn("https://www.moviestillsdb.com/movies/jaws-2-i77766?page=1", [u for u, _ in MSDB["calls"]])
        MSDB["calls"].clear()
        self.app.find_images({"type": "still", "a": "jaws"})
        urls = [u for u, _ in MSDB["calls"]]
        self.assertIn("https://www.moviestillsdb.com/movies/jaws-i73195?page=1", urls)
        self.assertNotIn("https://www.moviestillsdb.com/movies/jaws-2-i77766?page=1", urls)

    def test_moviestillsdb_refusing_gives_a_clear_error(self):
        MSDB["search"] = qs.ApiError(403, "refused")
        with self.assertRaises(qs.ApiError) as e:
            self.app.find_images({"type": "still", "a": "Jaws"})
        self.assertIn("MovieStillsDB didn't answer", str(e.exception))
        MSDB["search"] = OSError("offline")
        with self.assertRaises(qs.ApiError) as e:
            self.app.find_images({"type": "still", "a": "Jaws"})
        self.assertIn("MovieStillsDB didn't answer", str(e.exception))

    def test_moviestillsdb_without_the_film_says_so(self):
        MSDB["search"] = b"[]"
        with self.assertRaises(qs.ApiError) as e:
            self.app.find_images({"type": "still", "a": "Jaws"})
        self.assertIn("MovieStillsDB has no frames for this film.", str(e.exception))

    def test_moviestillsdb_without_usable_stills_says_so(self):
        saved = json.loads(json.dumps(MSDB_ITEMS))
        self.addCleanup(lambda: MSDB_ITEMS.__setitem__(slice(None), saved))
        for item in MSDB_ITEMS:
            item["category"] = {"name": "Poster"}
        MSDB["pages"][2] = [{"preview": {"path": "https://www.moviestillsdb.com/i/500x/w/jaws-lg.jpg"}, "category": {"name": "Wallpaper"}}]
        with self.assertRaises(qs.ApiError) as e:
            self.app.find_images({"type": "still", "a": "Jaws", "h": "1975"})
        self.assertIn("MovieStillsDB has no frames for this film.", str(e.exception))
        MSDB_ITEMS[:] = []
        with self.assertRaises(qs.ApiError) as e:
            self.app.find_images({"type": "still", "a": "Jaws", "h": "1975"})
        self.assertIn("MovieStillsDB has no frames for this film.", str(e.exception))

    def test_more_from_moviestillsdb_reads_the_next_page(self):
        first = self.app.find_images({"type": "still", "a": "Jaws", "h": "1975"})["images"]
        usable = [f"https://www.moviestillsdb.com/i/500x/f{i}/jaws-lg.jpg" for i in (0, 3, 4, 5, 6, 7)]
        self.assertEqual(first, usable)
        MSDB["calls"].clear()
        out = self.app.find_images({"type": "still", "a": "Jaws", "h": "1975", "skip": usable})
        self.assertIn("https://www.moviestillsdb.com/movies/jaws-i73195?page=2", [u for u, _ in MSDB["calls"]])
        self.assertEqual(out["images"], [f"https://www.moviestillsdb.com/i/500x/g{i}/jaws-lg.jpg" for i in range(4)])

    def test_more_from_moviestillsdb_walks_past_a_page_of_lobby_cards(self):
        usable = [f"https://www.moviestillsdb.com/i/500x/f{i}/jaws-lg.jpg" for i in (0, 3, 4, 5, 6, 7)]
        MSDB["pages"][2] = [{"preview": {"path": f"https://www.moviestillsdb.com/i/500x/l{i}/jaws-lg.jpg"},
                             "category": {"name": "Lobby card"}} for i in range(5)]
        MSDB["pages"][3] = [{"preview": {"path": f"https://www.moviestillsdb.com/i/500x/h{i}/jaws-lg.jpg"},
                             "category": {"name": "Movie still"}} for i in range(3)]
        out = self.app.find_images({"type": "still", "a": "Jaws", "h": "1975", "skip": usable})
        self.assertEqual(out["images"], [f"https://www.moviestillsdb.com/i/500x/h{i}/jaws-lg.jpg" for i in range(3)])
        pages = [u for u, _ in MSDB["calls"] if "?page=" in u]
        self.assertEqual([u.rsplit("=", 1)[1] for u in pages], ["1", "2", "3"])

    def test_more_from_moviestillsdb_reads_at_most_4_pages(self):
        usable = [f"https://www.moviestillsdb.com/i/500x/f{i}/jaws-lg.jpg" for i in (0, 3, 4, 5, 6, 7)]
        for page in range(2, 8):
            MSDB["pages"][page] = [{"preview": {"path": f"https://www.moviestillsdb.com/i/500x/p{page}/jaws-lg.jpg"},
                                    "category": {"name": "Poster"}}]
        with self.assertRaises(qs.ApiError):
            self.app.find_images({"type": "still", "a": "Jaws", "h": "1975", "skip": usable})
        self.assertEqual(len([u for u, _ in MSDB["calls"] if "?page=" in u]), 4)

    def test_moviestillsdb_refusing_the_downloads_says_so(self):
        real = qs.cached_image
        self.addCleanup(setattr, qs, "cached_image", real)

        def refuse(url):
            raise qs.ApiError(403, "refused")
        qs.cached_image = refuse
        with self.assertRaises(qs.ApiError) as e:
            self.app.find_images({"type": "still", "a": "Jaws", "h": "1975"})
        self.assertIn("MovieStillsDB didn't answer", str(e.exception))

    def test_moviestillsdb_with_a_bad_film_link_says_it_didnt_answer(self):
        import http.client
        for err in (ValueError("bad"), http.client.InvalidURL("bad")):
            MSDB["page_error"] = err
            with self.assertRaises(qs.ApiError) as e:
                self.app.find_images({"type": "still", "a": "Jaws", "h": "1975"})
            self.assertEqual(e.exception.status, 502)
            self.assertIn("MovieStillsDB didn't answer", str(e.exception))

    def test_each_source_only_searches_itself(self):
        self.app.set_tmdb_key("eyJ.test")
        TMDB["images"] = json.dumps({"backdrops": [{"file_path": "/big.jpg", "width": 3840}]}).encode()
        prompts = self.stub_claude()
        out = self.app.find_images({"type": "still", "a": "Jaws", "source": "tmdb"})
        self.assertEqual(out["images"], ["https://image.tmdb.org/t/p/w1280/big.jpg"])
        self.assertEqual((prompts, MSDB["calls"]), ([], []))
        TMDB["calls"].clear()
        out = self.app.find_images({"type": "still", "a": "Jaws", "source": "web"})
        self.assertTrue(all(u.startswith("https://img.example/") for u in out["images"]))
        self.assertEqual((TMDB["calls"], MSDB["calls"]), ([], []))

    def test_tmdb_without_a_key_asks_for_one(self):
        with self.assertRaises(qs.ApiError) as e:
            self.app.find_images({"type": "still", "a": "Jaws", "source": "tmdb"})
        self.assertEqual(e.exception.status, 400)
        self.assertIn("TMDB key", str(e.exception))

    def test_msdb_items_ignores_a_page_without_items(self):
        self.assertEqual(qs.msdb_items("<html></html>"), [])
        self.assertEqual(qs.msdb_items('<div :initial-items="[broken"></div>'), [])

    def test_other_picture_types_ignore_the_source(self):
        out = self.app.find_images({"type": "logo", "a": "Shell", "source": "tmdb"})
        self.assertTrue(out["images"])

    def test_picture_questions_need_no_question_text(self):
        data = still_set()
        self.assertEqual(qs.validate_set(data), [])
        data["categories"][1]["qs"][0]["q"] = "Which film is this?"
        cat = qs.clean_set(data)["categories"][1]
        self.assertEqual(cat["qs"][0]["q"], "Which film is this?")
        self.assertNotIn("q", cat["qs"][1])

    def test_clean_img_keeps_only_known_fields(self):
        box = {"x": 0.1, "y": 0.2, "w": 0.5, "h": 0.5}
        out = qs.clean_img({"url": "https://a.example/x.jpg", "file": "200.jpg", "was": "../x.jpg", "checked": "yes",
                            "crop": box, "cover": [box] * 10, "extra": 1})
        self.assertEqual(out, {"url": "https://a.example/x.jpg", "file": "200.jpg", "crop": box, "cover": [box] * 8})
        self.assertIsNone(qs.clean_img({"url": "file:///etc/passwd", "crop": {"x": 2, "y": 0, "w": 1, "h": 1}}))
        self.assertEqual(qs.clean_img({"was": "400.png", "checked": True}), {"was": "400.png", "checked": True})

    def test_only_extracted_questions_wait_for_review(self):
        q = {"id": "s-abc123", "type": "", "q": "Q?", "a": "A", "review": True, "extracted": True}
        self.assertTrue(qs.clean_saved(q, True)["review"])
        self.assertNotIn("extracted", qs.clean_saved(q, True))
        self.assertNotIn("review", qs.clean_saved(q, False))

    def test_clean_img_keeps_a_logo_answer_picture(self):
        out = qs.clean_img({"url": "https://a.example/x.png", "reveal": {"url": "upload:0123456789abcdef", "x": 1}})
        self.assertEqual(out["reveal"], {"url": "upload:0123456789abcdef"})
        self.assertNotIn("reveal", qs.clean_img({"url": "https://a.example/x.png", "reveal": {"url": "file:///etc/passwd"}}))
        self.assertIsNone(qs.clean_img({"reveal": {"url": "https://a.example/y.png"}}))

    def test_an_extracted_question_keeps_its_source(self):
        out = qs.clean_saved({"id": "s-abc125", "type": "", "q": "Q?", "a": "A", "source": "  YouTube:\n Quiz night ", "sourceUrl": "https://www.youtube.com/watch?v=x"})
        self.assertEqual((out["source"], out["sourceUrl"]), ("YouTube: Quiz night", "https://www.youtube.com/watch?v=x"))
        bad = qs.clean_saved({"id": "s-abc126", "type": "", "q": "Q?", "a": "A", "source": 5, "sourceUrl": "javascript:alert(1)"})
        self.assertNotIn("source", bad)
        self.assertNotIn("sourceUrl", bad)

    def test_clean_img_keeps_a_silhouettes_own_photo_and_pixels(self):
        out = qs.clean_img({"url": "https://a.example/x.png", "seen": {"url": "upload:0123456789abcdef"}, "style": "pixel", "pixel": 300})
        self.assertEqual((out["seen"], out["style"], out["pixel"]), ({"url": "upload:0123456789abcdef"}, "pixel", 60))
        self.assertNotIn("style", qs.clean_img({"url": "https://a.example/x.png", "style": "blur"}))
        self.assertEqual(qs.clean_img({"url": "https://a.example/x.png", "style": "pixel", "pixel": True})["pixel"], 24)

    def test_clean_img_keeps_a_drawn_cover_shape(self):
        shape = {"x": 0.1, "y": 0.2, "w": 0.4, "h": 0.3, "pts": [[0, 0], [1, 0.2], [0.5, 1]]}
        bad = [{"x": 0.1, "y": 0.1, "w": 0.2, "h": 0.2, "pts": pts} for pts in ([[0, 0], [1, 1]], [[0, 0], [2, 0], [1, 1]], [[0, 0], [1, True], [1, 1]], "abc")]
        out = qs.clean_img({"url": "https://a.example/x.png", "cover": [shape, *bad]})
        self.assertEqual(out["cover"][0], shape)
        self.assertEqual(out["cover"][1:], [{"x": 0.1, "y": 0.1, "w": 0.2, "h": 0.2}] * 4)

    def test_sets_with_pictures_are_marked(self):
        self.app.save_set(still_set("Stills"))
        self.app.save_set(sample_set("Plain"))
        marks = {s["name"]: s.get("pictures", False) for s in self.app.store.list_sets()}
        self.assertEqual(marks, {"Stills": True, "Plain": False})

    def stub_claude(self):
        prompts = []
        orig = qs.run_ai
        qs.run_ai = lambda prompt, *a, **k: prompts.append(prompt) or '{"images": ["https://img.example/a.jpg"]}'
        self.addCleanup(setattr, qs, "run_ai", orig)
        return prompts

    def test_a_logo_category_saves_png_files_and_keeps_covers(self):
        sid = self.app.save_set(logo_set())["id"]
        cat = self.app.store.get_set(sid)["categories"][1]
        self.assertEqual([q["img"]["file"] for q in cat["qs"]], ["200.png", "400.png", "600.png", "800.png", "1000.png"])
        self.assertTrue((self.dir / "my-data" / "sets" / sid / cat["media"] / "200.png").read_bytes().startswith(b"\x89PNG"))
        self.assertEqual(cat["qs"][0]["img"]["cover"], [{"x": 0.1, "y": 0.6, "w": 0.8, "h": 0.3}])

    def test_claude_places_a_zoom_crop(self):
        out = self.app.auto_picture({"type": "zoom", "url": "https://img.example/a.jpg", "a": "Eiffel Tower"})
        self.assertEqual(out, {"crop": {"x": 0.2, "y": 0.3, "w": 0.15, "h": 0.4}})

    def test_a_bad_crop_answer_is_clamped_or_replaced(self):
        orig = qs.run_ai
        self.addCleanup(setattr, qs, "run_ai", orig)
        req = {"type": "zoom", "url": "https://img.example/a.jpg"}
        qs.run_ai = lambda *a, **k: '{"crop": {"x": 0.9, "y": 0.9, "w": 1, "h": 0.01}}'
        crop = self.app.auto_picture(req)["crop"]
        self.assertEqual((crop["w"], crop["h"], crop["y"]), (0.8, 0.05, 0.9))
        self.assertAlmostEqual(crop["x"], 0.2)
        qs.run_ai = lambda *a, **k: "nonsense"
        self.assertEqual(self.app.auto_picture(req), {"crop": qs.FALLBACK_CROP, "fallback": True})

        def fail(*a, **k):
            raise qs.ApiError(502, "no")
        qs.run_ai = fail
        self.assertEqual(self.app.auto_picture(req), {"crop": qs.FALLBACK_CROP, "fallback": True})
        self.assertEqual(self.app.auto_picture({"type": "logo", "url": req["url"]}), {"cover": [], "fallback": True})
        self.assertIsNone(self.app.place_picture("logo", req["url"], "Shell"))

    def test_a_logo_with_no_lettering_is_not_a_fallback(self):
        orig = qs.run_ai
        self.addCleanup(setattr, qs, "run_ai", orig)
        qs.run_ai = lambda *a, **k: '{"cover": []}'
        self.assertEqual(self.app.auto_picture({"type": "logo", "url": "https://img.example/a.jpg"}), {"cover": []})

    def test_claude_places_logo_covers(self):
        out = self.app.auto_picture({"type": "logo", "url": "https://img.example/a.jpg"})
        self.assertEqual(out, {"cover": [{"x": 0.1, "y": 0.7, "w": 0.8, "h": 0.2}]})

    def test_the_crop_prompt_points_claude_at_the_cached_file(self):
        calls = []
        orig = qs.run_ai
        self.addCleanup(setattr, qs, "run_ai", orig)
        qs.run_ai = lambda prompt, **k: calls.append((prompt, k)) or '{"crop": {"x": 0.1, "y": 0.1, "w": 0.2, "h": 0.2}}'
        self.app.auto_picture({"type": "zoom", "url": "https://img.example/a.jpg", "a": "Eiffel Tower"})
        prompt, kw = calls[0]
        path = qs.cached_image("https://img.example/a.jpg")
        self.assertTrue(prompt.startswith("TASK: crop"))
        self.assertIn(str(path), prompt)
        self.assertIn("Eiffel Tower", prompt)
        self.assertEqual(kw["need"], ("read",))
        self.assertEqual(kw["dirs"], (qs.IMAGE_CACHE,))
        self.assertEqual(kw["images"], (path,))
        self.assertEqual((kw["tier"], kw["effort"]), ("mid", "low"))

    def test_auto_picture_rejects_other_types(self):
        with self.assertRaises(qs.ApiError) as e:
            self.app.auto_picture({"type": "still", "url": "https://img.example/a.jpg"})
        self.assertEqual(e.exception.status, 400)

    def test_a_logo_answer_keeps_valid_boxes_up_to_8(self):
        orig = qs.run_ai
        self.addCleanup(setattr, qs, "run_ai", orig)
        boxes = [{"x": 0.1, "y": 0.1, "w": 0.1, "h": 0.1}] * 10 + [{"x": 2, "y": 0, "w": 1, "h": 1}]
        qs.run_ai = lambda *a, **k: json.dumps({"cover": boxes})
        out = self.app.auto_picture({"type": "logo", "url": "https://img.example/a.jpg"})
        self.assertEqual(len(out["cover"]), 8)

    def test_logo_search_sends_the_hint_and_allows_text(self):
        prompts = self.stub_claude()
        self.app.find_images({"type": "logo", "a": "Shell", "h": "Oil company,\n Dutch-British"})
        self.assertIn('the official logo of the brand "Shell" (Oil company, Dutch-British)', prompts[0])
        self.assertIn("a clear photo or product shot showing it (text in the image is fine)", prompts[0])

    def test_still_search_still_sends_only_the_year(self):
        prompts = self.stub_claude()
        self.app.find_images({"type": "still", "a": "Jaws", "h": "1975, Spielberg", "source": "web"})
        self.assertIn('"Jaws" (1975)', prompts[0])
        self.assertNotIn("Spielberg", prompts[0])

    def test_link_checks_keep_the_candidates_order(self):
        out = self.app.find_images({"type": "figure", "a": "Shell"})
        self.assertEqual(out["images"], ["https://img.example/a.jpg", "https://img.example/b.jpg", "https://img.example/c.jpg"])

    def test_link_checks_stop_once_six_have_passed(self):
        self.app.set_tmdb_key("eyJ.test")
        TMDB["images"] = json.dumps({"backdrops": [
            {"file_path": f"/many{i}.jpg", "width": 4000 - i} for i in range(12)]}).encode()
        seen = []
        orig = qs.fetch
        qs.fetch = lambda url, *a, **k: (seen.append(url) if url.startswith("https://image.tmdb.org/") else None) or orig(url, *a, **k)
        self.addCleanup(setattr, qs, "fetch", orig)
        out = self.app.find_images({"type": "still", "a": "Jaws", "source": "tmdb"})
        self.assertEqual(out["images"], [f"https://image.tmdb.org/t/p/w1280/many{i}.jpg" for i in range(6)])
        self.assertLess(len(seen), 12)

    def test_the_picture_cache_drops_its_oldest_files_over_the_cap(self):
        cache = self.dir / "cache"
        cache.mkdir()
        old = (qs.IMAGE_CACHE, qs.IMAGE_CACHE_MAX, qs.IMAGE_CACHE_KEEP)
        self.addCleanup(lambda: (setattr(qs, "IMAGE_CACHE", old[0]), setattr(qs, "IMAGE_CACHE_MAX", old[1]),
                                 setattr(qs, "IMAGE_CACHE_KEEP", old[2])))
        qs.IMAGE_CACHE, qs.IMAGE_CACHE_MAX, qs.IMAGE_CACHE_KEEP = cache, 30 * 1024, 20 * 1024
        for n, name in enumerate("abcd"):
            f = cache / f"{name}.jpg"
            f.write_bytes(b"x" * 10 * 1024)
            os.utime(f, (1000 + n, 1000 + n))
        qs.trim_image_cache()
        self.assertEqual(sorted(p.name for p in cache.iterdir()), ["c.jpg", "d.jpg"])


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

    def test_category_ideas_still_drop_music_without_instructions(self):
        self.app._ask = lambda task, body, shape, quality=None, **k: {"categories": [{"name": f"Idea {i}", "example": {}} for i in range(8)] + [{"name": "Hits", "type": "music", "example": {}}]}
        out = self.app.ai_categories({"group": "friends"})["categories"]
        self.assertNotIn("Hits", [c["name"] for c in out])

    def test_map_ideas_that_suit_a_photo_come_with_images(self):
        shapes = []
        self.app._ask = lambda task, body, shape, quality=None, **k: shapes.append(shape) or {"options": [
            {"a": "Eiffel Tower", "pin": {"lat": 48.86, "lon": 2.29}, "photo": True, "points": 200},
            {"a": "Battle of Hastings", "pin": {"lat": 50.91, "lon": 0.49}, "points": 200}]}
        asked = []
        self.app.find_images = lambda req: asked.append(req) or {"images": ["https://a.example/1.jpg", "https://a.example/2.jpg"]}
        out = self.app.ai_suggestions({"category": {"name": "Landmarks", "type": "map"}, "count": 2, "points": 200})["options"]
        tower, battle = out
        self.assertEqual(tower["img"], {"url": "https://a.example/1.jpg"})
        self.assertEqual(tower["imgs"], ["https://a.example/1.jpg", "https://a.example/2.jpg"])
        self.assertNotIn("img", battle)
        self.assertNotIn("photo", tower)
        self.assertEqual(asked, [{"type": "photo", "a": "Eiffel Tower"}])
        self.assertIn('"photo"', shapes[0])

    def test_still_suggestions_are_titles_with_the_year(self):
        prompts = []
        self.app._ask = lambda task, body, shape, quality=None, **k: prompts.append(body) or {"options": [{"a": "Jaws", "h": "1975", "points": 200}]}
        out = self.app.ai_suggestions({"category": {"name": "Films", "type": "still"}, "count": 1, "points": 200})["options"][0]
        self.assertEqual((out["a"], out.get("h")), ("Jaws (1975)", None))
        self.assertNotIn("q", out)
        self.assertIn("movie frame", prompts[0].lower())
        self.app._ask = lambda task, body, shape, quality=None, **k: {"options": [{"a": "Alien", "h": "1979"}]}
        alt = self.app.ai_alternatives({"category": {"name": "Films", "type": "still"}, "points": 400})["options"]
        self.assertEqual([(o["a"], o.get("h")) for o in alt], [("Alien (1979)", None)])

    def test_clip_and_picture_ideas_need_no_question(self):
        for kind in ("music", "theme", "logo", "zoom", "figure"):
            self.app._ask = lambda task, body, shape, quality=None, **k: {"options": [{"a": "Shell", "h": "Oil company", "points": 200}]}
            cat = {"name": "C", "type": kind}
            out = self.app.ai_suggestions({"category": cat, "count": 1, "points": 200})["options"]
            alt = self.app.ai_alternatives({"category": cat, "points": 400})["options"]
            for o in out + alt:
                self.assertEqual((o["a"], o.get("h")), ("Shell", None if kind == "logo" else "Oil company"), kind)
                self.assertNotIn("q", o, kind)

    def test_a_type_column_asks_for_five_ideas_of_that_type(self):
        asked = []
        def ask(task, body, shape, quality=None, **k):
            asked.append(body)
            return {"categories": [{"name": "Old One", "example": {}}, *({"name": f"Logo Idea {i}", "type": "music", "example": {"q": "Q?", "a": "A"}} for i in range(7))]}
        self.app._ask = ask
        answer = self.app.ai_categories({"group": "friends", "type": "logo", "exclude": ["old one"], "wish": "90s only"})
        self.assertEqual(answer["type"], "logo")
        out = answer["categories"]
        self.assertEqual([c["name"] for c in out], [f"Logo Idea {i}" for i in range(5)])
        self.assertTrue(all(c["type"] == "logo" for c in out))
        self.assertIn("5 new quiz categories", asked[0])
        self.assertIn("90s only", asked[0])
        plain = self.app.ai_categories({"group": "friends", "type": ""})["categories"]
        self.assertTrue(all("type" not in c for c in plain))
        with self.assertRaises(qs.ApiError):
            self.app.ai_categories({"group": "friends", "type": "theme"})

    def test_category_ideas_keep_at_most_two_of_a_kind_and_three_special(self):
        for kinds in (("theme",) * 3, ("still",) * 3 + ("theme",) * 2, ("logo",) * 3 + ("still", "theme"),
                      ("zoom",) * 3 + ("logo", "still"), ("figure",) * 3 + ("zoom", "logo")):
            special = [{"name": f"Special {i}", "type": t, "example": {}} for i, t in enumerate(kinds)]
            plain = [{"name": f"Idea {i}", "example": {}} for i in range(15)]
            self.app._ask = lambda task, body, shape, quality=None, **k: {"categories": special + plain}
            out = self.app.ai_categories({"group": "friends"})["categories"]
            out = [c for c in out if c["name"].startswith("Special")]
            counts = [sum(c.get("type") == ("music" if t == "theme" else t) for c in out) for t in set(kinds)]
            self.assertTrue(max(counts) == 2, kinds)
            self.assertEqual(len(out), min(3, len(kinds) - 1), kinds)

    def test_question_shape_offers_every_type(self):
        for kind in ("music", "still", "logo", "zoom", "figure", "choice"):
            self.assertIn(f'"{kind}"', qs.question_shape(6))
        self.assertNotIn('"theme"', qs.question_shape(6))

    def test_extract_json_from_fenced_text(self):
        self.assertEqual(qs.extract_json('Sure!\n```json\n{"a": 1}\n```'), {"a": 1})
        self.assertEqual(qs.extract_json('{"a": {"b": 2}}'), {"a": {"b": 2}})
        with self.assertRaises(ValueError):
            qs.extract_json("no json here")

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

    def test_category_instructions_give_only_types_the_page_offers(self):
        ideas = [{"name": f"Idea {i}", "example": {}} for i in range(8)] + [{"name": "Figures", "type": "weird", "example": {}}]
        self.app._ask = lambda task, body, shape, quality=None, **k: {"categories": ideas}
        out = self.app.ai_categories({"group": "friends", "wish": "brands"})["categories"]
        self.assertFalse([c for c in out if c.get("type") == "weird"])

    def test_normal_suggestions_without_a_question_are_dropped(self):
        self.app._ask = lambda task, body, shape, quality=None, **k: {"options": [{"a": "Paris", "points": 200}, {"q": "Capital of Italy?", "a": "Rome", "points": 200}]}
        out = self.app.ai_suggestions({"category": {"name": "Capitals"}, "count": 2, "points": 200})["options"]
        self.assertEqual([o["a"] for o in out], ["Rome"])
        alt = self.app.ai_alternatives({"category": {"name": "Capitals"}, "points": 200})["options"]
        self.assertEqual([o["a"] for o in alt], ["Rome"])

    def test_category_instructions_go_in_the_prompt(self):
        seen = []
        run = self.app._ask
        self.app._ask = lambda task, body, shape, quality=None, **k: seen.append(body) or run(task, body, shape, quality)
        self.app.ai_categories({"group": "friends", "wish": "only music, different decades"})
        self.assertIn("only music, different decades", seen[0])
        self.assertNotIn("Don't suggest song", seen[0])

    def test_song_titles_keep_their_brackets(self):
        self.assertEqual(qs.answer_only({"a": "(I Can't Get No) Satisfaction"}, "music")["a"], "(I Can't Get No) Satisfaction")
        out = qs.answer_only({"a": "Last Christmas (or Last Xmas)", "h": "Wham!"}, "music")
        self.assertEqual((out["a"], out["h"]), ("Last Christmas", "Wham!"))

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
        run = qs.run_ai
        qs.run_ai = lambda prompt, **kw: prompts.append((prompt, kw)) or run(prompt, **kw)
        try:
            out = self.app.ai_suggestions({"category": {"name": "Cat"}})["options"]
        finally:
            qs.run_ai = run
        self.assertEqual(len(prompts), 5)
        self.assertEqual(sorted(o["points"] for o in out), sorted([200, 400, 600, 800, 1000] * 10))
        self.assertTrue(all(kw["tier"] == "strong" and kw["effort"] == "low" for _, kw in prompts))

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

    def test_suggestions_for_one_difficulty(self):
        calls = []
        run = qs.run_ai
        qs.run_ai = lambda prompt, **kw: calls.append(prompt) or run(prompt, **kw)
        try:
            out = self.app.ai_suggestions({"category": {"name": "Cat"}, "count": 5, "points": 600})["options"]
        finally:
            qs.run_ai = run
        self.assertTrue(all(o["points"] == 600 for o in out))
        self.assertIn("All of them are for 600 points", calls[0])

    def test_suggestions_follow_the_hosts_direction(self):
        prompts = []
        run = qs.run_ai
        qs.run_ai = lambda prompt, **kw: prompts.append(prompt) or run(prompt, **kw)
        try:
            self.app.ai_suggestions({"category": {"name": "Songs", "type": "music"}, "count": 3, "points": 400,
                                     "steer": "songs from the 90s and 2000s"})
        finally:
            qs.run_ai = run
        self.assertIn("follow it for every one: songs from the 90s and 2000s", prompts[0])

    def test_ai_questions_returns_valid_set(self):
        cats = [{"name": f"C{i}"} for i in range(6)]
        out = self.app.ai_questions({"group": "x", "language": "English", "categories": cats})
        self.assertEqual(qs.validate_set({"name": "x", "categories": out["categories"]}), [])

    def test_ai_questions_asks_claude_for_the_chosen_count(self):
        prompts = []
        ask = self.app._ask
        self.app._ask = lambda task, body, shape, **k: prompts.append((body, shape)) or ask(task, body, shape)
        self.app.ai_questions({"group": "x", "language": "English", "categories": [{"name": f"C{i}"} for i in range(8)]})
        self.assertIn("these 8 categories", prompts[0][0])
        self.assertIn('"categories": [8 x', prompts[0][1])

    def test_ai_questions_needs_1_to_12_categories(self):
        for n in (0, 13):
            with self.assertRaises(qs.ApiError) as ctx:
                self.app.ai_questions({"group": "x", "language": "English", "categories": [{"name": f"C{i}"} for i in range(n)]})
            self.assertEqual(ctx.exception.status, 400)

    def test_sets_can_have_1_to_12_categories(self):
        cat = {"name": "C", "qs": [{"q": "Q?", "a": "A"}] * 5}
        for n, ok in ((0, False), (1, True), (2, True), (8, True), (12, True), (13, False)):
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

    def test_alternatives_do_not_check_saved_sets(self):
        self._saved_with({(1, 0): "Option 0?"})
        calls = []
        run = qs.run_ai
        qs.run_ai = lambda prompt, **kw: calls.append((prompt, kw.get("need", ()))) or run(prompt, **kw)
        try:
            out = self.app.ai_alternatives({"category": {"name": "Cat"}, "points": 200, "current": {}})
        finally:
            qs.run_ai = run
        self.assertIn("Option 0?", [o["q"] for o in out["options"]])
        self.assertNotIn("Option 0?", calls[0][0])
        self.assertEqual(calls[0][1], ())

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

    def test_surprise_takes_a_number_of_categories_and_extra_instructions(self):
        prompts = []
        run = self.app._ask
        self.app._ask = lambda task, body, shape, quality=None, **k: prompts.append(body) or run(task, body, shape, quality)
        out = self.app.ai_surprise({"group": "x", "count": 8, "wish": "only 90s pop culture"})
        self.assertEqual(len(out["categoryNames"]), 8)
        self.assertEqual(len(self.app.store.get_set(out["id"])["categories"]), 8)
        self.assertIn("only 90s pop culture", prompts[0])
        # Out of range counts are kept within the limits
        shutil.rmtree(self.dir / "my-data" / "sets" / out["id"])
        self.assertEqual(len(self.app.ai_surprise({"count": 40})["categoryNames"]), qs.MAX_CATS)

    def test_surprise_takes_the_hosts_chosen_types(self):
        prompts, shapes = [], []
        run = self.app._ask
        self.app._ask = lambda task, body, shape, quality=None, **k: prompts.append(body) or shapes.append(shape) or run(task, body, shape, quality)
        out = self.app.ai_surprise({"types": ["", "logo", "music", "", "choice"], "count": 9})
        self.assertEqual(len(out["categoryNames"]), 5)
        self.assertEqual(prompts[0].count('(type "logo")'), 1)
        self.assertIn("contains neither the brand's name", prompts[0])
        self.assertIn("name that fits them", prompts[0])
        self.assertTrue(shapes[0].endswith('"name": "<set name, chosen last>"}'))

    def test_surprise_keeps_the_hosts_name_when_given(self):
        named = self.app.ai_surprise({"count": 3, "name": "  Cousins   Night "})
        self.assertEqual(named["name"], "Cousins Night")
        self.assertEqual(self.app.store.get_set(named["id"])["name"], "Cousins Night")
        shutil.rmtree(self.dir / "my-data" / "sets" / named["id"])
        self.assertEqual(self.app.ai_surprise({"count": 3})["name"], "Surprise Quiz")

    def test_chosen_types_are_shuffled_with_one_closest_wins(self):
        kinds = qs.chosen_types(["ballpark", "ballpark", "logo", ""], random.Random(1))
        self.assertEqual(sorted(map(str, kinds)), ["None", "None", "ballpark", "logo"])
        self.assertIsNone(qs.chosen_types(["logo", "odd", ""]))
        self.assertEqual(qs.chosen_types(["logo"]), ["logo"])
        self.assertIsNone(qs.chosen_types([]))
        self.assertIsNone(qs.chosen_types("logo"))

    def test_logo_notes_keep_wordmarks_for_the_host_only(self):
        self.assertIn("will crop and cover", qs.type_note("logo"))
        self.assertNotIn("will crop and cover", qs.type_note("logo", surprise=True))
        self.assertEqual(qs.type_note("zoom", surprise=True), qs.type_note("zoom"))

    def test_inspiration_needs_a_tool_that_searches_the_web(self):
        with mock.patch.object(qs, "find_ai", return_value="claude"):
            self.assertIn("silhouette rounds", qs.inspire_note(["figure", None]))
            self.assertEqual(qs.inspire_note([None, "ballpark"]), "")
        with mock.patch.object(qs, "find_ai", return_value="copilot"):
            self.assertEqual(qs.inspire_note(["figure"]), "")

    def test_the_instructions_guide_lightly_but_their_rules_hold(self):
        text = qs.describe_group({"group": "10 friends, only 90s music", "language": "English"})
        self.assertIn("10 friends, only 90s music.", text)
        self.assertNotIn("every category and question must follow", text)
        self.assertIn("Keep to any rule", text)
        self.assertIn("light guide", text)
        self.assertIn("a mixed group of friends", qs.describe_group({}))

    def test_surprise_types_follow_the_weights_and_allow_one_closest_wins(self):
        rng = random.Random(7)
        draws = [qs.surprise_types(8, rng) for _ in range(500)]
        flat = [t for d in draws for t in d]
        self.assertTrue(all(len(d) == 8 for d in draws))
        self.assertTrue(0.33 < flat.count(None) / len(flat) < 0.5)
        self.assertTrue(all(d.count("ballpark") <= 1 for d in draws))
        self.assertTrue({"music", "still", "logo", "zoom", "figure", "ballpark"} <= set(flat))
        self.assertNotIn("theme", flat)

    def test_surprise_tells_claude_each_categorys_type(self):
        prompts = []
        def ask(task, body, shape, quality=None, **k):
            prompts.append(body)
            raise qs.ApiError(502, "stop")
        self.app._ask = ask
        with mock.patch.object(qs, "surprise_types", lambda n, rng=random: [None, "zoom", "logo", None, "music", None]):
            with self.assertRaises(qs.ApiError):
                self.app.ai_surprise({"count": 6})
        body = prompts[0]
        self.assertIn("category 1: normal questions", body)
        self.assertIn("category 2: zoomed photo", body)
        self.assertIn("category 3: logo", body)
        self.assertIn("category 5: song clips", body)
        self.assertIn("override any limit on how many special categories", body)
        self.assertNotIn("Leave out", body)

    def _surprise_with_pictures(self, find):
        cats = [{"name": f"Cat {c}", "qs": [{"q": f"Q{c}{i}?", "a": f"A{c}{i}"} for i in range(5)]} for c in range(3)]
        cats += [{"name": "Close Up", "type": "zoom", "qs": [{"a": f"Z{i}", "h": "Thing"} for i in range(5)]},
                 {"name": "Brands", "type": "logo", "qs": [{"a": f"L{i}", "h": "Company"} for i in range(5)]},
                 {"name": "Films", "type": "still", "qs": [{"a": f"S{i}", "h": "1975"} for i in range(5)]}]
        self.app._ask = lambda task, body, shape, quality=None, **k: {"name": "Pics", "categories": cats}
        self.app.find_images = find
        with mock.patch.object(qs, "surprise_types", lambda n, rng=random: [None, None, None, "zoom", "logo", "still"]):
            out = self.app.ai_surprise({"count": 6})
        return out, self.app.store.get_set(out["id"])

    def test_surprise_fills_its_picture_categories_before_saving(self):
        asked = []
        def find(req):
            asked.append(req)
            return {"images": ["https://img.example/a.jpg", "https://img.example/b.jpg"], "source": "web"}
        out, data = self._surprise_with_pictures(find)
        pics = {c["type"]: c["qs"] for c in data["categories"] if c.get("type")}
        for kind, questions in pics.items():
            for q in questions:
                self.assertEqual(q["img"]["url"], "https://img.example/a.jpg")
                self.assertNotIn("checked", q["img"])
                self.assertTrue(q["img"].get("file"))
        self.assertTrue(all(q["img"].get("crop") for q in pics["zoom"]))
        self.assertTrue(all(q["img"].get("cover") for q in pics["logo"]))
        self.assertTrue(all("crop" not in q["img"] and "cover" not in q["img"] for q in pics["still"]))
        self.assertEqual(len(asked), 15)
        self.assertTrue(all(r["source"] == "msdb" for r in asked if r["type"] == "still"))
        self.assertIn({"type": "zoom", "a": "Z0", "h": "Thing"}, asked)

    def test_a_failed_surprise_picture_only_affects_that_question(self):
        def find(req):
            if req["a"] == "Z2":
                raise qs.ApiError(502, "No pictures found.")
            return {"images": ["https://img.example/a.jpg"], "source": "web"}
        out, data = self._surprise_with_pictures(find)
        zoom = next(c for c in data["categories"] if c.get("type") == "zoom")
        self.assertNotIn("img", zoom["qs"][2])
        self.assertTrue(all(q.get("img", {}).get("url") for r, q in enumerate(zoom["qs"]) if r != 2))
        self.assertEqual(out["noPicture"], 1)
        self.assertNotIn("note", out)
        self.assertNotIn("Z2", json.dumps(out))

    def test_a_surprise_logo_tries_the_next_link_when_claude_fails(self):
        tried = []
        def place(kind, url, answer):
            tried.append((answer, url))
            if answer == "L1" or (answer == "L0" and url.endswith("a.jpg")):
                return None
            return {"crop": {"x": 0.1, "y": 0.1, "w": 0.3, "h": 0.3}} if kind == "zoom" else {"cover": [{"x": 0.1, "y": 0.6, "w": 0.8, "h": 0.3}]}
        self.app.place_picture = place
        links = [f"https://img.example/{n}.jpg" for n in "abcd"]
        out, data = self._surprise_with_pictures(lambda req: {"images": links, "source": "web"})
        logo = next(c for c in data["categories"] if c.get("type") == "logo")
        self.assertEqual(logo["qs"][0]["img"]["url"], links[1])
        self.assertNotIn("img", logo["qs"][1])
        self.assertEqual([u for a, u in tried if a == "L1"], links[:3])
        self.assertEqual(out["noPicture"], 1)
        self.assertNotIn("L1", json.dumps(out))

    def _theme_file(self, tid, name):
        folder = self.dir / "themes"
        folder.mkdir(exist_ok=True)
        (folder / f"{tid}.js").write_text(f'(window.QUIZ_THEMES = window.QUIZ_THEMES || {{}})["{tid}"] = {{\n  name: "{name}",\n  css: ``,\n}};\n')

    def test_new_theme_gets_its_own_file_and_is_used(self):
        page = self.dir / "index.html"
        page.write_text("<title>Old</title><script></script></html>")
        os.environ["FAKE_CLAUDE_MODE"] = "theme"
        os.environ["FAKE_CLAUDE_ROOT"] = str(self.dir)
        out = self.app.theme({"description": "Halloween night"})
        self.assertEqual(out["id"], "halloween-night")
        self.assertEqual(out["name"], "Spooky")
        self.assertTrue((self.dir / "themes" / "halloween-night.js").exists())
        self.assertIn('"halloween-night"', (self.dir / "themes" / "index.js").read_text())
        self.assertNotIn("theme", self.app.store.get_settings())
        self.assertEqual(page.read_text(), "<title>Old</title><script></script></html>")

    def test_broken_theme_file_is_removed(self):
        os.environ["FAKE_CLAUDE_MODE"] = "theme-bad"
        os.environ["FAKE_CLAUDE_ROOT"] = str(self.dir)
        with self.assertRaises(qs.ApiError):
            self.app.theme({"description": "Halloween"})
        self.assertFalse((self.dir / "themes" / "halloween.js").exists())

    def test_a_theme_is_changed_in_its_own_file(self):
        self._theme_file("party", "Party")
        os.environ["FAKE_CLAUDE_MODE"] = "theme"
        os.environ["FAKE_CLAUDE_ROOT"] = str(self.dir)
        out = self.app.modify_theme("party", {"change": "Make it warmer"})
        self.assertEqual(out["id"], "party")
        self.assertIn("color: orange", (self.dir / "themes" / "party.js").read_text())
        self.assertIn('"Spooky"', (self.dir / "themes" / "index.js").read_text())
        with self.assertRaises(qs.ApiError):
            self.app.modify_theme("party", {"change": "  "})
        with self.assertRaises(qs.ApiError):
            self.app.modify_theme("nope", {"change": "x"})

    def test_a_broken_change_leaves_the_theme_as_it_was(self):
        self._theme_file("party", "Party")
        before = (self.dir / "themes" / "party.js").read_text()
        os.environ["FAKE_CLAUDE_MODE"] = "theme-bad"
        os.environ["FAKE_CLAUDE_ROOT"] = str(self.dir)
        with self.assertRaises(qs.ApiError):
            self.app.modify_theme("party", {"change": "Make it warmer"})
        self.assertEqual((self.dir / "themes" / "party.js").read_text(), before)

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

    def test_a_theme_is_renamed_in_its_file_and_the_list(self):
        self._theme_file("party", "Party")
        got = self.app.rename_theme("party", {"name": "  Birthday   bash "})
        self.assertEqual(got["themes"], [{"id": "party", "name": "Birthday bash"}])
        self.assertIn('name: "Birthday bash"', (self.dir / "themes" / "party.js").read_text())
        self.assertIn("Birthday bash", (self.dir / "themes" / "index.js").read_text())
        for bad in ({"name": "  "}, {}):
            with self.assertRaises(qs.ApiError):
                self.app.rename_theme("party", bad)
        with self.assertRaises(qs.ApiError):
            self.app.rename_theme("../x", {"name": "X"})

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

    def test_flags_is_in_use_without_a_setting(self):
        self._theme_file("cozy-green", "Flags")
        with self.assertRaises(qs.ApiError):
            self.app.delete_theme("cozy-green")

    def test_quiz_name_is_saved(self):
        sid = self.app.save_set(sample_set("Party"))["id"]
        self.app.set_name({"name": "  Family Quiz Night "})
        self.assertEqual(self.app.store.get_settings()["name"], "Family Quiz Night")
        self.assertEqual([s["id"] for s in self.app.store.list_sets()], [sid])

    def test_save_file_is_written_as_a_script(self):
        data = {"version": 1, "players": [{"id": "p1", "name": "Νάζετ"}], "teams": [], "games": []}
        self.app.write_save(data)
        text = (self.dir / "my-data" / "save.js").read_text(encoding="utf-8")
        self.assertTrue(text.startswith("window.QUIZ_SAVE = {"))
        self.assertEqual(json.loads(text[text.index("= ") + 2: text.rindex("}") + 1]), data)
        with self.assertRaises(qs.ApiError):
            self.app.write_save({"players": "nope"})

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

# A stand-in AI command: records its arguments and prints the answer each tool gives
FAKE_TOOL = """#!{py}
import json, os, sys
name = os.path.basename(sys.argv[0])
args = sys.argv[1:]
with open(os.environ["FAKE_AI_LOG"], "a") as f:
    f.write(json.dumps([name] + args) + "\\n")
if args == ["--version"]:
    sys.exit(0 if name in os.environ.get("FAKE_AI_WORKING", name).split(",") else 1)
mode = os.environ.get("FAKE_AI_MODE", "")
flagged = any(a in ("--model", "-m") or "model_reasoning_effort" in a or a == "--effort" for a in args)
if mode == "no-model" and flagged:
    print("Error: the model you asked for is not available on your plan", file=sys.stderr)
    sys.exit(1)
if mode == "always-model":
    print("Error: unknown model", file=sys.stderr)
    sys.exit(1)
if mode == "fail":
    print("Error: rate limit reached, try later", file=sys.stderr)
    sys.exit(1)
if mode == "json-error" and name == "claude":
    print(json.dumps({{"is_error": True, "result": "Invalid model: opus"}}))
    sys.exit(0)
answer = os.environ.get("FAKE_AI_ANSWER", '{{"images": ["https://img.example/a.jpg"]}}')
if name == "claude":
    print(json.dumps({{"type": "result", "result": answer}}))
elif name == "codex":
    with open(args[args.index("-o") + 1], "w") as f:
        f.write(answer)
    print("progress noise")
elif name == "copilot":
    print(answer)
else:
    print(json.dumps({{"response": answer, "stats": {{}}}}))
"""


class AiToolTests(unittest.TestCase):
    def setUp(self):
        self.dir = Path(tempfile.mkdtemp())
        self.bin = self.dir / "bin"
        self.bin.mkdir()
        self.log = self.dir / "calls.txt"
        env = {k: v for k, v in os.environ.items() if not k.startswith(("QUIZ_AI", "QUIZ_CLAUDE", "FAKE_AI"))}
        env.update(PATH=str(self.bin), FAKE_AI_LOG=str(self.log))
        patch = mock.patch.dict(os.environ, env, clear=True)
        patch.start()
        self.addCleanup(patch.stop)
        qs.AI_FOUND.clear()
        self.addCleanup(qs.AI_FOUND.clear)
        self.app = qs.App(self.dir)
        key_file = mock.patch.object(qs, "TMDB_KEY_FILE", self.dir / "tmdb-key.txt")
        key_file.start()
        self.addCleanup(key_file.stop)
        self.addCleanup(shutil.rmtree, self.dir)

    def install(self, *tools):
        for tool in tools:
            path = self.bin / tool
            path.write_text(FAKE_TOOL.format(py=sys.executable))
            path.chmod(0o755)
        qs.AI_FOUND.clear()

    def calls(self):
        """Each run of a stand-in tool, without the --version checks."""
        if not self.log.exists():
            return []
        rows = [json.loads(line) for line in self.log.read_text().splitlines()]
        return [r for r in rows if r[1:] != ["--version"]]

    def test_find_ai_prefers_claude_then_codex_copilot_gemini(self):
        self.assertIsNone(qs.find_ai())
        self.install("gemini")
        self.assertEqual(qs.find_ai(), "gemini")
        self.install("copilot")
        self.assertEqual(qs.find_ai(), "copilot")
        self.install("codex")
        self.assertEqual(qs.find_ai(), "codex")
        self.install("claude")
        self.assertEqual(qs.find_ai(), "claude")
        # A command that is there but doesn't answer --version is skipped
        os.environ["FAKE_AI_WORKING"] = "copilot,gemini"
        qs.AI_FOUND.clear()
        self.assertEqual(qs.find_ai(), "copilot")

    def test_find_ai_is_kept_and_looks_again_a_minute_after_finding_none(self):
        clock = [1000.0]
        patch = mock.patch.object(qs.time, "monotonic", lambda: clock[0])
        patch.start()
        self.addCleanup(patch.stop)
        self.assertIsNone(qs.find_ai())
        for tool in ("codex", "gemini"):
            (self.bin / tool).write_text(FAKE_TOOL.format(py=sys.executable))
            (self.bin / tool).chmod(0o755)
        clock[0] += 30
        self.assertIsNone(qs.find_ai())
        clock[0] += 31
        self.assertEqual(qs.find_ai(), "codex")
        (self.bin / "codex").unlink()
        clock[0] += 600
        self.assertEqual(qs.find_ai(), "codex")

    def test_env_overrides_name_the_command_and_tool(self):
        other = self.dir / "other"
        other.mkdir()
        (other / "gemini").write_text(FAKE_TOOL.format(py=sys.executable))
        (other / "gemini").chmod(0o755)
        os.environ["QUIZ_AI_CMD"] = json.dumps([str(other / "gemini")])
        os.environ["QUIZ_AI"] = "gemini"
        self.assertEqual(qs.find_ai(), "gemini")
        self.assertEqual(qs.run_ai("hi"), '{"images": ["https://img.example/a.jpg"]}')
        self.assertEqual(self.calls()[-1][1:3], ["-p", "hi"])
        del os.environ["QUIZ_AI_CMD"], os.environ["QUIZ_AI"]
        os.environ["QUIZ_CLAUDE_CMD"] = json.dumps(FAKE)
        self.assertEqual(qs.find_ai(), "claude")
        os.environ["QUIZ_CLAUDE_CMD"] = json.dumps(["/no/such/claude"])
        self.assertIsNone(qs.find_ai())

    def test_run_ai_builds_each_tools_command(self):
        pic = self.dir / "pics" / "a.jpg"
        pic.parent.mkdir()
        pic.write_bytes(b"x")
        answer = '{"images": ["https://img.example/a.jpg"]}'

        def run(tool, **kw):
            self.install(tool)
            for other in set(qs.AI_TOOLS) - {tool}:
                (self.bin / other).unlink(missing_ok=True)
            qs.AI_FOUND.clear()
            self.assertEqual(qs.run_ai("PROMPT", system="SYS", **kw), answer)
            return self.calls()[-1][1:]

        # Claude: tools from the needs, the tier's model, its own system prompt
        cmd = run("claude", need=("web",), tier="small", effort="low")
        self.assertEqual(cmd[:2], ["-p", "PROMPT"])
        for flag in ("--strict-mcp-config", "--no-session-persistence"):
            self.assertIn(flag, cmd)
        self.assertEqual(cmd[cmd.index("--output-format") + 1], "json")
        self.assertEqual(cmd[cmd.index("--setting-sources") + 1], "project,local")
        self.assertEqual(cmd[cmd.index("--model") + 1], "haiku")
        self.assertEqual(cmd[cmd.index("--effort") + 1], "low")
        self.assertEqual(cmd[cmd.index("--system-prompt") + 1], "SYS")
        self.assertEqual(cmd[cmd.index("--tools") + 1], "WebFetch,WebSearch")
        self.assertNotIn("--permission-mode", cmd)
        cmd = run("claude", need=("read",), tier="mid", dirs=(pic.parent,), images=(pic,))
        self.assertEqual(cmd[cmd.index("--model") + 1], "sonnet")
        self.assertEqual(cmd[cmd.index("--tools") + 1], "Read")
        self.assertEqual(cmd[cmd.index("--add-dir") + 1], str(pic.parent))
        cmd = run("claude", need=("read", "write"), tier="strong")
        self.assertEqual(cmd[cmd.index("--model") + 1], "opus")
        self.assertEqual(cmd[cmd.index("--tools") + 1], "Edit,Read,Write")
        self.assertEqual(cmd[cmd.index("--permission-mode") + 1], "acceptEdits")
        cmd = run("claude", need=("read", "write"), files=("themes/x.js",))
        self.assertIn("Write(themes/x.js)", cmd)
        self.assertIn("Edit(themes/x.js)", cmd)
        self.assertNotIn("--permission-mode", cmd)
        cmd = run("claude")
        self.assertEqual(cmd[cmd.index("--tools") + 1], "")
        self.assertNotIn("--model", cmd)

        # ChatGPT: exec in a sandbox, the answer read from the -o file, the system prompt in front
        cmd = run("codex", need=("web",), tier="small", effort="low")
        self.assertEqual(cmd[:2], ["--search", "exec"])
        for flag in ("--skip-git-repo-check", "--ephemeral"):
            self.assertIn(flag, cmd)
        self.assertEqual(cmd[cmd.index("--sandbox") + 1], "read-only")
        self.assertIn("-o", cmd)
        self.assertEqual(cmd[cmd.index("-c") + 1], 'model_reasoning_effort="low"')
        self.assertNotIn("--model", cmd)
        self.assertNotIn("-m", cmd)
        self.assertEqual(cmd[-2:], ["--", "SYS\n\nPROMPT"])
        cmd = run("codex", need=("read",), tier="mid", dirs=(pic.parent,), images=(pic,))
        self.assertNotIn("--search", cmd)
        self.assertEqual(cmd[cmd.index("-i") + 1], str(pic))
        cmd = run("codex", need=("read", "write"))
        self.assertEqual(cmd[cmd.index("--sandbox") + 1], "workspace-write")
        self.assertNotIn("-c", cmd)

        # Copilot: silent prompt mode, auto model, files attached
        cmd = run("copilot", need=("read",), tier="mid", effort="low", dirs=(pic.parent,), images=(pic,))
        self.assertEqual(cmd[:2], ["-p", "SYS\n\nPROMPT"])
        for flag in ("-s", "--no-ask-user"):
            self.assertIn(flag, cmd)
        self.assertEqual(cmd[cmd.index("--model") + 1], "auto")
        self.assertEqual(cmd[cmd.index("--attachment") + 1], str(pic))
        self.assertEqual(cmd[cmd.index("--add-dir") + 1], str(pic.parent))
        self.assertNotIn("--allow-tool=write", cmd)
        cmd = run("copilot", need=("read", "write"))
        self.assertIn("--allow-tool=write", cmd)
        self.assertEqual(cmd[cmd.index("--add-dir") + 1], str(qs.ROOT))
        self.assertNotIn("--model", cmd)

        # Gemini: JSON output, the tier's model, pictures as @ references
        cmd = run("gemini", need=("read",), tier="small", effort="low", dirs=(pic.parent,), images=(pic,))
        self.assertEqual(cmd[0], "-p")
        self.assertTrue(cmd[1].startswith("SYS\n\nPROMPT"))
        self.assertIn("@" + str(pic), cmd[1])
        self.assertEqual(cmd[cmd.index("-o") + 1], "json")
        self.assertEqual(cmd[cmd.index("-m") + 1], "flash-lite")
        self.assertEqual(cmd[cmd.index("--include-directories") + 1], str(pic.parent))
        self.assertNotIn("--approval-mode", cmd)
        cmd = run("gemini", need=("web",), tier="mid")
        self.assertEqual(cmd[cmd.index("-m") + 1], "flash")
        self.assertNotIn("--approval-mode", cmd)
        cmd = run("gemini", need=("write",), tier="strong")
        self.assertEqual(cmd[cmd.index("-m") + 1], "pro")
        self.assertEqual(cmd[cmd.index("--approval-mode") + 1], "auto_edit")
        self.assertNotIn("yolo", cmd)

    def test_run_ai_without_tool_is_503(self):
        with self.assertRaises(qs.ApiError) as ctx:
            qs.run_ai("hi")
        self.assertEqual(ctx.exception.status, 503)
        self.assertEqual(str(ctx.exception), "No AI helper was found on this computer.")

    def test_run_ai_missing_capability_is_501(self):
        self.install("copilot")
        with self.assertRaises(qs.ApiError) as ctx:
            qs.run_ai("hi", need=("web",))
        self.assertEqual(ctx.exception.status, 501)
        self.assertEqual(str(ctx.exception), "Copilot can't search the web here.")
        self.assertEqual(self.calls(), [])

    def test_model_fallback_retries_once_without_model(self):
        os.environ["FAKE_AI_MODE"] = "no-model"
        for tool in ("claude", "gemini", "copilot", "codex"):
            self.install(tool)
            self.log.unlink(missing_ok=True)
            self.assertEqual(qs.run_ai("hi", tier="strong", effort="low"), '{"images": ["https://img.example/a.jpg"]}')
            first, second = self.calls()
            self.assertTrue({"--model", "-m", "-c", "--effort"} & set(first))
            self.assertFalse({"--model", "-m", "-c", "--effort"} & set(second))
            (self.bin / tool).unlink()
        # A JSON error naming the model also falls back
        os.environ["FAKE_AI_MODE"] = "json-error"
        self.install("claude")
        self.log.unlink(missing_ok=True)
        with self.assertRaises(qs.ApiError) as ctx:
            qs.run_ai("hi", tier="strong")
        self.assertEqual(len(self.calls()), 2)
        self.assertIn("The AI helper reported an error", str(ctx.exception))

    def test_other_errors_do_not_retry(self):
        os.environ["FAKE_AI_MODE"] = "fail"
        self.install("claude")
        with self.assertRaises(qs.ApiError) as ctx:
            qs.run_ai("hi", tier="strong", effort="low")
        self.assertEqual(ctx.exception.status, 502)
        self.assertIn("The AI helper stopped with an error", str(ctx.exception))
        self.assertIn("rate limit", str(ctx.exception))
        self.assertEqual(len(self.calls()), 1)
        # A model error without a model to drop is not retried, and a retry is never retried
        os.environ["FAKE_AI_MODE"] = "always-model"
        for kw, runs in (({}, 1), ({"tier": "strong", "effort": "low"}, 2)):
            self.log.unlink()
            with self.assertRaises(qs.ApiError) as ctx:
                qs.run_ai("hi", **kw)
            self.assertEqual(ctx.exception.status, 502)
            self.assertEqual(len(self.calls()), runs)

    def test_a_slow_tool_says_the_ai_helper_took_too_long(self):
        self.install("claude")
        qs.find_ai()
        with mock.patch.object(qs.subprocess, "run", side_effect=qs.subprocess.TimeoutExpired("claude", 1)):
            with self.assertRaises(qs.ApiError) as ctx:
                qs.run_ai("hi")
        self.assertEqual(ctx.exception.status, 504)
        self.assertEqual(str(ctx.exception), "The AI helper took too long to answer. Please try again.")

    def test_status_reports_ai_and_capabilities(self):
        status = self.app.status()
        self.assertEqual(status, {"ok": True, "ai": None, "ai_name": None, "can": [], "tmdb": False, "jeopardy": False})
        self.install("copilot")
        status = self.app.status()
        self.assertEqual((status["ai"], status["ai_name"], status["can"]), ("copilot", "Copilot", ["read", "write"]))
        self.assertNotIn("claude", status)
        self.install("claude")
        self.assertEqual(self.app.status()["can"], ["read", "web", "write"])

    def test_messages_say_ai_helper(self):
        self.install("claude")
        os.environ["FAKE_AI_ANSWER"] = "not json"
        with self.assertRaises(qs.ApiError) as ctx:
            self.app.web_images("still", "Jaws", "")
        self.assertEqual(str(ctx.exception), "The AI helper did not answer in the expected format. Please try again.")
        source = (qs.ROOT / "quiz-server.py").read_text()
        self.assertNotRegex(source, r'ApiError\(\d+, f?"[^"]*Claude')


def html_page(body):
    return f"<html><head>{body}</head></html>".encode()


class ImageSearchTests(unittest.TestCase):
    """Web pages, logo lookups, MovieStillsDB limits and the reasons images are left out."""

    def setUp(self):
        self.dir = Path(tempfile.mkdtemp())
        self.app = qs.App(self.dir)
        self.old_key_file = qs.TMDB_KEY_FILE
        qs.TMDB_KEY_FILE = self.dir / "tmdb-key.txt"
        MSDB["calls"].clear()
        MSDB["search"] = json.dumps(MSDB_SEARCH).encode()
        MSDB["pages"], MSDB["page_error"] = {}, None
        qs.MSDB_FILMS.clear()
        self.pages = {}
        self.fetched = []

        def fetch(url, timeout, headers=None, **kw):
            self.fetched.append((url, headers or {}, kw))
            if url in self.pages:
                answer = self.pages[url]
                if isinstance(answer, Exception):
                    raise answer
                return answer
            return fake_fetch(url, timeout, headers, **kw)
        patch = mock.patch.object(qs, "fetch", fetch)
        patch.start()
        self.addCleanup(patch.stop)

    def tearDown(self):
        qs.TMDB_KEY_FILE = self.old_key_file
        shutil.rmtree(self.dir)

    def stub_ai(self, answer):
        prompts = []
        patch = mock.patch.object(qs, "run_ai", lambda prompt, *a, **k: prompts.append((prompt, k)) or json.dumps(answer))
        patch.start()
        self.addCleanup(patch.stop)
        return prompts

    def test_page_links_take_og_image_twitter_image_and_the_largest_srcset(self):
        page = ('<meta property="og:image" content="/shots/og.jpg">'
                '<meta name="twitter:image" content="https://cdn.example/tw.jpg">'
                '<img src="/small.jpg" srcset="/s-400.jpg 400w, /s-1600.jpg 1600w, /s-800.jpg 800w">'
                '<img src="/tiny.jpg" width="40" height="40">'
                '<img src="/static/icon-share.png" width="600">'
                '<img src="data:image/gif;base64,R0lGOD">'
                '<img data-src="/lazy.jpg">'
                '<img src="/big.jpg" width="1280" height="720">'
                '<img src="/art.svg" width="900">')
        links = qs.page_image_links(page, "https://site.example/post/1")
        self.assertEqual(links, ["https://site.example/shots/og.jpg", "https://cdn.example/tw.jpg",
                                 "https://site.example/s-1600.jpg", "https://site.example/big.jpg", "https://site.example/lazy.jpg"])

    def test_web_images_reads_the_pages_the_ai_helper_gives(self):
        prompts = self.stub_ai({"images": ["https://img.example/b.jpg"], "pages": ["https://film.example/frozen"]})
        self.pages["https://film.example/frozen"] = html_page('<meta property="og:image" content="https://img.example/og.jpg">')
        links = self.app.web_images("still", "Frozen", " (2013)")
        self.assertEqual(links, ["https://img.example/b.jpg", "https://img.example/og.jpg"])
        prompt, kw = prompts[0]
        self.assertIn('"pages"', prompt)
        self.assertIn("about 10", prompt)
        self.assertIn("checked afterwards", prompt)
        self.assertEqual((kw["tier"], kw["effort"]), ("small", "low"))
        page_fetch = next(f for f in self.fetched if f[0] == "https://film.example/frozen")
        self.assertEqual(page_fetch[2], {"limit": qs.PAGE_MAX_BYTES, "public_only": True})
        self.assertTrue(page_fetch[1]["User-Agent"].startswith("Mozilla/5.0"))

    def test_web_images_refuses_the_wrong_shape(self):
        for answer in ({"images": "https://img.example/a.jpg"}, {"images": [], "pages": {"a": 1}}, ["https://img.example/a.jpg"]):
            self.stub_ai(answer)
            with self.assertRaises(qs.ApiError) as ctx:
                self.app.web_images("still", "Frozen", "")
            self.assertEqual(ctx.exception.status, 502)

    def test_a_page_that_fails_is_skipped(self):
        self.stub_ai({"images": [], "pages": ["https://film.example/gone", "https://film.example/ok"]})
        self.pages["https://film.example/gone"] = qs.ImageError("blocked address")
        self.pages["https://film.example/ok"] = html_page('<meta property="og:image" content="https://img.example/c.jpg">')
        with mock.patch("sys.stderr") as err:
            self.assertEqual(self.app.web_images("zoom", "Paris", ""), ["https://img.example/c.jpg"])
        self.assertIn("blocked address", "".join(str(c) for c in err.write.call_args_list))

    def test_svg_links_become_png_thumbnails(self):
        self.assertEqual(qs.svg_thumb("https://upload.wikimedia.org/wikipedia/commons/a/ab/Duracell_logo.svg"),
                         "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Duracell_logo.svg/1024px-Duracell_logo.svg.png")
        self.assertEqual(qs.svg_thumb("https://upload.wikimedia.org/wikipedia/en/3/3f/Logo.svg"),
                         "https://upload.wikimedia.org/wikipedia/en/thumb/3/3f/Logo.svg/1024px-Logo.svg.png")
        for url in ("https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/X.svg/1024px-X.svg.png", "https://img.example/a.jpg"):
            self.assertEqual(qs.svg_thumb(url), url)

    def wiki(self, pages):
        return json.dumps({"query": {"pages": pages}}).encode()

    def test_logos_come_from_wikipedia_and_commons_before_the_ai_helper(self):
        prompts = self.stub_ai({"images": ["https://img.example/a.jpg"]})
        svg = "https://upload.wikimedia.org/wikipedia/commons/a/ab/Duracell_logo.svg"
        thumb = qs.svg_thumb(svg)
        logo = make_png(600, 200)

        def answer(url):
            if url.startswith(qs.WIKIPEDIA_API):
                return self.wiki({"1": {"title": "Duracell", "original": {"source": svg}}})
            if url.startswith(qs.COMMONS_API):
                return self.wiki({"5": {"index": 2, "imageinfo": [{"url": "https://upload.wikimedia.org/wikipedia/commons/1/12/B.pdf"}]},
                                  "4": {"index": 1, "imageinfo": [{"url": "https://upload.wikimedia.org/wikipedia/commons/c/cd/Pack.jpg"}]}})
            return logo
        orig_fetch = qs.fetch
        with mock.patch.object(qs, "fetch", lambda url, *a, **k: answer(url) if "wiki" in url else orig_fetch(url, *a, **k)):
            self.assertEqual(qs.logo_links("Duracell"), [thumb, "https://upload.wikimedia.org/wikipedia/commons/c/cd/Pack.jpg"])
            out = self.app.find_images({"type": "logo", "a": "Duracell"})
        self.assertEqual(out["images"], [thumb, "https://upload.wikimedia.org/wikipedia/commons/c/cd/Pack.jpg"])
        self.assertEqual(prompts, [])

    def test_a_logo_lookup_falls_back_to_a_search_and_the_brand_site(self):
        asked = []

        def answer(url, *a, **k):
            asked.append(url)
            if url.startswith(qs.WIKIPEDIA_API):
                if "titles=" in url:
                    return self.wiki({"-1": {"title": "Acme", "missing": ""}})
                return self.wiki([{"index": 1, "original": {"source": "https://upload.wikimedia.org/wikipedia/en/1/1a/Acme.png"}}])
            if url.startswith(qs.COMMONS_API):
                return b"not json"
            if url == "https://acme.example/":
                return html_page('<link rel="apple-touch-icon" href="/apple-touch-icon.png">'
                                 '<meta property="og:image" content="https://acme.example/share.jpg">')
            raise OSError("offline")
        with mock.patch.object(qs, "fetch", answer):
            links = qs.logo_links("Acme", "Maker of everything, acme.example")
        self.assertTrue(any("generator=search" in u for u in asked))
        self.assertEqual(links, ["https://upload.wikimedia.org/wikipedia/en/1/1a/Acme.png", "https://acme.example/share.jpg",
                                 "https://acme.example/apple-touch-icon.png"])

    def test_only_icon_sized_pictures_are_too_small(self):
        flat = lambda w, h: png_bytes(w, 2, [b"\x00" + b"\x00" * 3 * w] * h) + b"\x00" * 1500
        self.pages["https://logo.example/wide.png"] = flat(400, 120)
        self.pages["https://logo.example/small.png"] = flat(150, 150)
        self.pages["https://logo.example/icon.png"] = flat(80, 60)
        names = ("wide", "small", "icon")
        for kind in ("logo", "still", "zoom"):
            rejected = []
            with mock.patch("sys.stderr"):
                out = self.app.check_images(kind, [f"https://logo.example/{n}.png" for n in names], rejected)
            self.assertEqual(sorted(out[0]), ["https://logo.example/small.png", "https://logo.example/wide.png"], kind)
            self.assertEqual([r[1] for r in rejected], ["too small"], kind)

    def test_image_downloads_look_like_a_browser_with_a_referer(self):
        qs.cached_image("https://img.example/referer-check.jpg")
        url, headers, kw = self.fetched[-1]
        self.assertTrue(headers["User-Agent"].startswith("Mozilla/5.0"))
        self.assertEqual(headers["Referer"], "https://img.example/")

    def test_rejected_links_are_counted_in_the_error(self):
        from urllib.error import HTTPError
        self.stub_ai({"images": ["https://img.example/x404.jpg", "https://img.example/page.html", "https://img.example/x403.jpg"]})
        self.pages["https://img.example/x404.jpg"] = HTTPError("u", 404, "Not Found", {}, None)
        self.pages["https://img.example/x403.jpg"] = HTTPError("u", 403, "Forbidden", {}, None)
        with mock.patch("sys.stderr") as err, self.assertRaises(qs.ApiError) as ctx:
            self.app.find_images({"type": "zoom", "a": "Paris"})
        self.assertEqual(ctx.exception.status, 502)
        self.assertEqual(str(ctx.exception), "No images found (3 tried: 2 didn't load, 1 not an image). Try again or paste an image URL.")
        self.assertNotIn("retry", ctx.exception.extra)
        logged = "".join(str(c) for c in err.write.call_args_list)
        self.assertIn("HTTP 404", logged)
        self.assertIn("not an image", logged)

    def test_web_stills_come_from_the_image_search_not_moviestillsdb(self):
        found = lambda kind, links, rejected: (list(links), [False] * len(links))
        with mock.patch.object(qs, "ddg_images", return_value=["https://a.example/shark.jpg"]) as ddg, \
                mock.patch.object(self.app, "check_images", found), \
                mock.patch.object(self.app, "msdb_links", side_effect=AssertionError("moviestillsdb asked")):
            out = self.app.find_images({"type": "still", "a": "Jaws (1975)", "source": "web"})
        self.assertEqual((out["source"], out["images"]), ("web", ["https://a.example/shark.jpg"]))
        ddg.assert_called_once_with("Jaws 1975", "still", plain=False)
        with mock.patch.object(qs, "ddg_images", return_value=[]), mock.patch.object(qs, "find_ai", return_value=None), \
                mock.patch.object(self.app, "msdb_links", side_effect=AssertionError("moviestillsdb asked")), \
                self.assertRaises(qs.ApiError) as ctx:
            self.app.find_images({"type": "still", "a": "Jaws", "source": "web"})
        self.assertEqual(ctx.exception.status, 502)

    def test_searches_turn_plain_after_three_load_more_presses(self):
        found = lambda kind, links, rejected: (list(links), [False] * len(links))
        with mock.patch.object(qs, "ddg_images", return_value=["https://a.example/z.jpg"]) as ddg, \
                mock.patch.object(self.app, "check_images", found):
            for tries in (3, 4):
                self.app.find_images({"type": "zoom", "a": "Strawberry", "tries": tries})
        self.assertEqual([c.args[3] for c in ddg.call_args_list], [False, True])

    def test_movie_scene_searches_keep_large_pictures_only(self):
        results = [{"image": "https://a.example/s.jpg", "width": 300, "height": 200}, {"image": "https://a.example/b.jpg", "width": 1600, "height": 900}]
        asked = []
        with mock.patch.object(qs, "fetch", DuckDuckGoTests().answer(asked, results)):
            self.assertEqual(qs.ddg_images("Jaws 1975", "still"), ["https://a.example/b.jpg"])
        self.assertIn("q=Jaws+1975+movie+still+iconic+scene", asked[1])

    def test_the_search_bucket_makes_extra_requests_wait(self):
        now, slept = [0.0], []
        bucket = qs.TokenBucket(2, 60, clock=lambda: now[0], sleep=slept.append)
        self.assertEqual((bucket.take(5), bucket.take(5)), (0, 0))
        self.assertEqual(slept, [])
        self.assertEqual(bucket.take(60), 0)
        self.assertEqual(slept, [30.0])
        # Too long a wait is given back instead of taken
        self.assertEqual(bucket.take(5), 60.0)
        now[0] = 120.0
        self.assertEqual(bucket.take(5), 0)

    def test_moviestillsdb_searches_go_through_the_bucket_and_are_kept(self):
        taken = []
        with mock.patch.object(qs, "MSDB_BUCKET", mock.Mock(take=lambda wait: taken.append(wait) or 0)):
            self.app.find_images({"type": "still", "a": "Jaws", "h": "1975"})
            self.app.find_images({"type": "still", "a": "Jaws", "h": "1975"})
        self.assertEqual(taken, [qs.MSDB_MAX_WAIT])
        self.assertEqual(len([u for u, _ in MSDB["calls"] if "/api/search" in u]), 1)

    def test_a_full_bucket_answers_busy(self):
        with mock.patch.object(qs, "MSDB_BUCKET", mock.Mock(take=lambda wait: 12.5)), self.assertRaises(qs.ApiError) as ctx:
            qs.msdb_film("Jaws")
        self.assertEqual((ctx.exception.status, ctx.exception.extra), (503, {"retry": True, "after": 13}))

    def test_moviestillsdb_busy_answers_are_retried_after_a_wait(self):
        from urllib.error import HTTPError
        slept, answers = [], [HTTPError("u", 429, "busy", {"Retry-After": "2"}, None),
                              HTTPError("u", 503, "down", {}, None), b"[]"]

        def fetch(url, *a, **k):
            answer = answers.pop(0)
            if isinstance(answer, Exception):
                raise answer
            return answer
        bucket = qs.TokenBucket(100, 60, sleep=slept.append)
        with mock.patch.object(qs, "fetch", fetch), mock.patch.object(qs, "MSDB_BUCKET", bucket), mock.patch("sys.stderr"):
            self.assertEqual(qs.msdb_get("/api/search?query=x", search=True), b"[]")
        self.assertEqual(slept, [2.0, 2])

    def test_moviestillsdb_gives_up_on_a_long_retry_after_or_after_two_retries(self):
        from urllib.error import HTTPError
        slept = []
        bucket = qs.TokenBucket(100, 60, sleep=slept.append)
        long_wait = HTTPError("u", 429, "busy", {"Retry-After": "90"}, None)
        with mock.patch.object(qs, "fetch", mock.Mock(side_effect=long_wait)), mock.patch.object(qs, "MSDB_BUCKET", bucket), \
                mock.patch("sys.stderr"), self.assertRaises(qs.ApiError) as ctx:
            qs.msdb_get("/movies/x?page=1")
        self.assertEqual((ctx.exception.status, str(ctx.exception), ctx.exception.extra),
                         (503, "MovieStillsDB is busy. Trying again shortly.", {"retry": True, "after": 90}))
        self.assertEqual(slept, [])
        busy = mock.Mock(side_effect=HTTPError("u", 502, "bad", {}, None))
        with mock.patch.object(qs, "fetch", busy), mock.patch.object(qs, "MSDB_BUCKET", bucket), \
                mock.patch("sys.stderr"), self.assertRaises(qs.ApiError) as ctx:
            qs.msdb_get("/movies/x?page=1")
        self.assertEqual(busy.call_count, 3)
        self.assertEqual(slept, [1, 2])
        self.assertEqual(ctx.exception.status, 503)
        with mock.patch.object(qs, "fetch", mock.Mock(side_effect=HTTPError("u", 404, "gone", {}, None))), \
                self.assertRaises(qs.ApiError) as ctx:
            qs.msdb_get("/movies/x?page=1")
        self.assertEqual((ctx.exception.status, ctx.exception.extra), (502, {}))

    def test_moviestillsdb_requests_run_two_at_a_time(self):
        import threading
        import time
        live, most, lock = [0], [0], threading.Lock()

        def fetch(url, *a, **k):
            with lock:
                live[0] += 1
                most[0] = max(most[0], live[0])
            time.sleep(0.02)
            with lock:
                live[0] -= 1
            return msdb_page([])
        with mock.patch.object(qs, "fetch", fetch):
            threads = [threading.Thread(target=qs.msdb_stills, args=("/movies/x", n)) for n in range(6)]
            for t in threads:
                t.start()
            for t in threads:
                t.join()
        self.assertEqual(most[0], 2)

    def test_temporary_image_failures_from_moviestillsdb_answer_503(self):
        def busy(url):
            raise qs.ImageError("HTTP 429", True)
        with mock.patch.object(qs, "cached_image", busy), mock.patch("sys.stderr"), self.assertRaises(qs.ApiError) as ctx:
            self.app.find_images({"type": "still", "a": "Jaws", "h": "1975"})
        self.assertEqual((ctx.exception.status, ctx.exception.extra["retry"]), (503, True))

    def test_moviestillsdb_keeps_paging_when_page_one_has_only_posters(self):
        MSDB["pages"][1] = [{"preview": {"path": f"https://www.moviestillsdb.com/i/500x/p{i}/jaws-lg.jpg"},
                             "category": {"name": "Poster"}} for i in range(3)]
        out = self.app.find_images({"type": "still", "a": "Jaws", "h": "1975"})
        self.assertEqual(out["images"], [f"https://www.moviestillsdb.com/i/500x/g{i}/jaws-lg.jpg" for i in range(4)])


class NoCurlOnHttpErrorTests(unittest.TestCase):
    """fetch only tries curl when Python couldn't reach the site."""

    def test_an_http_error_is_not_asked_again_through_curl(self):
        from urllib.error import HTTPError
        run = mock.Mock()
        failing = mock.Mock(open=mock.Mock(side_effect=HTTPError("u", 404, "Not Found", {}, None)))
        with mock.patch.object(qs, "urlopen", side_effect=HTTPError("u", 429, "busy", {}, None)), \
                mock.patch.object(qs, "build_opener", return_value=failing), \
                mock.patch.object(qs, "check_public", lambda url: None), \
                mock.patch.object(qs.shutil, "which", lambda name: "/usr/bin/curl"), \
                mock.patch.object(qs.subprocess, "run", run):
            with self.assertRaises(HTTPError) as ctx:
                REAL_FETCH("https://img.example/a.jpg", 20, limit=1000, public_only=True)
            self.assertEqual(ctx.exception.code, 404)
            with self.assertRaises(HTTPError) as ctx:
                REAL_FETCH("https://api.example/x", 20)
            self.assertEqual(ctx.exception.code, 429)
        run.assert_not_called()

    def test_curl_sends_the_browser_agent_it_was_given(self):
        calls = []
        with mock.patch.object(qs, "urlopen", side_effect=OSError("ssl")), \
                mock.patch.object(qs.shutil, "which", lambda name: "/usr/bin/curl"), \
                mock.patch.object(qs.subprocess, "run", lambda cmd, **_: calls.append(cmd) or mock.Mock(returncode=0, stdout=b"x")):
            REAL_FETCH("https://img.example/a.jpg", 20, qs.browser_headers("https://img.example/a.jpg"))
        cmd = calls[0]
        self.assertEqual(cmd[cmd.index("-A") + 1], qs.BROWSER_UA)
        self.assertEqual(cmd[cmd.index("-H") + 1], "Referer: https://img.example/")
        self.assertEqual(cmd.count("-H"), 1)


class ContentRuleTests(unittest.TestCase):
    def setUp(self):
        self.dir = Path(tempfile.mkdtemp())
        self.app = qs.App(self.dir)

    def tearDown(self):
        shutil.rmtree(self.dir)

    def test_choice_type_is_valid_and_needs_a_question(self):
        self.assertIn("choice", qs.TYPES)
        self.assertIn("choice", qs.IDEA_TYPES)
        cats = sample_set()["categories"]
        cats[1]["type"] = "choice"
        self.assertEqual(qs.validate_set({"name": "x", "categories": cats}), [])
        cats[1]["qs"][0] = {"a": "B"}
        self.assertEqual(qs.validate_set({"name": "x", "categories": cats}), ["Cat 0 question 1: needs a question"])
        self.assertEqual(qs.validate_draft(draft("x", [{"name": "C", "type": "choice", "qs": []}])), [])
        self.assertEqual(qs.clean_category({"name": "C", "type": "choice", "qs": [{"q": "A, B or C?", "a": "B"}]})["type"], "choice")
        self.assertIn("3 or 4 options", qs.QUALITY)
        # The page's ideas may be multiple choice, with or without instructions
        self.app._ask = lambda task, body, shape, quality=None, **k: {"categories": [{"name": f"Idea {i}", "example": {}} for i in range(8)]
                                                               + [{"name": "Pick one", "type": "choice", "example": {"q": "A, B or C?", "a": "B"}}]}
        out = self.app.ai_categories({"group": "friends"})["categories"]
        self.assertIn(("Pick one", "choice"), [(c["name"], c.get("type")) for c in out])
        out = self.app.ai_categories({"group": "friends", "wish": "all multiple choice"})["categories"]
        self.assertIn(("Pick one", "choice"), [(c["name"], c.get("type")) for c in out])

    def test_quality_forbids_fifty_fifty(self):
        prompts = []
        self.app._ask = lambda task, body, shape, quality=None, **k: prompts.append(body) or {"categories": [{"name": f"Idea {i}", "example": {}} for i in range(8)]}
        self.app.ai_categories({"group": "friends"})
        self.app.ai_categories({"group": "friends", "wish": "anything"})
        for text in (qs.QUALITY, qs.ALT_QUALITY, *prompts):
            self.assertIn("Never write a 50/50", text)
            self.assertIn("true or false", text)
        self.assertEqual(len(prompts), 2)
        self.assertIn("50/50", qs.skill_rules())

    def test_answer_only_drops_accept_tails_and_accept_hints(self):
        cases = [
            ({"a": "Hedwig (also accept Hedwig the owl)", "h": "Harry's pet"}, "Hedwig", "Harry's pet"),
            ({"a": "Paris, or Lutetia"}, "Paris", None),
            ({"a": "Rome / aka The Eternal City"}, "Rome", None),
            ({"a": "Ravenclaw", "h": "Δεκτό και «Ράβενκλο»"}, "Ravenclaw", None),
            ({"a": "Venus", "h": "Accept Aphrodite · Second planet"}, "Venus", "Second planet"),
            ({"a": "Venus", "h": "Hot; or Hesperus"}, "Venus", "Hot"),
            ({"a": "Venus, not Mercury", "h": "Hottest planet"}, "Venus", "Hottest planet · Not Mercury"),
            ({"a": "8 minutes — light is fast"}, "8 minutes", "Light is fast"),
            ({"a": "Venus", "h": "Not Mercury"}, "Venus", "Not Mercury"),
            ({"a": "Ravenclaw (Δεκτό και «Ράβενκλο»)"}, "Ravenclaw", None),
            ({"a": "1912 (the Titanic)"}, "1912", "The Titanic"),
            ({"a": "Paris; accept Lutetia"}, "Paris", None),
        ]
        for q, a, h in cases:
            out = qs.answer_only(q)
            self.assertEqual((out["a"], out.get("h")), (a, h), q)
        # Answers that are only the answer stay as they are
        for a in ("Romeo and Juliet", "Spider-Man", "Wingardium Leviosa", "Alpha Centauri", "Rock, Paper, Scissors"):
            self.assertEqual(qs.answer_only({"a": a}), {"a": a})
        out = qs.answer_only({"a": "Alien (also accept Aliens)", "h": "1979, also accept 1980"}, "still")
        self.assertEqual((out["a"], out["h"]), ("Alien", "1979"))
        self.assertEqual(qs.answer_only({"a": "Venus", "h": "Hot (also known as Hesperus) [or Vesper]"}).get("h"), "Hot")

    def test_every_ai_answer_path_cleans_answers(self):
        dirty = lambda a: {"q": f"Question {a}?", "a": f"{a} (also accept X)", "h": "or Y"}
        def ask(task, body, shape, quality=None, **k):
            if task == "categories":
                return {"categories": [{"name": f"Idea {i}", "example": dirty(f"Ex{i}")} for i in range(8)]}
            if task in ("alternatives", "suggestions"):
                return {"options": [{**dirty(f"O{i}"), "points": 200} for i in range(3)]}
            cats = [{"name": f"C{c}", "qs": [dirty(f"A{c}{i}") for i in range(5)]} for c in range(3)]
            return {"name": "x", "categories": cats}
        self.app._ask = ask
        self.app.fill_pictures = lambda data: None
        self.app.existing_keys = lambda: set()
        req = {"categories": [{"name": f"C{c}"} for c in range(3)], "category": {"name": "C"}, "points": 200, "count": 3}
        answers = [c["example"]["a"] for c in self.app.ai_categories({"group": "x"})["categories"] if c["example"]["a"].startswith("Ex")]
        answers += [q["a"] for c in self.app.ai_questions(req)["categories"] for q in c["qs"]]
        answers += [o["a"] for o in self.app.ai_alternatives(req)["options"]]
        answers += [o["a"] for o in self.app.ai_suggestions({**req, "points": 200})["options"]]
        saved = self.app.ai_surprise({"count": 3})
        answers += [q["a"] for c in self.app.store.get_set(saved["id"])["categories"] for q in c["qs"]]
        hints = [q.get("h") for c in self.app.store.get_set(saved["id"])["categories"] for q in c["qs"]]
        self.assertGreater(len(answers), 30)
        self.assertTrue(all("accept" not in a and "(" not in a for a in answers), answers)
        self.assertEqual(set(hints), {None})

    def test_web_images_skip_seen_links(self):
        os.environ["QUIZ_CLAUDE_CMD"] = json.dumps(FAKE)
        self.addCleanup(os.environ.pop, "QUIZ_CLAUDE_CMD", None)
        prompts = []
        real = qs.run_ai
        qs.run_ai = lambda prompt, **kw: prompts.append(prompt) or real(prompt, **kw)
        self.addCleanup(setattr, qs, "run_ai", real)
        seen = ["https://img.example/a.jpg", "https://img.example/b.jpg"]
        out = self.app.find_images({"type": "still", "a": "Jaws", "source": "web", "seen": seen})
        self.assertEqual(out["images"], ["https://img.example/c.jpg"])
        self.assertIn("already shown", prompts[0])
        self.assertTrue(all(u in prompts[0] for u in seen))
        self.assertEqual(self.app.web_images("still", "Jaws", "", seen), ["https://img.example/dead.jpg", "https://img.example/c.jpg"])
        # At most 100 links are listed
        many = [f"https://img.example/s{i}.jpg" for i in range(120)]
        self.app.find_images({"type": "logo", "a": "Shell", "seen": many})
        self.assertIn("/s99.jpg", prompts[-1])
        self.assertNotIn("/s100.jpg", prompts[-1])
        qs.MSDB_FILMS.clear()
        with mock.patch.dict(MSDB, {"search": b"[]"}), self.assertRaises(qs.ApiError):
            self.app.find_images({"type": "still", "a": "Jaws", "source": "web", "seen": [*seen, "https://img.example/c.jpg"]})

    def folder_set(self, name, kind, folder):
        cats = sample_set(name)["categories"]
        cats[1] = {"name": "Pics", "type": "still", "media": folder,
                   "qs": [{"a": f"Film {i}", "h": "1999", "img": {"url": f"https://img.example/{i}.jpg", "file": f"{qs.VALUES[i]}.jpg"}} for i in range(5)]}
        cats[0] = {"name": "Tunes", "type": "theme", "clips": "tunes",
                   "qs": [{"a": f"Show {i}", "clip": {"file": f"{qs.VALUES[i]}.wav"}} for i in range(5)]}
        return {"name": name, "categories": cats}

    def write_files(self, sid, folders):
        for folder, ext in folders.items():
            (self.app.store.root / sid / folder).mkdir(parents=True, exist_ok=True)
            for v in qs.VALUES:
                (self.app.store.root / sid / folder / f"{v}{ext}").write_bytes(f"{sid}-{folder}-{v}".encode())

    def test_copy_category_between_draft_and_finished_sets(self):
        root = self.app.store.root
        src = self.app.store.save_set(self.folder_set("Source", "still", "pics"))
        self.write_files(src, {"pics": ".jpg", "tunes": ".wav"})
        target = self.app.store.save_set(sample_set("Target"))
        dest = self.app.store.save_draft(draft("Half", [{"name": "Cat", "qs": []}]))
        # Into a finished set: both folders copied, the copy points at them
        out = self.app.copy_category(target, src, 1)
        self.assertEqual(out, {"id": target, "name": "Pics"})
        cats = self.app.store.get_set(target)["categories"]
        self.assertEqual(cats[-1]["name"], "Pics")
        self.assertEqual(cats[-1]["media"], "pics")
        self.assertEqual((root / target / "pics" / "200.jpg").read_bytes(), f"{src}-pics-200".encode())
        self.assertEqual(cats[-1]["qs"][0]["img"]["file"], "200.jpg")
        self.app.copy_category(target, src, 0)
        self.assertEqual((root / target / "tunes" / "1000.wav").read_bytes(), f"{src}-tunes-1000".encode())
        # The source is untouched
        self.assertEqual(len(self.app.store.get_set(src)["categories"]), 6)
        self.assertTrue((root / src / "pics" / "200.jpg").exists())
        # Name clash and a folder name already taken: both categories stay intact
        out = self.app.copy_category(target, src, 1)
        self.assertEqual(out["name"], "Pics (2)")
        self.assertEqual(self.app.copy_category(target, src, 1)["name"], "Pics (3)")
        cats = self.app.store.get_set(target)["categories"]
        self.assertEqual([c.get("media") for c in cats[-4:]], ["pics", None, "pics-2", "pics-3"])
        (root / target / "pics" / "200.jpg").write_bytes(b"changed")
        self.assertEqual((root / target / "pics-2" / "200.jpg").read_bytes(), f"{src}-pics-200".encode())
        # A folder on disk the set doesn't list is not overwritten either
        (root / dest / "pics").mkdir()
        (root / dest / "pics" / "keep.txt").write_text("keep")
        out = self.app.copy_category(dest, src, 1)
        self.assertEqual(out, {"id": dest, "name": "Pics"})
        self.assertEqual((root / dest / "pics" / "keep.txt").read_text(), "keep")
        draft_cats = self.app.store.get_draft(dest)["categories"]
        self.assertEqual(draft_cats[-1]["media"], "pics-2")
        self.assertIs(self.app.store.get_draft(dest)["draft"], True)
        # From a draft into a finished set
        draft_src = self.app.store.save_draft(draft("Wip", [{"name": "Capitals", "type": "", "qs": [{"q": f"Q{i}?", "a": f"A{i}"} for i in range(5)]}]))
        self.assertEqual(self.app.copy_category(target, draft_src, 0)["name"], "Capitals")
        self.assertNotIn("type", self.app.store.get_set(target)["categories"][-1])
        # An unfinished category can't go into a finished set, and nothing changes
        before = (root / target / "set.js").read_text()
        unfinished = self.app.store.save_draft(draft("Wip2", [{"name": "Empty", "qs": [{"q": "", "a": ""}]}]))
        with self.assertRaises(qs.ApiError) as ctx:
            self.app.copy_category(target, unfinished, 0)
        self.assertEqual((ctx.exception.status, str(ctx.exception)), (400, "That category isn't finished yet."))
        self.assertEqual((root / target / "set.js").read_text(), before)
        self.assertEqual(self.app.copy_category(dest, unfinished, 0)["name"], "Empty")
        for args in ((target, "nope", 0), ("nope", src, 0), (target, src, 99), (target, src, "1")):
            with self.assertRaises(qs.ApiError):
                self.app.copy_category(*args)

    def test_copy_url_only_categories_into_a_finished_set_saves_their_files(self):
        root = self.app.store.root
        cut = []
        real_cut, real_wav, real_find = qs.cut_clip, qs.preview_wav, qs.find_preview
        qs.preview_wav = lambda url: PREVIEW_WAV
        qs.find_preview = lambda term: "https://audio.example/x.m4a"
        qs.cut_clip = lambda src, start, out, length=None: cut.append(out.name) or Path(out).write_bytes(b"wav")
        for name, fn in (("cut_clip", real_cut), ("preview_wav", real_wav), ("find_preview", real_find)):
            self.addCleanup(setattr, qs, name, fn)
        pics = {"name": "Pics", "type": "still", "qs": [{"a": f"Film {i}", "h": "1999", "img": {"url": f"https://img.example/{i}.jpg"}} for i in range(5)]}
        tunes = {"name": "Tunes", "type": "theme", "qs": [{"a": f"Show {i}", "clip": {"url": "https://audio.example/x.m4a", "start": 1}} for i in range(5)]}
        src = self.app.store.save_draft(draft("Wip", [pics, tunes]))
        target = self.app.store.save_set(sample_set("Target"))
        out = self.app.copy_category(target, src, 0)
        self.assertEqual(out, {"id": target, "name": "Pics"})
        cat = self.app.store.get_set(target)["categories"][-1]
        self.assertEqual([q["img"]["file"] for q in cat["qs"]], [f"{v}.jpg" for v in qs.VALUES])
        self.assertTrue((root / target / cat["media"] / "200.jpg").is_file())
        out = self.app.copy_category(target, src, 1)
        cat = self.app.store.get_set(target)["categories"][-1]
        self.assertEqual([q["clip"]["file"] for q in cat["qs"]], [f"{v}.wav" for v in qs.VALUES])
        self.assertTrue((root / target / cat["clips"] / "200.wav").is_file())
        self.assertNotIn("note", out)
        # A picture that can't be downloaded is reported
        bad = {"name": "Bad", "type": "still", "qs": [{"a": f"B{i}", "h": "x", "img": {"url": f"https://img.example/{i}.jpg"}} for i in range(5)]}
        bad["qs"][0]["img"]["url"] = "https://img.example/dead.jpg"
        src2 = self.app.store.save_draft(draft("Wip2", [bad]))
        real_cached = qs.cached_image
        def cached(url, *a, **k):
            if "dead" in url:
                raise qs.ApiError(502, "no")
            return real_cached(url, *a, **k)
        qs.cached_image = cached
        self.addCleanup(setattr, qs, "cached_image", real_cached)
        self.assertEqual(self.app.copy_category(target, src2, 0)["note"], "No image could be saved for B0.")

    def test_copy_category_to_a_full_set_is_refused(self):
        src = self.app.store.save_set(self.folder_set("Source", "still", "pics"))
        self.write_files(src, {"pics": ".jpg"})
        cats = [{"name": f"C{c}", "qs": []} for c in range(qs.MAX_CATS)]
        full = self.app.store.save_draft(draft("Full", cats))
        with self.assertRaises(qs.ApiError) as ctx:
            self.app.copy_category(full, src, 1)
        self.assertEqual((ctx.exception.status, str(ctx.exception)), (400, "That question set is full."))
        self.assertFalse((self.app.store.root / full / "pics").exists())
        self.assertEqual(len(self.app.store.get_draft(full)["categories"]), qs.MAX_CATS)

    def test_a_category_copied_into_a_draft_is_one_of_its_chosen_categories(self):
        src = self.app.store.save_set(self.folder_set("Source", "still", "pics"))
        self.write_files(src, {"pics": ".jpg"})
        body = draft("Half", [{"name": "Cat", "qs": []}, {"name": "Pics", "qs": []}])
        body["editor"].update({"ideas": [{"name": "Cat", "own": True, "example": {"q": "", "a": ""}}, {"name": "Unused", "example": {"q": "", "a": ""}}], "chosen": [0]})
        dest = self.app.store.save_draft(body)
        self.assertEqual(self.app.copy_category(dest, src, 1)["name"], "Pics (2)")
        self.assertEqual(self.app.copy_category(dest, src, 2)["name"], "Cat 1")
        editor = self.app.store.get_draft(dest)["editor"]
        self.assertEqual(editor["ideas"][2:], [{"name": "Pics (2)", "type": "still", "own": True, "example": {"q": "", "a": ""}},
                                               {"name": "Cat 1", "own": True, "example": {"q": "", "a": ""}}])
        self.assertEqual(editor["chosen"], [0, 2, 3])
        # A draft without chosen ideas gets them from its categories when opened
        plain = self.app.store.save_draft(draft("Plain", [{"name": "Cat", "qs": []}]))
        self.app.copy_category(plain, src, 1)
        self.assertNotIn("ideas", self.app.store.get_draft(plain)["editor"])


class JeopardyTests(unittest.TestCase):
    FILE = {
        "Alpha": {"200": [{"q": f"A{i}?", "a": f"a{i}"} for i in range(14)], "400": [{"q": "A400?", "a": "x", "us-specific": True}]},
        "Beta Words": {"200": [{"q": "B1?", "a": "b1"}, {"q": "B2?", "a": "b2"}]},
        "Gamma": {"1000": [{"q": "G1?", "a": "g1"}]},
    }

    def setUp(self):
        self.dir = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.dir)
        (self.dir / "jeopardy_real_questions.json").write_text(json.dumps(self.FILE))
        self.app = qs.App(self.dir)
        self.calls = []
        self.reply = None
        for name, fake in (("find_ai", lambda: "claude"), ("run_ai", self.fake_ai)):
            patch = mock.patch.object(qs, name, fake)
            patch.start()
            self.addCleanup(patch.stop)

    def fake_ai(self, prompt, **kw):
        self.calls.append((prompt, kw))
        return self.reply

    def test_jeopardy_loads_and_matches_names(self):
        data = self.app.jeopardy()
        self.assertEqual(list(data), ["Alpha", "Beta Words", "Gamma"])
        self.assertEqual(qs.jeopardy_match("  beta WORDS ", data), "Beta Words")
        self.assertIsNone(qs.jeopardy_match("Beta", data))
        self.assertIsNone(qs.jeopardy_match("", data))

    def test_jeopardy_missing_file_is_empty(self):
        (self.dir / "jeopardy_real_questions.json").unlink()
        self.assertEqual(self.app.jeopardy(), {})
        self.assertFalse(self.app.status()["jeopardy"])
        (self.dir / "jeopardy_real_questions.json").write_text("not json")
        self.assertEqual(self.app.jeopardy(), {})

    def test_status_reports_jeopardy(self):
        self.assertIs(self.app.status()["jeopardy"], True)
        (self.dir / "jeopardy_real_questions.json").write_text("{}")
        self.assertIs(self.app.status()["jeopardy"], False)

    def test_jeopardy_categories_keeps_only_file_names_and_tops_up(self):
        self.reply = '{"categories": ["Gamma", "Made Up", "Gamma"]}'
        out = self.app.jeopardy_categories({"group": "friends", "wish": "words", "count": 3})
        names = [c["name"] for c in out["categories"]]
        self.assertEqual((names, out["ai"]), (["Alpha", "Beta Words", "Gamma"], True))
        self.assertEqual({c["name"]: c["count"] for c in out["categories"]}, {"Alpha": 15, "Beta Words": 2, "Gamma": 1})
        prompt, kw = self.calls[0]
        self.assertIn("Beta Words", prompt)
        self.assertNotIn("A1?", prompt)
        self.assertEqual((kw["tier"], kw["effort"], kw.get("need", ())), ("small", "low", ()))

    def test_jeopardy_categories_without_ai_go_biggest_first_and_skip_exclude(self):
        qs.find_ai = lambda: None
        out = self.app.jeopardy_categories({"exclude": ["gamma"], "count": 12})
        self.assertEqual(([c["name"] for c in out["categories"]], out["ai"]), (["Alpha", "Beta Words"], False))
        self.assertEqual(self.calls, [])

    def test_jeopardy_categories_all_lists_every_name(self):
        self.assertEqual(self.app.jeopardy_categories({"all": True}), {"names": ["Alpha", "Beta Words", "Gamma"]})
        self.assertEqual(self.calls, [])

    def test_jeopardy_questions_by_level_skip_used_and_avoid(self):
        qs.find_ai = lambda: None
        out = self.app.jeopardy_questions({"category": "beta words", "points": 200})
        self.assertEqual((sorted(o["q"] for o in out["options"]), out["level"]), (["B1?", "B2?"], 2))
        self.assertEqual(out["options"][0]["points"], 200)
        used = sample_set("Used")
        used["categories"][1]["qs"][0]["q"] = "B1?"
        self.app.store.save_set(used)
        out = self.app.jeopardy_questions({"category": "Beta Words", "points": 200, "avoid": ["b2?"]})
        self.assertEqual((out["options"], out["level"]), ([], 0))
        out = self.app.jeopardy_questions({"category": "Alpha", "points": 400})
        self.assertEqual(out["options"], [{"q": "A400?", "a": "x", "points": 400, "us": True}])
        out = self.app.jeopardy_questions({"category": "Alpha", "points": 200, "count": 10})
        self.assertEqual((len(out["options"]), out["level"]), (10, 14))
        self.assertEqual({o["q"] for o in out["options"]}, {f"A{i}?" for i in range(10)})
        self.assertTrue(all("us" not in o for o in out["options"]))

    def test_jeopardy_questions_ai_picks_by_index(self):
        self.reply = '{"picks": [13, 99, 13, 2, "x"]}'
        out = self.app.jeopardy_questions({"category": "Alpha", "points": 200, "count": 3})
        self.assertEqual([o["q"] for o in out["options"]][:2], ["A13?", "A2?"])
        self.assertEqual((len(out["options"]), out["level"]), (3, 14))
        prompt, kw = self.calls[0]
        self.assertIn("13: A13?", prompt)
        self.assertEqual((kw["tier"], kw["effort"], kw.get("need", ())), ("small", "low", ()))
        self.reply = "nonsense"
        out = self.app.jeopardy_questions({"category": "Alpha", "points": 200, "count": 3})
        self.assertEqual(len(out["options"]), 3)

    def test_jeopardy_questions_unknown_category_is_404(self):
        with self.assertRaises(qs.ApiError) as ctx:
            self.app.jeopardy_questions({"category": "Nope", "points": 200})
        self.assertEqual((ctx.exception.status, str(ctx.exception)), (404, "That category isn't in the Jeopardy questions."))

    def test_clean_category_keeps_the_jeopardy_link(self):
        cat = {"name": "Mine", "jeopardy": " Alpha ", "qs": []}
        self.assertEqual(qs.clean_category(cat, tolerant=True)["jeopardy"], "Alpha")
        self.assertNotIn("jeopardy", qs.clean_category({"name": "Mine", "jeopardy": 3, "qs": []}, tolerant=True))


class HttpTests(unittest.TestCase):
    """Runs the real HTTP handler on a free local port."""

    @classmethod
    def setUpClass(cls):
        import threading
        cls.dir = Path(tempfile.mkdtemp())
        (cls.dir / "index.html").write_text("<title>Quiz</title><script></script></html>")
        os.environ["QUIZ_CLAUDE_CMD"] = json.dumps(FAKE)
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
        os.environ.pop("QUIZ_CLAUDE_CMD", None)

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

    def test_a_busy_moviestillsdb_answers_503_with_retry(self):
        from urllib.error import HTTPError
        qs.MSDB_FILMS.clear()
        busy = HTTPError(qs.MSDB + "/api/search", 429, "Too Many Requests", {"Retry-After": "60"}, None)
        with mock.patch.dict(MSDB, {"search": busy}):
            status, out = self.call("POST", "/api/images/find", {"type": "still", "a": "Jaws", "source": "msdb"})
        self.assertEqual(status, 503)
        self.assertEqual(out, {"error": "MovieStillsDB is busy. Trying again shortly.", "retry": True, "after": 60})
        status, out = self.call("POST", "/api/images/find", {"type": "nothing", "a": "Jaws"})
        self.assertEqual(status, 400)
        self.assertNotIn("retry", out)

    def test_draft_over_http(self):
        status, out = self.call("POST", "/api/sets", {**draft_body("Http Draft"), "draft": True})
        self.assertEqual(status, 200)
        status, data = self.call("GET", f"/api/sets/{out['id']}")
        self.assertIs(data["draft"], True)
        status, _ = self.call("PUT", "/api/settings/set", {"set": out["id"]})
        self.assertEqual(status, 400)

    def test_copy_category_over_http(self):
        _, src = self.call("POST", "/api/sets", sample_set("Http Source"))
        _, dest = self.call("POST", "/api/sets", {**draft_body("Http Target"), "draft": True})
        status, out = self.call("POST", f"/api/sets/{dest['id']}/copy-category", {"from": src["id"], "cat": 2})
        self.assertEqual((status, out), (200, {"id": dest["id"], "name": "Cat 1"}))
        _, data = self.call("GET", f"/api/sets/{dest['id']}")
        self.assertEqual(data["categories"][-1]["name"], "Cat 1")
        status, out = self.call("POST", f"/api/sets/{dest['id']}/copy-category", {"from": src["id"], "cat": 40})
        self.assertEqual(status, 400)
        status, _ = self.call("POST", f"/api/sets/{dest['id']}/copy-category", {"from": src["id"], "cat": 2}, header=False)
        self.assertEqual(status, 403)

    def test_suggestions_over_http(self):
        status, out = self.call("POST", "/api/ai/suggestions", {"category": {"name": "Cat"}, "count": 3, "points": 200})
        self.assertEqual(status, 200)
        self.assertEqual(len(out["options"]), 3)

    def test_preview_audio_is_served_as_wav(self):
        import urllib.error
        import urllib.request
        url = self.base + "/api/clips/audio?url=https%3A%2F%2Faudio-ssl.itunes.apple.com%2Fx.m4a"
        with self.assertRaises(urllib.error.HTTPError) as ctx:
            urllib.request.urlopen(url)
        self.assertEqual(ctx.exception.code, 403)
        with urllib.request.urlopen(urllib.request.Request(url, headers={"X-Quiz": "1"})) as res:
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

    def test_delete_all_sets_over_http(self):
        self.call("POST", "/api/sets", sample_set("Http A"))
        self.call("POST", "/api/sets", {**draft_body("Http B"), "draft": True})
        status, out = self.call("DELETE", "/api/sets")
        self.assertEqual(status, 200)
        self.assertEqual(out["kept"], 0)
        self.assertGreaterEqual(out["deleted"], 2)
        self.assertEqual(self.call("GET", "/api/sets")[1], {"sets": []})
        self.assertEqual(self.call("DELETE", "/api/sets", header=False)[0], 403)

    def test_invalid_set_gives_400(self):
        status, out = self.call("POST", "/api/sets", {"name": "x", "categories": []})
        self.assertEqual(status, 400)
        self.assertIn("1 to 12 categories", out["error"])

    def test_set_with_one_category_saves(self):
        one = {"name": "Just One", "categories": [{"name": "Cat", "qs": [{"q": f"Q{i}?", "a": f"A{i}"} for i in range(5)]}]}
        status, out = self.call("POST", "/api/sets", one)
        self.assertEqual(status, 200, out)
        self.assertEqual(len(self.call("GET", f"/api/sets/{out['id']}")[1]["categories"]), 1)

    def test_upload_over_http(self):
        import base64
        import urllib.request
        for f in qs.IMAGE_CACHE.glob("*"):
            f.unlink()
        self.addCleanup(lambda: [f.unlink() for f in qs.IMAGE_CACHE.glob("*")])
        body = {"data": base64.b64encode(STILL_JPEG).decode(), "name": "frame.jpg"}
        self.assertEqual(self.call("POST", "/api/images/upload", body, header=False)[0], 403)
        status, out = self.call("POST", "/api/images/upload", body)
        self.assertEqual(status, 200)
        self.assertRegex(out["url"], r"^upload:[0-9a-f]{16}$")
        self.assertTrue(list((self.dir / "my-data" / "sets" / "uploads").glob(out["url"][7:] + ".jpg")))
        with urllib.request.urlopen(self.base + "/api/images/file?url=" + out["url"]) as res:
            self.assertEqual((res.headers["Content-Type"], res.read()), ("image/jpeg", STILL_JPEG))
        status, out = self.call("POST", "/api/images/upload", {"data": base64.b64encode(b"text").decode()})
        self.assertEqual(status, 400)


class PictureRouteTests(unittest.TestCase):
    """GET /api/images/file serves pictures it already has without the header, and downloads or saves only with it."""

    def setUp(self):
        self.dir = Path(tempfile.mkdtemp())
        self.app = qs.App(self.dir)
        self.addCleanup(shutil.rmtree, self.dir)
        self.url = "https://img.example/side-effect.jpg"
        key = qs.hashlib.sha1(self.url.encode()).hexdigest()[:16]
        clear = lambda: [f.unlink() for f in qs.IMAGE_CACHE.glob(f"{key}.*")]
        clear()
        self.addCleanup(clear)

    def get(self, url, header, headers=None):
        from urllib.parse import quote
        handler = qs.Handler.__new__(qs.Handler)
        handler.app, handler.headers = self.app, headers if headers is not None else {"X-Quiz": "1"} if header else {}
        handler.path = "/api/images/file?url=" + quote(url, safe="")
        return handler._api("GET")

    def test_a_new_link_is_downloaded_only_with_the_header(self):
        fetched = []
        with mock.patch.object(qs, "fetch", lambda url, *a, **k: fetched.append(url) or fake_fetch(url, *a, **k)):
            with self.assertRaises(qs.ApiError) as ctx:
                self.get(self.url, header=False)
            self.assertEqual(ctx.exception.status, 403)
            self.assertEqual(fetched, [])
            self.assertEqual(self.get(self.url, header=True).read_bytes(), STILL_JPEG)
            # Once cached it is served to an <img> without the header
            self.assertEqual(self.get(self.url, header=False).read_bytes(), STILL_JPEG)
        self.assertEqual(fetched, [self.url])

    def test_a_same_origin_img_may_download_a_new_link(self):
        fetched = []
        with mock.patch.object(qs, "fetch", lambda url, *a, **k: fetched.append(url) or fake_fetch(url, *a, **k)):
            for site in ("cross-site", "same-site", "none"):
                with self.assertRaises(qs.ApiError) as ctx:
                    self.get(self.url, False, {"Sec-Fetch-Site": site})
                self.assertEqual(ctx.exception.status, 403, site)
            self.assertEqual(fetched, [])
            self.assertEqual(self.get(self.url, False, {"Sec-Fetch-Site": "same-origin"}).read_bytes(), STILL_JPEG)
        self.assertEqual(fetched, [self.url])

    def test_a_data_link_is_saved_only_with_the_header(self):
        import base64
        data = "data:image/jpeg;base64," + base64.b64encode(STILL_JPEG).decode()
        with self.assertRaises(qs.ApiError) as ctx:
            self.get(data, header=False)
        self.assertEqual(ctx.exception.status, 403)
        self.assertFalse(self.app.uploads.exists())
        self.assertEqual(self.get(data, header=True).read_bytes(), STILL_JPEG)
        self.assertEqual(len(list(self.app.uploads.iterdir())), 1)

    def test_an_upload_is_served_without_the_header(self):
        link = qs.store_upload(STILL_JPEG, self.app.uploads)
        self.assertEqual(self.get(link, header=False).read_bytes(), STILL_JPEG)
        with self.assertRaises(qs.ApiError) as ctx:
            self.get("upload:0123456789abcdef", header=False)
        self.assertEqual(ctx.exception.status, 502)


class UploadCleanupTests(unittest.TestCase):
    """Pictures from this computer are removed once no set, draft or kept set uses them."""

    def setUp(self):
        self.dir = Path(tempfile.mkdtemp())
        self.app = qs.App(self.dir)
        self.addCleanup(shutil.rmtree, self.dir)
        self.app.uploads.mkdir()
        self.keys = {n: f"{n:016x}" for n in range(1, 6)}
        for key in self.keys.values():
            (self.app.uploads / f"{key}.jpg").write_bytes(b"jpg")
        (self.app.uploads / ".part-x").write_bytes(b"part")

    def pics(self, *ns):
        return {"name": "Pics", "type": "still", "qs": [{"a": f"Film {i}", "img": {"url": f"upload:{self.keys[ns[i % len(ns)]]}"}} for i in range(5)]}

    def finished(self, name, *ns):
        data = sample_set(name)
        data["categories"][1] = self.pics(*ns)
        return self.app.store.save_set(data)

    def left(self):
        return {n for n, key in self.keys.items() if (self.app.uploads / f"{key}.jpg").exists()}

    def played(self, *sids):
        self.app.write_save({"players": [], "teams": [], "games": [{"set": {"id": s}} for s in sids]})

    def test_deleting_a_set_removes_only_its_unused_uploads(self):
        a = self.finished("A", 1, 2)
        self.app.store.save_draft(draft("B", [self.pics(2)]))
        kept = self.finished("C", 3)
        self.played(kept)
        self.app.delete_set(a)
        self.assertEqual(self.left(), {2, 3, 4, 5})
        self.assertEqual(self.app.delete_set(kept), {"ok": True, "kept": True})
        self.assertEqual(self.left(), {2, 3, 4, 5})
        self.assertTrue((self.app.uploads / ".part-x").exists())

    def test_deleting_a_draft_removes_its_uploads(self):
        sid = self.app.store.save_draft(draft("B", [self.pics(4)]))
        self.finished("A", 1)
        self.app.delete_set(sid)
        self.assertEqual(self.left(), {1, 2, 3, 5})

    def test_delete_all_keeps_only_the_uploads_of_kept_sets(self):
        self.finished("A", 1)
        self.app.store.save_draft(draft("B", [self.pics(2)]))
        kept = self.finished("C", 3)
        self.played(kept)
        self.app.delete_all_sets()
        self.assertEqual(self.left(), {3})
        # Clear all data: the history is emptied first, then every set goes
        self.played()
        self.app.delete_all_sets()
        self.assertEqual(self.left(), set())

    def test_delete_all_over_http_cleans_uploads(self):
        import io
        self.finished("A", 1)
        handler = qs.Handler.__new__(qs.Handler)
        handler.app, handler.path, handler.headers = self.app, "/api/sets", {"X-Quiz": "1"}
        handler._api("DELETE")
        self.assertEqual(self.left(), set())


class RenamedDraftTests(unittest.TestCase):
    def setUp(self):
        self.dir = Path(tempfile.mkdtemp())
        self.app = qs.App(self.dir)
        self.addCleanup(shutil.rmtree, self.dir)

    def test_finishing_a_renamed_draft_keeps_its_copied_pictures(self):
        root = self.app.store.root
        src_data = sample_set("Source")
        src_data["categories"][1] = {"name": "Pics", "type": "still", "media": "pics",
                                     "qs": [{"a": f"Film {i}", "h": "1999", "img": {"url": f"https://img.example/{i}.jpg", "file": f"{v}.jpg", "checked": True}}
                                            for i, v in enumerate(qs.VALUES)]}
        src = self.app.store.save_set(src_data)
        (root / src / "pics").mkdir()
        for v in qs.VALUES:
            (root / src / "pics" / f"{v}.jpg").write_bytes(f"copied-{v}".encode())
        cats = [{"name": f"Cat {c}", "qs": [{"q": f"Q{c}{i}?", "a": f"A{c}{i}"} for i in range(5)]} for c in range(5)]
        sid = self.app.store.save_draft(draft("Half", cats))
        self.app.copy_category(sid, src, 1)
        data = self.app.store.get_draft(sid)
        downloads = []
        with mock.patch.object(qs, "cached_image", lambda url, *a, **k: downloads.append(url) or (_ for _ in ()).throw(qs.ApiError(502, "no"))):
            out = self.app.save_set({"name": "Office Party", "categories": data["categories"]}, sid)
        self.assertEqual(out["id"], "office-party")
        self.assertFalse((root / sid).exists())
        self.assertEqual(downloads, [])
        cat = self.app.store.get_set("office-party")["categories"][-1]
        self.assertEqual([q["img"]["file"] for q in cat["qs"]], [f"{v}.jpg" for v in qs.VALUES])
        self.assertEqual((root / "office-party" / cat["media"] / "200.jpg").read_bytes(), b"copied-200")


class PromptPieceTests(unittest.TestCase):
    def setUp(self):
        self.dir = Path(tempfile.mkdtemp())
        self.app = qs.App(self.dir)
        self.addCleanup(shutil.rmtree, self.dir)

    def test_type_notes_are_shared_by_both_prompts(self):
        self.assertEqual(set(qs.TYPE_NOTES), {"music", "choice", *qs.SPECIAL_TYPES})
        for kind, note in qs.TYPE_NOTES.items():
            bodies = []
            def ask(task, body, shape, quality=None, **k):
                bodies.append(body)
                return {"options": [{"q": "Q?", "a": "A", "points": 200}]}
            self.app._ask = ask
            self.app.ai_alternatives({"category": {"name": "C", "type": kind}, "points": 200})
            self.app._suggest({"category": {"name": "C", "type": kind}}, 1, 200)
            self.assertEqual(len(bodies), 2)
            for body in bodies:
                self.assertIn(note, body)
                self.assertEqual(sum(n in body for n in qs.TYPE_NOTES.values()), 1, kind)
        self.app._ask = lambda task, body, shape, quality=None, **k: {"options": [{"q": "Q?", "a": "A"}]}
        self.app.ai_alternatives({"category": {"name": "C", "type": ["odd"]}, "points": 200})

    def test_skill_rules_leave_out_reading_the_sets(self):
        rules = qs.skill_rules()
        self.assertIn("## 3. Draft the questions", rules)
        self.assertNotIn("read every set", rules)
        self.assertNotIn("No repeats", rules)


class ThemeScopeTests(unittest.TestCase):
    """What each AI tool may write during a theme run, as it is now."""

    def setUp(self):
        self.dir = Path(tempfile.mkdtemp())
        self.app = qs.App(self.dir)
        self.addCleanup(shutil.rmtree, self.dir)

    def test_theme_write_scope_per_tool(self):
        seen = {}
        def run_ai(prompt, **kw):
            seen.update(kw)
            raise qs.ApiError(502, "stop")
        with mock.patch.object(qs, "run_ai", run_ai):
            with self.assertRaises(qs.ApiError):
                self.app.theme({"description": "Halloween night"})
        self.assertEqual((seen["need"], seen["files"], seen["cwd"]), (("read", "write"), ("themes/halloween-night.js",), self.dir))
        cmd = lambda tool: qs.ai_command(tool, "P", seen["need"], seen["cwd"], (), (), None, None, None, seen["files"], self.dir / "out")
        with mock.patch.object(qs, "ai_cmd", lambda tool: [tool]):
            claude, codex, copilot, gemini = (cmd(t) for t in ("claude", "codex", "copilot", "gemini"))
        # Claude may write only the theme file
        self.assertEqual(claude[claude.index("--allowedTools") + 1:], ["Read", "Write(themes/halloween-night.js)", "Edit(themes/halloween-night.js)"])
        self.assertNotIn("--permission-mode", claude)
        # The others may write anywhere in the project
        self.assertEqual(codex[codex.index("--sandbox") + 1], "workspace-write")
        self.assertIn("--allow-tool=write", copilot)
        self.assertEqual(copilot[copilot.index("--allow-tool=write") + 2], str(self.dir))
        self.assertEqual(gemini[gemini.index("--approval-mode") + 1], "auto_edit")


class CurlFallbackTests(unittest.TestCase):
    """fetch uses curl when Python's own download fails."""

    def fetch(self, run_result=0, **kw):
        calls = []
        def run(cmd, **_):
            calls.append(cmd)
            return mock.Mock(returncode=run_result, stdout=b"bytes", stderr=b"curl: (22) failed")
        failing = mock.Mock(open=mock.Mock(side_effect=OSError("ssl")))
        with mock.patch.object(qs, "urlopen", side_effect=OSError("ssl")), \
                mock.patch.object(qs, "build_opener", return_value=failing), \
                mock.patch.object(qs, "check_public", lambda url: None), \
                mock.patch.object(qs.shutil, "which", lambda name: "/usr/bin/curl"), \
                mock.patch.object(qs.subprocess, "run", run):
            out = REAL_FETCH("https://img.example/a.jpg", 20, {"Referer": "x"}, **kw)
        return out, calls[0]

    def test_picture_downloads_follow_no_redirects_and_stop_at_the_limit(self):
        out, cmd = self.fetch(limit=1000, public_only=True)
        self.assertEqual(out, b"bytes")
        self.assertIn("-fsS", cmd)
        self.assertNotIn("-fsSL", cmd)
        self.assertEqual(cmd[cmd.index("--max-filesize") + 1], "1000")
        self.assertEqual(cmd[cmd.index("--max-redirs") + 1], "0")
        self.assertEqual(cmd[cmd.index("-H") + 1], "Referer: x")
        self.assertEqual(cmd[-1], "https://img.example/a.jpg")

    def test_other_downloads_follow_redirects(self):
        _, cmd = self.fetch()
        self.assertIn("-fsSL", cmd)
        self.assertNotIn("--max-redirs", cmd)

    def test_a_failed_curl_raises(self):
        with self.assertRaises(OSError) as ctx:
            self.fetch(run_result=22, limit=1000, public_only=True)
        self.assertIn("curl: (22)", str(ctx.exception))


class HostCheckTests(unittest.TestCase):
    """The helper answers only requests for this computer, and serves only the game's files."""

    @classmethod
    def setUpClass(cls):
        import threading
        cls.dir = Path(tempfile.mkdtemp())
        cls.addClassCleanup(shutil.rmtree, cls.dir)
        files = {"index.html": "<title>Quiz</title>", "my-data/save.js": "window.QUIZ_SAVE = {};",
                 "jeopardy_real_questions.json": "[]", "themes/christmas.js": "x", "themes/index.js": "x", "sounds/ui-sounds.js": "x",
                 "my-data/sets/index.js": "x", "my-data/sets/a/set.js": "x", "my-data/sets/a/pics/200.jpg": "x",
                 ".git/config": "secret", ".claude/settings.local.json": "secret", "quiz-server.py": "secret",
                 "README.md": "secret", "backups/old.js": "secret", "docs/plan.md": "secret", "tmdb-key.txt": "secret",
                 "my-data/sets/.hidden": "secret", "my-data/sets/tmdb-key.txt": "secret", "themes/.env": "secret"}
        for name, text in files.items():
            (cls.dir / name).parent.mkdir(parents=True, exist_ok=True)
            (cls.dir / name).write_text(text)
        app = qs.App(cls.dir)
        handler = type("TestHandler", (qs.Handler,), {"app": app})
        try:
            cls.server = qs.ThreadingHTTPServer(("127.0.0.1", 0), handler)
        except OSError as err:
            raise unittest.SkipTest(f"local ports are not available here: {err}")
        cls.port = cls.server.server_address[1]
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()
        cls.addClassCleanup(cls.server.shutdown)

    def call(self, path, host=None, method="GET", headers=None):
        import http.client
        conn = http.client.HTTPConnection("127.0.0.1", self.port, timeout=10)
        try:
            conn.putrequest(method, path, skip_host=True)
            if host is not False:
                conn.putheader("Host", host or f"127.0.0.1:{self.port}")
            for k, v in (headers or {}).items():
                conn.putheader(k, v)
            conn.endheaders()
            res = conn.getresponse()
            return res.status, res.read()
        finally:
            conn.close()

    def test_local_hosts_are_answered(self):
        for host in (f"127.0.0.1:{self.port}", f"localhost:{self.port}", f"LOCALHOST:{self.port}", f"[::1]:{self.port}"):
            self.assertEqual(self.call("/api/status", host)[0], 200, host)
            self.assertEqual(self.call("/index.html", host)[0], 200, host)

    def test_other_hosts_are_refused(self):
        for host in ("attacker.example", f"attacker.example:{self.port}", "127.0.0.1", "localhost:1", f"127.0.0.1.attacker.example:{self.port}", False):
            self.assertEqual(self.call("/api/status", host)[0], 403, host)
            self.assertEqual(self.call("/index.html", host)[0], 403, host)
            self.assertEqual(self.call("/index.html", host, method="HEAD")[0], 403, host)
            self.assertEqual(self.call("/api/settings/name", host, method="PUT", headers={"X-Quiz": "1"})[0], 403, host)
            self.assertEqual(self.call("/api/sets", host, method="DELETE", headers={"X-Quiz": "1"})[0], 403, host)
        self.assertTrue((self.dir / "my-data" / "sets" / "a" / "set.js").exists())

    def test_only_the_game_files_are_served(self):
        for path in ("/", "/index.html", "/save_file.js?v=1", "/jeopardy_real_questions.json", "/themes/christmas.js",
                     "/themes/index.js?v=2", "/question-sets/index.js", "/question-sets/a/set.js", "/question-sets/a/pics/200.jpg", "/sounds/ui-sounds.js"):
            self.assertEqual(self.call(path)[0], 200, path)
        for path in ("/.git/config", "/.claude/settings.local.json", "/quiz-server.py", "/README.md", "/backups/old.js",
                     "/docs/plan.md", "/tmdb-key.txt", "/question-sets/.hidden", "/question-sets/tmdb-key.txt", "/themes/.env",
                     "/themes/../quiz-server.py", "/themes/%2e%2e/README.md", "/themes/", "/question-sets/", "/question-sets/a/",
                     "/.git/", "/nothing.js"):
            status, body = self.call(path)
            self.assertEqual(status, 404, path)
            self.assertNotIn(b"secret", body, path)


class FilmAnswerTests(unittest.TestCase):
    def test_year_from_the_hint_goes_after_the_title(self):
        self.assertEqual(qs.film_answer("Frozen", "2013: Elsa builds her ice palace"), ("Frozen (2013)", None))

    def test_answer_with_its_year_keeps_it_and_drops_the_old_year_hint(self):
        self.assertEqual(qs.film_answer("Titanic (1997)", "1997, Jack and Rose"), ("Titanic (1997)", None))

    def test_hint_without_a_year_stays(self):
        self.assertEqual(qs.film_answer("Up", "the balloon house"), ("Up", "the balloon house"))

    def test_clean_question_puts_the_year_in_the_title(self):
        out = qs.clean_question({"a": "Psycho", "h": "1960, the shower scene"}, "still")
        self.assertEqual(out["a"], "Psycho (1960)")
        self.assertNotIn("h", out)

    def test_only_logos_and_movie_frames_drop_their_extra_details(self):
        self.assertNotIn("h", qs.clean_question({"a": "Nike", "h": "Sportswear"}, "logo"))
        self.assertNotIn("h", qs.clean_question({"a": "Up (2009)", "h": "the balloon house"}, "still"))
        for kind in ("zoom", "figure", "theme", None):
            self.assertEqual(qs.clean_question({"q": "Q?", "a": "Paris", "h": "Capital"}, kind).get("h"), "Capital", kind)

    def test_saved_ideas_of_logos_lose_their_extra_details(self):
        cats = [{"name": "Brands", "type": "logo"}, {"name": "Shapes", "type": "figure"}]
        idea = lambda: {"a": "X", "h": "Detail", "points": 200}
        sugg = [{"name": n, "list": [idea()], "hidden": [idea()], "jeo": {"200": {"list": [idea()], "level": 1}}} for n in ("Brands", "Shapes")]
        out = {e["name"]: e for e in qs.clean_suggestions(sugg, cats)}
        self.assertEqual([x.get("h") for x in (*out["Brands"]["list"], *out["Brands"]["hidden"], *out["Brands"]["jeo"]["200"]["list"])], [None] * 3)
        self.assertEqual(out["Shapes"]["list"][0]["h"], "Detail")

    def test_saved_sets_keep_the_image_links_found_for_their_questions(self):
        q = {"a": "Paris", "imgs": ["https://a.example/1.jpg", "https://a.example/1.jpg", "file:///etc/passwd", 7], "imgsFrom": "web"}
        self.assertEqual(qs.clean_question(q, "zoom"), {"a": "Paris", "imgs": ["https://a.example/1.jpg"], "imgsFrom": "web"})
        still = qs.clean_question({"a": "Jaws (1975)", "imgsBy": {"msdb": ["https://m.example/a.jpg"], "tmdb": [], "evil": ["https://x.example/b.jpg"]}}, "still")
        self.assertEqual(still["imgsBy"], {"msdb": ["https://m.example/a.jpg"]})
        self.assertEqual(qs.clean_question({"a": "X", "imgsHidden": ["https://a.example/bad.jpg", 3]}, "zoom")["imgsHidden"], ["https://a.example/bad.jpg"])
        self.assertEqual(qs.clean_question({"a": "X", "imgsFav": ["https://a.example/good.jpg", "ftp://x", 3]}, "zoom")["imgsFav"], ["https://a.example/good.jpg"])
        self.assertNotIn("imgs", qs.clean_question({"a": "Song", "h": "Artist", "imgs": ["https://a.example/1.jpg"]}, "music"))
        self.assertEqual(len(qs.clean_question({"a": "X", "imgs": [f"https://a.example/{i}.jpg" for i in range(99)]}, "logo")["imgs"]), qs.MAX_FOUND)

    def test_saved_sets_keep_their_category_ideas(self):
        data = {"name": "S", "categories": [], "catIdeas": {
            "ai": [{"name": "Rivers", "type": "zoom", "example": {"q": "Q?", "a": "A"}, "extra": 1}, {"name": "Odd", "type": "nope"}, {"name": "TV", "type": "theme"}, {"name": " "}, "x"],
            "jeo": {"list": [{"name": "POTPOURRI", "count": 40}, {"name": "X", "count": True}, {}], "shown": ["POTPOURRI", 3]}}}
        out = qs.clean_set(data)["catIdeas"]
        self.assertEqual(out["ai"], [{"name": "Rivers", "type": "zoom", "example": {"q": "Q?", "a": "A"}}, {"name": "Odd"}, {"name": "TV", "type": "music"}])
        self.assertEqual(out["jeo"], {"list": [{"name": "POTPOURRI", "count": 40}, {"name": "X", "count": 0}], "shown": ["POTPOURRI"]})
        self.assertNotIn("catIdeas", qs.clean_set({"name": "S", "categories": [], "catIdeas": {"ai": [], "jeo": {}}}))

    def test_set_types_lists_each_kind_once_in_order(self):
        cats = [{"type": "logo"}, {}, {"type": "theme"}, {"type": "logo"}, {"type": "music"}, {"type": None}]
        self.assertEqual(qs.set_types(cats), ["", "music", "logo"])

    def test_film_title_splits_title_and_year(self):
        self.assertEqual(qs.film_title("Mamma Mia! (2008)"), ("Mamma Mia!", "2008"))
        self.assertEqual(qs.film_title("Mamma Mia!"), ("Mamma Mia!", ""))


class DuckDuckGoTests(unittest.TestCase):
    RESULTS = [{"image": "https://a.example/small.jpg", "width": 300, "height": 200},
               {"image": "http://a.example/plain.png", "width": 900, "height": 900},
               {"image": "https://a.example/big.jpg", "width": 1600, "height": 900},
               {"image": "https://a.example/cut.png", "width": 800, "height": 800},
               {"image": "https://a.example/big.jpg", "width": 1600, "height": 900}]

    def answer(self, asked, results=RESULTS, token=True):
        def fetch(url, *a, **k):
            asked.append(url)
            if "/i.js?" in url:
                return json.dumps({"results": results}).encode()
            return b"<script>vqd='4-123'</script>" if token else b"<html></html>"
        return fetch

    def test_zoom_photos_keep_large_https_links_once(self):
        asked = []
        with mock.patch.object(qs, "fetch", self.answer(asked)):
            links = qs.ddg_images("Eiffel Tower", "zoom")
        self.assertEqual(links, ["https://a.example/big.jpg", "https://a.example/cut.png"])
        self.assertIn("vqd=4-123", asked[1])
        self.assertIn("q=Eiffel+Tower", asked[1])

    def test_logos_add_the_word_logo_and_silhouettes_put_pngs_first(self):
        asked = []
        with mock.patch.object(qs, "fetch", self.answer(asked)):
            qs.ddg_images("Duracell", "logo")
            figure = qs.ddg_images("Pikachu", "figure")
        self.assertIn("q=Duracell+logo", asked[1])
        self.assertIn("q=Pikachu+png+transparent+background", asked[3])
        self.assertEqual(figure, ["https://a.example/cut.png", "https://a.example/small.jpg", "https://a.example/big.jpg"])

    def test_a_plain_search_asks_for_the_subject_alone(self):
        asked = []
        with mock.patch.object(qs, "fetch", self.answer(asked)):
            qs.ddg_images("Duracell", "logo", plain=True)
        self.assertIn("q=Duracell&", asked[1])

    def test_logos_put_old_versions_last_unless_the_category_names_a_period(self):
        logos = [{"image": f"https://a.example/{n}", "width": 800, "height": 400}
                 for n in ("Shell-Logo-1971-1995.png", "shell-old-logo.png", "Shell_logo.svg.png")]
        asked = []
        with mock.patch.object(qs, "fetch", self.answer(asked, logos)):
            now = qs.ddg_images("Shell", "logo")
            then = qs.ddg_images("Shell", "logo", qs.logo_period("80s Logos"))
        self.assertEqual(now[0], "https://a.example/Shell_logo.svg.png")
        self.assertEqual(then[0], "https://a.example/Shell-Logo-1971-1995.png")
        self.assertIn("q=Shell+logo+png+80s", asked[3])
        self.assertEqual([qs.logo_period(n) for n in ("Famous Logos", "Retro brands", "1990s logos", "Brands")], ["", "Retro", "1990s", ""])

    def test_no_token_or_no_answer_gives_nothing(self):
        with mock.patch.object(qs, "fetch", self.answer([], token=False)), mock.patch("sys.stderr"):
            self.assertEqual(qs.ddg_images("Paris", "zoom"), [])
        with mock.patch.object(qs, "fetch", side_effect=OSError("offline")), mock.patch("sys.stderr"):
            self.assertEqual(qs.ddg_images("Paris", "zoom"), [])

    def test_find_images_tries_duckduckgo_before_wikipedia(self):
        folder = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, folder)
        app = qs.App(folder)
        found = {"https://a.example/big.jpg": True}
        check = lambda kind, links, rejected: ([u for u in links if u in found], [False for u in links if u in found])
        with mock.patch.object(qs, "ddg_images", return_value=["https://a.example/big.jpg"]), \
             mock.patch.object(qs, "photo_links", side_effect=AssertionError("wikipedia asked")), \
             mock.patch.object(app, "check_images", check):
            self.assertEqual(app.find_images({"type": "zoom", "a": "Paris"})["images"], ["https://a.example/big.jpg"])
        with mock.patch.object(qs, "ddg_images", return_value=[]), \
             mock.patch.object(qs, "photo_links", return_value=["https://a.example/big.jpg"]), \
             mock.patch.object(app, "check_images", check):
            self.assertEqual(app.find_images({"type": "zoom", "a": "Paris"})["images"], ["https://a.example/big.jpg"])


class PhotoLinkTests(unittest.TestCase):
    def test_the_article_pictures_at_a_smaller_width_main_one_first(self):
        asked = []

        def answer(url, *a, **k):
            asked.append(url)
            if "prop=imageinfo" in url:
                return json.dumps({"query": {"pages": {"2": {"imageinfo": [{"url": "https://upload.wikimedia.org/x/Big.jpg", "thumburl": "https://upload.wikimedia.org/x/1280px-Big.jpg", "width": 4000}]},
                                                       "3": {"imageinfo": [{"url": "https://upload.wikimedia.org/x/Tiny.jpg", "width": 200}]}}}}).encode()
            return json.dumps({"query": {"pages": {"1": {"original": {"source": "https://upload.wikimedia.org/a/Tower.jpg?x=1"},
                                                         "images": [{"title": "File:Big.jpg"}, {"title": "File:Tiny.jpg"}, {"title": "File:Commons-logo.svg"}, {"title": "File:Flag of France.png"}]}}}}).encode()
        with mock.patch.object(qs, "fetch", answer):
            links = qs.photo_links("Eiffel Tower", "zoom")
        self.assertEqual(links, ["https://upload.wikimedia.org/a/Tower.jpg", "https://upload.wikimedia.org/x/1280px-Big.jpg"])
        info = next(u for u in asked if "prop=imageinfo" in u)
        self.assertIn("iiurlwidth=1280", info)
        self.assertNotIn("Flag", info)
        self.assertNotIn("search", "".join(asked))

    def test_silhouettes_keep_only_pngs(self):
        def answer(url, *a, **k):
            if "prop=imageinfo" in url:
                return json.dumps({"query": {"pages": {"2": {"imageinfo": [{"url": "https://upload.wikimedia.org/a/Mario.png", "width": 800}]}}}}).encode()
            return json.dumps({"query": {"pages": {"1": {"original": {"source": "https://upload.wikimedia.org/a/Photo.jpg"}, "images": [{"title": "File:Mario.png"}]}}}}).encode()
        with mock.patch.object(qs, "fetch", answer):
            self.assertEqual(qs.photo_links("Mario", "figure"), ["https://upload.wikimedia.org/a/Mario.png"])

    def test_a_missing_article_is_found_by_searching(self):
        asked = []

        def answer(url, *a, **k):
            asked.append(url)
            if "generator=search" in url:
                return json.dumps({"query": {"pages": {"5": {"original": {"source": "https://upload.wikimedia.org/a/Found.jpg"}}}}}).encode()
            return json.dumps({"query": {"pages": {"-1": {"missing": ""}}}}).encode()
        with mock.patch.object(qs, "fetch", answer):
            self.assertEqual(qs.photo_links("Eifel towr", "zoom"), ["https://upload.wikimedia.org/a/Found.jpg"])


class PrivateDataTests(unittest.TestCase):
    def setUp(self):
        self.dir = Path(tempfile.mkdtemp())
        sets = self.dir / "question-sets"
        qs.Store(sets).save_set(sample_set("Mock One"))
        (sets / "settings.js").write_text('window.QUIZ_SETTINGS = {"theme": "cozy-green"};\n')
        (self.dir / "saved-questions").mkdir()
        (self.dir / "saved-questions" / "questions.js").write_text('window.QUIZ_SAVED = [{"id": "s-abc123", "type": "", "q": "Q?", "a": "A", "tags": []}];\n')

    def test_first_run_copies_defaults(self):
        app = qs.App(self.dir)
        self.assertEqual([s["id"] for s in app.store.list_sets()], ["mock-one"])
        self.assertTrue((self.dir / "my-data" / "sets" / "settings.js").exists())
        self.assertEqual([q["id"] for q in app.saved()["questions"]], ["s-abc123"])
        self.assertFalse((self.dir / "my-data" / "save.js").exists())

    def test_seed_runs_once(self):
        app = qs.App(self.dir)
        app.delete_set("mock-one")
        app = qs.App(self.dir)
        self.assertEqual(app.store.list_sets(), [])

    def test_save_goes_to_private(self):
        app = qs.App(self.dir)
        app.write_save({"players": [], "teams": [], "games": []})
        self.assertTrue((self.dir / "my-data" / "save.js").exists())
        self.assertFalse((self.dir / "save_file.js").exists())

    def test_served_paths_map_to_private(self):
        self.assertEqual(qs.private_path("/question-sets/x/set.js"), "my-data/sets/x/set.js")
        self.assertEqual(qs.private_path("/save_file.js?v=1"), "my-data/save.js")
        self.assertIsNone(qs.private_path("/themes/a.js"))
        self.assertIsNone(qs.private_path("/question-sets/../tmdb-key.txt"))


class DefaultDataTests(PrivateDataTests):
    def setUp(self):
        super().setUp()
        (self.dir / "default-data").mkdir()
        (self.dir / "default-data" / "save.js").write_text("window.QUIZ_SAVE = " + json.dumps({"version": 1, "players": [{"id": "p-1", "name": "Theirs"}, {"id": "p-2", "name": "Two"}],
            "teams": [{"id": "t-1", "name": "Team", "members": []}], "games": [{"id": "g-1"}]}) + ";\n")

    def test_info(self):
        info = qs.App(self.dir).defaults_info()
        self.assertEqual(info["sets"], [{"id": "mock-one", "name": "Mock One", "mine": True, "same": True}])
        self.assertEqual((info["saved"], info["teams"], info["players"], info["games"]), (1, 1, 2, 1))

    def test_compare_gives_both_copies_of_a_set(self):
        app = qs.App(self.dir)
        data = app.store.get_set("mock-one")
        data["name"] = "Mock Edited"
        app.store.save_set(data, "mock-one")
        got = app.defaults_compare("mock-one")
        self.assertEqual((got["mine"]["name"], got["default"]["name"]), ("Mock Edited", "Mock One"))
        self.assertFalse(app.defaults_info()["mine"]["sets"][0]["same"])
        with self.assertRaises(qs.ApiError) as err:
            app.defaults_compare("no-such-set")
        self.assertEqual(err.exception.status, 404)

    def test_info_says_whether_my_copy_has_edits(self):
        app = qs.App(self.dir)
        self.assertTrue(app.defaults_info()["sets"][0]["same"])
        data = app.store.get_set("mock-one")
        data["categories"][1]["qs"][0]["a"] = "Changed"
        app.store.save_set(data, "mock-one")
        self.assertFalse(app.defaults_info()["sets"][0]["same"])

    def test_restore_set_after_delete(self):
        app = qs.App(self.dir)
        app.delete_set("mock-one")
        out = app.restore({"part": "sets", "ids": ["mock-one"]})
        self.assertIn("1 set restored", out["done"])
        self.assertEqual([s["id"] for s in app.store.list_sets()], ["mock-one"])

    def test_restore_replaces_my_copy(self):
        app = qs.App(self.dir)
        data = app.store.get_set("mock-one")
        data["name"] = "Mine"
        app.store.save_set(data, "mock-one")
        app.restore({"part": "sets", "ids": ["mock-one"]})
        self.assertEqual(app.store.get_set("mock-one")["name"], "Mock One")

    def test_restore_unknown_set_refused(self):
        app = qs.App(self.dir)
        with self.assertRaises(qs.ApiError):
            app.restore({"part": "sets", "ids": ["nope"]})
        with self.assertRaises(qs.ApiError):
            app.restore({"part": "sets", "ids": ["../x"]})

    def test_restore_people_skips_same_ids(self):
        app = qs.App(self.dir)
        app.write_save({"players": [{"id": "p-1", "name": "Mine"}], "teams": [], "games": []})
        out = app.restore({"part": "people"})
        save = app.read_save()
        self.assertEqual([p["name"] for p in save["players"]], ["Mine", "Two"])
        self.assertEqual((len(save["teams"]), len(save["games"])), (1, 1))
        self.assertIn("1 team", out["done"])

    def test_restore_saved_adds_missing(self):
        app = qs.App(self.dir)
        app.write_saved([{"id": "s-zzz999", "type": "", "q": "Mine?", "a": "M"}])
        app.restore({"part": "saved"})
        self.assertEqual(sorted(q["id"] for q in app.saved()["questions"]), ["s-abc123", "s-zzz999"])

    def test_store_overwrites_and_skips_review(self):
        app = qs.App(self.dir)
        data = app.store.get_set("mock-one")
        data["name"] = "Mock Edited"
        app.store.save_set(data, "mock-one")
        app.store_defaults({"part": "sets", "ids": ["mock-one"]})
        self.assertEqual(qs.Store(self.dir / "question-sets").get_set("mock-one")["name"], "Mock Edited")
        self.assertIn('"Mock Edited"', (self.dir / "question-sets" / "index.js").read_text())
        app.write_extracted([{"id": "s-new111", "type": "", "q": "Q", "a": "A", "review": True}, {"id": "s-ok2222", "type": "", "q": "Q2", "a": "B"}])
        app.write_saved([{"id": "s-own333", "type": "", "q": "Q3", "a": "C"}])
        app.store_defaults({"part": "extracted"})
        text = (self.dir / "saved-questions" / "extracted.js").read_text()
        self.assertIn("window.QUIZ_EXTRACTED", text)
        self.assertIn("s-ok2222", text)
        self.assertNotIn("s-new111", text)
        self.assertNotIn("s-own333", text)
        app.store_defaults({"part": "saved"})
        self.assertIn("s-own333", (self.dir / "saved-questions" / "questions.js").read_text())
        self.assertNotIn("s-ok2222", (self.dir / "saved-questions" / "questions.js").read_text())

    def test_store_saved_keeps_uploaded_picture(self):
        app = qs.App(self.dir)
        url = qs.store_upload(make_png(120, 120), app.uploads)
        app.write_saved([{"id": "s-pic333", "type": "logo", "a": "Brand", "img": {"url": url}}])
        app.store_defaults({"part": "saved"})
        q = qs.read_saved(self.dir / "saved-questions" / "questions.js")[0]
        self.assertEqual(q["img"]["url"], "saved:s-pic333.png")
        self.assertTrue((self.dir / "saved-questions" / "media" / "s-pic333.png").is_file())

    def test_the_old_combined_list_is_split_once(self):
        app = qs.App(self.dir)
        mixed = [{"id": "s-own111", "type": "", "q": "Mine?", "a": "M"},
                 {"id": "s-kept222", "type": "", "q": "Kept?", "a": "K", "extracted": True, "source": "YouTube: Quiz"},
                 {"id": "s-wait333", "type": "", "q": "Waiting?", "a": "W", "review": True}]
        app.bank_path.write_text(qs.saved_file_text(mixed), encoding="utf-8")
        self.assertEqual([q["id"] for q in app.saved()["questions"]], ["s-own111"])
        ext = app.extracted()["questions"]
        self.assertEqual([q["id"] for q in ext], ["s-kept222", "s-wait333"])
        self.assertNotIn("extracted", ext[0])
        self.assertNotIn("review", ext[0])
        self.assertTrue(ext[1]["review"])
        self.assertEqual(ext[0]["source"], "YouTube: Quiz")
        # The list as it was is kept once, and a second read moves nothing again
        self.assertEqual(len(qs.read_saved(app.private / "saved-questions.before-split.js")), 3)
        self.assertEqual(app.split_banks(), 0)
        self.assertEqual(len(app.extracted()["questions"]), 2)

    def test_the_saved_list_never_keeps_a_review_mark(self):
        app = qs.App(self.dir)
        app.write_saved([{"id": "s-own111", "type": "", "q": "Mine?", "a": "M", "review": True}])
        self.assertNotIn("review", app.saved()["questions"][0])
        app.write_extracted([{"id": "s-wait333", "type": "", "q": "Waiting?", "a": "W", "review": True}])
        self.assertTrue(app.extracted()["questions"][0]["review"])
        self.assertIn("window.QUIZ_EXTRACTED", app.ext_path.read_text(encoding="utf-8"))

    def test_extracted_defaults_are_restored_and_counted_apart(self):
        (self.dir / "saved-questions" / "extracted.js").write_text(qs.saved_file_text(
            [{"id": "s-def444", "type": "", "q": "Default?", "a": "D"}, {"id": "s-abc123", "type": "", "q": "Q?", "a": "A"}], "QUIZ_EXTRACTED"))
        app = qs.App(self.dir)
        info = app.defaults_info()
        self.assertEqual((info["saved"], info["extracted"]), (1, 2))
        # The first run copied both lists; a restore adds only what is missing from either list
        self.assertEqual([q["id"] for q in app.extracted()["questions"]], ["s-def444", "s-abc123"])
        app.write_extracted([])
        app.restore({"part": "extracted"})
        self.assertEqual([q["id"] for q in app.extracted()["questions"]], ["s-def444"])
        self.assertEqual(app.defaults_info()["mine"]["extracted"], 1)

    def test_an_extracted_question_keeps_its_upload_when_sets_go(self):
        app = qs.App(self.dir)
        url = qs.store_upload(make_png(120, 120), app.uploads)
        app.write_extracted([{"id": "s-pic666", "type": "logo", "a": "Brand", "img": {"url": url}}])
        app.delete_all_sets()
        self.assertTrue(any(app.uploads.glob(url.split(":")[1] + ".*")))

    def test_saved_question_keeps_its_upload_when_sets_go(self):
        app = qs.App(self.dir)
        url = qs.store_upload(make_png(120, 120), app.uploads)
        app.write_saved([{"id": "s-pic444", "type": "logo", "a": "Brand", "img": {"url": url}}])
        app.delete_all_sets()
        self.assertTrue(any(app.uploads.glob(url.split(":")[1] + ".*")))

    def test_a_removed_question_takes_its_picture_unless_another_uses_it(self):
        app = qs.App(self.dir)
        own, shared = qs.store_upload(make_png(120, 120), app.uploads), qs.store_upload(make_png(90, 90), app.uploads)
        app.write_saved([{"id": "s-keep01", "type": "logo", "a": "Kept", "img": {"url": shared}}])
        app.write_extracted([{"id": "s-gone01", "type": "logo", "a": "Gone", "img": {"url": own}},
                             {"id": "s-gone02", "type": "logo", "a": "Shared", "img": {"url": shared}}])
        app.write_extracted([])
        self.assertFalse(any(app.uploads.glob(own.split(":")[1] + ".*")))
        self.assertTrue(any(app.uploads.glob(shared.split(":")[1] + ".*")))

    def test_store_saved_says_which_pictures_were_lost(self):
        app = qs.App(self.dir)
        app.write_saved([{"id": "s-pic555", "type": "logo", "a": "Brand", "img": {"url": "upload:0123456789abcdef"}}])
        self.assertIn("1 picture couldn't be kept", app.store_defaults({"part": "saved"})["done"])

    def test_store_people(self):
        app = qs.App(self.dir)
        app.write_save({"players": [{"id": "p-9", "name": "Nine"}], "teams": [], "games": []})
        app.store_defaults({"part": "people"})
        self.assertIn("Nine", (self.dir / "default-data" / "save.js").read_text())

    def test_store_unknown_set_refused(self):
        with self.assertRaises(qs.ApiError):
            qs.App(self.dir).store_defaults({"part": "sets", "ids": ["nope"]})


class UserSaveTests(unittest.TestCase):
    def users(self):
        return {"version": 2, "current": "u-abc", "users": [{"id": "u-abc", "name": "User"}, {"id": "just_jim", "name": "Just_Jim", "repo": True}],
                "data": {"u-abc": {"players": [], "teams": [], "games": [{"set": {"id": "kept-set"}}]},
                         "just_jim": {"players": [{"id": "p-9", "name": "Nine"}], "teams": [], "games": []}}}

    def test_write_save_accepts_users(self):
        app = qs.App(Path(tempfile.mkdtemp()))
        app.write_save(self.users())
        self.assertEqual(app.played_sets(), {"kept-set"})
        with self.assertRaises(qs.ApiError):
            app.write_save({"version": 2, "users": [], "data": {"x": {"players": "no"}}})

    def test_store_people_writes_just_jim(self):
        root = Path(tempfile.mkdtemp())
        app = qs.App(root)
        app.write_save(self.users())
        app.store_defaults({"part": "people"})
        stored = qs.read_save_file(root / "default-data" / "save.js")
        self.assertEqual([p["name"] for p in stored["players"]], ["Nine"])
        self.assertNotIn("users", stored)

    def test_default_data_is_served(self):
        self.assertIn("default-data", qs.SERVED_FOLDERS)
        self.assertIn("CHANGELOG.md", qs.SERVED_FILES)


class SavedQuestionTests(unittest.TestCase):
    def test_clean_saved(self):
        q = qs.clean_saved({"id": "s-abc123", "type": "map", "a": "Paris", "pin": {"lat": 48.86, "lon": 2.35}, "tags": ["Cities", "cities", "x" * 40], "review": True, "junk": 1})
        self.assertEqual(q["tags"], ["cities"])
        self.assertTrue(q["review"])
        self.assertNotIn("junk", q)
        self.assertEqual(q["pin"], {"lat": 48.86, "lon": 2.35})
        self.assertIsNone(qs.clean_saved({"id": "bad id", "a": "x"}))
        self.assertIsNone(qs.clean_saved({"id": "s-abc123", "type": "nope", "a": "x"}))
        self.assertIsNone(qs.clean_saved({"id": "s-abc123", "type": "", "a": "x"}))
        clip = qs.clean_saved({"id": "s-abc124", "type": "music", "a": "Song", "h": "Artist", "clip": {"url": "https://audio-ssl.itunes.apple.com/a.m4a", "start": 3, "rev": True}})
        self.assertTrue(clip["clip"]["rev"])
        pic = qs.clean_saved({"id": "s-abc125", "type": "logo", "a": "Nike", "img": {"url": "saved:s-abc125.png"}, "points": 400})
        self.assertEqual((pic["img"]["url"], pic["points"]), ("saved:s-abc125.png", 400))

    def test_saved_keeps_found_images_and_crop(self):
        q = qs.clean_saved({"id": "s-pic666", "type": "zoom", "a": "Owl", "img": {"url": "https://a.example/1.jpg", "file": "200.jpg", "crop": {"x": 0.1, "y": 0.1, "w": 0.2, "h": 0.2}},
                            "imgs": ["https://a.example/1.jpg", "https://a.example/2.jpg"], "imgsFav": ["https://a.example/2.jpg"]})
        self.assertEqual(q["img"], {"url": "https://a.example/1.jpg", "crop": {"x": 0.1, "y": 0.1, "w": 0.2, "h": 0.2}})
        self.assertEqual(len(q["imgs"]), 2)
        self.assertEqual(q["imgsFav"], ["https://a.example/2.jpg"])

    def test_write_and_read(self):
        app = qs.App(Path(tempfile.mkdtemp()))
        out = app.write_saved([{"id": "s-abc123", "type": "", "q": "Q?", "a": "A"}, {"id": "s-abc123", "type": "", "q": "dup", "a": "B"}, "junk"])
        self.assertEqual(len(out["questions"]), 1)
        self.assertEqual(app.saved()["questions"][0]["a"], "A")
        with self.assertRaises(qs.ApiError):
            app.write_saved("nope")

    def test_ai_tags(self):
        app = qs.App(Path(tempfile.mkdtemp()))
        app._ask = lambda task, body, shape, **k: {"tags": ["Geography", "europe", "capitals", "a", "b", "c", "d"]}
        self.assertEqual(app.ai_tags({"question": {"type": "map", "a": "Paris"}})["tags"], ["geography", "europe", "capitals", "a", "b"])

    def test_clean_question_keeps_bank(self):
        self.assertEqual(qs.clean_question({"q": "Q", "a": "A", "bank": "s-abc123"})["bank"], "s-abc123")
        self.assertNotIn("bank", qs.clean_question({"q": "Q", "a": "A", "bank": "../x"}))

    def test_saved_picture_file_is_read(self):
        root = Path(tempfile.mkdtemp())
        (root / "saved-questions" / "media").mkdir(parents=True)
        (root / "saved-questions" / "media" / "s-abc125.png").write_bytes(make_png(4, 4))
        self.assertEqual(qs.cached_image("saved:s-abc125.png", None, root).name, "s-abc125.png")
        with self.assertRaises(qs.ApiError):
            qs.cached_image("saved:../x.png", None, root)


class PlainImageTests(unittest.TestCase):
    def test_plain_question_keeps_an_image_and_found_ones(self):
        q = qs.clean_question({"q": "Which planet?", "a": "Saturn", "img": {"url": "https://a.example/s.jpg", "checked": True}, "imgs": ["https://a.example/s.jpg"]})
        self.assertEqual(q["img"]["url"], "https://a.example/s.jpg")
        self.assertEqual(q["imgs"], ["https://a.example/s.jpg"])
        self.assertEqual(qs.file_kind({"name": "Plain", "qs": []})[0], "media")

    def test_plain_category_saves_its_pictures(self):
        root = Path(tempfile.mkdtemp())
        app = qs.App(root)
        url = qs.store_upload(make_png(200, 200), app.uploads)
        data = sample_set("Pics")
        data["categories"][1]["qs"][0]["img"] = {"url": url, "checked": True}
        out = app.save_set(data)
        cat = out["set"]["categories"][1]
        self.assertTrue(cat.get("media"))
        self.assertEqual(cat["qs"][0]["img"]["file"], "200.jpg")
        self.assertTrue((app.store.root / out["id"] / cat["media"] / "200.jpg").is_file())

    def test_find_images_accepts_photo(self):
        app = qs.App(Path(tempfile.mkdtemp()))
        with mock.patch.object(qs, "ddg_images", return_value=["https://a.example/1.jpg"]), mock.patch.object(app, "check_images", side_effect=lambda kind, c, r: (c, [])):
            self.assertEqual(app.find_images({"type": "photo", "a": "Saturn"})["images"], ["https://a.example/1.jpg"])


class CategoryNameTests(unittest.TestCase):
    def test_category_names_lose_their_emoji(self):
        self.assertEqual(qs.plain_name("🔢 Pick the Odd One ✨"), "Pick the Odd One")
        self.assertEqual(qs.plain_name("Rock 'n' Roll 🎸🎶"), "Rock 'n' Roll")
        self.assertEqual(qs.plain_name("Ελληνικά & Café №1"), "Ελληνικά & Café №1")
        cat = qs.clean_category({"name": "🔢 Which One?", "type": "choice", "qs": [{"q": "A, B or C?", "a": "A"}] * 5})
        self.assertEqual(cat["name"], "Which One?")


class JeopardyMixTests(unittest.TestCase):
    class Rng:
        def __init__(self, roll):
            self.roll = roll
        def random(self):
            return self.roll
        def shuffle(self, x):
            pass
        def choice(self, x):
            return x[0]

    def data(self):
        full = {str(v): [{"q": f"US {v}?", "a": "x", "us-specific": True}, {"q": f"Q {v}?", "a": f"A {v}"}] for v in qs.VALUES}
        return {"GAPS": {"200": [{"q": "G?", "a": "g"}]}, "WORLD": full}

    def cats(self):
        return [{"name": "Music", "type": "music", "qs": []}, {"name": "Plain", "qs": []}]

    def test_sometimes_swaps_a_plain_category_for_a_full_jeopardy_one(self):
        out = qs.jeopardy_mix(self.cats(), self.data(), set(), self.Rng(0.1))
        self.assertEqual(out[0]["name"], "Music")
        self.assertEqual(out[1]["name"], "WORLD")
        self.assertEqual(out[1]["jeopardy"], "WORLD")
        self.assertEqual([q["q"] for q in out[1]["qs"]], [f"Q {v}?" for v in qs.VALUES])
        self.assertTrue(all(q["jeo"] for q in out[1]["qs"]))
        self.assertTrue(qs.clean_question({"q": "Q?", "a": "A", "jeo": True})["jeo"])

    def test_keeps_the_quiz_on_a_high_roll_or_without_plain_categories(self):
        self.assertEqual(qs.jeopardy_mix(self.cats(), self.data(), set(), self.Rng(0.9)), self.cats())
        only = [{"name": "Music", "type": "music", "qs": []}]
        self.assertEqual(qs.jeopardy_mix(only, self.data(), set(), self.Rng(0.0)), only)
        self.assertEqual(qs.jeopardy_mix(self.cats(), {}, set(), self.Rng(0.0)), self.cats())


class MapTests(unittest.TestCase):
    def test_map_question_keeps_found_images(self):
        q = qs.clean_question({"a": "Eiffel Tower", "pin": {"lat": 48.86, "lon": 2.29}, "imgs": ["https://a.example/1.jpg", "https://a.example/1.jpg", "ftp://x/y.jpg"]}, "map")
        self.assertEqual(q["imgs"], ["https://a.example/1.jpg"])
        saved = qs.clean_saved({"id": "s-abc123", "type": "map", "a": "Eiffel Tower", "pin": {"lat": 48.86, "lon": 2.29}, "imgs": ["https://a.example/1.jpg"]})
        self.assertEqual(saved["imgs"], ["https://a.example/1.jpg"])

    def test_map_question_keeps_photo(self):
        q = qs.clean_question({"a": "Eiffel Tower", "pin": {"lat": 48.86, "lon": 2.29}, "img": {"url": "https://example.com/a.jpg", "file": "200.jpg", "checked": True}}, "map")
        self.assertEqual(q["img"], {"url": "https://example.com/a.jpg", "file": "200.jpg", "checked": True})
        cat = qs.clean_category({"name": "Where", "type": "map", "media": "where", "qs": [{"a": "x", "pin": {"lat": 1, "lon": 2}}] * 5})
        self.assertEqual(cat.get("media"), "where")
        self.assertEqual(qs.file_kind({"type": "map"})[0], "media")

    def test_clip_keeps_backwards(self):
        url = "https://audio-ssl.itunes.apple.com/itunes-assets/a.m4a"
        self.assertTrue(qs.clean_clip({"url": url, "start": 3, "rev": True}, "music").get("rev"))
        self.assertNotIn("rev", qs.clean_clip({"url": url, "start": 3, "rev": "yes"}, "music"))
        self.assertIsNone(qs.clean_clip({"rev": True}, "music"))

    def test_clean_pin(self):
        self.assertEqual(qs.clean_pin({"lat": 47.123, "lon": 106.9}), {"lat": 47.12, "lon": 106.9})
        for bad in ({"lat": 91, "lon": 0}, {"lat": True, "lon": 0}, {"lat": "1", "lon": 2}, {"lat": 0, "lon": 181}, None):
            self.assertIsNone(qs.clean_pin(bad))

    def test_clean_question_keeps_pin(self):
        q = qs.clean_question({"a": "Mongolia", "q": "", "pin": {"lat": 46.8, "lon": 103.1}, "closest": True}, "map")
        self.assertEqual(q, {"a": "Mongolia", "pin": {"lat": 46.8, "lon": 103.1}})

    def test_validate_needs_pin(self):
        pin = {"lat": 10, "lon": 20}
        cats = [{"name": "Where", "type": "map", "qs": [{"a": f"P{i}", **({} if i == 2 else {"pin": pin})} for i in range(1, 6)]},
                {"name": "B", "qs": [{"q": "q", "a": "a"}] * 5}, {"name": "C", "qs": [{"q": "q", "a": "a"}] * 5}]
        errors = qs.validate_set({"name": "Mock", "categories": cats})
        self.assertEqual(len(errors), 1)
        self.assertIn("question 2: needs a pin on the map", errors[0])

    def test_map_is_offered(self):
        self.assertIn("map", qs.IDEA_TYPES)
        self.assertIn("map", qs.SURPRISE_WEIGHTS)
        self.assertIn("map", qs.TYPE_NOTES)
        self.assertIn('"pin"', qs.question_shape(3))
        self.assertEqual(qs.set_types([{"type": "map"}, {}]), ["", "map"])
        self.assertIn("map", qs.SERVED_FOLDERS)

    def test_helper_map_ideas_keep_their_pin(self):
        app = qs.App(Path(tempfile.mkdtemp()))
        shapes = []
        app._ask = lambda task, body, shape, quality=None, **k: shapes.append(shape) or {"options": [
            {"a": "Fall of the Berlin Wall", "h": "Berlin, 1989", "pin": {"lat": 52.516, "lon": 13.377}, "points": 400},
            {"a": "Mongolia", "pin": {"lat": 200, "lon": 0}}]}
        cat = {"name": "Where on Earth", "type": "map"}
        out = app.ai_suggestions({"category": cat, "count": 2, "points": 400})["options"]
        self.assertEqual(out[0]["pin"], {"lat": 52.52, "lon": 13.38})
        self.assertNotIn("q", out[0])
        self.assertNotIn("pin", out[1])
        alt = app.ai_alternatives({"category": cat, "points": 400})["options"]
        self.assertEqual(alt[0]["pin"], {"lat": 52.52, "lon": 13.38})
        self.assertTrue(all('"pin"' in s for s in shapes))

    def test_country_pin_filled_when_missing(self):
        data = qs.pure_answers({"categories": [{"name": "Where", "type": "map", "qs": [{"a": "Ελλάδα"}, {"a": "Côte d'Ivoire"}, {"a": "The Battle of Hastings"}]}]})
        q = data["categories"][0]["qs"]
        self.assertTrue(37 < q[0]["pin"]["lat"] < 42 and 20 < q[0]["pin"]["lon"] < 26)
        self.assertIn("pin", q[1])
        self.assertNotIn("pin", q[2])

    def test_city_pin_filled_when_missing(self):
        q = qs.pure_answers({"categories": [{"name": "Where", "type": "map", "qs": [{"a": "Paris"}, {"a": "Θεσσαλονίκη"}, {"a": "Georgia"}]}]})["categories"][0]["qs"]
        self.assertTrue(48 < q[0]["pin"]["lat"] < 49.5 and 2 < q[0]["pin"]["lon"] < 3)
        self.assertTrue(40 < q[1]["pin"]["lat"] < 41 and 22 < q[1]["pin"]["lon"] < 23.5)
        self.assertTrue(41 < q[2]["pin"]["lat"] < 43.5 and 42 < q[2]["pin"]["lon"] < 46)

    def test_clean_pin_refuses_nan(self):
        self.assertIsNone(qs.clean_pin({"lat": float("nan"), "lon": 0}))


if __name__ == "__main__":
    unittest.main()


FFMPEG = qs.tool_path("ffmpeg")


def wait_job(app, seconds=120):
    import time
    end = time.monotonic() + seconds
    while app.extract_job.state == "running" and time.monotonic() < end:
        time.sleep(0.2)
    return app.extract_job.json()


class ExtractHelperTests(unittest.TestCase):
    def test_captions_become_timed_lines_without_repeats(self):
        text = "1\n00:00:01,000 --> 00:00:02,000\n<i>Hello</i>\n\n2\n00:00:02,000 --> 00:00:03,000\nHello\n\n3\n00:01:05,500 --> 00:01:06,000\nNext one\n"
        self.assertEqual(qs.srt_lines(text), [(1, "[0:01] Hello"), (65, "[1:05] Next one")])

    def test_video_links_and_their_timed_links(self):
        self.assertTrue(qs.is_video_url("https://youtu.be/WA4Lf2Q8fNw?si=x"))
        self.assertTrue(qs.is_video_url("https://m.youtube.com/watch?v=WA4Lf2Q8fNw"))
        self.assertFalse(qs.is_video_url("https://example.com/quiz"))
        self.assertEqual(qs.timed_link("https://youtu.be/WA4Lf2Q8fNw?si=x", 83.4), "https://www.youtube.com/watch?v=WA4Lf2Q8fNw&t=83s")
        self.assertEqual(qs.timed_link("https://vimeo.com/123", 10), "https://vimeo.com/123")

    def test_page_text_marks_pictures_and_skips_scripts(self):
        page = qs.PageText("https://example.com/quiz/")
        page.feed('<html><head><title> Food  Quiz </title><script>var x = 1;</script></head><body><h1>Q1</h1>'
                  '<p>What is <b>this</b>?</p><img src="pics/a.jpg" alt="A logo"><img src="data:image/png;base64,xx"></body></html>')
        self.assertEqual(" ".join(page.title.split()), "Food Quiz")
        self.assertEqual(page.images, ["https://example.com/quiz/pics/a.jpg"])
        self.assertIn("What is this?", page.text())
        self.assertIn("[image 1: A logo]", page.text())
        self.assertNotIn("var x", page.text())

    def test_extracted_questions_keep_only_saved_fields(self):
        q = qs.extract_question({"type": "zoom", "q": "dropped", "a": "Kiwi", "points": 450, "tags": ["Food", "food", "fruit"], "x": 1}, None)
        self.assertEqual(q, {"type": "zoom", "a": "Kiwi", "tags": ["food", "fruit"]})
        self.assertEqual(qs.extract_question({"type": "", "q": "Q?", "a": "A"}, "zoom")["type"], "")
        self.assertIsNone(qs.extract_question({"a": "A", "skip": "an advert"}, None))

    def test_rules_come_from_the_save_questions_skill(self):
        rules = qs.extract_rules()
        self.assertIn("## Choosing the type", rules)
        self.assertIn("## Extracting with the helper", rules)

    @unittest.skipUnless(FFMPEG, "needs ffmpeg")
    def test_close_up_is_found_in_its_photo(self):
        d = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, d)
        photo, close = d / "photo.png", d / "close.png"
        import subprocess
        subprocess.run([FFMPEG, "-loglevel", "error", "-f", "lavfi", "-i", "testsrc2=size=640x360", "-frames:v", "1", "-y", str(photo)], check=True)
        subprocess.run([FFMPEG, "-loglevel", "error", "-i", str(photo), "-vf", "crop=120:120:300:150,scale=480:480", "-y", str(close)], check=True)
        for np in ((None,) if qs.numpy_module() is None else (None, "numpy")):
            with mock.patch.object(qs, "numpy_module", return_value=None) if np is None else mock.patch.object(qs, "numpy_module", wraps=qs.numpy_module):
                score, x, y, w, h = qs.find_closeup(FFMPEG, photo, 640, 360, close, 480, 480)
            self.assertGreater(score, qs.MATCH_OK)
            self.assertLess(abs(x - 300), 8)
            self.assertLess(abs(y - 150), 8)
            self.assertLess(abs(w - 120), 10)


class ExtractTests(unittest.TestCase):
    def setUp(self):
        os.environ["QUIZ_CLAUDE_CMD"] = json.dumps(FAKE)
        self.dir = Path(tempfile.mkdtemp())
        self.app = qs.App(self.dir)
        self.app.write_saved([{"id": "s-old111", "type": "", "q": "Already saved?", "a": "Yes", "tags": ["test"]}])

    def tearDown(self):
        os.environ.pop("QUIZ_CLAUDE_CMD", None)
        os.environ.pop("FAKE_FFMPEG", None)
        shutil.rmtree(self.dir)

    def test_links_must_be_web_addresses(self):
        with self.assertRaises(qs.ApiError) as err:
            self.app.extract_start({"url": "file:///etc/passwd"})
        self.assertEqual(err.exception.status, 400)

    def test_videos_need_yt_dlp(self):
        with mock.patch.object(qs, "tool_path", side_effect=lambda n: None if n == "yt-dlp" else "/bin/" + n):
            with self.assertRaises(qs.ApiError) as err:
                self.app.extract_start({"url": "https://youtu.be/abcdefghijk"})
        self.assertEqual(err.exception.status, 503)
        self.assertEqual(err.exception.extra.get("missing"), ["yt-dlp"])

    def test_page_questions_are_saved_first_for_review_with_their_source(self):
        page = b'<html><head><title>Quiz Night</title></head><body><p>1. Which planet is the red one? Mars</p><img src="/acme.png"></body></html>'
        asked = []

        def clip(req):
            asked.append(req["term"])
            if "Bohemian" not in req["term"]:
                raise qs.ApiError(404, "No preview found.")
            return {"url": "https://audio-ssl.itunes.apple.com/itunes-assets/x/preview.m4a", "start": 12.5, "starts": [12.5]}
        with mock.patch.object(qs, "fetch_page", return_value=page), mock.patch.object(self.app, "pick_clip", side_effect=clip):
            self.app.extract_start({"url": "https://www.example.com/quiz"})
            job = wait_job(self.app)
        self.assertEqual(job["state"], "done", job["error"])
        saved = self.app.extracted()["questions"]
        self.assertEqual([q["a"] for q in saved], ["Mars", "Acme", "Bohemian Rhapsody", "Nowhere Film"])
        # The question saved by hand stays in its own list, and wasn't extracted again
        self.assertEqual([q["a"] for q in self.app.saved()["questions"]], ["Yes"])
        self.assertEqual(job["added"], 4)
        self.assertEqual(job["types"], {"": 1, "logo": 1, "music": 1, "theme": 1})
        # Songs get Apple's preview, searched with the AI helper's words first, then as the set editor searches
        song = saved[2]
        self.assertEqual(song["h"], "Queen")
        self.assertEqual(song["clip"], {"url": "https://audio-ssl.itunes.apple.com/itunes-assets/x/preview.m4a", "start": 12.5})
        self.assertNotIn("search", song)
        self.assertNotIn("clip", saved[3])
        self.assertEqual(asked, ["Bohemian Rhapsody Queen", "Nowhere Theme Nobody", "Nowhere Film theme"])
        self.assertTrue(any("No Apple preview" in n and "Nowhere Film" in n for n in job["notes"]))
        new = saved[0]
        self.assertTrue(new["review"])
        self.assertRegex(new["id"], r"^s-[a-z0-9]{12}$")
        self.assertEqual(new["source"], "example.com: Quiz Night")
        self.assertEqual(new["sourceUrl"], "https://www.example.com/quiz")
        self.assertEqual(saved[1]["img"], {"url": "https://www.example.com/acme.png"})
        self.assertTrue(any("Nowhere" in n for n in job["notes"]))
        self.assertTrue(any("Already saved" in n for n in job["notes"]))
        self.assertEqual([s["done"] for s in job["steps"]], [s["total"] for s in job["steps"]])

    def test_a_few_extractions_run_at_once(self):
        self.app.extract_jobs = [qs.Extraction(f"https://example.com/{n}") for n in "abc"]
        with self.assertRaises(qs.ApiError) as err:
            self.app.extract_start({"url": "https://example.com/d"})
        self.assertEqual(err.exception.status, 409)
        self.assertIn(str(qs.EXTRACT_MAX), str(err.exception))
        self.assertEqual(len(self.app.extract_info()["jobs"]), 3)

    def test_the_same_link_is_not_extracted_twice_at_once(self):
        self.app.extract_jobs = [qs.Extraction("https://example.com/a")]
        with self.assertRaises(qs.ApiError) as err:
            self.app.extract_start({"url": "https://example.com/a"})
        self.assertEqual(err.exception.status, 409)

    def test_an_extraction_stops_on_its_own(self):
        a, b = qs.Extraction("https://example.com/a"), qs.Extraction("https://example.com/b")
        self.app.extract_jobs = [a, b]
        got = self.app.extract_stop(b.id)
        self.assertTrue(b.stopped)
        self.assertFalse(a.stopped)
        self.assertEqual(got["job"]["id"], b.id)
        with self.assertRaises(qs.ApiError) as err:
            self.app.extract_stop("xnothere00")
        self.assertEqual(err.exception.status, 404)
        self.app.extract_stop()
        self.assertTrue(a.stopped)

    @unittest.skipUnless(FFMPEG, "needs ffmpeg")
    def test_video_questions_get_their_pictures_crops_and_timed_links(self):
        os.environ["FAKE_FFMPEG"] = FFMPEG
        fake = str(ROOT / "tests" / "fake_ytdlp.py")
        with mock.patch.object(qs, "tool_path", side_effect=lambda n: fake if n == "yt-dlp" else FFMPEG if n == "ffmpeg" else None):
            self.app.extract_start({"url": "https://youtu.be/abcdefghijk"})
            job = wait_job(self.app, 300)
        self.assertEqual(job["state"], "done", job["error"])
        self.assertEqual(job["source"], "YouTube: Test Quiz (Tester)")
        saved = self.app.extracted()["questions"]
        zoom = next(q for q in saved if q["type"] == "zoom")
        self.assertEqual(zoom["a"], "Test card")
        self.assertRegex(zoom["img"]["url"], r"^upload:[0-9a-f]{16}$")
        self.assertTrue((self.app.uploads / (zoom["img"]["url"][7:] + ".jpg")).is_file())
        self.assertEqual(zoom["sourceUrl"], "https://www.youtube.com/watch?v=abcdefghijk")
        plain = next(q for q in saved if q["a"] == "Bars")
        self.assertEqual(plain["sourceUrl"], "https://www.youtube.com/watch?v=abcdefghijk&t=8s")
        self.assertNotIn("img", plain)
        self.assertEqual(job["types"], {"zoom": 1, "": 1})
        self.assertEqual([s["done"] for s in job["steps"]], [s["total"] for s in job["steps"]])

    def test_an_extraction_keeps_no_pictures_of_questions_it_leaves_out(self):
        self.app.write_saved([{"id": "s-dup001", "type": "logo", "a": "Brand", "img": {"url": "https://example.com/b.png"}}])
        job, made = qs.Extraction("https://example.com/q"), []
        def page(job, tmp):
            made.append(self.app._job_upload(job, make_png(50, 50)))
            return [{"type": "logo", "a": "Brand", "img": {"url": made[0]}}]
        with mock.patch.object(self.app, "_extract_page", page), mock.patch.object(self.app, "_extract_clips", lambda j, f: None):
            self.app._extract_run(job, False)
        self.assertEqual(job.state, "done")
        self.assertFalse(any(self.app.uploads.glob(made[0].split(":")[1] + ".*")))

    def test_a_stopped_extraction_keeps_no_pictures(self):
        job, made = qs.Extraction("https://example.com/q"), []
        def page(job, tmp):
            made.append(self.app._job_upload(job, make_png(60, 60)))
            job.stopped = True
            raise qs.ApiError(499, "Stopped")
        with mock.patch.object(self.app, "_extract_page", page):
            self.app._extract_run(job, False)
        self.assertEqual(job.state, "stopped")
        self.assertFalse(any(self.app.uploads.glob(made[0].split(":")[1] + ".*")))

class ExtractMapTests(unittest.TestCase):
    def setUp(self):
        os.environ["QUIZ_CLAUDE_CMD"] = json.dumps(FAKE)
        self.dir = Path(tempfile.mkdtemp())
        self.app = qs.App(self.dir)

    def tearDown(self):
        os.environ.pop("QUIZ_CLAUDE_CMD", None)
        os.environ.pop("FAKE_FFMPEG", None)
        shutil.rmtree(self.dir)

    def test_unknown_types_are_refused(self):
        with self.assertRaises(qs.ApiError) as err:
            self.app.extract_start({"url": "https://example.com/q", "type": "weird"})
        self.assertEqual(err.exception.status, 400)

    def test_map_questions_get_the_ai_pin_else_their_city_else_are_left_out(self):
        job = qs.Extraction("https://example.com/q")
        q = {"type": "map", "a": "Eiffel Tower", "h": "Paris, France", "pin": {"lat": 48.8584, "lon": 2.2945}}
        self.assertTrue(self.app._extract_pin(job, q))
        self.assertEqual(q["pin"], {"lat": 48.86, "lon": 2.29})
        q = {"type": "map", "a": "Louvre", "h": "Paris, France"}
        self.assertTrue(self.app._extract_pin(job, q))
        self.assertEqual(q["pin"], qs.place_pin("Paris"))
        self.assertFalse(self.app._extract_pin(job, {"type": "map", "a": "Atlantis"}))
        self.assertTrue(any("Atlantis" in n for n in job.notes))

    @unittest.skipUnless(FFMPEG, "needs ffmpeg")
    def test_a_video_chosen_as_map_keeps_the_photo_and_the_pin(self):
        os.environ["FAKE_FFMPEG"] = FFMPEG
        fake = str(ROOT / "tests" / "fake_ytdlp.py")
        with mock.patch.object(qs, "tool_path", side_effect=lambda n: fake if n == "yt-dlp" else FFMPEG if n == "ffmpeg" else None):
            got = self.app.extract_start({"url": "https://youtu.be/abcdefghijk", "type": "map"})
            self.assertEqual(got["job"]["type"], "map")
            job = wait_job(self.app, 300)
        self.assertEqual(job["state"], "done", job["error"])
        saved = self.app.extracted()["questions"]
        self.assertEqual([q["a"] for q in saved], ["Eiffel Tower"])
        tower = saved[0]
        self.assertEqual(tower["type"], "map")
        self.assertEqual(tower["q"], "Where is this landmark?")
        self.assertEqual(tower["pin"], {"lat": 48.86, "lon": 2.29})
        self.assertRegex(tower["img"]["url"], r"^upload:[0-9a-f]{16}$")
        self.assertNotIn("crop", tower["img"])
        self.assertTrue(any("Somewhere odd" in n for n in job["notes"]))
        self.assertEqual([s["done"] for s in job["steps"]], [s["total"] for s in job["steps"]])


class ExtractLogoTests(unittest.TestCase):
    def setUp(self):
        os.environ["QUIZ_CLAUDE_CMD"] = json.dumps(FAKE)
        self.dir = Path(tempfile.mkdtemp())
        self.app = qs.App(self.dir)

    def tearDown(self):
        os.environ.pop("QUIZ_CLAUDE_CMD", None)
        os.environ.pop("FAKE_FFMPEG", None)
        shutil.rmtree(self.dir)

    @unittest.skipUnless(FFMPEG, "needs ffmpeg")
    def test_logos_keep_the_changed_logo_for_the_question_and_the_real_one_as_the_answer_photo(self):
        os.environ["FAKE_FFMPEG"] = FFMPEG
        fake = str(ROOT / "tests" / "fake_ytdlp.py")
        with mock.patch.object(qs, "tool_path", side_effect=lambda n: fake if n == "yt-dlp" else FFMPEG if n == "ffmpeg" else None):
            self.app.extract_start({"url": "https://youtu.be/abcdefghijk", "type": "logo"})
            job = wait_job(self.app, 300)
        self.assertEqual(job["state"], "done", job["error"])
        saved = {q["a"]: q for q in self.app.extracted()["questions"]}
        acme, bravo = saved["Acme"], saved["Bravo"]
        self.assertRegex(acme["img"]["url"], r"^upload:[0-9a-f]{16}$")
        self.assertRegex(acme["img"]["reveal"]["url"], r"^upload:[0-9a-f]{16}$")
        self.assertNotEqual(acme["img"]["url"], acme["img"]["reveal"]["url"])
        self.assertTrue((self.app.uploads / (acme["img"]["reveal"]["url"][7:] + ".png")).is_file())
        # Without the real logo's box the question keeps its picture and says what is missing
        self.assertNotIn("reveal", bravo["img"])
        self.assertTrue(any("Bravo" in n and "answer photo" in n for n in job["notes"]))
