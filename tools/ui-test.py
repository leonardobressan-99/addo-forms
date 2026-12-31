#!/usr/bin/env python3
"""Checks that every Addo UI web component renders exactly like the hand-written markup in styles.css.

For each case it renders the component and the plain markup side by side, then compares tag, classes,
text and the computed style of every element. Run with a static server on the repo root:
    python3 -m http.server 8765 &  python3 tools/ui-test.py
"""
import sys
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8765/'
I = lambda n, s: f'__ICON_{n}_{s}__'
CASES = [
  ('button', '<addo-button>Preview</addo-button>', '<button class="btn secondary" type="button">Preview</button>'),
  ('button primary icon', '<addo-button variant="primary" icon="play">Publish form</addo-button>', f'<button class="btn primary" type="button">{I("play",16)}Publish form</button>'),
  ('button primary icon-end lg', '<addo-button variant="primary" size="lg" icon-end="arrowRight">Continue</addo-button>', f'<button class="btn primary lg" type="button">Continue{I("arrowRight",16)}</button>'),
  ('button sm dark', '<addo-button variant="dark" size="sm">Use a template</addo-button>', '<button class="btn dark sm" type="button">Use a template</button>'),
  ('button ghost', '<addo-button variant="ghost">Mark all as checked</addo-button>', '<button class="btn ghost" type="button">Mark all as checked</button>'),
  ('button danger block', '<addo-button variant="danger" block>Delete form</addo-button>', '<button class="btn danger block" type="button">Delete form</button>'),
  ('button disabled', '<addo-button variant="primary" disabled>Publish form</addo-button>', '<button class="btn primary" type="button" disabled>Publish form</button>'),
  ('button link', '<addo-button href="#/x">Open</addo-button>', '<a class="btn secondary" href="#/x">Open</a>'),
  ('tag', '<addo-tag>Draft</addo-tag>', '<span class="tag">Draft</span>'),
  ('tag ok dot', '<addo-tag tone="ok" dot>Live</addo-tag>', '<span class="tag ok dot">Live</span>'),
  ('tag ai icon', '<addo-tag tone="ai" icon="spark">AI draft</addo-tag>', f'<span class="tag ai">{I("spark",12)}AI draft</span>'),
  ('tag err', '<addo-tag tone="err" dot>Link expired</addo-tag>', '<span class="tag err dot">Link expired</span>'),
  ('field', '<addo-field label="Email" type="email" placeholder="you@example.dk"></addo-field>', '<div class="field"><label>Email</label><input class="input" type="email" placeholder="you@example.dk"></div>'),
  ('field required hint', '<addo-field label="Email" required hint="We send the signed copy here."></addo-field>', '<div class="field"><label>Email<span class="req">*</span></label><input class="input" type="text" required><span class="hint">We send the signed copy here.</span></div>'),
  ('field error', '<addo-field label="Move-in date" value="31/02/2027" error="This date does not exist."></addo-field>', f'<div class="field invalid"><label>Move-in date</label><input class="input" type="text" value="31/02/2027"><span class="error">{I("alert",14)}This date does not exist.</span></div>'),
  ('field multiline', '<addo-field label="Defects you found" multiline placeholder="Kitchen: …"></addo-field>', '<div class="field"><label>Defects you found</label><textarea class="textarea" placeholder="Kitchen: …"></textarea></div>'),
  ('notice', '<addo-notice heading="Nothing is sent yet.">Tenants get the form when you publish.</addo-notice>', f'<div class="notice">{I("info",18)}<span><b>Nothing is sent yet.</b> Tenants get the form when you publish.</span></div>'),
  ('notice ai', '<addo-notice tone="ai" heading="Built from your PDF.">Check each section.</addo-notice>', f'<div class="notice ai">{I("spark",18)}<span><b>Built from your PDF.</b> Check each section.</span></div>'),
  ('notice warn action', '<addo-notice tone="warn" heading="5 credits left.">Each signed form uses 1.<addo-button slot="action" size="sm">Add credits</addo-button></addo-notice>', f'<div class="notice warn">{I("alert",18)}<span><b>5 credits left.</b> Each signed form uses 1.</span><button class="btn secondary sm notice-act" type="button">Add credits</button></div>'),
  ('card', '<addo-card heading="How tenants sign"><p>One MitID login.</p><addo-button slot="foot" size="sm">Back</addo-button><addo-button slot="foot" size="sm" variant="primary">Publish form</addo-button></addo-card>',
           '<div class="card"><div class="card-head"><h3 class="t-heading">How tenants sign</h3></div><div class="card-pad"><p>One MitID login.</p></div><div class="card-foot"><button class="btn secondary sm" type="button">Back</button><button class="btn primary sm" type="button">Publish form</button></div></div>'),
  ('card plain', '<addo-card>A short note.</addo-card>', '<div class="card"><div class="card-pad">A short note.</div></div>'),
]
PAGE = '''<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="tokens.css"><link rel="stylesheet" href="styles.css">
<style>.case{display:flex;gap:24px;padding:12px;width:900px}.case>div{width:420px;display:grid;align-items:start}</style></head>
<body><main id="m"></main><script src="ui/addo-ui.js"></script></body></html>'''
SETUP = r'''([cases]) => {
  const ic = (s) => s.replace(/__ICON_(\w+)_(\d+)__/g, (_, n, z) => AddoUI.icon(n, +z));
  document.getElementById('m').innerHTML = cases.map(([n, c, r], i) => `<div class="case"><div id="c${i}">${c}</div><div id="r${i}">${ic(r)}</div></div>`).join('');
}'''
SNAP = r'''(id) => {
  const out = [];
  const walk = (el, d) => { for (const ch of el.children) {
    if (ch.localName.startsWith('addo-')) { walk(ch, d); continue; }
    if (ch.localName === 'style') continue;
    const cs = getComputedStyle(ch); const st = {};
    for (const p of cs) if (!p.startsWith('--')) st[p] = cs.getPropertyValue(p);
    const r = ch.getBoundingClientRect();
    out.push({ d, tag: ch.localName, cls: (ch.getAttribute('class') || '').split(/\s+/).filter(Boolean).sort().join(' '), text: [...ch.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim(), w: Math.round(r.width), h: Math.round(r.height), st });
    walk(ch, d + 1); } };
  walk(document.getElementById(id), 0); return out;
}'''

with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1000, 'height': 800})
    errors = []; pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.route(BASE + '__ui_test__.html', lambda r: r.fulfill(status=200, content_type='text/html', body=PAGE))
    pg.goto(BASE + '__ui_test__.html'); pg.wait_for_function('() => window.AddoUI')
    pg.evaluate(SETUP, [CASES]); pg.wait_for_timeout(200)
    failed = 0
    for i, (name, _, _) in enumerate(CASES):
        a, r = pg.evaluate(SNAP, f'c{i}'), pg.evaluate(SNAP, f'r{i}')
        diffs = []
        if len(a) != len(r): diffs.append(f'{len(a)} elements vs {len(r)}')
        for x, y in zip(a, r):
            for k in ('tag', 'cls', 'text', 'w', 'h'):
                if x[k] != y[k]: diffs.append(f'{x["tag"]}.{k}: {x[k]!r} vs {y[k]!r}')
            for k, v in x['st'].items():
                if y['st'].get(k) != v and k not in ('transition', 'transition-property'): diffs.append(f'{x["tag"]} {k}: {v} vs {y["st"].get(k)}')
        print(('PASS ' if not diffs else 'FAIL ') + name + ('' if not diffs else '\n   ' + '\n   '.join(diffs[:6])))
        failed += bool(diffs)
    print(f'\n{len(CASES) - failed} of {len(CASES)} identical' + (f'; page errors: {errors}' if errors else ''))
    b.close(); sys.exit(1 if failed or errors else 0)
