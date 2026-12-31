#!/usr/bin/env python3
"""Generate tokens.css from tokens.json. Run from the repository root:

    python3 tools/build-tokens.py

tokens.json is the source; never edit tokens.css by hand.
"""
import json
import pathlib

root = pathlib.Path(__file__).resolve().parent.parent
data = json.loads((root / "tokens.json").read_text())

lines = [
    "/* Addo Forms design tokens. Generated from tokens.json by tools/build-tokens.py. Do not edit by hand. */",
    ":root {",
]
for group, tokens in data["groups"].items():
    lines.append(f"  /* {group} */")
    for name, t in tokens.items():
        lines.append(f"  {name}: {t['value']};")
lines.append("}")
(root / "tokens.css").write_text("\n".join(lines) + "\n")
print(f"tokens.css: {sum(len(t) for t in data['groups'].values())} tokens")
