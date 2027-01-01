/* ==========================================================================
   Addo Forms Design System · docs site
   Hash router, pages, live examples, configurators and search.
   Every example uses the product's own tokens.css and styles.css, so what you
   see here is the real component, not a picture of it.
   ========================================================================== */
(() => {
'use strict';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const I = (n, s = 18, w = 1.8) => window.icon(n, s, w);
const VERSION = '0.5';
let TOKENS = null;

/* ---------- Helpers ---------- */
function pretty(html) {
  const src = html.replace(/<svg[\s\S]*?<\/svg>/g, '<svg class="icon">…</svg>').replace(/\s+/g, ' ').replace(/>\s+</g, '><').trim();
  let out = '', depth = 0;
  src.split(/(<[^>]+>)/).filter(Boolean).forEach((part) => {
    if (part.startsWith('</')) { depth--; out += '\n' + '  '.repeat(Math.max(depth, 0)) + part; }
    else if (part.startsWith('<')) { out += '\n' + '  '.repeat(Math.max(depth, 0)) + part; if (!/\/>$|^<(input|img|br|hr)\b/i.test(part) && !/^<svg/.test(part)) depth++; }
    else out += part;
  });
  return out.replace(/(<[a-zA-Z][^>]*>)\n\s*<\//g, '$1</').replace(/(>[^<\n]+)\n\s*<\//g, '$1</').replace(/\n(\s*)([^<\n]+)\n\s*<\//g, '$2</').replace(/^\n/, '').replace(/(<svg class="icon">…<\/svg>)\n\s*/g, '$1');
}
let exN = 0;
const ex = (html, o = {}) => `<div class="dsx-ex"><div class="dsx-ex-stage ${o.col ? 'col' : ''} ${o.white ? 'white' : ''}" ${o.style ? `style="${o.style}"` : ''}>${html}</div>
  <div class="dsx-ex-bar"><span>${esc(o.label || 'Live example')}</span><button class="btn sm ghost" data-ds="code" data-t="ex${++exN}">${I('list', 14)}Show code</button></div>
  <pre id="ex${exN}" hidden><code>${esc(pretty(html))}</code></pre></div>`;
const dd = (doHtml, doText, dontHtml, dontText) => `<div class="dsx-dd"><div><div class="dsx-dd-stage">${doHtml}</div><div class="dsx-dd-text"><b>Do</b>${doText}</div></div><div class="dont"><div class="dsx-dd-stage">${dontHtml}</div><div class="dsx-dd-text"><b>Don’t</b>${dontText}</div></div></div>`;
const list = (items) => `<ul class="dsx-list">${items.map((i) => `<li>${i}</li>`).join('')}</ul>`;
const table = (head, rows) => `<table class="dsx-table"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
function lum(hex) { const c = hex.replace('#', '').match(/../g).map((x) => parseInt(x, 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
function toast(t) { const el = document.createElement('div'); el.className = 'toast'; el.innerHTML = I('check', 16) + esc(t); $('#toasts').appendChild(el); setTimeout(() => el.remove(), 2400); }
async function copy(text, label = 'Copied') { try { await navigator.clipboard.writeText(text); } catch (e) {} toast(label); }
const frame = (q, s = 0.62, h = 900) => `<div class="dsx-frame" style="--s:${s}"><div class="dsx-frame-wrap" style="height:${Math.round(h * s)}px"><iframe src="../?embed=1&${q}" loading="lazy" title="Prototype screen" style="height:${h}px"></iframe></div></div>`;


/* ---------- Syntax colours for code blocks ---------- */
function highlight(text) {
  const re = /(\/\/[^\n]*|(?:^|(?<=\s))#\s[^\n]*|<!--[\s\S]*?-->)|("[^"\n]*"|'[^'\n]*'|`[^`\n]*`)|(<\/?|\/?>)|((?<=<\/?)[a-zA-Z][\w-]*)|([a-zA-Z_:@-][\w:.-]*)(?==)|\b(import|export|from|function|const|let|return|npm|install|run|python3|node)\b/gm;
  let out = '', last = 0, m;
  while ((m = re.exec(text))) {
    out += esc(text.slice(last, m.index));
    const [all, com, str, punct, tag, attr, kw] = m;
    const cls = com ? 'c' : str ? 's' : punct ? 'p' : tag ? 't' : attr ? 'a' : kw ? 'k' : '';
    out += cls ? `<span class="${cls}">${esc(all)}</span>` : esc(all);
    last = m.index + all.length;
  }
  return out + esc(text.slice(last));
}
const colourCode = (root) => $$('.dsx-ex pre code, pre.dsx-pre', root).forEach((el) => { if (!el.dataset.hl) { el.innerHTML = highlight(el.textContent); el.dataset.hl = '1'; } });

/* ---------- Pages ---------- */
const PAGES = [];
const page = (o) => PAGES.push(o);

page({ id: '', group: 'Get started', title: 'Introduction', keywords: 'home overview about addo forms principles',
  render: () => `<section class="dsx-hero"><div><p class="dsx-kicker">Version ${VERSION} · interview concept</p><h1>Addo Forms Design System</h1>
    <p>One source for how Addo Forms looks, reads and behaves, for design, marketing and engineering. Addo orange is the one accent, as warm glass; everything else is black, anthracite and white. <b>Clear, fair and local.</b></p>
    <div style="display:flex;gap:10px;margin-top:28px"><a class="btn primary lg" href="../">Open the prototype</a><a class="btn secondary lg" href="#/get-started/developers">For developers</a></div></div>
    <div class="dsx-hero-art"><img src="../assets/brand/addo-mark.svg" alt=""></div></section>
    <div class="dsx-stats">
      <a class="dsx-stat" href="#/foundations/brand"><b>9</b><small>Foundations</small></a>
      <a class="dsx-stat" href="#/components/button"><b>${PAGES.filter((p) => p.group === 'Components').length}</b><small>Components, live</small></a>
      <a class="dsx-stat" href="#/patterns/pdf-to-form"><b>${PAGES.filter((p) => p.group === 'Patterns').length}</b><small>Patterns</small></a>
      <a class="dsx-stat" href="#/resources/tokens"><b>${TOKENS ? Object.values(TOKENS.groups).reduce((n, g) => n + Object.keys(g).length, 0) : 62}</b><small>Tokens in one file</small></a>
    </div>
    <h2>Four principles</h2>
    <div class="dsx-grid two">
      <div class="dsx-principle"><i>01</i><b>Clear</b><span>Every screen says what happens next. Status is written in words, never shown by colour alone.</span></div>
      <div class="dsx-principle"><i>02</i><b>Fair</b><span>Prices, credits and consequences are visible before the customer commits, not found later.</span></div>
      <div class="dsx-principle"><i>03</i><b>Local</b><span>MitID, BankID and e-Boks are part of the flow, not add-ons. Danish first, English always there.</span></div>
      <div class="dsx-principle"><i>04</i><b>AI suggests, people decide</b><span>Anything the AI drafts is marked and waits until a person checks it. Nothing goes live by itself.</span></div>
    </div>
    <h2>Where the values come from</h2>
    <p>Each token says where it comes from, so nobody mistakes a proposal for Addo’s current brand.</p>
    ${table(['Source', 'Meaning', 'Examples'], [
      ['<span class="dsx-src logo">Logo</span>', 'Taken from Addo’s logo files.', 'Brand orange, the mark gradient, brand ink'],
      ['<span class="dsx-src product">Product</span>', 'Sampled from today’s Addo Forms screen in the brief.', 'Action blue, help orange, muted grey, lines, small corners'],
      ['<span class="dsx-src">Proposed</span>', 'New in this system, to fill a gap.', 'Tints, status colours, type scale, spacing, motion'],
      ['<span class="dsx-src">Assumed</span>', 'A stand-in until confirmed with Addo.', 'Inter as the typeface']])}` });

page({ id: 'get-started/using', group: 'Get started', title: 'Using the system', keywords: 'install setup css link classes',
  render: () => `<p class="dsx-kicker">Get started</p><h1>Using the system</h1><p class="dsx-lead">Two stylesheets and one script. No build step and no framework: the same files run the prototype and this site.</p>
    <h2>Add it to a page</h2>
    <pre class="dsx-pre">&lt;link rel="stylesheet" href="https://leonardobressan-99.github.io/addo-forms/tokens.css"&gt;
&lt;link rel="stylesheet" href="https://leonardobressan-99.github.io/addo-forms/styles.css"&gt;
&lt;script src="https://leonardobressan-99.github.io/addo-forms/ui/addo-ui.js" defer&gt;&lt;/script&gt;</pre>
    <p>Prefer npm? See <a href="#/get-started/developers">For developers</a>.</p>
    <h2>By team</h2>
    ${table(['Team', 'What to use', 'Where'], [
      ['Design', 'Figma variables with the same names as the tokens. Components mirror the classes here.', 'Figma library (to sync from <code>tokens.json</code>)'],
      ['Marketing', 'Logo files, the brand gradient, voice and content rules.', '<a href="#/foundations/brand">Brand</a>, <a href="#/foundations/content">Voice</a>'],
      ['Engineering', '<code>tokens.css</code> variables and component classes. <code>AGENTS.md</code> for Claude Code.', '<a href="#/get-started/developers">For developers</a>']])}
    <h2>Rules that apply everywhere</h2>
    ${list(['Use tokens, never literal values. If a value is missing, add a token to <code>tokens.json</code> and rebuild.', 'One primary button per screen: the orange glass one.', 'Every status has a word as well as a colour.', 'Orange is the one accent. On white it is a fill; orange text uses <code>--accent-text</code>.', 'Sentence case. Buttons say what they do.'])}` });

page({ id: 'get-started/developers', group: 'Get started', title: 'For developers', keywords: 'developer web components npm install package code addo-button addo-field addo-tag addo-notice addo-card api react vue angular agents claude code',
  render: () => `<p class="dsx-kicker">Get started</p><h1>For developers</h1><p class="dsx-lead">The system ships as a package: the tokens, the component styles and five web components. Web components are standard HTML elements, so they work in plain HTML, React, Vue, Angular or Svelte.</p>
    <h2>1. Install</h2>
    <h3>From GitHub with npm</h3><p>The package lives in the repository root, so npm installs it straight from GitHub.</p>
    <pre class="dsx-pre">npm install github:leonardobressan-99/addo-forms

// In your entry file
import 'addo-ui/tokens.css';
import 'addo-ui/styles.css';
import 'addo-ui';   // registers &lt;addo-button&gt;, &lt;addo-tag&gt;, &lt;addo-field&gt;, &lt;addo-notice&gt;, &lt;addo-card&gt;</pre>
    <h3>Or with a script tag</h3><p>No build step. Served from GitHub Pages.</p>
    <pre class="dsx-pre">&lt;link rel="stylesheet" href="https://leonardobressan-99.github.io/addo-forms/tokens.css" /&gt;
&lt;link rel="stylesheet" href="https://leonardobressan-99.github.io/addo-forms/styles.css" /&gt;
&lt;script src="https://leonardobressan-99.github.io/addo-forms/ui/addo-ui.js" defer&gt;&lt;/script&gt;</pre>
    <h2>2. Use the components</h2><p>These are the real web components, rendered on this page.</p>
    <h3>Button</h3>
    ${ex(`<addo-button variant="primary" icon="play">Publish form</addo-button>
<addo-button>Preview as tenant</addo-button>
<addo-button variant="dark">Use a template</addo-button>
<addo-button variant="ghost">Mark all as checked</addo-button>`, { label: '<addo-button>' })}
    <h3>Tag</h3>
    ${ex(`<addo-tag tone="ok" dot>Live</addo-tag>
<addo-tag tone="ai" icon="spark">AI draft</addo-tag>
<addo-tag tone="warn" dot>Waiting for co-tenant</addo-tag>
<addo-tag tone="dark">MitID</addo-tag>`, { label: '<addo-tag>' })}
    <h3>Field</h3>
    ${ex(`<addo-field label="Email" type="email" required placeholder="you@example.dk" hint="We send the signed copy here."></addo-field>`, { label: '<addo-field>', style: 'display:block' })}
    <h3>Notice</h3>
    ${ex(`<addo-notice tone="ai" heading="Built from your PDF.">17 questions, 3 rules and 2 signatures. Check each section.</addo-notice>`, { label: '<addo-notice>', style: 'display:block' })}
    <h3>Card</h3>
    ${ex(`<addo-card heading="How tenants sign">
  <p class="muted">One MitID login for the whole form and its signatures.</p>
  <addo-button slot="foot" size="sm">Back</addo-button>
  <addo-button slot="foot" size="sm" variant="primary">Publish form</addo-button>
</addo-card>`, { label: '<addo-card>', style: 'display:block' })}
    <h3>In React</h3><p>React 19 passes attributes and events to custom elements directly.</p>
    <pre class="dsx-pre">import 'addo-ui';

export function Contact({ onSave }) {
  const [email, setEmail] = useState('');
  return (
    &lt;addo-card heading="Tenant"&gt;
      &lt;addo-field label="Email" type="email" required onInput={(e) =&gt; setEmail(e.target.value)} /&gt;
      &lt;addo-button slot="foot" variant="primary" onClick={() =&gt; onSave(email)}&gt;Save&lt;/addo-button&gt;
    &lt;/addo-card&gt;
  );
}</pre>
    <h2>How they are built</h2>
    ${list(['Each element renders the same markup the prototype uses, so <code>styles.css</code> styles it with no extra CSS. A test (<code>tools/ui-test.py</code>) compares every element’s computed style with the hand-written markup in 21 cases: all identical.', 'They render in the light DOM, without shadow DOM, so your own CSS, form libraries and testing tools reach the inner <code>&lt;button&gt;</code> and <code>&lt;input&gt;</code> as usual.', 'The host element is <code>display: contents</code>, so wrapping never changes layout.', 'Native events bubble from the inner element: listen for <code>click</code> and <code>input</code> on the component.', 'Accessibility is built in: labels are linked to inputs, hints and errors are linked with <code>aria-describedby</code>, errors set <code>aria-invalid</code>, notices have <code>role="status"</code> or <code>"alert"</code>.'])}
    <h2>API</h2>
    <h3>&lt;addo-button&gt;</h3>${table(['Attribute', 'Values', 'What it does'], [['variant', '<code>primary</code> · <code>secondary</code> · <code>dark</code> · <code>ghost</code> · <code>danger</code>', 'Visual weight. Defaults to secondary. One primary per screen.'], ['size', '<code>sm</code> · <code>lg</code>', 'Compact or large.'], ['icon · icon-end', 'An icon name', 'Icon before or after the label. Names are on the Iconography page.'], ['href', 'A URL', 'Renders a link styled as a button.'], ['type', '<code>button</code> · <code>submit</code> · <code>reset</code>', 'Defaults to <code>button</code>.'], ['block', 'boolean', 'Full width.'], ['disabled', 'boolean', 'Also a property.'], ['label', 'Text', 'Accessible name for icon-only buttons.']])}
    <h3>&lt;addo-tag&gt;</h3>${table(['Attribute', 'Values', 'What it does'], [['tone', '<code>info</code> · <code>ai</code> · <code>dark</code> · <code>ok</code> · <code>warn</code> · <code>err</code>', 'State colour. Always with a word.'], ['dot', 'boolean', 'Adds a status dot.'], ['icon', 'An icon name', 'Small icon before the label.']])}
    <h3>&lt;addo-field&gt;</h3>${table(['Attribute', 'Values', 'What it does'], [['label', 'Text', 'Visible label, linked to the input.'], ['hint', 'Text', 'Help under the input, read by screen readers.'], ['error', 'Text', 'Shows the error state and message.'], ['value · placeholder · name · type', 'As on <code>&lt;input&gt;</code>', '<code>value</code> is also a property; <code>input</code> returns the inner element.'], ['multiline', 'boolean', 'A text area instead of one line.'], ['required · disabled · readonly', 'boolean', 'As on <code>&lt;input&gt;</code>. Required adds the asterisk.']])}
    <h3>&lt;addo-notice&gt;</h3>${table(['Attribute', 'Values', 'What it does'], [['tone', '<code>ok</code> · <code>warn</code> · <code>err</code> · <code>ai</code>', 'Leave it out for a neutral notice.'], ['heading', 'Text', 'The bold first words.'], ['icon', 'An icon name', 'Overrides the default icon of the tone.'], ['slot="action"', 'On a child', 'Puts a button on the right.']])}
    <h3>&lt;addo-card&gt;</h3>${table(['Attribute', 'Values', 'What it does'], [['heading', 'Text', 'Card title in the header.'], ['level', '<code>2</code> · <code>3</code>', 'Heading level. Defaults to 3.'], ['slot="actions"', 'On a child', 'Puts the child on the right of the header.'], ['slot="foot"', 'On a child', 'Puts the child in the footer.']])}
    <h2>Files</h2>
    ${table(['File', 'What it holds'], [['<a href="../ui/addo-ui.js"><code>ui/addo-ui.js</code></a>', 'The five components and the icon set. 13 KB, no dependencies.'], ['<code>ui/src/components.js</code>', 'Component source. Rebuild with <code>node tools/build-ui.js</code>.'], ['<a href="../tokens.json"><code>tokens.json</code></a> · <a href="../tokens.css"><code>tokens.css</code></a>', 'Design tokens. <code>tokens.css</code> is generated: <code>python3 tools/build-tokens.py</code>.'], ['<a href="../styles.css"><code>styles.css</code></a>', 'Styles for every component, including the ones that are not web components yet: use their markup from the Components pages.'], ['<code>tools/ui-test.py</code>', 'Proves each component renders exactly like the hand-written markup.'], ['<a href="https://github.com/leonardobressan-99/addo-forms/blob/main/AGENTS.md"><code>AGENTS.md</code></a>', 'Rules Claude Code follows when it writes front end for Addo Forms.']])}
    <h2>Working with Claude Code</h2>
    <p><code>AGENTS.md</code> turns the rules of this system into instructions for coding agents: tokens only, one primary action, status in words, AI drafts marked until a person checks them, accessibility checks. Engineers own its Engineering section and add their stack, naming and tests, so generated code fits their codebase.</p>
    <div class="dsx-flow"><span class="step">Figma variables</span>${I('arrowRight', 16)}<span class="step">tokens.json</span>${I('arrowRight', 16)}<span class="step ai">Claude Code + AGENTS.md</span>${I('arrowRight', 16)}<span class="step ai">Agent review</span>${I('arrowRight', 16)}<span class="step">Staging</span>${I('arrowRight', 16)}<span class="step">Production, 15% first</span></div>
    <pre class="dsx-pre">npm run build   # tokens.css and ui/addo-ui.js
npm test        # 21 of 21 identical
npm run serve   # then open /  and  /design-system/</pre>` });

/* ---------- Foundations ---------- */
const LOGOS = [
  ['addo-logo.svg', 'Logo', 'Black wordmark, on white and light surfaces', 'var(--surface)'],
  ['addo-logo-neg.svg', 'Logo, negative', 'White wordmark, on black and dark surfaces', 'var(--black)'],
  ['addo-mark.svg', 'Mark', 'On its own: favicon, app icon, small spaces', 'var(--surface)', 1]];
page({ id: 'foundations/brand', group: 'Foundations', title: 'Brand & logo', keywords: 'logo mark logotype brand orange gradient download svg',
  render: () => `<p class="dsx-kicker">Foundations</p><h1>Brand & logo</h1><p class="dsx-lead">The mark is Addo’s: three rounded strokes in an orange gradient. The product keeps it, and names itself next to it: <b>Addo</b> Forms.</p>
    <div class="dsx-grid" style="grid-template-columns:repeat(3,minmax(0,1fr))">${LOGOS.map(([f, n, u, bg, m]) => `<div><div class="dsx-logo-tile ${m ? 'mark' : ''}" style="background:${bg}"><img src="../assets/brand/${f}" alt="${n}"></div><div class="dsx-dl"><span><b style="color:var(--ink)">${n}</b><br>${u}</span><a class="btn sm ghost" href="../assets/brand/${f}" download>${I('download', 14)}SVG</a></div></div>`).join('')}</div>
    <h2>Product lockup</h2>
    <p>Inside the product the mark sits in the white glass top bar, followed by “Addo” and the product name in grey. The official logotype stays for marketing and documents.</p>
    ${ex(`<div class="topbar" style="width:100%;border-radius:8px;position:static"><a class="brand" href="#"><span class="mark-tile"><img src="../assets/brand/addo-mark.svg" alt=""></span><span>Addo <small>Forms</small></span></a></div>`, { label: 'Lockup in the top bar' })}
    <h2>Rules</h2>
    ${list(['Clear space around the mark: at least half its height.', 'Smallest size: 16 px for the mark, 96 px wide for the logo.', 'Never recolour, rotate or add effects to the logo or the mark.', 'Use the negative logo on black or anthracite only; never on orange or on photos.'])}
    ${dd('<img src="../assets/brand/addo-mark.svg" alt="" style="width:56px;height:56px"><span style="width:72px;height:72px;border-radius:20px;background:var(--black);display:grid;place-items:center"><img src="../assets/brand/addo-mark.svg" alt="" style="width:40px;height:40px"></span>', 'Use the mark as it is, on white or black.', '<img src="../assets/brand/addo-mark.svg" alt="" style="width:56px;height:56px;filter:hue-rotate(160deg)"><img src="../assets/brand/addo-mark.svg" alt="" style="width:56px;height:56px;transform:rotate(45deg)">', 'Recolour or rotate it.')}` });

page({ id: 'foundations/colour', group: 'Foundations', title: 'Colour', keywords: 'color colour palette swatch contrast blue orange status wcag',
  render: () => {
    if (!TOKENS) return '<p>Loading tokens…</p>';
    const hexes = Object.entries(TOKENS.groups).filter(([g]) => !['Glass', 'Type', 'Spacing', 'Radius', 'Elevation', 'Motion', 'Layout'].includes(g));
    const sw = hexes.map(([g, toks]) => `<h3>${g}</h3><div class="dsx-grid">${Object.entries(toks).map(([n, t]) => `<button class="dsx-sw" data-ds="copy" data-v="var(${n})" title="Copy var(${n})"><div class="dsx-sw-chip" style="background:${t.value}"><span>${t.value.startsWith('#') ? t.value : 'gradient'}</span></div><div class="dsx-sw-meta"><b>${n}</b><span class="dsx-src ${t.source}">${t.source}</span><small>${esc(t.usage)}</small></div></button>`).join('')}</div>`).join('');
    const g = TOKENS.groups;
    const pairs = [['--ink', '--surface'], ['--ink', '--surface-2'], ['--muted', '--surface'], ['--muted', '--surface-2'], ['--accent-on', '--accent'], ['--accent-on', '--accent-strong'], ['--accent-text', '--surface'], ['--accent-text', '--accent-tint'], ['--surface', '--anthracite'], ['--ok', '--ok-tint'], ['--warn', '--warn-tint'], ['--err', '--err-tint'], ['--control-border', '--surface'], ['--focus-ring', '--surface'], ['--accent', '--surface']];
    const val = (n) => Object.values(g).map((x) => x[n]).find(Boolean).value;
    const rows = pairs.map(([f, b]) => { const r = ratio(val(f), val(b)); const need = ['--control-border', '--focus-ring', '--accent'].includes(f) ? 3 : 4.5; return [`<span style="display:inline-flex;gap:8px;align-items:center"><span style="width:28px;height:20px;border-radius:4px;background:${val(b)};color:${val(f)};display:grid;place-items:center;font:700 11px var(--font);border:1px solid var(--line)">Aa</span><code>${f}</code> on <code>${b}</code></span>`, r.toFixed(2) + ':1', need === 3 ? 'Non-text, 3:1' : 'Text, 4.5:1', r >= need ? '<span class="dsx-pass">Pass</span>' : '<span class="dsx-fail">Not for text</span>']; });
    return `<p class="dsx-kicker">Foundations</p><h1>Colour</h1><p class="dsx-lead">One accent and a quiet base. <b>Addo orange</b> marks what matters; black, anthracite, warm greys and white carry everything else. Click a swatch to copy its variable.</p>${sw}
      <h2>Contrast, checked live</h2><p>Ratios are computed from <code>tokens.json</code> when this page loads, against WCAG 2.2 AA.</p>${table(['Pair', 'Ratio', 'Needs', 'Result'], rows)}
      <h2>How to use it</h2>${list(['<b>Orange</b> is the only accent: the primary action, the selection, progress, AI drafts. As a fill it carries dark text (<code>--accent-on</code>, 7:1).', '<b>Orange as text</b> is always <code>--accent-text</code>: plain orange on white is 2.5:1.', '<b>Ink</b> selects neutral controls: checked boxes, the active nav item, tabs.', '<b>Status colours</b> always come with a word: “Signed”, not a green dot alone. Error red is kept clearly apart from orange.'])}
      ${dd('<span class="tag ok dot">Signed</span><span class="tag warn dot">Waiting for co-tenant</span>', 'Pair colour with a word.', '<span style="width:12px;height:12px;border-radius:50%;background:var(--ok)"></span><span style="width:12px;height:12px;border-radius:50%;background:var(--warn)"></span>', 'Show status by colour alone.')}`;
  } });

page({ id: 'foundations/glass', group: 'Foundations', title: 'Glass & gradients', keywords: 'glass gradient blur frosted glow orange',
  render: () => `<p class="dsx-kicker">Foundations</p><h1>Glass & gradients</h1><p class="dsx-lead">Glass gives Addo its warmth: the orange of the mark as a gradient, with a light edge and a soft inner highlight. It is used for the few surfaces that matter, on plain backgrounds, never as decoration.</p>
    <div class="dsx-glass"><div class="dsx-g-stage"><div class="dsx-g-tile glass-accent"><b>--glass-accent</b><small>Primary buttons, key highlights</small></div></div><div class="dsx-g-stage"><div class="dsx-g-tile glass-soft"><b>--glass-accent-soft</b><small>AI drafts, help, selected</small></div></div><div class="dsx-g-stage"><div class="dsx-g-tile glass"><b>--glass-white</b><small>Top bar, secondary, panels</small></div></div><div class="dsx-g-stage dark"><div class="dsx-g-tile glass-dark"><b>--glass-dark</b><small>Toasts, overlays</small></div></div></div>
    <p class="t-caption muted" style="margin-bottom:32px">Each surface: a gradient fill, <code>backdrop-filter: var(--glass-blur)</code>, a 1 px light edge (<code>--glass-border</code>) and an inner highlight (<code>--glass-highlight</code>).</p>
    <h2>Gradients</h2>
    <div class="dsx-grid">${['--accent-gradient', '--glass-accent', '--glass-accent-hover', '--glass-accent-soft'].map((n) => `<button class="dsx-sw" data-ds="copy" data-v="var(${n})"><div class="dsx-sw-chip" style="background:var(${n})"></div><div class="dsx-sw-meta"><b>${n}</b><small>${esc(TOKENS ? TOKENS.groups.Accent[n]?.usage || TOKENS.groups.Glass[n]?.usage : '')}</small></div></button>`).join('')}</div>
    <h2>Glass buttons</h2>
    ${ex(`<button class="btn primary lg">${I('play', 16)}Publish form</button><button class="btn primary">Continue to publish${I('arrowRight', 16)}</button><button class="btn secondary">Preview as tenant</button><button class="help-btn">${I('help', 16)}Help</button>`, { label: 'Glass buttons', style: 'justify-content:center;padding:56px' })}
    <h2>Rules</h2>${list(['One orange glass element per view: the primary action. Soft glass can repeat.', 'Text on glass is always ink (<code>--accent-on</code>), never white on orange.', 'No glass on long text or tables: it is for actions and moments.', 'No decorative shapes, blobs or gradients behind content: backgrounds stay plain.', 'With <code>prefers-reduced-transparency</code> or low-power devices, glass falls back to its solid colour.'])}` });

page({ id: 'foundations/typography', group: 'Foundations', title: 'Typography', keywords: 'type font inter scale heading body label caption',
  render: () => `<p class="dsx-kicker">Foundations</p><h1>Typography</h1><p class="dsx-lead">One family, six styles. Inter stands in until Addo’s own typeface is confirmed; swapping it is one token, <code>--font</code>.</p>
    <div class="dsx-type">${[['display', 'Ready to get started?', '600 · 32/40'], ['title', 'Move-in form', '600 · 24/32'], ['heading', 'Check what we built', '600 · 18/26'], ['body', 'Upload the form you use today and we set up the questions.', '400 · 15/22'], ['label', 'Move-in date', '500 · 13/18'], ['caption', 'You have 14 days from moving in to report defects.', '400 · 12/16']].map(([n, t, m]) => `<div class="dsx-type-row"><code>--text-${n}</code><span class="t-${n}">${t}</span><small>${m} · ${{ display: 'Empty and success screens', title: 'Page titles', heading: 'Sections, cards', body: 'Content, fields', label: 'Labels, buttons', caption: 'Hints, meta' }[n]}</small></div>`).join('')}</div>
    <h2>Rules</h2>${list(['Sentence case everywhere, including buttons and titles.', 'Body text at 15 px; never below 12 px.', 'Numbers in tables and timers use tabular figures.', 'Line length of body text: 45 to 75 characters.'])}` });

page({ id: 'foundations/spacing', group: 'Foundations', title: 'Spacing & layout', keywords: 'space grid padding margin gap layout 4px',
  render: () => `<p class="dsx-kicker">Foundations</p><h1>Spacing & layout</h1><p class="dsx-lead">A 4 px base. Fields sit 16 px apart, sections 24 px, page gutters 32 px.</p>
    <div class="dsx-space">${[1, 2, 3, 4, 6, 8, 10].map((n) => `<div class="dsx-space-row"><code>--space-${n}</code><i style="width:calc(var(--space-${n}) * 3)"></i><span class="muted">${n * 4} px</span></div>`).join('')}</div>
    <h2>Layout</h2>${table(['Token', 'Value', 'Use'], [['<code>--topbar-h</code>', '60 px', 'The white glass top bar'], ['<code>--panel-w</code>', '372 px', 'Review and settings panel beside the form'], ['<code>--content-max</code>', '1120 px', 'Maximum width of a page']])}` });

page({ id: 'foundations/shape', group: 'Foundations', title: 'Radius & elevation', keywords: 'radius corner shadow elevation',
  render: () => `<p class="dsx-kicker">Foundations</p><h1>Radius & elevation</h1><p class="dsx-lead">Soft and round: pill buttons and tags, 10 px fields, 16 px cards, 24 px large surfaces. Depth comes from soft shadows, not borders.</p>
    ${ex(['sm', 'md', 'lg', 'pill'].map((r) => `<div class="dsx-shape"><div style="border-radius:var(--radius-${r});box-shadow:var(--shadow-1)"></div><code>--radius-${r}</code></div>`).join(''), { label: 'Radius' })}
    ${ex([1, 2, 3].map((r) => `<div class="dsx-shape"><div style="border-radius:var(--radius-md);box-shadow:var(--shadow-${r})"></div><code>--shadow-${r}</code></div>`).join(''), { label: 'Elevation: cards, menus, dialogs' })}` });

page({ id: 'foundations/motion', group: 'Foundations', title: 'Motion', keywords: 'animation ease transition duration reduced motion',
  render: () => `<p class="dsx-kicker">Foundations</p><h1>Motion</h1><p class="dsx-lead">Motion explains change: a field arriving, a step completing, the AI reading. It never decorates.</p>
    ${table(['Token', 'Value', 'Use'], [['<code>--dur-fast</code>', '200 ms', 'Small colour changes'], ['<code>--dur</code>', '320 ms', 'Hover, press, fields, panels, questions appearing'], ['<code>--dur-slow</code>', '560 ms', 'Screens arriving, the AI reading a document'], ['<code>--ease</code>', 'cubic-bezier(.22, 1, .36, 1)', 'Everything that enters or moves: starts quickly, settles softly'], ['<code>--ease-spring</code>', 'cubic-bezier(.34, 1.3, .64, 1)', 'Switch thumbs, ticks and small confirmations: a slight overshoot']])}
    <h2>How things move</h2><ul><li>Hover lifts a button by 1 px and fades its colour; it never jumps.</li><li>Switches slide with a soft spring and fade from grey to orange; the thumb stretches while pressed.</li><li>Ticks and radio dots grow in; a new screen fades up by 10 px.</li><li>Dialogs, toasts and suggestions leave as softly as they arrive.</li><li>With reduced motion on, everything changes at once.</li></ul>
    ${ex(`<div class="q enter" style="width:320px;background:var(--surface);margin:0"><span class="field-label">Move-in date</span><input class="input" placeholder="dd/mm/yyyy"></div><button class="btn secondary sm" data-ds="replay">${I('refresh', 14)}Replay</button>`, { label: 'A question enters' })}
    <p>With <code>prefers-reduced-motion</code>, every animation is reduced to 1 ms.</p>` });

page({ id: 'foundations/icons', group: 'Foundations', title: 'Iconography', keywords: 'icon svg glyph stroke',
  render: () => `<p class="dsx-kicker">Foundations</p><h1>Iconography</h1><p class="dsx-lead">Outline icons on a 24 px grid, 1.8 px stroke, round ends. Click one to copy its call.</p>
    <div class="dsx-icons">${Object.keys(window.ICONS).map((n) => `<button data-ds="copy" data-v="icon('${n}')">${I(n, 22)}${n}</button>`).join('')}</div>
    <h2>Rules</h2>${list(['18 px in buttons and fields, 16 px in small buttons and tags, 22 px on their own.', 'Muted by default, ink when active, dark on orange glass.', 'An icon without a label needs an <code>aria-label</code> on its button.'])}` });

page({ id: 'foundations/content', group: 'Foundations', title: 'Voice & content', keywords: 'writing copy tone language words danish english',
  render: () => `<p class="dsx-kicker">Foundations</p><h1>Voice & content</h1><p class="dsx-lead">Plain words, short sentences, the customer’s language. People reviewing Addo praise simplicity; the words are where it starts.</p>
    ${table(['Say', 'Not', 'Why'], [['Form', 'Schema, template object', 'The customer’s own word'], ['Rule: “Shown if the tenant has pets”', 'Conditional logic', 'Describes what happens'], ['Looks right', 'Accept suggestion', 'A person checking, not approving a machine'], ['Sign with MitID', 'Authenticate', 'Names the thing people know'], ['1 credit per signed form', 'Usage-based pricing applies', 'Fair: the price before the action'], ['Publish form', 'Submit', 'Says what the button does']])}
    ${dd('<button class="btn primary">Sign and send</button>', 'Say what the button does.', '<button class="btn primary">Submit</button><button class="btn primary">OK</button>', 'Use vague verbs.')}
    ${list(['Danish first, English always one click away. Help follows the same language.', 'Sentence case. No exclamation marks in the product.', 'Dates as dd/mm/yyyy, money in kr.'])}` });

/* ---------- Components ---------- */
const comp = (o) => page({ ...o, group: 'Components' });

comp({ id: 'components/button', title: 'Button', keywords: 'button cta primary secondary ghost danger action',
  render: () => `<p class="dsx-kicker">Components</p><h1>Button</h1><p class="dsx-lead">Pill-shaped. The primary is orange glass, one per screen, for the next step. Everything else is secondary, dark or ghost.</p>
    ${ex(`<button class="btn primary">Publish form</button><button class="btn secondary">Preview as tenant</button><button class="btn dark">Use a template</button><button class="btn ghost">Mark all as checked</button><button class="btn danger">Delete form</button>`, { label: 'Variants: primary, secondary, dark, ghost, danger' })}
    ${ex(`<button class="btn primary sm">Small</button><button class="btn primary">Default</button><button class="btn primary lg">Large</button><button class="btn primary">${I('upload', 16)}With icon</button><button class="btn primary" disabled>Disabled</button>`, { label: 'Sizes and states' })}
    <h2>Configurator</h2>
    <div class="dsx-config"><div class="dsx-ex-stage" id="cfg-stage"></div><form id="cfg-btn">
      <div class="field"><label>Variant</label><select class="select" name="v"><option>primary</option><option>secondary</option><option>dark</option><option>ghost</option><option>danger</option></select></div>
      <div class="field"><label>Size</label><select class="select" name="s"><option value="sm">small</option><option value="" selected>default</option><option value="lg">large</option></select></div>
      <div class="field"><label>Label</label><input class="input" name="l" value="Continue to publish"></div>
      <div class="field"><label>Icon</label><select class="select" name="i"><option value="">none</option><option>arrowRight</option><option>upload</option><option>check</option><option>play</option></select></div>
    </form></div>
    <h2>Accessibility</h2>${list(['Contrast: ink on orange glass 5.3:1 at its deepest point, 7:1 on Addo orange.', 'Visible focus ring: 2 px deep orange (5:1), 2 px offset.', 'Minimum target 32 × 32 px; default 40 px tall.', 'Disabled buttons explain why nearby (“Check every section to continue”).'])}` });

comp({ id: 'components/field', title: 'Text field & select', keywords: 'input select textarea form field label hint error required',
  render: () => `<p class="dsx-kicker">Components</p><h1>Text field & select</h1><p class="dsx-lead">A label above, the field, then a hint or an error. The same field serves the builder and the tenant.</p>
    ${ex(`<div class="field" style="width:320px"><label for="e1">Email<span class="req">*</span></label><input id="e1" class="input" type="email" placeholder="you@example.dk"><span class="hint">We send the signed copy here.</span></div>
      <div class="field invalid" style="width:320px"><label for="e2">Move-in date</label><input id="e2" class="input" value="31/02/2027"><span class="error">${I('alert', 14)}This date does not exist. Check the day.</span></div>`, { label: 'Default, hint, error', style: 'align-items:flex-start' })}
    ${ex(`<div class="field" style="width:320px"><label for="e3">Address</label><select id="e3" class="select"><option>Havnegade 14, 3. tv, 2100 København Ø</option><option>Krøyers Plads 2, 1. th</option></select></div><div class="field" style="width:320px"><label for="e4">Defects you found</label><textarea id="e4" class="textarea" placeholder="Kitchen: …"></textarea></div>`, { label: 'Select and textarea', style: 'align-items:flex-start' })}
    <h2>Usage</h2>${list(['Mark required fields with a red asterisk and say “Required” to screen readers.', 'Errors say what is wrong and how to fix it.', 'A field filled in from MitID shows the tag “From MitID” and stays editable.'])}
    <h2>Accessibility</h2>${list(['Every field has a visible <code>&lt;label&gt;</code>.', 'Hover borders are 3.3:1; focus turns the border orange with a soft orange ring.', 'Errors are linked with <code>aria-describedby</code>.'])}` });

comp({ id: 'components/selection', title: 'Checkbox, radio & switch', keywords: 'checkbox radio switch toggle yes no selection',
  render: () => `<p class="dsx-kicker">Components</p><h1>Checkbox, radio & switch</h1><p class="dsx-lead">Radios for one answer, checkboxes for several, switches for settings that apply at once.</p>
    ${ex(`<label class="check"><input type="checkbox" checked>Danish</label><label class="check"><input type="checkbox">English</label><label class="check"><input type="radio" name="r" checked>Yes</label><label class="check"><input type="radio" name="r">No</label><label class="switch"><input type="checkbox" checked>One MitID login for the whole form</label>`)}
    <h2>Usage</h2>${list(['Yes or no questions are two radios, never one checkbox.', 'Switches only in settings, with a one-line explanation of the effect.'])}` });

comp({ id: 'components/tag', title: 'Tag', keywords: 'tag badge status pill label live signed ai draft',
  render: () => `<p class="dsx-kicker">Components</p><h1>Tag</h1><p class="dsx-lead">Short status, always in words. The AI tag marks anything that still needs a person.</p>
    ${ex(`<span class="tag">Draft</span><span class="tag info">To send</span><span class="tag dark">MitID</span><span class="tag ok dot">Live</span><span class="tag ok">${I('check', 12)}Signed</span><span class="tag warn dot">Waiting for co-tenant</span><span class="tag err dot">Link expired</span><span class="tag ai">${I('spark', 12)}AI draft</span>`)}
    ${table(['Tag', 'Means'], [['Neutral', 'Draft, meta (“From MitID”, “Photo”)'], ['Accent', 'Waiting for an action from you'], ['OK', 'Live, signed, checked'], ['Warn', 'Needs attention soon'], ['Error', 'Something stopped'], ['AI', 'Drafted by AI, not checked yet']])}` });

comp({ id: 'components/notice', title: 'Notice', keywords: 'notice alert banner callout info warning ai',
  render: () => `<p class="dsx-kicker">Components</p><h1>Notice</h1><p class="dsx-lead">A short message in the flow of the page. Bold the point, then one sentence.</p>
    ${ex(`<div class="notice">${I('info')}<span><b>Nothing is sent yet.</b> Tenants get the form when you publish.</span></div>
      <div class="notice ok">${I('shield')}<span><b>Logged in with MitID.</b> You will not be asked again to sign.</span></div>
      <div class="notice warn">${I('coin')}<span><b>5 credits left.</b> Each signed form uses 1. Unused credits move to next year.</span><a class="btn sm secondary notice-act" href="#">Add credits</a></div>
      <div class="notice err">${I('alert')}<span><b>The file could not be read.</b> Try a PDF under 20 MB, or a clearer scan.</span></div>
      <div class="notice ai">${I('spark')}<span><b>Built from your PDF.</b> 17 questions, 3 rules and 2 signatures. Check each section.</span></div>`, { col: true, white: true })}` });

comp({ id: 'components/card', title: 'Card', keywords: 'card panel surface head foot container',
  render: () => `<p class="dsx-kicker">Components</p><h1>Card</h1><p class="dsx-lead">White on the grey app background, with a soft shadow instead of a border.</p>
    ${ex(`<div class="card" style="width:420px"><div class="card-head"><h3>How tenants sign</h3></div><div class="card-pad"><p class="muted">One MitID login for the whole form and its signatures.</p></div><div class="card-foot"><button class="btn secondary sm">Back</button><button class="btn primary sm">Publish form</button></div></div>`)}` });

comp({ id: 'components/topbar', title: 'Top bar', keywords: 'topbar header navigation help avatar blue',
  render: () => `<p class="dsx-kicker">Components</p><h1>Top bar</h1><p class="dsx-lead">White glass over the page, the mark on the left, the active section as a black pill. Help sits on the right in soft orange glass, the one place it always lives.</p>
    ${ex(`<header class="topbar" style="width:100%;position:static;border-radius:8px"><a class="brand" href="#"><span class="mark-tile"><img src="../assets/brand/addo-mark.svg" alt=""></span><span>Addo <small>Forms</small></span></a><nav><a href="#" aria-current="page">Forms</a><a href="#">Signings</a><a href="#">Templates</a></nav><div class="tb-right"><button class="help-btn">${I('help', 16)}Help</button><span class="avatar">MH</span></div></header>`, { style: 'padding:16px' })}` });

comp({ id: 'components/upload', title: 'Upload zone', keywords: 'upload drop file pdf word dropzone',
  render: () => `<p class="dsx-kicker">Components</p><h1>Upload zone</h1><p class="dsx-lead">The front door of the main task: the customer brings the form they already use.</p>
    ${ex(`<div class="upload" style="width:100%"><span class="u-ico">${I('upload', 22)}</span><b>Drop a PDF or Word file here, or choose a file</b><p>Scanned forms work too. Your file stays in the EU.</p><span class="btn secondary sm">Choose file</span></div>
      <div class="file-row" style="width:100%"><span class="f-ico">PDF</span><span class="f-meta"><b>Indflytningsrapport_2027.pdf</b><small>3 pages · 412 KB</small></span><span class="tag ai">${I('spark', 13)}Reading</span></div>`, { col: true, white: true })}
    <h2>Accessibility</h2>${list(['The zone is a button: Enter and Space open the file picker.', 'Say where the file goes and how it is used, before upload.'])}` });

comp({ id: 'components/question', title: 'Question', keywords: 'question form field canvas rule mitid prefill ai draft',
  render: () => `<p class="dsx-kicker">Components</p><h1>Question</h1><p class="dsx-lead">A question as it appears in the builder: the real field, plus where its answer comes from and when it is shown.</p>
    ${ex(`<div style="width:520px;display:grid;gap:8px"><div class="q" style="margin:0"><span class="field-label">Full name</span><input class="input" placeholder="Filled in from MitID" disabled><span class="q-meta"><span class="tag">${I('id', 12)}From MitID</span></span></div>
      <div class="q ai" style="margin:0"><span class="field-label">Which pets?</span><input class="input" disabled><span class="q-meta"><span class="rule">${I('branch', 13)}Shown if the tenant has pets</span></span></div>
      <div class="q focus" style="margin:0"><span class="field-label">Electricity (kWh)</span><input class="input" disabled><span class="q-meta"><span class="tag">${I('upload', 12)}Photo</span></span></div></div>`, { white: true, label: 'Prefilled, AI draft with a rule, selected' })}
    ${table(['State', 'Looks', 'Means'], [['Default', 'Plain', 'Checked by a person'], ['AI draft', 'Orange line on the left', 'Drafted from the PDF, not yet checked'], ['Selected', 'Blue outline', 'Linked to the item open in the review panel']])}` });

comp({ id: 'components/suggestion', title: 'AI suggestion', keywords: 'ai suggestion review accept check change draft why',
  render: () => `<p class="dsx-kicker">Components</p><h1>AI suggestion</h1><p class="dsx-lead">What the AI built, why, and two choices. It stays orange until a person says it looks right.</p>
    ${ex(`<div style="width:340px;display:grid;gap:12px"><div class="sugg"><div class="s-top"><b>Who moves in</b><span class="tag ai">To check</span></div><p>5 questions · with rules</p><span class="why">${I('file', 12)}Page 2. “Udfyldes kun hvis…” became two rules.</span><div class="s-act"><button class="btn sm secondary">${I('check', 14)}Looks right</button><button class="btn sm secondary">${I('edit', 14)}Change</button></div></div>
      <div class="sugg accepted"><div class="s-top"><b>About you</b><span class="tag ok">${I('check', 12)}Checked</span></div><p>4 questions · MitID fills some in</p></div></div>`, { white: true })}
    <h2>Usage</h2>${list(['Always show the source: the page and the words in the customer’s document.', 'Two actions only: “Looks right” and “Change”. No “Reject all”.', 'Publishing waits until every suggestion is checked.'])}` });

comp({ id: 'components/stepper', title: 'Stepper', keywords: 'stepper steps progress guided wizard',
  render: () => `<p class="dsx-kicker">Components</p><h1>Stepper</h1><p class="dsx-lead">For the guided path: where you are and what is left, named by section.</p>
    ${ex(`<ol class="stepper" style="width:100%"><li class="done"><span>Purpose</span></li><li class="done"><span>About you</span></li><li class="current" aria-current="step"><span>The home</span></li><li><span>Who moves in</span></li><li><span>Signing</span></li><li><span>Review</span></li></ol>`, { white: true })}` });

comp({ id: 'components/segmented', title: 'Segmented control & tabs', keywords: 'segmented tabs switch view toggle',
  render: () => `<p class="dsx-kicker">Components</p><h1>Segmented control & tabs</h1>
    ${ex(`<div class="segmented"><button aria-pressed="true">Danish</button><button aria-pressed="false">English</button></div><div class="tabs" style="width:360px"><button aria-selected="true">Questions</button><button aria-selected="false">Rules</button><button aria-selected="false">Signing</button></div>`)}` });

comp({ id: 'components/progress', title: 'Progress', keywords: 'progress bar loading reading ai',
  render: () => `<p class="dsx-kicker">Components</p><h1>Progress</h1><p class="dsx-lead">Blue for the customer’s progress, the brand gradient while the AI reads.</p>
    ${ex(`<div class="progress" style="width:320px"><i style="--p:50%"></i></div><div class="progress brand" style="width:320px"><i style="--p:75%"></i></div>`, { col: true, white: true })}` });

comp({ id: 'components/table', title: 'Table', keywords: 'table list forms rows',
  render: () => `<p class="dsx-kicker">Components</p><h1>Table</h1>
    ${ex(`<div class="card" style="width:100%"><table class="table"><thead><tr><th>Name</th><th>Status</th><th>Answers</th></tr></thead><tbody><tr><td><b>Move-in form</b></td><td><span class="tag ok dot">Live</span></td><td>12</td></tr><tr><td><b>Move-out form</b></td><td><span class="tag">Draft</span></td><td>0</td></tr></tbody></table></div>`)}` });

comp({ id: 'components/modal', title: 'Modal & toast', keywords: 'modal dialog toast snackbar feedback',
  render: () => `<p class="dsx-kicker">Components</p><h1>Modal & toast</h1>
    ${ex(`<div class="modal" style="animation:none"><div class="m-body"><h2>Change “The home”</h2><p class="muted">Rename or remove questions. Your changes count as checked.</p></div><div class="card-foot"><button class="btn secondary">Cancel</button><button class="btn primary">Save and mark as checked</button></div></div><div class="toast" style="animation:none">${I('check', 16)}Link copied</div>`)}
    ${list(['A modal has one primary action and closes with Esc.', 'Toasts confirm, they never ask. They disappear after about 3 seconds.'])}` });

comp({ id: 'components/empty', title: 'Empty state & start options', keywords: 'empty state zero start blank template pdf',
  render: () => `<p class="dsx-kicker">Components</p><h1>Empty state & start options</h1><p class="dsx-lead">Today the first screen is an empty overview and one button. Now it offers three ways in, the fastest first.</p>
    ${ex(`<div class="card" style="width:100%"><div class="empty"><div class="empty-art"><img src="../assets/brand/addo-mark.svg" alt="" width="40" height="40"></div><h2 class="t-display">Ready to get started?</h2><p>Most teams start from a form they already use.</p>
      <div class="starts"><button class="start featured"><span class="tag ai">Fastest</span><span class="s-ico">${I('upload', 20)}</span><h3>Start from your PDF</h3><p>We set up the questions, rules and signatures.</p></button><button class="start"><span class="s-ico">${I('template', 20)}</span><h3>Use a template</h3><p>Move-in, consent, onboarding.</p></button><button class="start"><span class="s-ico">${I('form', 20)}</span><h3>Start blank</h3><p>Question by question.</p></button></div></div></div>`)}` });

comp({ id: 'components/price', title: 'Price summary', keywords: 'price credits cost billing fair',
  render: () => `<p class="dsx-kicker">Components</p><h1>Price summary</h1><p class="dsx-lead">Half of Addo’s negative reviews are about credits and price. The cost is shown at the moment of publishing, in one place.</p>
    ${ex(`<div class="price" style="width:420px;background:var(--surface)"><div style="display:flex;gap:8px;align-items:center"><span class="p-ico">${I('coin', 16)}</span><b>What it costs</b></div><div class="p-line"><span>Each completed and signed form</span><b>1 credit</b></div><div class="p-line"><span>Credits left on your plan</span><b>48</b></div><div class="p-line"><span>Unused credits</span><b>Move to next year</b></div><span class="t-caption muted">You only pay when a tenant finishes and signs.</span></div>`)}` });

comp({ id: 'components/phone', title: 'Signer preview', keywords: 'phone mobile signer tenant preview mitid',
  render: () => `<p class="dsx-kicker">Components</p><h1>Signer preview</h1><p class="dsx-lead">9 in 10 Danes are online by phone. The builder always shows the form as the signer will see it.</p>
    ${frame('screen=publish&v=a', 0.5)}` });

/* ---------- Patterns ---------- */
const pat = (o) => page({ ...o, group: 'Patterns' });
pat({ id: 'patterns/pdf-to-form', title: 'From PDF to form', keywords: 'pdf upload ai generate flow main task',
  render: () => `<p class="dsx-kicker">Patterns</p><h1>From PDF to form</h1><p class="dsx-lead">The key task: from a business need to a live form, without help. The customer starts from the document they already use.</p>
    <div class="dsx-flow"><span class="step">Empty overview</span>${I('arrowRight', 16)}<span class="step">Upload PDF</span>${I('arrowRight', 16)}<span class="step ai">AI reads it</span>${I('arrowRight', 16)}<span class="step ai">Check what we built</span>${I('arrowRight', 16)}<span class="step">Publish</span>${I('arrowRight', 16)}<span class="step">Live</span></div>
    ${frame('screen=reading', 0.5)}
    ${list(['Say what the AI is doing, step by step, in the customer’s words.', 'Say that nothing is sent until they publish.', 'Keep the customer’s own wording and rules (the 14-day defects note stays as help text).'])}` });
pat({ id: 'patterns/review', title: 'Checking AI drafts', keywords: 'ai review accept draft human in the loop variant a',
  render: () => `<p class="dsx-kicker">Patterns</p><h1>Checking AI drafts</h1><p class="dsx-lead">Variant A: the AI builds the whole form; the person checks it section by section beside the real form.</p>${frame('screen=editor', 0.56)}
    ${list(['Every AI-built question has the orange marker until its section is checked.', 'The panel names the source of each section in the PDF.', 'Publishing waits until all sections are checked; “Mark all as checked” exists, but is a ghost button.'])}` });
pat({ id: 'patterns/guided', title: 'Guided setup', keywords: 'guided step by step wizard variant b',
  render: () => `<p class="dsx-kicker">Patterns</p><h1>Guided setup</h1><p class="dsx-lead">Variant B: the AI proposes one section at a time. Slower for experts, safer for first-time customers. The task test decides.</p>${frame('screen=guided', 0.56)}` });
pat({ id: 'patterns/identity', title: 'One identity, the whole flow', keywords: 'mitid login once prefill e-boks signer',
  render: () => `<p class="dsx-kicker">Patterns</p><h1>One identity, the whole flow</h1><p class="dsx-lead">Reviews complain about logging in again for every document. The signer logs in once with MitID; that login fills in what it knows and signs at the end.</p>
    ${ex(`<div class="notice ok" style="width:360px">${I('shield')}<span>Logged in once with MitID. You will not be asked again to sign.</span></div><div class="q" style="width:360px;margin:0;background:var(--surface)"><span class="field-label">Full name</span><input class="input" value="Jonas Kjær Madsen" disabled><span class="q-meta"><span class="tag">${I('id', 12)}From MitID</span></span></div>`, { col: true })}` });
pat({ id: 'patterns/price', title: 'Price before commitment', keywords: 'price credits fair transparent billing',
  render: () => `<p class="dsx-kicker">Patterns</p><h1>Price before commitment</h1><p class="dsx-lead">Fair means no surprises: what an action costs is shown where the action is, not in a billing page.</p>
    ${list(['Show the unit (“1 credit per signed form”) and the balance together.', 'Say what is free: drafts, previews, reminders.', 'Say what happens to unused credits.'])}` });
pat({ id: 'patterns/help', title: 'Help in their language', keywords: 'help support danish english chat',
  render: () => `<p class="dsx-kicker">Patterns</p><h1>Help in their language</h1><p class="dsx-lead">The help button is always in the same place, orange, and answers in Danish or English, about the screen you are on, with a person one click away.</p>
    ${ex(`<button class="help-btn">${I('help', 16)}Help</button><div class="notice ai" style="max-width:420px">${I('spark')}<span><b>Ask about this screen.</b> “How do I show a question only to some tenants?”</span></div>`)}` });

/* ---------- Templates ---------- */
const tpl = (id, title, q, lead) => page({ id: 'templates/' + id, group: 'Templates', title, keywords: 'template page screen ' + title, render: () => `<p class="dsx-kicker">Templates</p><h1>${title}</h1><p class="dsx-lead">${lead}</p>${frame(q, 0.62)}<p><a href="../?${q}" target="_blank" rel="noopener">Open this screen in the prototype ${I('arrowRight', 14)}</a></p>` });

tpl('home', 'Home (A and B)', 'screen=home', 'One home, two variants. A: the starting point first, on a soft orange glass card, then three numbers and recent activity with status. B: a dashboard with a larger create box and suggestions on top.');
tpl('sent', 'Sent', 'screen=sent', 'Everything sent: folders that make themselves, one per form or per property, with hover and open motion; or a list with status tabs, search and a form filter.');
tpl('templates', 'Templates', 'screen=templates', 'Start from a template; Addo adapts it to the organisation.');
tpl('upload', 'Upload', 'screen=upload', 'Bring the form you use today.');
tpl('editor', 'Generate, then edit (A)', 'screen=editor', 'The whole form at once, checked beside the review panel.');
tpl('guided', 'Guided, step by step (B)', 'screen=guided', 'One section at a time.');
tpl('publish', 'Publish', 'screen=publish', 'Signing, delivery, languages and price on one screen, with the signer’s phone beside it.');
tpl('test', 'Try it as a tenant', 'screen=test', 'A free test run on the tenant’s phone, with a checklist of what to try: login, rules, checks, signing.');
tpl('live', 'Live', 'screen=done', 'The form is live: the link, send it to the first tenant, and what it took.');
tpl('answers', 'Form page', 'screen=responses', 'One page per form, always reachable from the home, Sent and its folder: who it was sent to, status, Download Excel, where answers go.');
tpl('integrations', 'Integrations (planned)', 'screen=integrations', 'What is included and what is planned: property systems, accounting, payments, API.');
tpl('plan', 'Plan and credits', 'screen=plan', 'Credits, renewal and cancelling in plain sight, with no chat needed.');

/* ---------- Resources ---------- */
page({ id: 'resources/tokens', group: 'Resources', title: 'Tokens', keywords: 'tokens download json css variables',
  render: () => `<p class="dsx-kicker">Resources</p><h1>Tokens</h1><p class="dsx-lead">Every token, read live from <code>tokens.json</code>. <a href="../tokens.json" download>Download JSON</a> · <a href="../tokens.css" download>Download CSS</a></p>
    ${TOKENS ? Object.entries(TOKENS.groups).map(([g, t]) => `<h3>${g}</h3>${table(['Token', 'Value', 'Source', 'Usage'], Object.entries(t).map(([n, v]) => [`<code>${n}</code>`, `<code>${esc(v.value)}</code>`, `<span class="dsx-src ${v.source}">${v.source}</span>`, esc(v.usage)]))}`).join('') : '<p>Loading…</p>'}` });
page({ id: 'resources/changelog', group: 'Resources', title: 'Changelog', keywords: 'changelog version history',
  render: () => `<p class="dsx-kicker">Resources</p><h1>Changelog</h1>
    ${table(['Version', 'Date', 'Changes'], [['0.5', '31/12/2026', 'Questions can be renamed, retyped, deleted and added, with Cancel undoing everything. The prototype bar folds into a small pill and remembers it; the task banner is gone. A Sent page with folders per form or property and a list view; a page for every form with Download Excel; sections stay editable after they are checked. Softer motion: new ease and durations, a spring for switches and ticks, hover fades instead of jumps, screens, dialogs, toasts and suggestions that arrive and leave smoothly. The full path from need to first signed form in the prototype: start from a description, features suggested in context (checks, signed PDF; planned integration and payment), try it as a tenant, send it, first answer, integrations, plan and credits, help in Danish or English. New styles: need box, chips, feature suggestion, checklist, timeline. One home with two variants: A starting point first, B dashboard first.'], ['0.4', '31/12/2026', 'Package and five web components (<code>&lt;addo-button&gt;</code>, <code>&lt;addo-tag&gt;</code>, <code>&lt;addo-field&gt;</code>, <code>&lt;addo-notice&gt;</code>, <code>&lt;addo-card&gt;</code>), installable from GitHub with npm. Test: 21 of 21 identical to the markup. Cleaner site: no decorative backgrounds; logo page reduced to logo, negative logo and mark.'], ['0.3', '31/12/2026', 'New identity: Addo orange as the one accent, as glass and gradients. Blue removed. Black, anthracite, warm greys and white as the base. Pill buttons, rounder corners, a white glass top bar. New page: Glass & gradients.'], ['0.2', '31/12/2026', 'Published on GitHub. Addo’s logo files, brand orange and ink from the logo. 18 components, 6 patterns, 6 templates from the prototype. AGENTS.md for Claude Code.'], ['0.1', '30/12/2026', 'Foundations only: colours sampled from the brief, type, spacing, radius.']])}` });

/* ---------- Router and chrome ---------- */
function nav() {
  const groups = [...new Set(PAGES.map((p) => p.group))];
  $('#dsx-nav').innerHTML = groups.map((g) => `<h4>${g}</h4>` + PAGES.filter((p) => p.group === g).map((p) => `<a href="#/${p.id}" data-id="${p.id}">${p.title}</a>`).join('')).join('');
}
function render() {
  const id = location.hash.replace(/^#\/?/, '');
  const p = PAGES.find((x) => x.id === id) || PAGES[0];
  exN = 0;
  $('#dsx-main').innerHTML = p.render() + `<p class="dsx-concept">Interview concept by Leonardo Bressan for Addo Forms. Not made by or affiliated with Addo or Twoday. The logo files belong to Addo; names and data in examples are fictional.</p>`;
  $$('#dsx-nav a').forEach((a) => { if (a.dataset.id === p.id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  document.title = (p.id ? p.title + ' · ' : '') + 'Addo Forms Design System';
  document.body.classList.remove('dsx-open');
  colourCode($('#dsx-main'));
  if (p.id === 'components/button') buttonConfig();
  window.scrollTo(0, 0);
}
function buttonConfig() {
  const f = $('#cfg-btn'), st = $('#cfg-stage');
  const draw = () => { const d = Object.fromEntries(new FormData(f)); const html = `<button class="btn ${d.v}${d.s ? ' ' + d.s : ''}">${d.i && d.i !== 'arrowRight' ? I(d.i, 16) : ''}${esc(d.l)}${d.i === 'arrowRight' ? I(d.i, 16) : ''}</button>`; st.innerHTML = html + `<code style="text-align:center">${esc(`<button class="btn ${d.v}${d.s ? ' ' + d.s : ''}">${d.l}</button>`)}</code>`; };
  f.addEventListener('input', draw); draw();
}
function search(q) {
  const box = $('#dsx-results');
  if (!q.trim()) { box.hidden = true; return; }
  const t = q.toLowerCase();
  const hits = PAGES.filter((p) => (p.title + ' ' + p.keywords + ' ' + p.group).toLowerCase().includes(t)).slice(0, 8);
  box.innerHTML = hits.length ? hits.map((p, i) => `<a href="#/${p.id}" class="${i === 0 ? 'on' : ''}">${esc(p.title)}<small>${p.group}</small></a>`).join('') : '<a>No results</a>';
  box.hidden = false;
}

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-ds]');
  if (!el) { if (!e.target.closest('.dsx-search')) $('#dsx-results').hidden = true; return; }
  const k = el.dataset.ds;
  if (k === 'code') { const pre = $('#' + el.dataset.t); pre.hidden = !pre.hidden; el.innerHTML = I('list', 14) + (pre.hidden ? 'Show code' : 'Hide code'); }
  if (k === 'copy') copy(el.dataset.v, 'Copied ' + el.dataset.v);
  if (k === 'menu') document.body.classList.toggle('dsx-open');
  if (k === 'replay') { const q = el.parentElement.querySelector('.q'); q.classList.remove('enter'); void q.offsetWidth; q.classList.add('enter'); }
});
$('#dsx-q').addEventListener('input', (e) => search(e.target.value));
$('#dsx-q').addEventListener('keydown', (e) => { if (e.key === 'Enter') { const a = $('#dsx-results a.on'); if (a && a.getAttribute('href')) { location.hash = a.getAttribute('href'); e.target.value = ''; search(''); } } if (e.key === 'Escape') { e.target.value = ''; search(''); } });
document.addEventListener('keydown', (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); $('#dsx-q').focus(); } });
window.addEventListener('hashchange', render);
$('.dsx-search > .icon-slot').outerHTML = I('search', 16);
$('[data-ds="menu"].icon-btn').innerHTML = I('menu');

nav(); render();
fetch('../tokens.json').then((r) => r.json()).then((j) => { TOKENS = j; render(); }).catch(() => {});
})();
