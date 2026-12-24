#!/usr/bin/env python3
"""Local helper for the quiz.

Serves the game on http://127.0.0.1:8765, stores question sets in question-sets/,
and runs Claude Code (`claude -p`) for the question editor and the theme changer.
Start it with start-quiz.command or `python3 quiz-server.py`.
"""
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import threading
import unicodedata
import webbrowser
from datetime import datetime
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlparse

ROOT = Path(__file__).resolve().parent
PORT = 8765
TYPES = (None, "music", "ballpark")
VALUES = (200, 400, 600, 800, 1000)
# Files in question-sets/ that aren't sets
RESERVED = ("index", "settings")


class ApiError(Exception):
    def __init__(self, status, message):
        super().__init__(message)
        self.status = status


# Greek letters spelled in Latin, so Greek set names still give readable file names
GREEK = dict(zip("αβγδεζηθικλμνξοπρσςτυφχψω",
                 ["a", "v", "g", "d", "e", "z", "i", "th", "i", "k", "l", "m", "n", "x", "o", "p", "r", "s", "s", "t", "y", "f", "ch", "ps", "o"]))


def slugify(name):
    text = unicodedata.normalize("NFKD", str(name).lower())
    text = "".join(GREEK.get(ch, ch) for ch in text).encode("ascii", "ignore").decode()
    text = re.sub(r"[^a-z0-9]+", "-", text).strip("-")
    return text or "set"


def _text(value):
    return isinstance(value, str) and value.strip() != ""


def validate_set(data):
    """Returns a list of problems; an empty list means the set can be played."""
    if not isinstance(data, dict):
        return ["the set must be an object"]
    errors = []
    if not _text(data.get("name")):
        errors.append("the set needs a name")
    cats = data.get("categories")
    if not isinstance(cats, list) or len(cats) != 6:
        return errors + ["a set needs exactly 6 categories"]
    for c, cat in enumerate(cats, 1):
        if not isinstance(cat, dict) or not _text(cat.get("name")):
            errors.append(f"category {c} needs a name")
            continue
        if cat.get("type") not in TYPES:
            errors.append(f"{cat['name']}: unknown type {cat.get('type')!r}")
        qs = cat.get("qs")
        if not isinstance(qs, list) or len(qs) != 5:
            errors.append(f"{cat['name']}: needs exactly 5 questions")
            continue
        for i, q in enumerate(qs, 1):
            if not isinstance(q, dict) or not _text(q.get("a")):
                errors.append(f"{cat['name']} question {i}: needs an answer")
            elif cat.get("type") != "music" and not _text(q.get("q")):
                errors.append(f"{cat['name']} question {i}: needs a question")
    return errors


def clean_set(data):
    """Keeps only the fields the game understands."""
    cats = []
    for cat in data["categories"]:
        out = {"name": cat["name"].strip()}
        if cat.get("type"):
            out["type"] = cat["type"]
        out["qs"] = [clean_question(q, cat.get("type")) for q in cat["qs"]]
        cats.append(out)
    return {"name": data["name"].strip(), "categories": cats}


def clean_question(q, kind=None):
    out = {} if kind == "music" else {"q": str(q.get("q", "")).strip()}
    out["a"] = str(q["a"]).strip()
    if _text(q.get("h")):
        out["h"] = q["h"].strip()
    if q.get("closest") is True and kind != "ballpark":
        out["closest"] = True
    return out


class Store:
    """Question sets saved as question-sets/<id>.js and listed in question-sets/index.js."""

    def __init__(self, root):
        self.root = Path(root)
        self.root.mkdir(parents=True, exist_ok=True)
        self.index_file = self.root / "index.js"
        self.settings_file = self.root / "settings.js"

    def _path(self, sid, ext="js"):
        if not isinstance(sid, str) or not re.fullmatch(r"[a-z0-9-]+", sid) or sid in RESERVED:
            return None
        return self.root / f"{sid}.{ext}"

    def pdf_path(self, sid):
        """The players' rules PDF saved next to a set."""
        return self._path(sid, "pdf")

    def ids(self):
        return sorted(p.stem for p in self.root.glob("*.js") if p.stem not in RESERVED)

    def list_sets(self):
        sets = []
        for sid in self.ids():
            data = self.get_set(sid)
            if data:
                updated = datetime.fromtimestamp(self._path(sid).stat().st_mtime).isoformat(timespec="seconds")
                sets.append({"id": sid, "name": data["name"], "updated": updated})
        return sorted(sets, key=lambda s: s["name"].lower())

    def get_set(self, sid):
        path = self._path(sid)
        if not path or not path.exists():
            return None
        try:
            text = path.read_text(encoding="utf-8")
            data = json.loads(text[text.index("] = ") + 4: text.rindex("}") + 1])
        except (OSError, ValueError):
            return None
        return data if not validate_set(data) else None

    def save_set(self, data, sid=None):
        errors = validate_set(data)
        if errors:
            raise ApiError(400, "The set is not complete: " + "; ".join(errors) + ".")
        if sid is None:
            base = slugify(data["name"])
            if base in RESERVED:
                base = f"{base}-set"
            sid, n = base, 2
            while self._path(sid).exists():
                sid, n = f"{base}-{n}", n + 1
        elif not self._path(sid):
            raise ApiError(400, "That set id is not valid.")
        body = json.dumps(clean_set(data), indent=2, ensure_ascii=False)
        self._path(sid).write_text(f"(window.QUIZ_SETS = window.QUIZ_SETS || {{}})[{json.dumps(sid)}] = {body};\n", encoding="utf-8")
        self.write_index()
        return sid

    def get_settings(self):
        try:
            text = self.settings_file.read_text(encoding="utf-8")
            data = json.loads(text[text.index("= ") + 2: text.rindex("}") + 1])
        except (OSError, ValueError):
            return {}
        return data if isinstance(data, dict) else {}

    def write_settings(self, data):
        body = json.dumps(data, indent=2, ensure_ascii=False)
        self.settings_file.write_text(f"window.QUIZ_SETTINGS = {body};\n", encoding="utf-8")

    def write_index(self):
        listing = json.dumps(self.list_sets(), indent=2, ensure_ascii=False)
        self.index_file.write_text(f"window.QUIZ_SET_INDEX = {listing};\n", encoding="utf-8")

    def rename(self, sid, name):
        data = self.get_set(sid)
        if not data:
            raise ApiError(404, "That question set wasn't found. It may have been deleted.")
        if not _text(name):
            raise ApiError(400, "The set needs a name.")
        data["name"] = name
        self.save_set(data, sid)

    def delete(self, sid):
        path = self._path(sid)
        if not path or not path.exists():
            raise ApiError(404, "That question set wasn't found. It may have been deleted.")
        if len(self.list_sets()) <= 1:
            raise ApiError(400, "Keep at least one question set.")
        path.unlink()
        pdf = self.pdf_path(sid)
        if pdf.exists():
            pdf.unlink()
        self.write_index()
        settings = self.get_settings()
        if settings.get("set") == sid:
            del settings["set"]
            self.write_settings(settings)


def claude_cmd():
    custom = os.environ.get("QUIZ_CLAUDE_CMD")
    if custom:
        return json.loads(custom)
    return [shutil.which("claude") or "claude"]


def run_claude(prompt, tools, timeout=300, cwd=ROOT, extra=()):
    """Runs `claude -p` and returns the text of its final answer."""
    cmd = claude_cmd() + ["-p", prompt, "--output-format", "json", *extra]
    if tools:
        cmd += ["--allowedTools", *tools]
    try:
        proc = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True, timeout=timeout)
    except FileNotFoundError:
        raise ApiError(503, "Claude Code (the `claude` command) was not found on this computer.")
    except subprocess.TimeoutExpired:
        raise ApiError(504, "Claude took too long to answer. Please try again.")
    if proc.returncode != 0:
        detail = (proc.stderr or proc.stdout).strip()[:300]
        raise ApiError(502, f"Claude stopped with an error: {detail}")
    try:
        out = json.loads(proc.stdout)
    except ValueError:
        return proc.stdout
    if isinstance(out, dict):
        if out.get("is_error"):
            raise ApiError(502, f"Claude reported an error: {str(out.get('result', ''))[:300]}")
        return str(out.get("result", ""))
    return proc.stdout


def extract_json(text):
    """Finds the JSON object in Claude's reply, with or without a ``` fence."""
    candidates = [text]
    candidates += re.findall(r"```(?:json)?\s*(.*?)```", text, flags=re.S)
    if "{" in text and "}" in text:
        candidates.append(text[text.index("{"): text.rindex("}") + 1])
    for chunk in candidates:
        try:
            value = json.loads(chunk.strip())
        except ValueError:
            continue
        if isinstance(value, dict):
            return value
    raise ValueError("no JSON object found")


QUALITY = (
    "Read .claude/skills/change-questions/SKILL.md and follow its quality rules for categories and "
    "questions: short answers that fit on paper, difficulty rising from 200 to 1000, correct facts only, "
    "exactly one right answer, and host hints (h) for accepted alternatives. Do not edit or create any files."
)
QUESTION_SHAPE = (
    '{"name": "<set name>", "categories": [6 x {"name": "...", "type": "music" | "ballpark" (omit for normal), '
    '"qs": [5 x {"q": "question (omit for music)", "a": "short answer", "h": "optional host hint", '
    '"closest": true (only for year or big-number answers outside the ballpark category)}]}]}'
)


def question_key(q, kind=None):
    """Text that identifies a question: the song for music, else the question, ignoring case, accents and punctuation."""
    text = str((q or {}).get("a" if kind == "music" else "q") or "")
    text = unicodedata.normalize("NFKD", text.lower())
    return "".join(ch for ch in text if ch.isalnum())


def describe_group(req):
    group = str(req.get("group") or "a mixed group of friends").strip()
    language = str(req.get("language") or "English").strip()
    text = f"The players: {group}. Write the category names, questions, answers and hints in {language}."
    if language.lower() != "english":
        text += (
            " Keep names in their original language and spelling instead of translating or transliterating them: "
            "people, characters, fictional places and things (for example Hogwarts, Middle-earth, Gandalf), titles of "
            f"films, books and songs, brands, spells and breeds. Use the {language} word only for real places and things "
            f"that have a well-known {language} name, such as countries, planets or stars."
        )
    return text


class App:
    def __init__(self, root=ROOT):
        self.root = Path(root)
        self.store = Store(self.root / "question-sets")
        self.page = self.root / "quiz-game.html"
        self.themes = self.root / "themes"

    # Status and sets

    def status(self):
        try:
            proc = subprocess.run(claude_cmd() + ["--version"], capture_output=True, text=True, timeout=20)
            found = proc.returncode == 0
        except (OSError, subprocess.TimeoutExpired):
            found = False
        return {"ok": True, "claude": found}

    def save_set(self, data, sid=None):
        """Saves a set and builds its rules PDF next to it."""
        if sid is not None and not self.store.get_set(sid):
            raise ApiError(404, "That question set wasn't found. It may have been deleted.")
        sid = self.store.save_set(data, sid)
        return {"id": sid, "pdf": self.build_rules(sid)}

    # Claude steps

    def existing_keys(self):
        """Keys of every question in the saved sets."""
        keys = set()
        for s in self.store.list_sets():
            for cat in self.store.get_set(s["id"])["categories"]:
                keys.update(question_key(q, cat.get("type")) for q in cat["qs"])
        return keys

    def existing_note(self):
        """Tells Claude which questions the saved sets already use."""
        used = []
        for s in self.store.list_sets():
            for cat in self.store.get_set(s["id"])["categories"]:
                used += [q["a"] if cat.get("type") == "music" else q["q"] for q in cat["qs"]]
        if not used:
            return ""
        return ("\nThese questions (and songs) are already in the saved question sets. Don't use any of them, "
                "or the same question reworded:\n" + "\n".join(f"- {u}" for u in used))

    def _no_repeats(self, cats, req):
        """Swaps any question that is already in a saved set, or twice in this one, for a new one from Claude."""
        used = self.existing_keys()
        for cat in cats:
            kind = cat.get("type")
            for r, q in enumerate(cat["qs"]):
                key = question_key(q, kind)
                if key in used:
                    options = self.ai_alternatives({**req, "category": {"name": cat["name"], "type": kind},
                                                    "points": VALUES[r], "current": q,
                                                    "avoid": [x.get("a" if kind == "music" else "q") for x in cat["qs"]]},
                                                   skip=used)["options"]
                    if not options:
                        raise ApiError(502, "Claude kept suggesting questions that are already used. Please try again.")
                    cat["qs"][r] = q = options[0]
                    key = question_key(q, kind)
                used.add(key)
        return cats

    def _ask(self, task, body, shape):
        prompt = f"TASK: {task}\n{QUALITY}\n{body}\nReply with JSON only, no other text, in exactly this shape:\n{shape}"
        text = run_claude(prompt, ["Read"])
        try:
            return extract_json(text)
        except ValueError:
            raise ApiError(502, "Claude did not answer in the expected format. Please try again.")

    def ai_categories(self, req):
        exclude = [str(x) for x in req.get("exclude") or []]
        body = (
            f"{describe_group(req)}\nSuggest at least 20 varied quiz categories, grouped across kinds (words and "
            "language, guessing and logic, pop culture, everyday mysteries, light-hearted, music). Mix classic trivia "
            "with other kinds. You may include one music category (type \"music\": the host plays a clip, teams name the "
            "song) and one estimation category (type \"ballpark\": closest number wins)."
            + (f"\nDo not repeat these: {', '.join(exclude)}." if exclude else "")
        )
        out = self._ask("categories", body, '{"categories": [20+ x {"name": "...", "type": "music" | "ballpark" (optional), "example": {"q": "...", "a": "..."}}]}')
        ideas = []
        for c in out.get("categories") or []:
            if isinstance(c, dict) and _text(c.get("name")) and c.get("type") in TYPES:
                ex = c.get("example") if isinstance(c.get("example"), dict) else {}
                idea = {"name": c["name"].strip(), "example": {"q": str(ex.get("q", "")), "a": str(ex.get("a", ""))}}
                if c.get("type"):
                    idea["type"] = c["type"]
                ideas.append(idea)
        if len(ideas) < 6:
            raise ApiError(502, "Claude suggested too few categories. Please try again.")
        return {"categories": ideas}

    def ai_questions(self, req):
        cats = req.get("categories") or []
        if len(cats) != 6:
            raise ApiError(400, "Choose exactly 6 categories.")
        listing = "\n".join(f"- {c.get('name')}" + (f" (type {c['type']})" if c.get("type") else "") for c in cats)
        body = (f"{describe_group(req)}\nWrite 5 questions worth 200, 400, 600, 800 and 1000 points for each of these "
                f"categories, in this order:\n{listing}{self.existing_note()}")
        out = self._ask("questions", body, QUESTION_SHAPE)
        out.setdefault("name", "New quiz")
        errors = validate_set(out)
        if errors:
            raise ApiError(502, "Claude's questions were incomplete (" + "; ".join(errors[:3]) + "). Please try again.")
        return {"categories": self._no_repeats(clean_set(out)["categories"], req)}

    def ai_alternatives(self, req, skip=None):
        cat = req.get("category") or {}
        kind = cat.get("type")
        current = req.get("current") or {}
        avoid = [str(x) for x in req.get("avoid") or []]
        body = (
            f"{describe_group(req)}\nGive 10 different replacement questions for the category \"{cat.get('name')}\" at "
            f"{req.get('points')} points. The current one is: {json.dumps(current, ensure_ascii=False)}."
            + (" It is a music category: give songs as answers and the artist as the hint, with no question text." if kind == "music" else "")
            + (f"\nDo not reuse any of these: {'; '.join(avoid)}" if avoid else "")
            + self.existing_note()
        )
        out = self._ask("alternatives", body, '{"options": [10 x {"q": "...", "a": "...", "h": "optional", "closest": true (optional)}]}')
        options = [clean_question(o, kind) for o in out.get("options") or []
                   if isinstance(o, dict) and _text(o.get("a")) and (kind == "music" or _text(o.get("q")))]
        if not options:
            raise ApiError(502, "Claude gave too few options. Please try again.")
        # Leave out anything already in a saved set or in the avoid list
        taken = (self.existing_keys() if skip is None else skip) | {question_key({"q": x, "a": x}, kind) for x in avoid}
        fresh, seen = [], set()
        for o in options:
            key = question_key(o, kind)
            if key and key not in taken and key not in seen:
                fresh.append(o)
                seen.add(key)
        if not fresh and skip is None:
            raise ApiError(502, "Claude only suggested questions that are already used. Please try again.")
        return {"options": fresh[:10]}

    def ai_surprise(self, req):
        body = (
            f"{describe_group(req)}\nChoose 6 varied categories yourself and write the whole quiz. Leave out music unless "
            "the request asks for it. Give the set a short, fun name."
            + self.existing_note()
        )
        out = self._ask("surprise", body, QUESTION_SHAPE)
        if not _text(out.get("name")):
            out["name"] = "Surprise quiz"
        errors = validate_set(out)
        if errors:
            raise ApiError(502, "Claude's quiz was incomplete. Please try again.")
        out = {**clean_set(out)}
        out["categories"] = self._no_repeats(out["categories"], req)
        sid = self.save_set(out)["id"]
        data = self.store.get_set(sid)
        return {"id": sid, "name": data["name"], "categoryNames": [c["name"] for c in data["categories"]]}

    def set_active_set(self, req):
        sid = req.get("set")
        if not self.store.get_set(sid):
            raise ApiError(404, "That question set wasn't found. It may have been deleted.")
        self.store.write_settings({**self.store.get_settings(), "set": sid})
        return {"ok": True}

    # Quiz name

    def quiz_name(self):
        name = self.store.get_settings().get("name")
        if _text(name):
            return name.strip()
        match = re.search(r"<title>(.*?)</title>", self.page.read_text(encoding="utf-8"), flags=re.S) if self.page.exists() else None
        return match.group(1).strip() if match else "The Quiz"

    def set_name(self, req):
        name = str(req.get("name") or "").strip()
        if not name:
            raise ApiError(400, "Give the quiz a name.")
        if len(name) > 60:
            raise ApiError(400, "Keep the name under 60 characters.")
        self.store.write_settings({**self.store.get_settings(), "name": name})
        return {"ok": True, "name": name, "pdf": self.rebuild_all_rules()}

    # Themes

    def _theme_path(self, tid):
        if not isinstance(tid, str) or not re.fullmatch(r"[a-z0-9-]+", tid) or tid == "index":
            return None
        return self.themes / f"{tid}.js"

    def list_themes(self):
        themes = []
        for path in sorted(self.themes.glob("*.js")) if self.themes.exists() else []:
            if path.stem == "index":
                continue
            match = re.search(r"""\bname:\s*(["'])(.+?)\1""", path.read_text(encoding="utf-8"))
            themes.append({"id": path.stem, "name": match.group(2) if match else path.stem})
        return sorted(themes, key=lambda t: t["name"].lower())

    def write_theme_index(self):
        listing = json.dumps(self.list_themes(), indent=2, ensure_ascii=False)
        (self.themes / "index.js").write_text(f"window.QUIZ_THEME_INDEX = {listing};\n", encoding="utf-8")

    def current_theme(self):
        return self.store.get_settings().get("theme") or "christmas"

    def set_theme(self, req):
        tid = req.get("theme")
        path = self._theme_path(tid)
        if not path or not path.exists():
            raise ApiError(404, "That theme wasn't found.")
        self.store.write_settings({**self.store.get_settings(), "theme": tid})
        return {"ok": True}

    def delete_theme(self, tid):
        path = self._theme_path(tid)
        if not path or not path.exists():
            raise ApiError(404, "That theme wasn't found.")
        if tid == self.current_theme():
            raise ApiError(400, "That theme is in use. Switch to another one first.")
        path.unlink()
        self.write_theme_index()
        return {"ok": True}

    def theme(self, req):
        """Has Claude write a new theme file in themes/ and switches to it."""
        description = str(req.get("description") or "").strip()
        if not description:
            raise ApiError(400, "Describe the theme first.")
        self.themes.mkdir(exist_ok=True)
        base = slugify(" ".join(description.split()[:4]))[:40].strip("-") or "theme"
        if base == "index":
            base = "index-theme"
        tid, n = base, 2
        while self._theme_path(tid).exists():
            tid, n = f"{base}-{n}", n + 1
        target = f"themes/{tid}.js"
        prompt = (
            "TASK: theme\nRead .claude/skills/change-theme/SKILL.md and write a new theme now. The host has already "
            "approved, so don't ask questions; choose the palette, decorations, icons and sounds yourself, following "
            f"every rule in the skill.\nTheme: {description}\nTheme file: {target}\nIts first line must be "
            f'(window.QUIZ_THEMES = window.QUIZ_THEMES || {{}})["{tid}"] = {{\n'
            "Only write that file. Don't change quiz-game.html, the questions or the quiz name. Reply with one short "
            "sentence describing the theme."
        )
        try:
            summary = run_claude(prompt, ["Read", f"Write({target})", f"Edit({target})"], timeout=900, cwd=self.root,
                                 extra=["--disallowedTools", "Bash", "WebFetch", "WebSearch"])
        except ApiError:
            if self._theme_path(tid).exists():
                self._theme_path(tid).unlink()
            raise
        path = self._theme_path(tid)
        text = path.read_text(encoding="utf-8") if path.exists() else ""
        if f'["{tid}"]' not in text or "window.QUIZ_THEMES" not in text or "css:" not in text:
            if path.exists():
                path.unlink()
            raise ApiError(502, "Claude's theme file was incomplete, so it was removed. Please try again.")
        self.write_theme_index()
        self.set_theme({"theme": tid})
        name = next((t["name"] for t in self.list_themes() if t["id"] == tid), tid)
        return {"ok": True, "id": tid, "name": name, "summary": summary.strip()[:400]}

    # Rules PDF

    def _pdf_tool(self):
        """Builds tools/rules-pdf.swift once into a temporary folder; returns the binary or None."""
        swiftc = shutil.which("swiftc")
        source = self.root / "tools" / "rules-pdf.swift"
        if not swiftc or not source.exists():
            return None
        work = Path(tempfile.gettempdir()) / "quiz-helper"
        work.mkdir(exist_ok=True)
        binary = work / "rules-pdf"
        if not binary.exists() or binary.stat().st_mtime < source.stat().st_mtime:
            build = subprocess.run([swiftc, "-module-cache-path", str(work / "mc"), str(source), "-o", str(binary)],
                                   capture_output=True, text=True)
            if build.returncode != 0:
                return None
        return binary

    def build_rules(self, sid):
        """Writes question-sets/<id>.pdf for a set. Returns a short status message."""
        binary = self._pdf_tool()
        if not binary:
            return "skipped: swiftc not found"
        run = subprocess.run([str(binary), str(self.store.pdf_path(sid)), "--title", self.quiz_name(), "--set", str(self.store._path(sid))],
                             capture_output=True, text=True)
        return "ok" if run.returncode == 0 else "skipped: the PDF tool failed"

    def refresh_rules(self):
        """Rebuilds rules PDFs that are missing or older than their set."""
        settings = self.store.settings_file.stat().st_mtime if self.store.settings_file.exists() else 0
        for s in self.store.list_sets():
            pdf, source = self.store.pdf_path(s["id"]), self.store._path(s["id"])
            if not pdf.exists() or pdf.stat().st_mtime < max(source.stat().st_mtime, settings):
                self.build_rules(s["id"])

    def rebuild_all_rules(self):
        """Rebuilds every set's rules PDF, for example after the quiz name changed."""
        statuses = [self.build_rules(s["id"]) for s in self.store.list_sets()]
        return next((st for st in statuses if st != "ok"), "ok")


class Handler(SimpleHTTPRequestHandler):
    app = None

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(self.app.root), **kwargs)

    def log_message(self, fmt, *args):
        if self.path.startswith("/api/"):
            sys.stderr.write(f"  {self.command} {self.path} {args[1] if len(args) > 1 else ''}\n")

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def _json(self, status, body):
        data = json.dumps(body, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def _body(self):
        length = int(self.headers.get("Content-Length") or 0)
        if not length:
            return {}
        try:
            return json.loads(self.rfile.read(length).decode("utf-8"))
        except ValueError:
            raise ApiError(400, "The request was not valid JSON.")

    def _api(self, method):
        # Only accept changes sent by the quiz page
        if method != "GET" and self.headers.get("X-Quiz") != "1":
            raise ApiError(403, "missing X-Quiz header")
        app, parts = self.app, [unquote(p) for p in urlparse(self.path).path.split("/")[2:]]
        route = (method, *parts[:1])
        if route == ("GET", "status"):
            return app.status()
        if parts[:1] == ["sets"]:
            if method == "GET" and len(parts) == 1:
                return {"sets": app.store.list_sets()}
            if method == "GET" and len(parts) == 2:
                data = app.store.get_set(parts[1])
                if not data:
                    raise ApiError(404, "That question set wasn't found. It may have been deleted.")
                return data
            if method == "POST" and len(parts) == 1:
                return app.save_set(self._body())
            if method == "PUT" and len(parts) == 2:
                return app.save_set(self._body(), parts[1])
            if method == "POST" and len(parts) == 3 and parts[2] == "rename":
                app.store.rename(parts[1], self._body().get("name"))
                return {"ok": True}
            if method == "DELETE" and len(parts) == 2:
                app.store.delete(parts[1])
                return {"ok": True}
        if method == "POST" and parts[:1] == ["ai"] and len(parts) == 2:
            step = {"categories": app.ai_categories, "questions": app.ai_questions,
                    "alternatives": app.ai_alternatives, "surprise": app.ai_surprise}.get(parts[1])
            if step:
                return step(self._body())
        if method == "PUT" and parts == ["settings", "name"]:
            return app.set_name(self._body())
        if method == "PUT" and parts == ["settings", "set"]:
            return app.set_active_set(self._body())
        if method == "PUT" and parts == ["settings", "theme"]:
            return app.set_theme(self._body())
        if method == "POST" and parts == ["theme"]:
            return app.theme(self._body())
        if method == "DELETE" and parts[:1] == ["themes"] and len(parts) == 2:
            return app.delete_theme(parts[1])
        raise ApiError(404, "Unknown helper request.")

    def _handle(self, method):
        if not self.path.startswith("/api/"):
            return super().do_GET() if method == "GET" else self.send_error(405)
        try:
            self._json(200, self._api(method))
        except ApiError as err:
            self._json(err.status, {"error": str(err)})
        except Exception as err:  # Keep the helper running whatever happens
            self._json(500, {"error": f"Unexpected problem: {err}"})

    def do_GET(self):
        self._handle("GET")

    def do_POST(self):
        self._handle("POST")

    def do_PUT(self):
        self._handle("PUT")

    def do_DELETE(self):
        self._handle("DELETE")


def main():
    port = int(sys.argv[sys.argv.index("--port") + 1]) if "--port" in sys.argv else PORT
    Handler.app = App(ROOT)
    threading.Thread(target=Handler.app.refresh_rules, daemon=True).start()
    server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    url = f"http://127.0.0.1:{port}/quiz-game.html"
    print(f"Quiz helper running. Open {url}\nKeep this window open during the game. Press Ctrl+C to stop.")
    if "--no-browser" not in sys.argv:
        webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nQuiz helper stopped.")


if __name__ == "__main__":
    main()
