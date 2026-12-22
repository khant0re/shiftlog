"""Build one portable HTML document from trusted project files."""
import json
from pathlib import Path

root = Path(__file__).parent
page = (root / "src/page.html").read_text(encoding="utf-8")
for key, file in {"STYLE":"src/styles.css","CORE":"src/core.js","APP":"src/ui.js","DATA":"fixtures/shift.json"}.items():
    text = (root / file).read_text(encoding="utf-8")
    if key == "DATA":
        text = json.dumps(json.loads(text), ensure_ascii=False).replace("<", r"\u003c")
    page = page.replace("/*"+key+"*/", text)
(root / "index.html").write_text(page, encoding="utf-8")
