/* ==========================================================================
   Addo Forms · prototype: from a business need to the first signed form
   The whole path the brief asks for:
     1  Start from the need: describe it, or upload the form you use today
     2  Build: variant A "Generate, then edit" or B "Guided, step by step",
        with logic, checks and document generation suggested where they help
     3  Try it as a tenant before publishing (free, nothing is sent)
     4  Publish, send it, and see the first signed answer arrive
   Planned, shown but not built: integrations, API and payments.
   URL: ?v=a|b  ?screen=<id>  ?embed=1 (no prototype bar). The prototype bar folds away and remembers it.
   Everything is simulated in the browser. Names and data are fictional.
   ========================================================================== */
(() => {
'use strict';

const $ = (s, el = document) => el.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const I = (n, s = 18, w = 1.8) => window.icon(n, s, w);
const params = new URLSearchParams(location.search);
const EMBED = params.get('embed') === '1';
const MARK = 'assets/brand/addo-mark.svg';

/* ---------- Demo content ---------- */
const PDF = { name: 'Indflytningsrapport_2027.pdf', pages: 3, size: '412 KB' };
const ORG = 'Havnely Ejendomme';
const TENANT = { name: 'Jonas Kjær Madsen', first: 'Jonas', email: 'jonas.madsen@example.dk', address: 'Ryesgade 31, 2. th, 2200 København N' };
const LINK = 'https://forms.addo.dk/havnely/indflytning';
const DOC = 'Indflytningsrapport_Jonas_Kjaer_Madsen.pdf';
const NEED_EXAMPLES = [
  ['Tenants moving in', 'New tenants fill in their details, meter readings and the condition of the home, then sign with MitID'],
  ['A new employee', 'A new employee shares their details and signs the employment contract'],
  ['Photo consent', 'Parents give consent for photos of their child at the after-school club']
];
const SEED = () => [
  { id: 'tenant', title: 'About you',
    why: 'Page 1, “Lejer”. Name and address come from MitID, so the tenant types less.',
    whyNeed: 'You asked for the tenant’s details. Name and address come from MitID, so the tenant types less.', fields: [
    { label: 'Full name', type: 'text', from: 'MitID' },
    { label: 'Email', type: 'email' },
    { label: 'Phone', type: 'tel' },
    { label: 'Current address', type: 'text', from: 'MitID' } ] },
  { id: 'home', title: 'The home',
    why: 'Page 1, “Lejemålet”. The address is now a list of your properties instead of free text.',
    whyNeed: 'Every move-in needs the address and the date. The address is a list of your properties, not free text.', fields: [
    { label: 'Address', type: 'select' },
    { label: 'Move-in date', type: 'date', chk: 'valDate' },
    { label: 'Number of keys received', type: 'number' } ] },
  { id: 'others', title: 'Who moves in',
    why: 'Page 2. “Udfyldes kun hvis…” became two rules, so tenants only see what applies to them.',
    whyNeed: 'Move-ins often include a co-tenant or pets. Two rules show those questions only when they apply.', fields: [
    { label: 'Is anyone else moving in with you?', type: 'yesno' },
    { label: 'Co-tenant’s full name', type: 'text', rule: 'Shown if someone else moves in' },
    { label: 'Co-tenant’s email', type: 'email', rule: 'Shown if someone else moves in' },
    { label: 'Do you have pets?', type: 'yesno' },
    { label: 'Which pets?', type: 'text', rule: 'Shown if the tenant has pets' } ] },
  { id: 'meters', title: 'Meter readings',
    why: 'Page 2, table “Målerstande”. Each reading asks for a photo, as your PDF does.',
    whyNeed: 'You asked for meter readings. Each one asks for a photo, so there is no argument later.', fields: [
    { label: 'Electricity (kWh)', type: 'number', photo: true, chk: 'valMeters' },
    { label: 'Water (m³)', type: 'number', photo: true, chk: 'valMeters' },
    { label: 'Heating (MWh)', type: 'number', photo: true, chk: 'valMeters' } ] },
  { id: 'condition', title: 'Condition of the home',
    why: 'Page 3. The 14-day rule from your PDF is kept as help text under the question.',
    whyNeed: 'You asked for the condition of the home. The usual 14-day rule for defects is help text under the question.', fields: [
    { label: 'Defects you found', type: 'textarea', hint: 'Describe each room. You have 14 days from moving in to report defects.' },
    { label: 'Photos of the defects', type: 'file' } ] },
  { id: 'sign', title: 'Signing',
    why: 'Page 3, two signature lines. Both sign with MitID; a signed copy goes to each signer’s e-Boks.',
    whyNeed: 'You asked for a MitID signature. A co-tenant signs too, and a signed copy goes to each signer’s e-Boks.', fields: [
    { label: 'Tenant signs with MitID', type: 'sign' },
    { label: 'Co-tenant signs with MitID', type: 'sign', rule: 'Only if there is a co-tenant' } ] }
].map((s) => ({ ...s, accepted: false, fields: s.fields.map((f) => ({ ...f, on: true })) }));

/* Capabilities the product already has, suggested in the section where they help.
   planned: shown so people know it is coming, not built in this prototype. */
const FEATURES = [
  { id: 'valDate', sec: 'home', kind: 'Check', icon: 'shield', title: 'Only allow move-in dates from today', body: 'Catches typos such as 2017 instead of 2027 before the form is signed.' },
  { id: 'sync', sec: 'home', kind: 'Integration', icon: 'plug', planned: true, title: 'Keep the address list in sync with your property system', body: 'New properties appear in the list by themselves.' },
  { id: 'valMeters', sec: 'meters', kind: 'Check', icon: 'shield', title: 'Check that each reading is a number', body: 'Up to 6 digits. Tenants see a clear message if they type something else.' },
  { id: 'docgen', sec: 'sign', kind: 'Document', icon: 'file', title: 'Create the signed move-in report as a PDF', body: 'Built from the answers, with both signatures. Sent to e-Boks and to you.' },
  { id: 'pay', sec: 'sign', kind: 'Payment', icon: 'card', planned: true, title: 'Collect the deposit before signing', body: 'By card or MobilePay, on the same page as the signature.' }
];
const SAMPLE_FORMS = () => [
  { name: 'House rules', status: 'Live', signed: 23, waiting: 3, last: '10 min ago', top: true },
  { name: 'Parking permit', status: 'Live', signed: 14, waiting: 0, last: 'Yesterday' },
  { name: 'Move-out form', status: 'Live', signed: 9, waiting: 2, last: '2 days ago' },
  { name: 'Key handover', status: 'Draft', signed: 0, waiting: 0, last: 'Last week' }
];
const SAMPLE_ACTIVITY = () => [
  ['ok', 'Freja Holm signed', 'House rules', '10 min ago'],
  ['warn', 'Waiting for Sofie Lund to sign', 'House rules', '2 hours ago'],
  ['ok', 'Ahmed Hassan signed', 'Parking permit', 'Yesterday'],
  ['ok', 'Oliver Berg signed', 'Move-out form', '2 days ago'],
  ['info', 'Lærke Nielsen opened it, not finished', 'Move-out form', '4 days ago']
];
const SAMPLE_SENT = () => [
  ['Freja Holm', 'freja.holm@example.dk', 'House rules', 'Havnegade 14', 'Signed', '10 min ago'],
  ['Sofie Lund', 'sofie.lund@example.dk', 'House rules', 'Havnegade 14', 'Waiting', '2 hours ago'],
  ['Ahmed Hassan', 'ahmed.hassan@example.dk', 'Parking permit', 'Krøyers Plads 2', 'Signed', 'Yesterday'],
  ['Oliver Berg', 'oliver.berg@example.dk', 'Move-out form', 'Sundholmsvej 8', 'Signed', '2 days ago'],
  ['Lærke Nielsen', 'laerke.nielsen@example.dk', 'Move-out form', 'Krøyers Plads 2', 'In progress', '4 days ago'],
  ['Mads Jensen', 'mads.jensen@example.dk', 'House rules', 'Sundholmsvej 8', 'Not opened', '5 days ago'],
  ['Ida Sørensen', 'ida.sorensen@example.dk', 'Parking permit', 'Havnegade 14', 'Signed', '6 days ago'],
  ['Emil Larsen', 'emil.larsen@example.dk', 'House rules', 'Krøyers Plads 2', 'Waiting', '1 week ago'],
  ['Victor Andersen', 'victor.andersen@example.dk', 'Parking permit', 'Sundholmsvej 8', 'Signed', '2 weeks ago'],
  ['Nora Pedersen', 'nora.pedersen@example.dk', 'Move-out form', 'Havnegade 14', 'Expired', '3 weeks ago']
].map(([name, email, form, prop, status, when]) => ({ name, email, form, prop, status, when }));
const STATUS = { Signed: ['ok', 'Signed'], Waiting: ['warn', 'Waiting for a signer'], 'In progress': ['info', 'Stopped halfway'], 'Not opened': ['', 'Not opened yet'], Expired: ['err', 'Link expired'] };
const ATTENTION = ['In progress', 'Not opened', 'Expired'];
const TEMPLATES = [
  ['form', 'Move-in', 'Details, meter readings, condition of the home, MitID signatures.', 'move-in'],
  ['inbox', 'Move-out', 'Final readings, keys returned and the account for the deposit.', ''],
  ['sign', 'Employment contract', 'Employee details and the contract, signed with MitID.', ''],
  ['shield', 'Consent', 'Photo or data consent that people can withdraw later.', '']
];
const CHECK_TEXT = { valDate: 'From today or later', valMeters: 'A number, up to 6 digits' };

const fresh = () => ({
  v: (params.get('v') || 'a').toLowerCase() === 'b' ? 'b' : 'a',
  screen: 'overview', step: 0, sections: SEED(), forms: SAMPLE_FORMS(), source: 'pdf', need: '',
  title: 'Move-in form', purpose: 'For new tenants: details, meter readings, the condition of the home and signatures.',
  settings: { oneLogin: true, eboks: true, email: true, reminders: true, lang: { da: true, en: true } },
  feat: {}, test: { step: 0, co: false, coTried: false, meter: '4521x', meterErr: false, valOk: false }, tested: false, testFrom: 'publish',
  send: { email: TENANT.email, stage: -1 }, activity: SAMPLE_ACTIVITY(), sent: SAMPLE_SENT(), sv: { tab: 'all', group: 'none', form: 'all', q: '', view: 'folders', by: 'form' }, openForm: null, quick: { form: 'Move-in form', email: '' }, responses: [], credits: 47, cancelled: false, helpLang: 'en', asked: {},
  task: params.get('task') === '1', t0: null, tEnd: null, tFirst: null, help: 0, focus: null, modal: null
});
let S = fresh();
const SCREENS = ['home', 'overview', 'sent', 'templates', 'start', 'upload', 'reading', 'editor', 'guided', 'test', 'publish', 'done', 'signer', 'responses', 'integrations', 'plan'];

function jump(screen) {
  // For linked screens (design-system templates and direct links): bring the demo to that point.
  if (['editor', 'guided', 'test', 'publish', 'done', 'signer', 'responses'].includes(screen)) S.screen = S.v === 'a' ? 'editor' : 'guided';
  if (['test', 'publish', 'done', 'signer', 'responses'].includes(screen)) { S.sections.forEach((s) => (s.accepted = true)); S.feat = { valDate: 'added', valMeters: 'added', docgen: 'added' }; }
  if (screen === 'guided') { S.v = 'b'; S.step = 1; }
  if (screen === 'editor') S.v = 'a';
  if (['done', 'signer', 'responses'].includes(screen)) { S.tested = true; S.t0 = Date.now() - 214000; S.tEnd = Date.now(); S.forms = [liveForm(), ...SAMPLE_FORMS()]; }
  if (screen === 'home') { S.screen = 'overview'; return; }
  if (screen === 'responses') { S.send.stage = SEND_STEPS.length; firstResponse(); S.openForm = S.title; }
  S.screen = screen === 'signer' ? 'done' : screen;
  if (screen === 'signer') S.modal = 'signer';
}

/* ---------- Helpers ---------- */
const on = (id) => S.feat[id] === 'added';
const fieldsOn = () => S.sections.flatMap((s) => s.fields.filter((f) => f.on));
const counts = () => {
  const f = fieldsOn();
  return { q: f.filter((x) => x.type !== 'sign').length, rules: new Set(f.filter((x) => x.rule).map((x) => x.rule)).size, signs: f.filter((x) => x.type === 'sign').length,
    mitid: f.filter((x) => x.from).length, checks: f.filter((x) => x.chk && on(x.chk)).length, docs: on('docgen') ? 1 : 0 };
};
const mmss = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const liveForm = () => ({ name: S.title, status: 'Live', signed: 0, waiting: 0, last: 'Just now', isNew: true });
const startTimer = () => { if (!S.t0) S.t0 = Date.now(); };
const srcLabel = () => ({ need: 'your description', template: 'the Move-in template', pdf: PDF.name }[S.source]);
const why = (s) => (S.source === 'pdf' ? s.why : s.whyNeed);
const srcShort = () => ({ need: 'an idea', template: 'a template', pdf: 'a PDF' }[S.source]);
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
function go(screen) { S.screen = screen; S.focus = null; render(); window.scrollTo(0, 0); }
function toast(text) {
  // Lives outside the app, so a toast never redraws the page under it.
  let box = document.querySelector('.toasts');
  if (!box) { box = document.createElement('div'); box.className = 'toasts'; box.setAttribute('role', 'status'); document.body.appendChild(box); }
  box.innerHTML = `<div class="toast">${I('check', 16)}${esc(text)}</div>`;
  clearTimeout(toast.t);
  toast.t = setTimeout(() => { const t = box.firstElementChild; if (t) { t.classList.add('out'); setTimeout(() => t.remove(), 280); } }, 2600);
}
function firstResponse() {
  S.responses = [{ name: TENANT.name, status: 'Signed', doc: on('docgen') ? DOC : null, when: 'Today, just now', eboks: S.settings.eboks }];
  const f = S.forms.find((x) => x.isNew) || S.forms[0]; if (f && f.isNew) { f.signed += 1; f.last = 'Just now'; }
  S.activity.unshift(['ok', `${TENANT.name} signed`, S.title, 'Just now']);
  S.sent.unshift({ name: TENANT.name, email: TENANT.email, form: S.title, prop: 'Havnegade 14', status: 'Signed', when: 'Just now' });
  S.credits = 46;
}

/* ---------- Shell ---------- */
const NAV = { forms: ['overview', 'templates', 'start', 'upload', 'reading', 'editor', 'guided', 'test', 'publish', 'done'], integrations: ['integrations'], plan: ['plan'], sent: ['sent', 'responses'] };
function topbar() {
  const cur = (k) => (NAV[k].includes(S.screen) ? 'aria-current="page"' : '');
  return `<header class="topbar">
    <a class="brand" href="#" data-a="home" aria-label="Addo Forms, all forms"><span class="mark-tile"><img src="${MARK}" alt=""></span><span>Addo <small>Forms</small></span></a>
    <nav aria-label="Main"><a href="#" data-a="home" ${cur('forms')}>Forms</a><a href="#" data-a="sent" ${cur('sent')}>Sent</a><a href="#" data-a="integrations" ${cur('integrations')}>Integrations</a><a href="#" data-a="plan" ${cur('plan')}>Plan and credits</a></nav>
    <div class="tb-right">
      <button class="help-btn" data-a="help">${I('help', 16)}Help</button>
      <button class="icon-btn" aria-label="Notifications" data-a="noop">${I('bell')}</button>
      <span class="avatar" title="Mette Holm, ${ORG}">MH</span>
    </div>
  </header>`;
}

let PB_OPEN = true; try { PB_OPEN = localStorage.getItem('addo-pb') !== 'closed'; } catch (e) {}
function protobar() {
  if (EMBED) return '';
  if (!PB_OPEN) return `<aside class="protobar mini" aria-label="Prototype controls"><button class="pb-open" data-a="pb-toggle" aria-expanded="false" title="Show prototype controls"><span class="pb-dot"></span>Prototype · ${S.v.toUpperCase()}${I('chevronDown', 14)}</button></aside>`;
  return `<aside class="protobar" aria-label="Prototype controls">
    <span class="pb-label">Prototype</span>
    <div class="segmented" role="group" aria-label="Variant">
      <button aria-pressed="${S.v === 'a'}" data-a="variant" data-v="a" title="Generate, then edit">A · Generate</button>
      <button aria-pressed="${S.v === 'b'}" data-a="variant" data-v="b" title="Guided, step by step">B · Guided</button>
    </div>
    <button class="btn sm ghost" data-a="restart">${I('refresh', 15)}Restart</button>
    <a class="btn sm ghost" href="design-system/">Design system</a>
    <button class="icon-btn pb-min" data-a="pb-toggle" aria-expanded="true" aria-label="Hide prototype controls" title="Hide">${I('chevronDown', 16)}</button>
  </aside>`;
}

/* ---------- 1 · Start from the need ---------- */
/* One home, two variants:
   A  starting point first, then the few numbers that matter and templates
   B  a dashboard first, with a compact starting point on top */
function overview() { return S.v === 'b' ? homeB() : homeA(); }

const totals = () => ({ signed: S.forms.reduce((n, f) => n + f.signed, 0), waiting: S.forms.reduce((n, f) => n + f.waiting, 0) });
function needBox() {
  return `<div class="need">
    <label class="sr-only" for="need">Describe what you need</label>
    <textarea id="need" class="textarea" data-in="need" rows="3" placeholder="For example: new tenants fill in their details and meter readings, then sign with MitID">${esc(S.need)}</textarea>
    <div class="need-foot">
      <div class="chips" aria-label="Examples"><span class="t-caption muted">Examples</span>${NEED_EXAMPLES.map(([c], i) => `<button class="chip" data-a="example" data-i="${i}">${esc(c)}</button>`).join('')}</div>
      <button class="btn primary" data-a="build-need">${I('spark', 16)}Create the form</button>
    </div>
  </div>`;
}
function formsTable(compact) {
  return `<div class="card"><div class="card-head"><h3>Your forms</h3><span class="tag" style="margin-left:auto">${S.forms.length}</span></div>
    <table class="table"><thead><tr><th>Name</th><th>Status</th><th>Signed</th>${compact ? '' : '<th>Waiting</th>'}<th>Last answer</th><th></th></tr></thead><tbody>
    ${S.forms.map((f) => `<tr><td><b>${esc(f.name)}</b>${f.isNew ? ' <span class="tag info">New</span>' : ''}</td><td><span class="tag ${f.status === 'Live' ? 'ok' : ''} dot">${f.status}</span></td><td>${f.signed}</td>${compact ? '' : `<td>${f.waiting ? `<span class="tag warn">${f.waiting}</span>` : '<span class="muted">0</span>'}</td>`}<td class="muted">${f.last}</td>
      <td style="text-align:right;white-space:nowrap">${f.status === 'Live' ? `<button class="icon-btn" data-a="quick-send" data-f="${esc(f.name)}" aria-label="Send ${esc(f.name)}" title="Send">${I('send', 16)}</button>` : ''}<button class="btn sm secondary" data-a="${f.status === 'Draft' ? 'noop' : 'open-form'}" data-f="${esc(f.name)}">Open</button></td></tr>`).join('')}
    </tbody></table></div>`;
}

const ACT_TAG = { ok: ['ok', 'Signed'], warn: ['warn', 'Waiting'], info: ['info', 'In progress'] };
function activityCard() {
  return `<div class="card"><div class="card-head"><h3>Recent activity</h3><button class="link-btn" style="margin:0 0 0 auto" data-a="sent">See everything sent${I('arrowRight', 14)}</button></div><ul class="activity">
    ${S.activity.slice(0, 6).map(([tone, what, form, when]) => `<li><span class="a-dot ${tone}"></span><span class="set-text"><b>${esc(what)}</b><small>${esc(form)}</small></span><span class="tag ${ACT_TAG[tone][0]}">${ACT_TAG[tone][1]}</span><span class="t-caption muted a-when">${when}</span></li>`).join('')}
  </ul></div>`;
}
function homeA() {
  const t = totals();
  return `<main class="page"><div class="page-head"><div><p class="crumbs">${ORG}</p><h1 class="t-title">Forms</h1></div></div>
    <div class="card create-card"><div class="empty" style="padding:40px var(--space-6) 40px">
      <div class="empty-art sm"><img src="${MARK}" alt="" width="30" height="30"></div>
      <h2 class="t-display">What do you need people to fill in and sign?</h2>
      <p>Describe it in your own words, or bring the form you use today. Addo sets up the questions, rules and MitID signatures, and you check them.</p>
      ${needBox()}
      <div class="start-links"><span class="t-caption muted">or start from</span>
        <button class="btn sm secondary" data-a="start-pdf">${I('upload', 15)}Your PDF or Word file</button>
        <button class="btn sm secondary" data-a="templates">${I('template', 15)}A template</button>
        <button class="btn sm secondary" data-a="noop">${I('form', 15)}A blank form</button></div>
    </div></div>
    <div class="stat-row three">
      <div><b>${t.signed}</b><small>Signed this month</small></div>
      <div><b>${t.waiting}</b><small>Waiting for a signature</small></div>
      <div><b>${S.credits}</b><small>Credits left · renews 1 March</small></div>
    </div>
    ${activityCard()}
  </main>`;
}

function homeB() {
  const t = totals();
  const attn = [];
  if (t.waiting) attn.push(['users', `${plural(t.waiting, 'person has', 'people have')} not signed yet`, 'They got the link. One reminder usually does it.', 'See who', 'sent-attention']);
  attn.push(['clock', 'Lærke Nielsen stopped halfway, 4 days ago', 'Move-out form. Her answers are saved.', 'Send the link again', 'remind']);
  const draft = S.forms.find((f) => f.status === 'Draft');
  if (draft) attn.push(['edit', `${draft.name} is still a draft`, 'Nobody can fill it in until you publish it.', 'Continue', 'noop']);
  attn.push(['coin', `${S.credits} credits left`, 'Renews 1 March 2027. Unused credits move to next year.', 'See plan', 'plan']);
  const top = S.forms.find((f) => f.top) || S.forms[0];
  return `<main class="page">
    <div class="page-head"><div><p class="crumbs">${ORG}</p><h1 class="t-title">Welcome back, Mette</h1></div></div>
    <div class="create-b">
      <label class="t-label" for="need">Create a new form</label>
      <div class="cb-row"><span class="qn-ico">${I('spark', 18)}</span>
        <input id="need" class="qn-input" data-in="need" value="${esc(S.need)}" placeholder="Describe it, for example: new tenants fill in their details and sign with MitID">
        <button class="btn primary" data-a="build-need">Create</button></div>
      <div class="cb-foot"><div class="chips"><span class="t-caption muted">Suggestions</span>${NEED_EXAMPLES.map(([c], i) => `<button class="chip" data-a="example" data-i="${i}">${esc(c)}</button>`).join('')}</div>
        <span class="cb-alt"><button class="btn sm ghost" data-a="start-pdf">${I('upload', 15)}Upload a PDF</button><button class="btn sm ghost" data-a="templates">${I('template', 15)}Template</button></span></div>
    </div>
    <div class="stat-row">
      <div><b>${t.signed}</b><small>Signed this month</small></div>
      <div><b>${t.waiting}</b><small>Waiting for a signature</small></div>
      <div><b>5 min</b><small>Typical time to finish</small></div>
      <div><b>${S.credits}</b><small>Credits left</small></div>
    </div>
    <div class="home-grid">
      <div style="display:grid;gap:16px;align-content:start">
        ${formsTable(false)}
        ${activityCard()}
      </div>
      <div style="display:grid;gap:16px;align-content:start">
        <div class="card"><div class="card-head"><h3>Needs you</h3><span class="tag warn" style="margin-left:auto">${attn.length}</span></div><div class="attn">
          ${attn.map(([ic, a, b, btn, act]) => `<div class="attn-item"><span class="dest-ico">${I(ic, 16)}</span><span class="set-text"><b>${a}</b><small>${b}</small><button class="link-btn" data-a="${act}">${btn}${I('arrowRight', 14)}</button></span></div>`).join('')}
        </div></div>
        <div class="card"><div class="card-head"><h3>Shortcuts</h3></div><div class="shortcuts">
          <button class="shortcut" data-a="quick-send" data-f="${esc(top.name)}"><span class="dest-ico">${I('send', 16)}</span><b>Send ${esc(top.name.toLowerCase())}</b><small>Your most used form</small></button>
          <button class="shortcut" data-a="copy"><span class="dest-ico">${I('link', 16)}</span><b>Copy a link</b><small>To paste in an email</small></button>
          <button class="shortcut" data-a="export"><span class="dest-ico">${I('download', 16)}</span><b>Export this month</b><small>All signed answers, Excel</small></button>
          <button class="shortcut" data-a="templates"><span class="dest-ico">${I('template', 16)}</span><b>Templates</b><small>Yours and Addo’s</small></button>
        </div></div>
      </div>
    </div>
  </main>`;
}

/* Everything that was sent, in one list. No folders to file things in:
   tabs by status (what needs you first), and grouping by form or by property,
   taken from the answers, so the customer's "folders" make themselves. */
function folder(name, sub, act, key, k) {
  return `<button class="folder" data-a="${act}" data-f="${esc(key)}" style="--i:${k}" aria-label="Open ${esc(name)}">
    <span class="fd"><span class="fd-back"></span><span class="fd-sheet s1"></span><span class="fd-sheet s2"></span><span class="fd-sheet s3"></span>
      <span class="fd-front"><span class="fd-ico">${I(act === 'open-form' ? 'form' : 'inbox', 18)}</span></span></span>
    <b>${esc(name)}</b><small>${sub}</small></button>`;
}
function folders() {
  const v = S.sv, key = v.by === 'form' ? 'form' : 'prop';
  const names = v.by === 'form' ? [...new Set([...S.forms.filter((f) => f.status === 'Live').map((f) => f.name), ...S.sent.map((r) => r.form)])] : [...new Set(S.sent.map((r) => r.prop).filter((x) => x !== '–'))];
  return `<div class="folders">${names.map((n, k) => { const rows = S.sent.filter((r) => r[key] === n), sg = rows.filter((r) => r.status === 'Signed').length, wt = rows.length - sg;
    const fm = v.by === 'form' && S.forms.find((x) => x.name === n), s1 = fm ? fm.signed : sg, w1 = fm ? fm.waiting : wt;
    return folder(n, `${s1} signed${w1 ? ` · ${w1} open` : ''}`, v.by === 'form' ? 'open-form' : 'open-prop', n, k); }).join('')}</div>`;
}
function sentPage() {
  const v = S.sv, q = v.q.trim().toLowerCase();
  const viewSwitch = `<div class="segmented" role="group" aria-label="View"><button aria-pressed="${v.view === 'folders' && v.by === 'form'}" data-a="sent-view" data-k="form">${I('form', 14)} Folders by form</button><button aria-pressed="${v.view === 'folders' && v.by === 'prop'}" data-a="sent-view" data-k="prop">${I('inbox', 14)} By property</button><button aria-pressed="${v.view === 'list'}" data-a="sent-view" data-k="list">${I('list', 14)} List</button></div>`;
  if (v.view === 'folders') {
    const att = S.sent.filter((r) => ATTENTION.includes(r.status)).length;
    return `<main class="page"><div class="page-head"><div><p class="crumbs">${ORG}</p><h1 class="t-title">Sent</h1></div><div class="actions"><button class="btn secondary sm" data-a="export">${I('download', 15)}Download Excel</button></div></div>
      <div class="sent-bar">${viewSwitch}${att ? `<button class="link-btn" data-a="sent-attention" style="margin:0">${att} need your attention${I('arrowRight', 14)}</button>` : ''}</div>
      ${folders()}
      <p class="t-caption muted" style="margin-top:24px">Folders make themselves: one per form, or one per property taken from the answers. Nothing to file by hand.</p>
    </main>`;
  }
  const inTab = (r) => v.tab === 'all' || (v.tab === 'attention' ? ATTENTION.includes(r.status) : v.tab === 'waiting' ? r.status === 'Waiting' : r.status === 'Signed');
  const rows = S.sent.filter((r) => inTab(r) && (v.form === 'all' || r.form === v.form) && (!q || `${r.name} ${r.email} ${r.form} ${r.prop}`.toLowerCase().includes(q)));
  const count = (t) => S.sent.filter((r) => t === 'all' || (t === 'attention' ? ATTENTION.includes(r.status) : t === 'waiting' ? r.status === 'Waiting' : r.status === 'Signed')).length;
  const tab = (id, label) => `<button role="tab" aria-selected="${v.tab === id}" data-a="sent-tab" data-k="${id}">${label}<span class="tab-n">${count(id)}</span></button>`;
  const forms = [...new Set(S.sent.map((r) => r.form))];
  const act = (r) => r.status === 'Signed' ? `<button class="icon-btn" data-a="download" aria-label="Download the signed PDF" title="Download">${I('download', 16)}</button>`
    : r.status === 'Expired' ? `<button class="btn sm secondary" data-a="remind">${I('send', 14)}Send again</button>`
    : `<button class="btn sm secondary" data-a="remind">${I('bell', 14)}Remind</button>`;
  const row = (r) => `<tr><td><b>${esc(r.name)}</b><br><span class="t-caption muted">${esc(r.email)}</span></td>${v.group === 'form' ? '' : `<td>${esc(r.form)}</td>`}${v.group === 'prop' ? '' : `<td class="muted">${esc(r.prop)}</td>`}
    <td><span class="tag ${STATUS[r.status][0]} dot">${STATUS[r.status][1]}</span></td><td class="muted" style="white-space:nowrap">${r.when}</td><td style="text-align:right;white-space:nowrap">${act(r)}</td></tr>`;
  const cols = 6 - (v.group === 'none' ? 0 : 1);
  let body;
  if (!rows.length) body = `<tr><td colspan="${cols}" class="muted" style="text-align:center;padding:40px">Nothing here. ${v.tab === 'attention' ? 'Everything is on track.' : 'Try another filter.'}</td></tr>`;
  else if (v.group === 'none') body = rows.map(row).join('');
  else {
    const key = v.group === 'form' ? 'form' : 'prop';
    const groups = [...new Set(rows.map((r) => r[key]))];
    body = groups.map((g) => { const gr = rows.filter((r) => r[key] === g), signed = gr.filter((r) => r.status === 'Signed').length;
      return `<tr class="grp"><td colspan="${cols}"><span class="dest-ico">${I(key === 'form' ? 'form' : 'inbox', 15)}</span><b>${esc(g)}</b><span class="t-caption muted">${gr.length} sent · ${signed} signed</span></td></tr>${gr.map(row).join('')}`; }).join('');
  }
  return `<main class="page"><div class="page-head"><div><p class="crumbs">${ORG}</p><h1 class="t-title">Sent</h1></div>
      <div class="actions"><button class="btn secondary sm" data-a="export">${I('download', 15)}Export</button></div></div>
    <div class="sent-bar">
      ${viewSwitch}
      <div class="tabs" role="tablist" aria-label="Status">${tab('all', 'All')}${tab('attention', 'Needs attention')}${tab('waiting', 'Waiting')}${tab('signed', 'Signed')}</div>
      <div class="sent-tools">
        <label class="search"><span class="sr-only">Search</span>${I('search', 16)}<input data-in="sentq" value="${esc(v.q)}" placeholder="Search a name, email or address"></label>
        <label class="sr-only" for="sent-form">Form</label><select id="sent-form" class="select sm" data-sel="form"><option value="all">All forms</option>${forms.map((f) => `<option ${v.form === f ? 'selected' : ''}>${esc(f)}</option>`).join('')}</select>

      </div>
    </div>
    <div class="card" style="overflow:auto"><table class="table sent-table"><thead><tr><th>Sent to</th>${v.group === 'form' ? '' : '<th>Form</th>'}${v.group === 'prop' ? '' : '<th>Property</th>'}<th>Status</th><th>Last activity</th><th></th></tr></thead><tbody>${body}</tbody></table></div>
    <p class="t-caption muted" style="margin-top:12px">Properties come from the answers, so grouping needs no setup. Shared folders for teams are planned for larger organisations.</p>
  </main>`;
}

function templatesPage() {
  return `<main class="page"><div class="page-head"><div><p class="crumbs"><a href="#" data-a="home">Forms</a> / Templates</p><h1 class="t-title">Start from a template</h1></div></div>
    <p class="muted" style="max-width:60ch;margin:-8px 0 24px">Each template comes with the questions, rules and MitID signatures set up. Addo adapts it to ${ORG}, and you check it before anything goes live.</p>
    <div class="tpls">${TEMPLATES.map(([ic, name, text, act]) => `<button class="tpl" data-a="${act ? 'from-template' : 'noop'}"><span class="dest-ico">${I(ic, 16)}</span><b>${name}</b><small>${text}</small>${act ? '<span class="tag ai" style="margin-top:6px">Used by most property managers</span>' : ''}</button>`).join('')}</div>
  </main>`;
}

function upload() {
  return `<main class="page" style="max-width:720px"><div class="page-head"><div><p class="crumbs"><a href="#" data-a="home">Forms</a> / New form</p><h1 class="t-title">Upload the form you use today</h1></div></div>
    <div class="upload" data-a="pick" role="button" tabindex="0" aria-label="Choose a file to upload">
      <span class="u-ico">${I('upload', 22)}</span>
      <b>Drop a PDF or Word file here, or choose a file</b>
      <p>Scanned forms work too. Your file stays in the EU and is only used to build this form.</p>
      <span class="btn secondary sm" style="margin-top:8px">Choose file</span>
    </div>
    <p class="t-caption muted" style="margin-top:16px;text-align:center">No file at hand? <a href="#" data-a="pick">Use our sample move-in form</a></p>
  </main>`;
}

const READ_STEPS = { pdf: ['Reading 3 pages', 'Finding questions and answer types', 'Turning “fill in only if…” into rules', 'Setting up MitID signing and e-Boks delivery'],
  template: ['Opening the Move-in template', 'Adding your properties to the address list', 'Adding rules for co-tenants and pets', 'Setting up MitID signing and e-Boks delivery'],
  need: ['Understanding what you need', 'Choosing questions and answer types', 'Adding rules for co-tenants and pets', 'Setting up MitID signing and e-Boks delivery'] };
function reading() {
  const steps = READ_STEPS[S.source], n = S.readN || 0;
  const head = S.source === 'template'
    ? `<div class="file-row" style="width:100%"><span class="f-ico q-ico">${I('template', 18)}</span><span class="f-meta"><b>Move-in template</b><small>Addo template, set up for ${ORG}</small></span></div>`
    : S.source === 'need'
    ? `<div class="file-row quote" style="width:100%"><span class="f-ico q-ico">${I('chat', 18)}</span><span class="f-meta"><b>“${esc(S.need)}”</b><small>Your description</small></span></div>`
    : `<div class="file-row" style="width:100%"><span class="f-ico">PDF</span><span class="f-meta"><b>${PDF.name}</b><small>${PDF.pages} pages · ${PDF.size}</small></span><span class="tag ai">${I('spark', 13)}Reading</span></div>`;
  return `<main class="page"><div class="reading">${head}
    <img class="r-mark" src="${MARK}" alt="">
    <h2 class="t-heading">${S.source === 'pdf' ? 'Turning your PDF into a form' : 'Drafting your form'}</h2>
    <div class="progress brand" style="width:100%"><i style="--p:${Math.min(100, (n / steps.length) * 100)}%"></i></div>
    <ul>${steps.map((t, i) => `<li class="${i < n ? 'done' : ''} ${i === n - 1 ? 'just' : ''}">${i < n ? I('check', 16) : I('clock', 16)}${t}</li>`).join('')}</ul>
    <p class="t-caption muted">Nothing is sent to anyone until you publish.</p>
  </div></main>`;
}

/* ---------- 2 · Build, with features where they help ---------- */
function control(f) {
  const dis = 'disabled tabindex="-1"';
  switch (f.type) {
    case 'select': return `<select class="select" ${dis}><option>Choose an address</option></select>`;
    case 'yesno': return `<div style="display:flex;gap:24px"><label class="check"><input type="radio" ${dis}>Yes</label><label class="check"><input type="radio" ${dis}>No</label></div>`;
    case 'textarea': return `<textarea class="textarea" ${dis} placeholder="Kitchen: …"></textarea>`;
    case 'file': return `<div class="sign-box">${I('upload')}Add photos</div>`;
    case 'sign': return `<div class="sign-box"><span class="id-badge">MitID</span>Signs here when the form is sent</div>`;
    case 'date': return `<input class="input" ${dis} placeholder="dd/mm/yyyy">`;
    default: return `<input class="input" ${dis} placeholder="${f.from ? 'Filled in from MitID' : ''}">`;
  }
}
function question(f, cls = '') {
  const chk = f.chk && on(f.chk);
  return `<div class="q ${cls}">
    <span class="field-label">${esc(f.label)}</span>
    ${control(f)}
    ${f.hint ? `<span class="t-caption muted">${esc(f.hint)}</span>` : ''}
    ${(f.from || f.rule || f.photo || chk) ? `<span class="q-meta">${f.from ? `<span class="tag">${I('id', 12)}From ${f.from}</span>` : ''}${f.photo ? `<span class="tag">${I('upload', 12)}Photo</span>` : ''}${chk ? `<span class="tag">${I('shield', 12)}Check: ${CHECK_TEXT[f.chk]}</span>` : ''}${f.rule ? `<span class="rule">${I('branch', 13)}${esc(f.rule)}</span>` : ''}</span>` : ''}
  </div>`;
}
function featureBoxes(sec) {
  return FEATURES.filter((x) => x.sec === sec && S.feat[x.id] !== 'no' && S.feat[x.id] !== 'added').map((x) => `
    <div class="feat ${x.planned ? 'planned' : ''}">
      <span class="feat-ico">${I(x.icon, 16)}</span>
      <span class="feat-text"><span class="feat-kind">${x.planned ? 'Planned' : 'Suggested'} · ${x.kind}</span><b>${esc(x.title)}</b><small>${esc(x.body)}</small></span>
      <span class="feat-act">${x.planned
        ? (S.feat[x.id] === 'asked' ? `<span class="t-caption muted">We will tell you when it is ready</span>` : `<button class="btn sm secondary" data-a="feat-ask" data-f="${x.id}">Tell me when ready</button>`)
        : `<button class="btn sm secondary" data-a="feat-add" data-f="${x.id}">${I('plus', 14)}Add</button><button class="btn sm ghost" data-a="feat-no" data-f="${x.id}">Not now</button>`}</span>
    </div>`).join('');
}
function docOut() {
  return on('docgen') ? `<div class="doc-out"><span class="f-ico">PDF</span><span class="f-meta"><b>Creates the signed move-in report</b><small>From the answers, with every signature · sent to e-Boks and to you</small></span><span class="tag">${I('file', 12)}Document</span></div>` : '';
}
function sectionCard(s, i, opts = {}) {
  const ai = !s.accepted;
  return `<section class="f-section" id="sec-${s.id}">
    <header><span class="num">${i + 1}</span><h3>${esc(s.title)}</h3>${S.screen === 'editor' ? `<button class="btn sm ghost sec-edit" data-a="edit" data-s="${s.id}">${I('edit', 14)}Change</button>` : ''}${ai ? `<span class="tag ai">${I('spark', 12)}AI draft</span>` : `<span class="tag ok">${I('check', 12)}Checked</span>`}</header>
    ${s.fields.filter((f) => f.on).map((f) => question(f, (ai ? 'ai ' : '') + (S.focus === s.id ? 'focus' : ''))).join('')}
    ${s.id === 'sign' ? docOut() : ''}
    ${opts.noFeatures ? '' : featureBoxes(s.id)}
  </section>`;
}
function builtLine(c) {
  return `${c.q} questions, ${plural(c.rules, 'rule', 'rules')}${c.checks ? `, ${plural(c.checks, 'check', 'checks')}` : ''} and ${plural(c.signs, 'signature', 'signatures')}${c.docs ? ', plus a signed PDF' : ''}`;
}

function editor() {
  const done = S.sections.filter((s) => s.accepted).length, all = S.sections.length, c = counts();
  return `<div class="editor">
    <main class="editor-main">
      <div class="page-head" style="max-width:680px;margin:0 auto 24px"><div><p class="crumbs"><a href="#" data-a="home">Forms</a> / ${esc(S.title)}</p><h1 class="t-title">${esc(S.title)}</h1></div><div class="actions"><button class="btn secondary sm" data-a="test">${I('phone', 15)}Try it as a tenant</button></div></div>
      <div class="canvas">
        <div class="notice ai">${I('spark')}<span><b>Built from ${esc(srcLabel())}.</b> ${builtLine(c)}. Check each section on the right; nothing is live until you publish.</span></div>
        ${S.sections.map((s, i) => sectionCard(s, i)).join('')}
      </div>
    </main>
    <aside class="editor-side" aria-label="Review">
      <div class="side-head"><div style="display:flex;align-items:center"><h2 class="t-heading">Check what we built</h2><span class="tag ${done === all ? 'ok' : 'ai'}" style="margin-left:auto">${done} of ${all}</span></div>
        <div class="progress"><i style="--p:${(done / all) * 100}%"></i></div></div>
      <div class="side-body">
        ${S.sections.map((s) => { const sugg = FEATURES.filter((x) => x.sec === s.id && !x.planned && !S.feat[x.id]).length; return `<div class="sugg ${s.accepted ? 'accepted' : ''}" data-a="focus" data-s="${s.id}">
          <div class="s-top"><b>${esc(s.title)}</b>${s.accepted ? `<span class="tag ok">${I('check', 12)}Checked</span>` : `<span class="tag ai">To check</span>`}</div>
          <p>${s.fields.filter((f) => f.on).length} ${s.id === 'sign' ? 'signatures' : 'questions'}${s.fields.some((f) => f.rule) ? ' · with rules' : ''}${s.fields.some((f) => f.from) ? ' · MitID fills some in' : ''}${sugg ? ` · ${plural(sugg, 'suggestion', 'suggestions')}` : ''}</p>
          <span class="why">${I('file', 12)}${esc(why(s))}</span>
          <div class="s-act">${s.accepted ? '' : `<button class="btn sm secondary" data-a="accept" data-s="${s.id}">${I('check', 14)}Looks right</button>`}<button class="btn sm ${s.accepted ? 'ghost' : 'secondary'}" data-a="edit" data-s="${s.id}">${I('edit', 14)}Change</button></div>
        </div>`; }).join('')}
      </div>
      <div class="side-foot">
        ${done < all ? `<button class="btn ghost sm" data-a="accept-all">Mark all as checked</button>` : ''}
        <button class="btn ${done === all ? 'primary' : 'secondary'} block" data-a="to-test" ${done === all ? '' : 'aria-disabled="true"'}>Try it as a tenant${I('arrowRight', 16)}</button>
        ${done < all ? `<span class="t-caption muted" style="text-align:center">Check every section to continue</span>` : `<button class="btn ghost sm" data-a="to-publish">Skip the test and publish</button>`}
      </div>
    </aside>
  </div>`;
}

function guided() {
  const steps = ['Purpose', ...S.sections.map((s) => s.title), 'Review'];
  const n = S.step, last = steps.length - 1;
  const stepper = `<ol class="stepper" aria-label="Progress">${steps.map((t, i) => `<li class="${i < n ? 'done' : i === n ? 'current' : ''}" ${i === n ? 'aria-current="step"' : ''}><span>${esc(t)}</span></li>`).join('')}</ol>`;
  let body;
  if (n === 0) {
    body = `<div class="g-q"><span class="tag ai" style="justify-self:start">${I('spark', 12)}From ${esc(srcLabel())}</span><h1 class="t-title">This looks like a move-in form. Is that right?</h1>
      <p class="muted">We found ${S.sections.length} sections, ${counts().q} questions and ${counts().signs} signatures. We will go through them one at a time.</p></div>
      <div class="card card-pad" style="display:grid;gap:16px">
        <div class="field"><label for="g-title">Name of the form</label><input id="g-title" class="input" data-in="title" value="${esc(S.title)}"></div>
        <div class="field"><label for="g-purpose">What is it for?</label><textarea id="g-purpose" class="textarea" data-in="purpose">${esc(S.purpose)}</textarea><span class="hint">Tenants see this at the top of the form.</span></div>
      </div>`;
  } else if (n < last) {
    const s = S.sections[n - 1];
    body = `<div class="g-q"><p class="t-label muted">Section ${n} of ${S.sections.length}</p><h1 class="t-title">${esc(s.title)}</h1>
      <p class="notice ai">${I('spark')}<span>${esc(why(s))}</span></p></div>
      <div class="proposal">
        ${s.fields.map((f, j) => `<div class="prop-row ${f.on ? '' : 'off'}">
          <label class="check" title="${f.on ? 'Remove' : 'Keep'} this ${f.type === 'sign' ? 'signature' : 'question'}"><input type="checkbox" ${f.on ? 'checked' : ''} data-a="toggle-field" data-s="${s.id}" data-f="${j}"><span class="sr-only">Keep</span></label>
          <span style="display:grid;gap:2px;flex:1"><b>${esc(f.label)}</b>${f.rule ? `<span class="rule t-caption" style="color:var(--accent-text);display:flex;gap:4px;align-items:center">${I('branch', 13)}${esc(f.rule)}</span>` : ''}${f.from ? `<span class="t-caption muted">Filled in from MitID</span>` : ''}${f.chk && on(f.chk) ? `<span class="t-caption muted" style="display:flex;gap:4px;align-items:center">${I('shield', 13)}Check: ${CHECK_TEXT[f.chk]}</span>` : ''}</span>
          <span class="p-type">${TYPE[f.type]}</span><button class="icon-btn" data-a="del-field" data-s="${s.id}" data-f="${j}" aria-label="Delete “${esc(f.label)}”" title="Delete">${I('trash', 16)}</button></div>`).join('')}
        ${s.id === 'sign' ? docOut() : ''}
        ${featureBoxes(s.id)}
      </div>
      <div style="display:flex;gap:8px"><button class="btn ghost sm" data-a="add-field" data-s="${s.id}" data-open="1">${I('plus', 15)}Add a question</button><button class="btn ghost sm" data-a="edit" data-s="${s.id}">${I('edit', 15)}Change questions</button></div>`;
  } else {
    body = `<div class="g-q"><h1 class="t-title">Here is your form</h1><p class="muted">${builtLine(counts())}. Try it as a tenant before anyone else sees it.</p></div>
      <div class="canvas" style="max-width:none">${S.sections.map((s, i) => sectionCard({ ...s, accepted: true }, i, { noFeatures: true })).join('')}</div>`;
  }
  return `<main class="guided">${stepper}${body}
    <div class="guided-bar glass">
      <button class="btn secondary" data-a="g-back">${I('arrowLeft', 16)}${n === 0 ? 'Cancel' : 'Back'}</button>
      ${n < last ? `<button class="btn primary" data-a="g-next">${n === 0 ? 'Yes, continue' : 'Looks right, next'}${I('arrowRight', 16)}</button>` : `<button class="btn primary" data-a="to-test">Try it as a tenant${I('arrowRight', 16)}</button>`}
    </div></main>`;
}
const TYPE = { text: 'Short text', email: 'Email', tel: 'Phone', select: 'List', date: 'Date', number: 'Number', yesno: 'Yes or no', textarea: 'Long text', file: 'Photos', sign: 'MitID signature' };

/* ---------- 3 · Try it as a tenant ---------- */
const T_STEPS = ['Start', 'About you', 'Who moves in', 'Meter readings', 'Sign', 'Done'];
function testPhone() {
  const t = S.test, n = t.step;
  const top = `<div class="phone-top"><img src="${MARK}" alt="" width="20" height="20"><b style="font-size:13px">${ORG}</b><span class="tag warn" style="margin-left:auto;height:20px;font-size:11px">Test</span></div>`;
  const bar = n > 0 && n < 5 ? `<div class="progress"><i style="--p:${(n / 5) * 100}%"></i></div><span class="t-caption muted">Step ${n} of 4 · ${T_STEPS[n]}</span>` : '';
  let body = '', foot = '';
  const next = (label = 'Next') => `<button class="btn primary block" data-a="t-next">${label}</button>`;
  const back = `<button class="btn ghost sm" data-a="t-back" style="justify-self:start">${I('arrowLeft', 14)}Back</button>`;
  if (n === 0) {
    body = `<div style="display:grid;gap:6px"><b style="font-size:17px;letter-spacing:-.01em">${esc(S.title)}</b><span class="muted" style="font-size:12.5px">${esc(S.purpose)}</span></div>
      <div class="t-facts"><span>${I('clock', 14)}About 4 minutes</span><span>${I('shield', 14)}One MitID login for everything</span><span>${I('refresh', 14)}Stop any time, continue from the link</span></div>
      <span class="t-caption muted">Test run: you log in as a sample tenant, ${TENANT.name}.</span>`;
    foot = `<button class="btn dark block" data-a="t-next"><span class="id-badge" style="background:var(--surface);color:var(--ink);height:20px">MitID</span>Log in with MitID</button>`;
  } else if (n === 1) {
    body = `${bar}<div class="notice ok" style="font-size:12px;padding:8px 10px">${I('shield', 15)}<span>Logged in as ${TENANT.name}. You will not be asked again.</span></div>
      <div class="field"><label>Full name</label><input class="input" value="${TENANT.name}" readonly><span class="hint">From MitID</span></div>
      <div class="field"><label>Current address</label><input class="input" value="${TENANT.address}" readonly><span class="hint">From MitID</span></div>
      <div class="field"><label for="t-email">Email</label><input id="t-email" class="input" value="${TENANT.email}"></div>`;
    foot = next();
  } else if (n === 2) {
    body = `${bar}<div class="field"><span class="field-label" style="font-size:13px">Is anyone else moving in with you?</span><div style="display:flex;gap:20px">
        <label class="check" style="font-size:13px"><input type="radio" name="t-co" ${t.co ? 'checked' : ''} data-a="t-co" data-v="1">Yes</label>
        <label class="check" style="font-size:13px"><input type="radio" name="t-co" ${t.co ? '' : 'checked'} data-a="t-co" data-v="0">No</label></div></div>
      ${t.co ? `<div class="field q enter" style="margin:0"><label for="t-co-n">Co-tenant’s full name</label><input id="t-co-n" class="input" value="Sofie Lund"></div>
        <div class="field q enter" style="margin:0"><label for="t-co-e">Co-tenant’s email</label><input id="t-co-e" class="input" value="sofie.lund@example.dk"><span class="hint">Sofie gets her own link to sign with MitID.</span></div>` : ''}
      ${back}`;
    foot = next();
  } else if (n === 3) {
    const err = t.meterErr;
    body = `${bar}<div class="field ${err ? 'invalid' : ''}"><label for="t-meter">Electricity (kWh)</label><input id="t-meter" class="input" data-t="meter" value="${esc(t.meter)}" ${err ? 'aria-invalid="true" aria-describedby="t-meter-e"' : ''}>
        ${err ? `<span class="error" id="t-meter-e">${I('alert', 13)}Write the reading as a number, for example 4521.</span>` : `<span class="hint">The number on the meter, without letters.</span>`}</div>
      <div class="sign-box" style="padding:10px 12px;font-size:12.5px">${I('upload', 16)}Add a photo of the meter</div>
      ${back}`;
    foot = next();
  } else if (n === 4) {
    body = `${bar}<b style="font-size:14px">Check and sign</b>
      <div class="t-sum"><span>Tenant</span><b>${TENANT.name}</b><span>Moves in</span><b>1 March 2027</b><span>Co-tenant</span><b>${t.co ? 'Sofie Lund' : 'None'}</b><span>Electricity</span><b>${esc(t.meter)} kWh</b></div>
      <span class="t-caption muted">By signing you confirm the readings and the condition of the home.</span>${back}`;
    foot = `<button class="btn dark block" data-a="t-next"><span class="id-badge" style="background:var(--surface);color:var(--ink);height:20px">MitID</span>Sign with MitID</button>`;
  } else {
    body = `<div style="display:grid;gap:10px;justify-items:center;text-align:center;padding-top:20px"><span class="t-done">${I('check', 26, 2.2)}</span><b style="font-size:17px">Signed. Thank you, ${TENANT.first}.</b>
      <span class="muted" style="font-size:12.5px">${S.settings.eboks ? 'A signed copy is on its way to your e-Boks.' : 'A signed copy is on its way to your email.'}${t.co ? ' Sofie has her own link to sign.' : ''}</span></div>
      ${on('docgen') ? `<div class="file-row" style="padding:8px 10px"><span class="f-ico" style="width:28px;height:34px;font-size:9px">PDF</span><span class="f-meta"><b style="font-size:12px">${DOC.replace(/_/g, ' ').replace('.pdf', '')}</b><small>Signed with MitID</small></span></div>` : ''}
      ${t.co ? `<span class="tag warn dot" style="justify-self:center">Waiting for co-tenant</span>` : ''}`;
    foot = `<button class="btn secondary block" data-a="t-restart">${I('refresh', 15)}Try again</button>`;
  }
  return `<div class="phone" aria-label="The form on a tenant’s phone"><div class="phone-screen">${top}<div class="phone-body">${body}</div><div class="phone-foot">${foot}</div></div></div>`;
}
function testScreen() {
  const t = S.test, n = t.step;
  const item = (ok, label, hint) => `<li class="${ok ? 'done' : ''}">${ok ? I('check', 16) : I('clock', 16)}<span><b>${label}</b>${!ok && hint ? `<small>${hint}</small>` : ''}</span></li>`;
  const list = [
    item(n >= 1, 'One MitID login, for the whole form', 'Start by logging in on the phone'),
    item(n >= 2, `${counts().mitid} answers filled in from MitID`),
    item(t.coTried, 'Rule: co-tenant questions appear', 'Answer “Yes” to someone moving in'),
    on('valMeters') ? item(t.meterCaught || t.valOk, 'Check: meter readings must be numbers', 'The sample reading has a letter in it. Try Next') : '',
    item(n >= 5, 'Signed with MitID'),
    on('docgen') ? item(n >= 5, 'Signed move-in report created as a PDF') : '',
    item(n >= 5, S.settings.eboks ? 'Copy sent to e-Boks' : 'Copy sent by email')
  ].join('');
  const fromPublish = S.testFrom === 'publish';
  return `<main class="page"><div class="page-head"><div><p class="crumbs"><a href="#" data-a="back-build">${esc(S.title)}</a> / Try it</p><h1 class="t-title">Try it as a tenant</h1></div></div>
    <div class="test-wrap">
      <div class="card"><div class="card-pad" style="display:grid;gap:16px">
        <div class="notice">${I('info')}<span><b>This is a test run.</b> Nothing is sent to anyone and no credits are used. Fill it in on the phone as a tenant would.</span></div>
        <h2 class="t-heading">What to check</h2>
        <ul class="checklist">${list}</ul>
        ${n >= 5 ? `<div class="notice ok">${I('check')}<span><b>Everything worked.</b> This is what tenants will get.</span></div>` : ''}
      </div>
      <div class="card-foot"><button class="btn secondary" data-a="${fromPublish ? 'to-publish' : 'back-build'}">${fromPublish ? 'Back to publish' : 'Back to editing'}</button><button class="btn ${n >= 5 ? 'primary' : 'secondary'}" data-a="to-publish">Continue to publish${I('arrowRight', 16)}</button></div></div>
      <div style="display:grid;gap:12px;justify-items:center">${testPhone()}<span class="t-caption muted">Tap through it like a tenant</span></div>
    </div></main>`;
}

/* ---------- Publish ---------- */
function signerScreen() {
  return `<div class="phone" aria-label="What the tenant sees on a phone"><div class="phone-screen">
    <div class="phone-top"><img src="${MARK}" alt="" width="20" height="20"><b style="font-size:13px">${ORG}</b><span class="t-caption muted" style="margin-left:auto">DA · EN</span></div>
    <div class="phone-body">
      <div style="display:grid;gap:4px"><b style="font-size:16px">${esc(S.title)}</b><span class="muted" style="font-size:12px">${esc(S.purpose)}</span></div>
      <div class="notice ok" style="font-size:12px;padding:8px 10px">${I('shield', 15)}<span>Logged in once with MitID. You will not be asked again to sign.</span></div>
      <div class="field"><label style="font-size:12px">Full name</label><input class="input" value="${TENANT.name}" disabled><span class="hint">From MitID</span></div>
      <div class="field"><label style="font-size:12px">Email</label><input class="input" placeholder="you@example.dk" disabled></div>
      <div class="field"><label style="font-size:12px">Is anyone else moving in with you?</label><div style="display:flex;gap:20px"><label class="check" style="font-size:13px"><input type="radio" disabled>Yes</label><label class="check" style="font-size:13px"><input type="radio" checked disabled>No</label></div></div>
      <div class="progress"><i style="--p:20%"></i></div><span class="t-caption muted">Step 1 of 4 · about 4 minutes</span>
    </div>
    <div class="phone-foot"><span class="btn primary block">Next</span></div>
  </div></div>`;
}

function publish() {
  const st = S.settings, c = counts();
  const sw = (k, label, sub) => `<div class="set-row"><span class="set-text"><b>${label}</b><small>${sub}</small></span><label class="switch"><input type="checkbox" ${st[k] ? 'checked' : ''} data-a="setting" data-k="${k}" aria-label="${label}"></label></div>`;
  return `<main class="page"><div class="page-head"><div><p class="crumbs"><a href="#" data-a="back-build">${esc(S.title)}</a> / Publish</p><h1 class="t-title">Ready to publish</h1></div></div>
    <div style="display:flex;gap:32px;align-items:flex-start;flex-wrap:wrap">
      <div class="card" style="flex:1;min-width:340px"><div class="card-pad settings">
        ${S.tested ? `<div class="notice ok">${I('check')}<span><b>Tested as a tenant.</b> Login, rules${c.checks ? ', checks' : ''} and signing worked.</span></div>`
          : `<div class="notice">${I('phone')}<span><b>Try it before tenants do.</b> Fill it in and sign as a sample tenant. Free, and nothing is sent.</span><button class="btn sm secondary notice-act" data-a="test">Try it</button></div>`}
        <h2 class="t-heading">How tenants fill it in and sign</h2>
        <div>
          ${sw('oneLogin', 'One MitID login for the whole form', 'The tenant logs in once to fill in and sign. No new login per document.')}
          ${sw('eboks', 'Send the signed copy to e-Boks', 'Each signer gets the signed form in their e-Boks, plus you in your inbox.')}
          ${sw('email', 'Also send it by email', 'For signers without e-Boks.')}
          ${sw('reminders', 'Remind after 3 days', 'One friendly reminder if the form is not finished.')}
          <div class="set-row"><span class="set-text"><b>Languages</b><small>Tenants choose. Help and messages follow the same language.</small></span>
            <div style="display:flex;gap:16px"><label class="check"><input type="checkbox" checked disabled>Danish</label><label class="check"><input type="checkbox" ${st.lang.en ? 'checked' : ''} data-a="lang">English</label></div></div>
        </div>
        <div class="price">
          <div style="display:flex;gap:8px;align-items:center"><span class="p-ico">${I('coin', 16)}</span><b>What it costs</b><a href="#" data-a="plan" class="t-caption" style="margin-left:auto">Plan and credits</a></div>
          <div class="p-line"><span>Each completed and signed form</span><b>1 credit</b></div>
          <div class="p-line"><span>Credits left on your plan</span><b>${S.credits}</b></div>
          <div class="p-line"><span>Unused credits</span><b>Move to next year</b></div>
          <span class="t-caption muted">You only pay when a tenant finishes and signs. Drafts, tests, previews and reminders are free.</span>
        </div>
      </div>
      <div class="card-foot"><button class="btn secondary" data-a="back-build">Back</button><button class="btn primary" data-a="publish">${I('play', 15)}Publish form</button></div></div>
      <div style="display:grid;gap:12px;justify-items:center">${signerScreen()}<span class="t-caption muted">What tenants see on a phone</span></div>
    </div>
    <p class="t-caption muted" style="margin-top:16px">${builtLine(c)} · ${c.mitid} answers filled in from MitID</p>
  </main>`;
}

/* ---------- 4 · Live, sent, first signed answer ---------- */
const SEND_STEPS = ['Link sent', 'Opened on a phone', 'Logged in once with MitID', 'Filled in and signed', 'Signed copy in e-Boks and your inbox'];
function done() {
  const c = counts(), st = S.send.stage, finished = st >= SEND_STEPS.length;
  const t = S.tEnd && S.t0 ? mmss(S.tEnd - S.t0) : '–';
  const sendBox = st < 0
    ? `<div class="send"><h2 class="t-heading">Send it to your first tenant</h2>
        <div class="link-box"><label class="sr-only" for="send-to">Tenant’s email</label><input id="send-to" class="input" data-in="send" value="${esc(S.send.email)}" style="font-family:var(--font)"><button class="btn primary" data-a="send">${I('send', 16)}Send</button></div>
        <span class="t-caption muted">They get a short email in Danish or English with the link. <a href="#" data-a="email-preview">Preview the email</a></span></div>`
    : `<div class="send"><h2 class="t-heading">${finished ? `${TENANT.first} has signed` : `Sent to ${esc(S.send.email)}`}</h2>
        <ol class="timeline">${SEND_STEPS.map((x, i) => `<li class="${i < st ? 'done' : i === st ? 'now' : ''} ${i === st - 1 ? 'just' : ''}">${i < st ? I('check', 14, 2.2) : '<i></i>'}<span>${x}</span></li>`).join('')}</ol>
        ${finished ? `<button class="btn primary" data-a="open-form" data-f="${esc(S.title)}" style="justify-self:start">See the signed form${I('arrowRight', 16)}</button>` : `<span class="t-caption muted">Simulated: in real life this takes the tenant a few minutes.</span>`}</div>`;
  return `<main class="page"><div class="live">
    <span class="d-mark">${I('check', 34, 2.2)}</span>
    <h1 class="t-display">Your form is live</h1>
    <p class="muted">Share the link in your move-in email, or send it to a tenant from here. You are notified when someone signs.</p>
    <div class="link-box"><input class="input" readonly value="${LINK}" aria-label="Link to the form"><button class="btn secondary" data-a="copy">${I('copy', 16)}Copy</button></div>
    ${sendBox}
    <div class="result"><div><b>${t}</b><small>From ${srcShort()} to live form</small></div><div><b>${c.q}</b><small>Questions, ${c.rules} with rules</small></div><div><b>${S.help}</b><small>Times you needed help</small></div></div>
    <div style="display:flex;gap:8px"><button class="btn secondary" data-a="signer">${I('phone', 16)}See it as a tenant</button><button class="btn ghost" data-a="home">Back to forms</button></div>
  </div></main>`;
}

/* The page of one form. Always reachable: from the home, from Sent and from its folder.
   Download Excel sits at the top, so it is easy to find the next day. */
function responses() {
  const name = S.openForm || S.title, f = S.forms.find((x) => x.name === name) || { name, status: 'Live', signed: 0, waiting: 0 };
  const rows = S.sent.filter((r) => r.form === name);
  const signed = f.signed ?? rows.filter((r) => r.status === 'Signed').length, waiting = f.waiting ?? rows.filter((r) => r.status !== 'Signed').length;
  const first = f.isNew && signed === 1;
  const act = (r) => r.status === 'Signed'
    ? `<button class="icon-btn" data-a="download" aria-label="Download the signed PDF" title="Download PDF">${I('download', 16)}</button><button class="icon-btn" data-a="resend" aria-label="Resend the signed copy" title="Resend copy">${I('send', 16)}</button>`
    : `<button class="btn sm secondary" data-a="remind">${I(r.status === 'Expired' ? 'send' : 'bell', 14)}${r.status === 'Expired' ? 'Send again' : 'Remind'}</button>`;
  return `<main class="page"><div class="page-head"><div><p class="crumbs"><a href="#" data-a="home">Forms</a> / ${esc(name)}</p><h1 class="t-title" style="display:flex;gap:12px;align-items:center">${esc(name)}<span class="tag ${f.status === 'Live' ? 'ok' : ''} dot">${f.status}</span></h1></div>
      <div class="actions"><button class="btn secondary sm" data-a="copy">${I('link', 15)}Copy link</button>${f.isNew ? `<button class="btn secondary sm" data-a="back-build">${I('edit', 15)}Edit</button>` : ''}<button class="btn secondary sm" data-a="export">${I('download', 15)}Download Excel</button><button class="btn primary sm" data-a="quick-send" data-f="${esc(name)}">${I('send', 15)}Send</button></div></div>
    ${first ? `<div class="notice ok" style="margin-bottom:24px">${I('check')}<span><b>Your first signed form.</b> From ${srcShort()} to a signed move-in report${S.tEnd && S.t0 ? ` in ${mmss(S.tEnd - S.t0)} of your time` : ''}, without calling anyone.</span></div>` : ''}
    <div class="stat-row three" style="margin-top:0"><div><b>${signed + waiting}</b><small>Sent this month</small></div><div><b>${signed}</b><small>Signed</small></div><div><b>${waiting}</b><small>Not finished yet</small></div></div>
    <div class="resp-grid">
      <div class="card" style="overflow:auto"><div class="card-head"><h3>Latest</h3><span class="t-caption muted" style="margin-left:auto">All of them are in the Excel file</span></div>
        ${rows.length ? `<table class="table sent-table"><thead><tr><th>Sent to</th><th>Property</th><th>Status</th><th>Last activity</th><th></th></tr></thead><tbody>
        ${rows.map((r) => `<tr><td><b>${esc(r.name)}</b><br><span class="t-caption muted">${esc(r.email)}</span></td><td class="muted" style="white-space:nowrap">${esc(r.prop)}</td><td><span class="tag ${STATUS[r.status][0]} dot">${STATUS[r.status][1]}</span></td><td class="muted" style="white-space:nowrap">${r.when}</td><td style="text-align:right;white-space:nowrap">${act(r)}</td></tr>`).join('')}
        </tbody></table>` : `<div class="card-pad muted">Not sent to anyone yet. Use Send, or copy the link into your own email.</div>`}
        <div class="card-foot" style="justify-content:space-between"><span class="t-caption muted">1 credit per signed form · ${S.credits} left · unused credits move to next year</span><button class="btn sm secondary" data-a="export">${I('download', 14)}Download Excel</button></div>
      </div>
      <div class="card"><div class="card-head"><h3>Where answers go</h3></div><div class="card-pad" style="display:grid;gap:4px;padding-top:12px">
        ${[['inbox', 'Your inbox', 'A copy of every signed form', 'On'], ['mail', 'e-Boks for each signer', 'Signed copy, delivered by e-Boks', 'On'], ['download', 'Excel or CSV', 'Any time, from this page', 'On'],
           ['plug', 'Your property system', 'Send answers as they arrive', 'Planned'], ['code', 'Webhook or API', 'For your own systems', 'Planned']].map(([ic, a, b, st]) =>
          `<div class="dest"><span class="dest-ico">${I(ic, 16)}</span><span class="set-text"><b>${a}</b><small>${b}</small></span>${st === 'On' ? `<span class="tag ok">${st}</span>` : `<a href="#" class="tag" data-a="integrations">${st}</a>`}</div>`).join('')}
      </div></div>
    </div>
  </main>`;
}

/* ---------- Planned: integrations, API, payments ---------- */
const INTEGRATIONS = [
  { g: 'Included', items: [['mail', 'e-Boks and Digital Post', 'Signed copies to each signer.', 'On'], ['inbox', 'Email', 'Copies and notifications to you and signers.', 'On'], ['download', 'Excel and CSV export', 'All answers, any time, from any form.', 'On']] },
  { g: 'Planned', items: [['plug', 'Property management systems', 'Addresses in, answers and documents out, as they arrive.'], ['coin', 'Accounting', 'Send deposits and fees to e-conomic or Dinero.'],
     ['file', 'Microsoft 365 and SharePoint', 'Save signed documents in the right folder by themselves.'], ['card', 'Payments', 'Collect a deposit or fee by card or MobilePay, on the same page as the signature.'],
     ['users', 'For larger organisations', 'Single sign-on, roles, shared templates and your brand on every form.'], ['code', 'Webhooks and REST API', 'Start forms from your own systems and receive answers as JSON.', 'api']] }
];
function integrations() {
  return `<main class="page"><div class="page-head"><div><p class="crumbs">${ORG}</p><h1 class="t-title">Integrations</h1></div></div>
    <p class="muted" style="max-width:62ch;margin:-8px 0 24px">Send answers and signed documents where you already work. The planned ones are part of the concept and shown so you know they are coming; they are not built in this prototype.</p>
    ${INTEGRATIONS.map((grp) => `<h2 class="t-label muted integ-h">${grp.g}</h2><div class="integ">${grp.items.map(([ic, a, b, x]) => `<div class="integ-card ${grp.g === 'Planned' ? 'planned' : ''}">
      <div class="integ-top"><span class="dest-ico">${I(ic, 18)}</span>${grp.g === 'Planned' ? '<span class="tag">Planned</span>' : '<span class="tag ok">On</span>'}</div>
      <b>${a}</b><p>${b}</p>
      ${x === 'api' ? `<pre class="code-mini"><span class="k">POST</span> /v1/forms/move-in/send
{ <span class="a">"to"</span>: <span class="s">"jonas.madsen@example.dk"</span> }

<span class="c">// webhook when signed</span>
<span class="a">"event"</span>: <span class="s">"response.signed"</span></pre>` : ''}
      ${grp.g === 'Planned' ? (S.asked[a] ? `<span class="t-caption muted">We will tell you when it is ready</span>` : `<button class="btn sm secondary" data-a="ask" data-k="${esc(a)}" style="justify-self:start">Tell me when ready</button>`) : ''}
    </div>`).join('')}</div>`).join('')}
  </main>`;
}

/* ---------- Plan and credits: rules visible, cancelling without a chat ---------- */
function plan() {
  return `<main class="page" style="max-width:820px"><div class="page-head"><div><p class="crumbs">${ORG}</p><h1 class="t-title">Plan and credits</h1></div></div>
    ${S.cancelled ? `<div class="notice warn" style="margin-bottom:16px">${I('info')}<span><b>Your plan is cancelled.</b> Forms stay live until 1 March 2027. You will not get another invoice.</span><button class="btn sm secondary notice-act" data-a="undo-cancel">Undo</button></div>` : ''}
    <div class="card"><div class="card-pad" style="display:grid;gap:20px">
      <div style="display:flex;gap:12px;align-items:center"><span class="p-ico-lg">${I('coin', 20)}</span><span class="set-text"><b style="font-size:17px">Business · 60 credits a year</b><small>${S.cancelled ? 'Ends' : 'Renews'} 1 March 2027 · billed yearly</small></span></div>
      <div class="plan-stats"><div><b>${S.credits}</b><small>Credits left</small></div><div><b>${60 - S.credits}</b><small>Used this year</small></div><div><b>Never</b><small>Credits expire</small></div></div>
      <div class="progress"><i style="--p:${(S.credits / 60) * 100}%"></i></div>
      <div class="price" style="background:var(--surface-2)">
        <b>What uses a credit</b>
        <div class="p-line"><span>A form that is completed and signed</span><b>1 credit</b></div>
        <div class="p-line"><span>Drafts, tests, previews, reminders</span><b>Free</b></div>
        <div class="p-line"><span>Unused credits at renewal</span><b>Move to next year</b></div>
      </div>
    </div>
    <div class="card-foot" style="justify-content:space-between">${S.cancelled ? '<span></span>' : `<button class="btn ghost" data-a="cancel-plan">Cancel plan</button>`}<button class="btn primary" data-a="noop">${I('plus', 15)}Buy more credits</button></div></div>
    <p class="t-caption muted" style="margin-top:16px">You can cancel here at any time, in two clicks. Your signed documents stay yours and can be exported.</p>
  </main>`;
}

/* ---------- Help, in context and in your language ---------- */
const HELP = {
  overview: [['How much do I need to write?', 'Hvor meget skal jeg skrive?', 'A sentence is enough. Say who fills it in and what they sign. You check everything afterwards.', 'En sætning er nok. Skriv hvem der udfylder, og hvad de underskriver. Du tjekker alt bagefter.']],
  editor: [['How do I show a question only to some tenants?', 'Hvordan viser jeg kun et spørgsmål til nogle lejere?', 'Open “Change” on the section and add a rule, or keep the rules we found in your form.', 'Åbn “Ret” på sektionen og tilføj en regel, eller behold de regler, vi fandt i din formular.']],
  guided: [['Can I change things after publishing?', 'Kan jeg ændre noget efter udgivelse?', 'Yes. Changes apply to new answers; signed forms stay as they were signed.', 'Ja. Ændringer gælder nye svar; underskrevne formularer forbliver, som de blev underskrevet.']],
  test: [['Is anything sent during a test?', 'Bliver der sendt noget under en test?', 'No. Tests use a sample tenant, send nothing and use no credits.', 'Nej. Tests bruger en eksempellejer, sender intet og bruger ingen credits.']],
  publish: [['When do I pay?', 'Hvornår betaler jeg?', 'Only when a tenant finishes and signs: 1 credit. Unused credits move to next year.', 'Kun når en lejer udfylder og underskriver: 1 credit. Ubrugte credits flyttes til næste år.']],
  done: [['The tenant did not get the email', 'Lejeren fik ikke e-mailen', 'Send the link again from the form’s page, or copy the link and send it yourself.', 'Send linket igen fra formularens side, eller kopier linket og send det selv.']],
  responses: [['Where are the signed documents?', 'Hvor er de underskrevne dokumenter?', 'Here, on the form’s page. Download one, resend a copy, or export everything to Excel.', 'Her, på formularens side. Hent et, send en kopi igen, eller eksporter alt til Excel.']],
  plan: [['How do I cancel?', 'Hvordan opsiger jeg?', 'Press “Cancel plan” on this page. No chat or email needed; invoices stop at the end date.', 'Tryk “Opsig abonnement” på denne side. Ingen chat eller e-mail; fakturaer stopper ved slutdatoen.']]
};

function modal() {
  if (S.modal === 'signer') return `<div class="scrim" data-a="close" role="dialog" aria-modal="true" aria-label="Tenant preview"><div style="display:grid;gap:12px;justify-items:center" data-stop>${signerScreen()}<button class="btn secondary" data-a="close" style="background:var(--surface)">Close preview</button></div></div>`;
  if (S.modal === 'help') {
    const da = S.helpLang === 'da', items = HELP[S.screen] || HELP.overview;
    return `<div class="scrim" data-a="close" role="dialog" aria-modal="true" aria-label="Help"><div class="modal" data-stop><div class="m-body">
      <div style="display:flex;align-items:center;gap:8px"><span style="color:var(--accent-text)">${I('help', 22)}</span><h2>${da ? 'Hjælp' : 'Help'}</h2>
        <div class="segmented" role="group" aria-label="Language" style="margin-left:auto"><button aria-pressed="${da}" data-a="help-lang" data-l="da">Dansk</button><button aria-pressed="${!da}" data-a="help-lang" data-l="en">English</button></div>
        <button class="icon-btn sm" data-a="close" aria-label="Close">${I('x', 16)}</button></div>
      <p class="t-caption muted">${da ? 'Om den side, du er på' : 'About the page you are on'}</p>
      ${items.map(([q, qd, a, ad]) => `<div class="help-item"><b>${da ? qd : q}</b><p>${da ? ad : a}</p></div>`).join('')}
      <input class="input" placeholder="${da ? 'Skriv dit spørgsmål' : 'Write your question'}" aria-label="${da ? 'Dit spørgsmål' : 'Your question'}">
      <div class="set-row" style="padding:0;border:0"><span class="set-text"><b>${da ? 'Tal med en person' : 'Talk to a person'}</b><small>${da ? 'Chat eller telefon, hverdage 8–17. Svarer typisk på få minutter.' : 'Chat or phone, weekdays 8–17. Usually answers in a few minutes.'}</small></span><button class="btn secondary sm" data-a="close">${da ? 'Start chat' : 'Start chat'}</button></div>
    </div></div></div>`;
  }
  if (S.modal === 'email') return `<div class="scrim" data-a="close" role="dialog" aria-modal="true" aria-label="Email preview"><div class="modal" data-stop><div class="m-body">
      <div style="display:flex;align-items:center;gap:8px"><h2>The email tenants get</h2><button class="icon-btn sm" style="margin-left:auto" data-a="close" aria-label="Close">${I('x', 16)}</button></div>
      <div class="mail">
        <div class="mail-head"><span>From</span><b>${ORG} via Addo</b><span>To</span><b>${esc(S.modal === 'email' && S.quick.email ? S.quick.email : S.send.email)}</b><span>Subject</span><b>Your move-in form for Havnegade 14</b></div>
        <div class="mail-body"><p>Hi ${TENANT.first},</p><p>Welcome to your new home. Please fill in and sign the move-in form. It takes about 4 minutes and you log in once with MitID.</p>
          <span class="btn primary sm" style="justify-self:start">Open the form</span><p class="t-caption muted">Sent in Danish to Danish MitID users, otherwise in English.</p></div>
      </div>
    </div><div class="card-foot"><button class="btn secondary" data-a="close">Close</button></div></div></div>`;
  if (S.modal === 'quick-send') return `<div class="scrim" data-a="close" role="dialog" aria-modal="true" aria-label="Send a form"><div class="modal" data-stop><div class="m-body">
      <div style="display:flex;align-items:center;gap:8px"><h2>Send ${esc(S.quick.form.toLowerCase())}</h2><button class="icon-btn sm" style="margin-left:auto" data-a="close" aria-label="Close">${I('x', 16)}</button></div>
      <div class="field"><label for="q-to">Tenant’s email</label><input id="q-to" class="input" data-in="quick" value="${esc(S.quick.email)}" placeholder="name@example.dk"><span class="hint">Separate several addresses with a comma. Each person gets their own link.</span></div>
      <span class="t-caption muted">They log in once with MitID. <a href="#" data-a="email-preview">Preview the email</a></span>
    </div><div class="card-foot"><button class="btn secondary" data-a="close">Cancel</button><button class="btn primary" data-a="quick-go">${I('send', 15)}Send</button></div></div></div>`;
  if (S.modal === 'cancel') return `<div class="scrim" data-a="close" role="dialog" aria-modal="true" aria-label="Cancel plan"><div class="modal" data-stop><div class="m-body">
      <h2>Cancel your plan?</h2>
      <p class="muted">Your forms stay live until <b style="color:var(--ink)">1 March 2027</b>. You will not be charged again, and you can export every signed document before then.</p>
    </div><div class="card-foot"><button class="btn secondary" data-a="close">Keep my plan</button><button class="btn danger" data-a="confirm-cancel">Cancel plan</button></div></div></div>`;
  if (S.modal && S.modal.startsWith('edit:')) {
    const s = S.sections.find((x) => x.id === S.modal.slice(5));
    return `<div class="scrim" data-a="close" role="dialog" aria-modal="true" aria-label="Change section"><div class="modal" data-stop><div class="m-body">
      <h2>Change “${esc(s.title)}”</h2>
      <p class="t-caption muted">Rename, change the answer type, delete, or add a question. Nothing changes until you save.</p>
      <div class="edit-rows">${s.fields.map((f, j) => `<div class="prop-row edit-row" style="box-shadow:none;background:var(--surface-2)">
        <input class="input" value="${esc(f.label)}" data-in="label" data-s="${s.id}" data-f="${j}" aria-label="Question ${j + 1}" placeholder="Write the question">
        <label class="sr-only" for="ft-${j}">Answer type</label><select id="ft-${j}" class="select sm" data-sel="ftype" data-s="${s.id}" data-f="${j}">${Object.entries(TYPE).map(([k, v]) => `<option value="${k}" ${f.type === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
        <button class="icon-btn" data-a="del-field" data-s="${s.id}" data-f="${j}" aria-label="Delete “${esc(f.label || 'new question')}”" title="Delete">${I('trash', 16)}</button></div>`).join('')}</div>
      <button class="btn ghost sm" style="justify-self:start" data-a="add-field" data-s="${s.id}">${I('plus', 15)}Add a question</button>
    </div><div class="card-foot"><button class="btn secondary" data-a="close">Cancel</button><button class="btn primary" data-a="save-edit" data-s="${s.id}">${s.accepted ? 'Save changes' : 'Save and mark as checked'}</button></div></div></div>`;
  }
  return '';
}

/* ---------- Render ---------- */
const VIEW = { overview, sent: sentPage, templates: templatesPage, start: upload, upload, reading, editor, guided, test: testScreen, publish, done, responses, integrations, plan };
let last = { screen: null, modal: null };
function render() {
  const app = $('#app');
  const a = document.activeElement, keep = a && a.dataset && (a.dataset.in || a.dataset.t) ? { sel: a.dataset.in ? `[data-in="${a.dataset.in}"]` : `[data-t="${a.dataset.t}"]`, s: a.selectionStart } : null;
  const bars = [...app.querySelectorAll('.progress > i')].map((b) => b.getBoundingClientRect().width / (b.parentElement.getBoundingClientRect().width || 1));
  app.innerHTML = topbar() + (VIEW[S.screen] || overview)() + modal() + protobar() + (EMBED ? '' : `<p class="concept-note">Interview concept by Leonardo Bressan. Not made by or affiliated with Addo or Twoday. Names and data are fictional.</p>`);
  // A new screen arrives softly; a redraw of the same screen does not move.
  if (S.screen !== last.screen) { const m = app.querySelector('main, .editor'); if (m) m.classList.add('screen-in'); }
  else app.querySelectorAll('.progress > i').forEach((b, k) => { if (bars[k] == null) return; b.style.width = (bars[k] * 100) + '%'; b.getBoundingClientRect(); requestAnimationFrame(() => { b.style.width = ''; }); });
  const scrim = app.querySelector('.scrim'); if (scrim && S.modal === last.modal) scrim.classList.add('still');
  last = { screen: S.screen, modal: S.modal };
  if (keep) { const el = app.querySelector(keep.sel); if (el) { el.focus(); try { el.setSelectionRange(keep.s, keep.s); } catch (e) {} } }
}
// Let something leave before the state changes, so nothing just vanishes.
function leave(el, then, ms = 280) {
  if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) { then(); return; }
  el.style.maxHeight = el.offsetHeight + 'px'; el.getBoundingClientRect(); el.classList.add('leaving');
  setTimeout(then, ms);
}

function runReading() {
  S.readN = 0; go('reading');
  const steps = READ_STEPS[S.source];
  const tick = () => { S.readN++; render(); if (S.readN < steps.length) setTimeout(tick, 700); else setTimeout(() => { S.step = 0; go(S.v === 'a' ? 'editor' : 'guided'); }, 600); };
  setTimeout(tick, 700);
}
function runSend() {
  S.send.stage = 0; render();
  const tick = () => { S.send.stage++; if (S.send.stage >= SEND_STEPS.length) { firstResponse(); render(); return; } render(); runSend.t = setTimeout(tick, 900); };
  runSend.t = setTimeout(tick, 900);
}

/* ---------- Actions ---------- */
const A = {
  home: () => go('overview'),
  noop: () => toast('Not part of this prototype'),
  example: (el) => { S.need = NEED_EXAMPLES[+el.dataset.i][1]; render(); const t = $('#need'); if (t) t.focus(); },
  'build-need': () => { if (!S.need.trim()) S.need = NEED_EXAMPLES[0][1]; S.source = 'need'; startTimer(); runReading(); },
  start: () => { startTimer(); go('upload'); },
  'from-template': () => { S.source = 'template'; startTimer(); runReading(); },
  'start-pdf': () => { S.source = 'pdf'; startTimer(); go('upload'); },
  pick: () => { S.source = 'pdf'; runReading(); },
  variant: (el) => { S.v = el.dataset.v; const u = new URL(location); u.searchParams.set('v', S.v); history.replaceState(null, '', u); if (S.screen === 'editor' || S.screen === 'guided') { S.step = 0; S.screen = S.v === 'a' ? 'editor' : 'guided'; } render(); },
  restart: () => { clearTimeout(runSend.t); const v = S.v, task = S.task; S = fresh(); S.v = v; S.task = task; render(); window.scrollTo(0, 0); },
  help: () => { S.help++; S.modal = 'help'; render(); },
  'help-lang': (el) => { S.helpLang = el.dataset.l; render(); },
  close: () => { if (!S.modal) return; if (S.modal.startsWith('edit:') && S.snap) { const s = S.sections.find((x) => x.id === S.snap.id); s.fields = S.snap.fields; S.snap = null; } const sc = $('.scrim'); if (!sc || sc.classList.contains('closing') || matchMedia('(prefers-reduced-motion: reduce)').matches) { S.modal = null; render(); return; } sc.classList.add('closing'); setTimeout(() => { S.modal = null; render(); }, 200); },
  signer: () => { S.modal = 'signer'; render(); },
  focus: (el) => { S.focus = el.dataset.s; render(); const t = $('#sec-' + el.dataset.s); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'center' }); },
  accept: (el) => { const s = S.sections.find((x) => x.id === el.dataset.s); s.accepted = true; S.modal = null; S.focus = null; render(); },
  'accept-all': () => { S.sections.forEach((s) => (s.accepted = true)); render(); },
  edit: (el) => { const s = S.sections.find((x) => x.id === el.dataset.s); S.snap = { id: s.id, fields: JSON.parse(JSON.stringify(s.fields)) }; S.modal = 'edit:' + s.id; render(); },
  'add-field': (el) => {
    const s = S.sections.find((x) => x.id === el.dataset.s);
    if (el.dataset.open) { S.snap = { id: s.id, fields: JSON.parse(JSON.stringify(s.fields)) }; S.modal = 'edit:' + s.id; }
    s.fields.push({ label: '', type: s.id === 'sign' ? 'sign' : 'text', on: true, added: true }); render();
    const ins = document.querySelectorAll('.edit-row .input'); if (ins.length) ins[ins.length - 1].focus();
  },
  'del-field': (el) => {
    const s = S.sections.find((x) => x.id === el.dataset.s), j = +el.dataset.f, label = s.fields[j].label || 'New question';
    leave(el.closest('.prop-row'), () => { s.fields.splice(j, 1); render(); if (!S.modal) toast(`Deleted “${label}”`); }, 220);
  },
  'save-edit': (el) => { const s = S.sections.find((x) => x.id === el.dataset.s); s.fields = s.fields.filter((f) => f.label.trim()); s.fields.forEach((f) => { f.label = f.label.trim(); }); S.snap = null; A.accept(el); },
  'toggle-field': (el) => { const s = S.sections.find((x) => x.id === el.dataset.s); s.fields[+el.dataset.f].on = el.checked; const row = el.closest('.prop-row'); if (row) row.classList.toggle('off', !el.checked); },
  'feat-add': (el) => { const f = FEATURES.find((x) => x.id === el.dataset.f); leave(el.closest('.feat'), () => { S.feat[f.id] = 'added'; render(); toast(f.kind === 'Document' ? 'The signed PDF will be created' : 'Check added'); }); },
  'feat-no': (el) => { leave(el.closest('.feat'), () => { S.feat[el.dataset.f] = 'no'; render(); }); },
  'feat-ask': (el) => { S.feat[el.dataset.f] = 'asked'; render(); toast('Noted. We will tell you when it is ready'); },
  ask: (el) => { S.asked[el.dataset.k] = true; render(); toast('Noted. We will tell you when it is ready'); },
  'g-next': () => { S.step++; if (S.step > 0 && S.step <= S.sections.length) S.sections[S.step - 2] && (S.sections[S.step - 2].accepted = true); render(); window.scrollTo(0, 0); },
  'g-back': () => { if (S.step === 0) go('overview'); else { S.step--; render(); } },
  'to-test': () => { if (S.v === 'b') S.sections.forEach((s) => (s.accepted = true)); if (!S.sections.every((s) => s.accepted)) return; S.testFrom = 'build'; go('test'); },
  test: () => { S.testFrom = S.screen === 'publish' ? 'publish' : 'build'; go('test'); },
  't-next': () => {
    const t = S.test;
    if (t.step === 3 && on('valMeters') && !/^\d{1,6}$/.test(String(t.meter).trim())) { t.meterErr = true; t.meterCaught = true; render(); const el = $('#t-meter'); if (el) el.focus(); return; }
    if (t.step === 3) { t.meterErr = false; t.valOk = on('valMeters'); }
    t.step = Math.min(5, t.step + 1); if (t.step === 5) S.tested = true; render();
  },
  't-back': () => { S.test.step = Math.max(0, S.test.step - 1); render(); },
  't-co': (el) => { S.test.co = el.dataset.v === '1'; if (S.test.co) S.test.coTried = true; render(); },
  't-restart': () => { S.test = { ...fresh().test, coTried: S.test.coTried, meterCaught: S.test.meterCaught }; render(); },
  'to-publish': () => { if (S.v === 'b') S.sections.forEach((s) => (s.accepted = true)); if (S.sections.every((s) => s.accepted)) go('publish'); },
  'back-build': () => go(S.v === 'a' ? 'editor' : 'guided'),
  setting: (el) => { S.settings[el.dataset.k] = el.checked; },
  lang: (el) => { S.settings.lang.en = el.checked; },
  publish: () => { S.tEnd = Date.now(); S.forms = [liveForm(), ...S.forms.filter((f) => !f.isNew)]; go('done'); },
  send: () => { if (!/.+@.+\..+/.test(S.send.email)) { toast('Write an email address'); return; } runSend(); },
  'email-preview': () => { S.modal = 'email'; render(); },
  responses: () => { S.openForm = S.title; go('responses'); },
  'open-form': (el) => { S.openForm = el.dataset.f; const f = el.closest('.folder'); if (f) { f.classList.add('opening'); setTimeout(() => go('responses'), 320); } else go('responses'); },
  download: () => toast('Downloaded Move-in report.pdf'),
  resend: () => toast(`Signed copy sent again to ${TENANT.first}`),
  export: () => toast('Downloaded as Excel'),
  'quick-send': (el) => { S.quick.form = el.dataset.f; S.modal = 'quick-send'; render(); const i = $('#q-to'); if (i) i.focus(); },
  'quick-go': () => { const to = S.quick.email.trim(); if (!/.+@.+\..+/.test(to)) { toast('Write an email address'); return; } S.modal = null; S.activity.unshift(['info', `Sent to ${to}`, S.quick.form, 'Just now']); const f = S.forms.find((x) => x.name === S.quick.form); if (f) f.waiting += 1; to.split(',').forEach((e) => S.sent.unshift({ name: e.trim(), email: e.trim(), form: S.quick.form, prop: '–', status: 'Not opened', when: 'Just now' })); S.quick.email = ''; render(); toast('Sent. You are notified when it is signed'); },
  remind: () => toast('Reminder sent'),
  'pb-toggle': () => { PB_OPEN = !PB_OPEN; try { localStorage.setItem('addo-pb', PB_OPEN ? 'open' : 'closed'); } catch (e) {} render(); const b = $('.protobar button[data-a="pb-toggle"]'); if (b) b.focus(); },
  templates: () => go('templates'),
  sent: () => go('sent'),
  'sent-tab': (el) => { S.sv.tab = el.dataset.k; render(); },
  'sent-group': (el) => { S.sv.group = el.dataset.k; render(); },
  'sent-attention': () => { S.sv.tab = 'attention'; S.sv.view = 'list'; go('sent'); },
  'sent-view': (el) => { const k = el.dataset.k; if (k === 'list') S.sv.view = 'list'; else { S.sv.view = 'folders'; S.sv.by = k; } render(); },
  'open-prop': (el) => { const f = el.closest('.folder'); const run = () => { S.sv.view = 'list'; S.sv.tab = 'all'; S.sv.q = el.dataset.f; render(); window.scrollTo(0, 0); }; if (f) { f.classList.add('opening'); setTimeout(run, 320); } else run(); },
  integrations: () => go('integrations'),
  plan: () => go('plan'),
  'cancel-plan': () => { S.modal = 'cancel'; render(); },
  'confirm-cancel': () => { S.cancelled = true; S.modal = null; render(); },
  'undo-cancel': () => { S.cancelled = false; render(); toast('Your plan continues'); },
  copy: async () => { try { await navigator.clipboard.writeText(LINK); } catch (e) {} toast('Link copied'); }
};
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-a]');
  if (!el) return;
  if (el.classList.contains('scrim') && e.target.closest('[data-stop]')) return;
  if (el.tagName === 'A' || el.tagName === 'BUTTON' || el.classList.contains('scrim')) e.preventDefault();
  A[el.dataset.a] && A[el.dataset.a](el);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && S.modal) A.close();
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.upload')) { e.preventDefault(); A.pick(); }
});
document.addEventListener('input', (e) => {
  if (e.target.dataset.t === 'meter') { S.test.meter = e.target.value; return; }
  const k = e.target.dataset.in; if (!k) return;
  if (k === 'label') { S.sections.find((x) => x.id === e.target.dataset.s).fields[+e.target.dataset.f].label = e.target.value; return; }
  if (k === 'send') { S.send.email = e.target.value; return; }
  if (k === 'quick') { S.quick.email = e.target.value; return; }
  if (k === 'sentq') { S.sv.q = e.target.value; render(); return; }
  S[k] = e.target.value;
});
document.addEventListener('change', (e) => {
  if (e.target.dataset.sel === 'form') { S.sv.form = e.target.value; render(); }
  if (e.target.dataset.sel === 'ftype') { const s = S.sections.find((x) => x.id === e.target.dataset.s); s.fields[+e.target.dataset.f].type = e.target.value; }
});
document.addEventListener('dragover', (e) => { if (e.target.closest('.upload')) { e.preventDefault(); e.target.closest('.upload').classList.add('over'); } });
document.addEventListener('drop', (e) => { if (e.target.closest('.upload')) { e.preventDefault(); A.pick(); } });

if (SCREENS.includes(params.get('screen'))) jump(params.get('screen'));
render();
})();
