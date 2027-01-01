"""Stand-in for `claude -p ... --output-format json` used by the helper tests."""
import json
import os
import sys

prompt = sys.argv[sys.argv.index("-p") + 1] if "-p" in sys.argv else ""
mode = os.environ.get("FAKE_CLAUDE_MODE", "")
if "--version" in sys.argv:
    print("fake 1.0")
    sys.exit(0)


def reply(obj):
    text = obj if isinstance(obj, str) else "Here you go:\n```json\n" + json.dumps(obj) + "\n```"
    print(json.dumps({"type": "result", "result": text}))


if mode == "garbage":
    reply("Sorry, I could not do that.")
elif mode in ("theme", "theme-bad"):
    import re
    tid = re.search(r"themes/([a-z0-9-]+)\.js", prompt).group(1)
    folder = os.path.join(os.environ["FAKE_CLAUDE_ROOT"], "themes")
    os.makedirs(folder, exist_ok=True)
    with open(os.path.join(folder, f"{tid}.js"), "w") as f:
        if mode == "theme":
            f.write(f'(window.QUIZ_THEMES = window.QUIZ_THEMES || {{}})["{tid}"] = {{\n  name: "Spooky",\n  css: `body {{ color: orange; }}`,\n}};\n')
        else:
            f.write("oops")
    reply("Done.")
elif "TASK: categories" in prompt and "host's instructions" in prompt:
    reply({"categories": [{"name": f"Decade {i}", "type": "music", "example": {"q": "A clip plays", "a": f"Song {i}"}} for i in range(20)]
           + [{"name": "Odd one", "type": "weird", "example": {}}]})
elif "TASK: categories" in prompt:
    reply({"categories": [{"name": f"Idea {i}", "example": {"q": f"Q{i}?", "a": f"A{i}"}} for i in range(22)]})
elif "TASK: suggestions" in prompt:
    import re
    asked = re.search(r"Give (\d+) different questions", prompt)
    count = int(asked.group(1)) if asked else 20
    level = re.search(r"All of them are for (\d+) points", prompt)
    pts = int(level.group(1)) if level else None
    tag = f"{pts}-" if pts else ""
    reply({"options": [{"points": pts or [200, 400, 600, 800, 1000][i % 5], "q": f"Idea {tag}{i}?", "a": f"Ans {tag}{i}"} for i in range(count)]})
elif "TASK: extract_page" in prompt:
    reply({"type": "", "why": "written trivia", "questions": [
        {"type": "", "q": "Which planet is the red one?", "a": "Mars", "points": 200, "tags": ["space", "planets"]},
        {"type": "logo", "a": "Acme", "image": 1, "tags": ["brands"]},
        {"type": "logo", "a": "Nowhere", "tags": ["brands"]},
        {"type": "", "q": "Already saved?", "a": "Yes", "tags": ["test"]},
        {"type": "music", "a": "Bohemian Rhapsody", "h": "Queen", "search": "Bohemian Rhapsody Queen", "tags": ["rock"]},
        {"type": "theme", "a": "Nowhere Film", "search": "Nowhere Theme Nobody", "tags": ["films"]}]})
elif "TASK: extract_plan" in prompt:
    reply({"type": "zoom", "why": "close-ups of photos", "questions": [
        {"n": 1, "type": "zoom", "start": [1, 1], "question": [1, 2], "answer": [1, 4]},
        {"n": 2, "type": "", "start": [1, 5], "question": [1, 6], "answer": [1, 7]}]})
elif "TASK: extract_read" in prompt and 'The host chose the type for every question: "logo"' in prompt:
    reply({"questions": [
        {"n": 1, "type": "logo", "a": "Acme", "points": 400, "tags": ["brands", "food"],
         "picture": {"frame": "answer", "box": {"x": 0.3, "y": 0.3, "w": 0.3, "h": 0.3}},
         "reveal": {"box": {"x": 0.2, "y": 0.2, "w": 0.5, "h": 0.5}}},
        {"n": 2, "type": "logo", "a": "Bravo", "tags": ["brands"], "picture": {"box": {"x": 0.3, "y": 0.3, "w": 0.3, "h": 0.3}}}]})
elif "TASK: extract_read" in prompt and 'The host chose the type for every question: "map"' in prompt:
    reply({"questions": [
        {"n": 1, "type": "map", "q": "Where is this landmark?", "a": "Eiffel Tower", "h": "Paris, France", "points": 200,
         "tags": ["landmarks", "france"], "pin": {"lat": 48.8584, "lon": 2.2945},
         "picture": {"frame": "question", "box": {"x": 0.25, "y": 0.25, "w": 0.5, "h": 0.5}}},
        {"n": 2, "type": "map", "q": "Where is this?", "a": "Somewhere odd", "h": "Atlantis", "tags": ["myths"]}]})
elif "TASK: extract_read" in prompt:
    reply({"questions": [
        {"n": 1, "type": "zoom", "a": "Test card", "h": "Colour bars", "points": 400, "tags": ["tv", "test"],
         "picture": {"frame": "answer", "box": {"x": 0.25, "y": 0.25, "w": 0.5, "h": 0.5}},
         "closeup": {"box": {"x": 0.4, "y": 0.4, "w": 0.15, "h": 0.25}}},
        {"n": 2, "type": "", "q": "What is shown?", "a": "Bars", "tags": ["tv"]}]})
elif "TASK: images" in prompt:
    reply({"images": [f"https://img.example/{n}.jpg" for n in ("a", "dead", "b", "c")]})
elif "TASK: crop" in prompt:
    reply({"crop": {"x": 0.2, "y": 0.3, "w": 0.15, "h": 0.4}})
elif "TASK: covers" in prompt:
    reply({"cover": [{"x": 0.1, "y": 0.7, "w": 0.8, "h": 0.2}]})
elif "TASK: alternatives" in prompt:
    reply({"options": [{"q": f"Option {i}?", "a": f"Ans {i}"} for i in range(10)]})
elif "TASK: questions" in prompt or "TASK: surprise" in prompt:
    import re
    asked = re.search(r"these (\d+) categories", prompt) or re.search(r"Choose (\d+) varied categories", prompt)
    count = int(asked.group(1)) if asked else 6
    cats = [{"name": f"Category {c}", "qs": [{"q": f"Q{c}{i}?", "a": f"A{c}{i}"} for i in range(5)]} for c in range(count)]
    reply({"name": "Surprise Quiz", "categories": cats})
else:
    reply("unknown task")
