/* ==========================================================================
   Addo Forms · prototype: from a PDF to a live form
   Two variants of the same key task, for a split task test:
     A  "Generate, then edit"   the AI builds the whole form, you review it
     B  "Guided, step by step"  the AI proposes one section at a time
   URL: ?v=a|b  ?task=1 (task bar + timer)  ?screen=<id>  ?embed=1 (no prototype bar)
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

/* ---------- Demo content: what the AI "reads" in the customer's PDF ---------- */
const PDF = { name: 'Indflytningsrapport_2027.pdf', pages: 3, size: '412 KB' };
const ORG = 'Havnely Ejendomme';
const SEED = () => [
  { id: 'tenant', title: 'About you', why: 'Page 1, “Lejer”. Name and address come from MitID, so the tenant types less.', fields: [
    { label: 'Full name', type: 'text', from: 'MitID' },
    { label: 'Email', type: 'email' },
    { label: 'Phone', type: 'tel' },
    { label: 'Current address', type: 'text', from: 'MitID' } ] },
  { id: 'home', title: 'The home', why: 'Page 1, “Lejemålet”. The address is now a list of your properties instead of free text.', fields: [
    { label: 'Address', type: 'select', options: ['Havnegade 14, 3. tv, 2100 København Ø', 'Krøyers Plads 2, 1. th, 1401 København K', 'Sundholmsvej 8, st., 2300 København S'] },
    { label: 'Move-in date', type: 'date' },
    { label: 'Number of keys received', type: 'number' } ] },
  { id: 'others', title: 'Who moves in', why: 'Page 2. “Udfyldes kun hvis…” became two rules, so tenants only see what applies to them.', fields: [
    { label: 'Is anyone else moving in with you?', type: 'yesno' },
    { label: 'Co-tenant’s full name', type: 'text', rule: 'Shown if someone else moves in' },
    { label: 'Co-tenant’s email', type: 'email', rule: 'Shown if someone else moves in' },
    { label: 'Do you have pets?', type: 'yesno' },
    { label: 'Which pets?', type: 'text', rule: 'Shown if the tenant has pets' } ] },
  { id: 'meters', title: 'Meter readings', why: 'Page 2, table “Målerstande”. Each reading asks for a photo, as your PDF does.', fields: [
    { label: 'Electricity (kWh)', type: 'number', photo: true },
    { label: 'Water (m³)', type: 'number', photo: true },
    { label: 'Heating (MWh)', type: 'number', photo: true } ] },
  { id: 'condition', title: 'Condition of the home', why: 'Page 3. The 14-day rule from your PDF is kept as help text under the question.', fields: [
    { label: 'Defects you found', type: 'textarea', hint: 'Describe each room. You have 14 days from moving in to report defects.' },
    { label: 'Photos of the defects', type: 'file' } ] },
  { id: 'sign', title: 'Signing', why: 'Page 3, two signature lines. Both sign with MitID; a signed copy goes to each signer’s e-Boks.', fields: [
    { label: 'Tenant signs with MitID', type: 'sign' },
    { label: 'Co-tenant signs with MitID', type: 'sign', rule: 'Only if there is a co-tenant' } ] }
].map((s) => ({ ...s, accepted: false, fields: s.fields.map((f) => ({ ...f, on: true })) }));

const fresh = () => ({
  v: (params.get('v') || 'a').toLowerCase() === 'b' ? 'b' : 'a',
  screen: 'overview', step: 0, sections: SEED(), forms: [],
  title: 'Move-in form', purpose: 'For new tenants: details, meter readings, the condition of the home and signatures.',
  settings: { oneLogin: true, eboks: true, email: true, reminders: true, lang: { da: true, en: true } },
  task: params.get('task') === '1', t0: null, tEnd: null, help: 0, focus: null, modal: null, toast: null
});
let S = fresh();
const SCREENS = ['overview', 'start', 'upload', 'reading', 'editor', 'guided', 'publish', 'done', 'signer'];

function jump(screen) {
  // For linked screens (design-system templates and direct links): bring the demo to that point.
  if (['editor', 'guided', 'publish', 'done', 'signer'].includes(screen)) S.screen = S.v === 'a' ? 'editor' : 'guided';
  if (['publish', 'done', 'signer'].includes(screen)) S.sections.forEach((s) => (s.accepted = true));
  if (screen === 'guided') { S.v = 'b'; S.step = 1; }
  if (screen === 'editor') S.v = 'a';
  if (screen === 'done' || screen === 'signer') { S.t0 = Date.now() - 194000; S.tEnd = Date.now(); S.forms = [liveForm()]; }
  S.screen = screen === 'signer' ? 'done' : screen;
  if (screen === 'signer') S.modal = 'signer';
}

/* ---------- Helpers ---------- */
const fieldsOn = () => S.sections.flatMap((s) => s.fields.filter((f) => f.on));
const counts = () => {
  const f = fieldsOn();
  return { q: f.filter((x) => x.type !== 'sign').length, rules: new Set(f.filter((x) => x.rule).map((x) => x.rule)).size, signs: f.filter((x) => x.type === 'sign').length, mitid: f.filter((x) => x.from).length };
};
const mmss = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const liveForm = () => ({ name: S.title, status: 'Live', answers: 0, updated: 'Just now' });
const startTimer = () => { if (!S.t0) S.t0 = Date.now(); };
function go(screen) { S.screen = screen; S.focus = null; render(); window.scrollTo(0, 0); }
function toast(text) { S.toast = text; render(); clearTimeout(toast.t); toast.t = setTimeout(() => { S.toast = null; render(); }, 2600); }

/* ---------- Shell ---------- */
function topbar() {
  return `<header class="topbar">
    <a class="brand" href="#" data-a="home" aria-label="Addo Forms, all forms"><span class="mark-tile"><img src="${MARK}" alt=""></span><span>Addo <small>Forms</small></span></a>
    <nav aria-label="Main"><a href="#" data-a="home" aria-current="page">Forms</a><a href="#" data-a="noop">Signings</a><a href="#" data-a="noop">Templates</a><a href="#" data-a="noop">Settings</a></nav>
    <div class="tb-right">
      <button class="help-btn" data-a="help">${I('help', 16)}Help</button>
      <button class="icon-btn" aria-label="Notifications" data-a="noop">${I('bell')}</button>
      <span class="avatar" title="Mette Holm, ${ORG}">MH</span>
    </div>
  </header>`;
}

function taskbar() {
  if (!S.task || EMBED) return '';
  const t = S.tEnd ? mmss(S.tEnd - S.t0) : S.t0 ? mmss(Date.now() - S.t0) : '0:00';
  return `<div class="taskbar" role="note"><b>Your task</b><span>You manage rentals at ${ORG}. Turn your move-in PDF into a form that new tenants can fill in and sign, and publish it.</span><span class="tag ${S.tEnd ? 'ok' : 'info'}" id="timer">${S.tEnd ? 'Done in ' + t : t}</span></div>`;
}

function protobar() {
  if (EMBED) return '';
  return `<aside class="protobar" aria-label="Prototype controls">
    <span class="pb-label">Prototype</span>
    <div class="segmented" role="group" aria-label="Variant">
      <button aria-pressed="${S.v === 'a'}" data-a="variant" data-v="a" title="Generate, then edit">A · Generate</button>
      <button aria-pressed="${S.v === 'b'}" data-a="variant" data-v="b" title="Guided, step by step">B · Guided</button>
    </div>
    <button class="btn sm ghost" data-a="restart">${I('refresh', 15)}Restart</button>
    <a class="btn sm ghost" href="design-system/">Design system</a>
  </aside>`;
}

/* ---------- Screens ---------- */
function overview() {
  if (S.forms.length) {
    return `<main class="page"><div class="page-head"><div><p class="crumbs">${ORG}</p><h1 class="t-title">Forms</h1></div><div class="actions"><button class="btn primary" data-a="start">${I('plus', 16)}New form</button></div></div>
      <div class="card"><table class="table"><thead><tr><th>Name</th><th>Status</th><th>Answers</th><th>Updated</th><th></th></tr></thead><tbody>
      ${S.forms.map((f) => `<tr><td><b>${esc(f.name)}</b></td><td><span class="tag ok dot">${f.status}</span></td><td>${f.answers}</td><td class="muted">${f.updated}</td><td><button class="btn sm ghost" data-a="signer">${I('eye', 15)}Preview</button></td></tr>`).join('')}
      </tbody></table></div></main>`;
  }
  return `<main class="page"><div class="page-head"><div><p class="crumbs">${ORG}</p><h1 class="t-title">Forms</h1></div></div>
    <div class="card"><div class="empty">
      <div class="empty-art"><img src="${MARK}" alt="" width="40" height="40"></div>
      <h2 class="t-display">Ready to get started?</h2>
      <p>Most teams start from a form they already use. Upload it and Addo turns it into a form people can fill in and sign with MitID.</p>
      <div class="starts">
        <button class="start featured" data-a="start-pdf"><span class="tag ai">Fastest</span><span class="s-ico">${I('upload', 20)}</span><h3>Start from your PDF or Word file</h3><p>We read your document and set up the questions, rules and signatures.</p></button>
        <button class="start" data-a="noop"><span class="s-ico">${I('template', 20)}</span><h3>Use a template</h3><p>Move-in, employment contract, consent, onboarding and more.</p></button>
        <button class="start" data-a="noop"><span class="s-ico">${I('form', 20)}</span><h3>Start blank</h3><p>Build the form yourself, question by question.</p></button>
      </div>
    </div></div></main>`;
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

const READ_STEPS = ['Reading 3 pages', 'Finding questions and answer types', 'Turning “fill in only if…” into rules', 'Setting up MitID signing and e-Boks delivery'];
function reading() {
  const n = S.readN || 0;
  return `<main class="page"><div class="reading">
    <div class="file-row" style="width:100%"><span class="f-ico">PDF</span><span class="f-meta"><b>${PDF.name}</b><small>${PDF.pages} pages · ${PDF.size}</small></span><span class="tag ai">${I('spark', 13)}Reading</span></div>
    <img class="r-mark" src="${MARK}" alt="">
    <h2 class="t-heading">Turning your PDF into a form</h2>
    <div class="progress brand" style="width:100%"><i style="--p:${Math.min(100, (n / READ_STEPS.length) * 100)}%"></i></div>
    <ul>${READ_STEPS.map((t, i) => `<li class="${i < n ? 'done' : ''}">${i < n ? I('check', 16) : I('clock', 16)}${t}</li>`).join('')}</ul>
    <p class="t-caption muted">Nothing is sent to anyone until you publish.</p>
  </div></main>`;
}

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
function question(f, sec, cls = '') {
  return `<div class="q ${cls}">
    <span class="field-label">${esc(f.label)}</span>
    ${control(f)}
    ${f.hint ? `<span class="t-caption muted">${esc(f.hint)}</span>` : ''}
    ${(f.from || f.rule || f.photo) ? `<span class="q-meta">${f.from ? `<span class="tag">${I('id', 12)}From ${f.from}</span>` : ''}${f.photo ? `<span class="tag">${I('upload', 12)}Photo</span>` : ''}${f.rule ? `<span class="rule">${I('branch', 13)}${esc(f.rule)}</span>` : ''}</span>` : ''}
  </div>`;
}
function sectionCard(s, i) {
  const ai = !s.accepted;
  return `<section class="f-section" id="sec-${s.id}">
    <header><span class="t-caption muted">${i + 1}</span><h3>${esc(s.title)}</h3>${ai ? `<span class="tag ai">${I('spark', 12)}AI draft</span>` : `<span class="tag ok">${I('check', 12)}Checked</span>`}</header>
    ${s.fields.filter((f) => f.on).map((f) => question(f, s, (ai ? 'ai ' : '') + (S.focus === s.id ? 'focus' : ''))).join('')}
  </section>`;
}

function editor() {
  const done = S.sections.filter((s) => s.accepted).length, all = S.sections.length, c = counts();
  return `<div class="editor">
    <main class="editor-main">
      <div class="page-head" style="max-width:680px;margin:0 auto 24px"><div><p class="crumbs"><a href="#" data-a="home">Forms</a> / ${esc(S.title)}</p><h1 class="t-title">${esc(S.title)}</h1></div><div class="actions"><button class="btn secondary sm" data-a="signer">${I('eye', 15)}Preview as tenant</button></div></div>
      <div class="canvas">
        <div class="notice ai">${I('spark')}<span><b>Built from ${PDF.name}.</b> ${c.q} questions, ${c.rules} rules and ${c.signs} signatures. Check each section on the right; nothing is live until you publish.</span></div>
        ${S.sections.map(sectionCard).join('')}
      </div>
    </main>
    <aside class="editor-side" aria-label="Review">
      <div class="side-head"><div style="display:flex;align-items:center"><h2 class="t-heading">Check what we built</h2><span class="tag ${done === all ? 'ok' : 'ai'}" style="margin-left:auto">${done} of ${all}</span></div>
        <div class="progress"><i style="--p:${(done / all) * 100}%"></i></div></div>
      <div class="side-body">
        ${S.sections.map((s) => `<div class="sugg ${s.accepted ? 'accepted' : ''}" data-a="focus" data-s="${s.id}">
          <div class="s-top"><b>${esc(s.title)}</b>${s.accepted ? `<span class="tag ok">${I('check', 12)}Checked</span>` : `<span class="tag ai">To check</span>`}</div>
          <p>${s.fields.filter((f) => f.on).length} ${s.id === 'sign' ? 'signatures' : 'questions'}${s.fields.some((f) => f.rule) ? ' · with rules' : ''}${s.fields.some((f) => f.from) ? ' · MitID fills some in' : ''}</p>
          <span class="why">${I('file', 12)}${esc(s.why)}</span>
          <div class="s-act"><button class="btn sm secondary" data-a="accept" data-s="${s.id}">${I('check', 14)}Looks right</button><button class="btn sm secondary" data-a="edit" data-s="${s.id}">${I('edit', 14)}Change</button></div>
        </div>`).join('')}
      </div>
      <div class="side-foot">
        ${done < all ? `<button class="btn ghost sm" data-a="accept-all">Mark all as checked</button>` : ''}
        <button class="btn ${done === all ? 'primary' : 'secondary'} block" data-a="to-publish" ${done === all ? '' : 'aria-disabled="true"'}>Continue to publish${I('arrowRight', 16)}</button>
        ${done < all ? `<span class="t-caption muted" style="text-align:center">Check every section to continue</span>` : ''}
      </div>
    </aside>
  </div>`;
}

function guided() {
  const steps = ['Purpose', ...S.sections.map((s) => s.title), 'Review'];
  const n = S.step, last = steps.length - 1;
  const stepper = `<ol class="stepper" aria-label="Progress">${steps.map((t, i) => `<li class="${i < n ? 'done' : i === n ? 'current' : ''}" ${i === n ? 'aria-current="step"' : ''}><span>${i === 0 || i === last ? t : esc(t)}</span></li>`).join('')}</ol>`;
  let body;
  if (n === 0) {
    body = `<div class="g-q"><span class="tag ai" style="justify-self:start">${I('spark', 12)}From ${PDF.name}</span><h1 class="t-title">This looks like a move-in form. Is that right?</h1>
      <p class="muted">We found ${S.sections.length} sections, ${counts().q} questions and ${counts().signs} signatures. We will go through them one at a time.</p></div>
      <div class="card card-pad" style="display:grid;gap:16px">
        <div class="field"><label for="g-title">Name of the form</label><input id="g-title" class="input" data-in="title" value="${esc(S.title)}"></div>
        <div class="field"><label for="g-purpose">What is it for?</label><textarea id="g-purpose" class="textarea" data-in="purpose">${esc(S.purpose)}</textarea><span class="hint">Tenants see this at the top of the form.</span></div>
      </div>`;
  } else if (n < last) {
    const s = S.sections[n - 1];
    body = `<div class="g-q"><p class="t-label muted">Section ${n} of ${S.sections.length}</p><h1 class="t-title">${esc(s.title)}</h1>
      <p class="notice ai">${I('spark')}<span>${esc(s.why)}</span></p></div>
      <div class="proposal">
        ${s.fields.map((f, j) => `<div class="prop-row ${f.on ? '' : 'off'}">
          <label class="check" title="${f.on ? 'Remove' : 'Keep'} this ${f.type === 'sign' ? 'signature' : 'question'}"><input type="checkbox" ${f.on ? 'checked' : ''} data-a="toggle-field" data-s="${s.id}" data-f="${j}"><span class="sr-only">Keep</span></label>
          <span style="display:grid;gap:2px;flex:1"><b>${esc(f.label)}</b>${f.rule ? `<span class="rule t-caption" style="color:var(--action-hover);display:flex;gap:4px;align-items:center">${I('branch', 13)}${esc(f.rule)}</span>` : ''}${f.from ? `<span class="t-caption muted">Filled in from MitID</span>` : ''}</span>
          <span class="p-type">${TYPE[f.type]}</span></div>`).join('')}
      </div>
      <button class="btn ghost sm" style="justify-self:start" data-a="noop">${I('plus', 15)}Add a question</button>`;
  } else {
    body = `<div class="g-q"><h1 class="t-title">Here is your form</h1><p class="muted">This is what tenants will fill in. You can still change anything after publishing.</p></div>
      <div class="canvas" style="max-width:none">${S.sections.map((s, i) => sectionCard({ ...s, accepted: true }, i)).join('')}</div>`;
  }
  return `<main class="guided">${stepper}${body}
    <div style="display:flex;gap:8px;justify-content:space-between;position:sticky;bottom:16px;background:var(--surface);padding:12px;border-radius:var(--radius-md);box-shadow:var(--shadow-2)">
      <button class="btn secondary" data-a="g-back">${I('arrowLeft', 16)}${n === 0 ? 'Cancel' : 'Back'}</button>
      ${n < last ? `<button class="btn primary" data-a="g-next">${n === 0 ? 'Yes, continue' : 'Looks right, next'}${I('arrowRight', 16)}</button>` : `<button class="btn primary" data-a="to-publish">Continue to publish${I('arrowRight', 16)}</button>`}
    </div></main>`;
}
const TYPE = { text: 'Short text', email: 'Email', tel: 'Phone', select: 'List', date: 'Date', number: 'Number', yesno: 'Yes or no', textarea: 'Long text', file: 'Photos', sign: 'MitID signature' };

function signerScreen() {
  return `<div class="phone" aria-label="What the tenant sees on a phone"><div class="phone-screen">
    <div class="phone-top"><img src="${MARK}" alt="" width="20" height="20"><b style="font-size:13px">${ORG}</b><span class="t-caption muted" style="margin-left:auto">DA · EN</span></div>
    <div class="phone-body">
      <div style="display:grid;gap:4px"><b style="font-size:16px">${esc(S.title)}</b><span class="muted" style="font-size:12px">${esc(S.purpose)}</span></div>
      <div class="notice ok" style="font-size:12px;padding:8px 10px">${I('shield', 15)}<span>Logged in once with MitID. You will not be asked again to sign.</span></div>
      <div class="field"><label style="font-size:12px">Full name</label><input class="input" value="Jonas Kjær Madsen" disabled><span class="hint">From MitID</span></div>
      <div class="field"><label style="font-size:12px">Email</label><input class="input" placeholder="you@example.dk" disabled></div>
      <div class="field"><label style="font-size:12px">Is anyone else moving in with you?</label><div style="display:flex;gap:20px"><label class="check" style="font-size:13px"><input type="radio" disabled>Yes</label><label class="check" style="font-size:13px"><input type="radio" checked disabled>No</label></div></div>
      <div class="progress"><i style="--p:20%"></i></div><span class="t-caption muted">Step 1 of 5 · about 4 minutes</span>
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
          <div style="display:flex;gap:8px;align-items:center"><span style="color:var(--action)">${I('coin')}</span><b>What it costs</b></div>
          <div class="p-line"><span>Each completed and signed form</span><b>1 credit</b></div>
          <div class="p-line"><span>Credits left on your plan</span><b>48</b></div>
          <div class="p-line"><span>Unused credits</span><b>Move to next year</b></div>
          <span class="t-caption muted">You only pay when a tenant finishes and signs. Drafts, previews and reminders are free.</span>
        </div>
      </div>
      <div class="card-foot"><button class="btn secondary" data-a="back-build">Back</button><button class="btn primary" data-a="publish">${I('play', 15)}Publish form</button></div></div>
      <div style="display:grid;gap:12px;justify-items:center">${signerScreen()}<span class="t-caption muted">What tenants see on a phone</span></div>
    </div>
    <p class="t-caption muted" style="margin-top:16px">${c.q} questions · ${c.rules} rules · ${c.signs} signatures · ${c.mitid} answers filled in from MitID</p>
  </main>`;
}

function done() {
  const c = counts();
  const t = S.tEnd && S.t0 ? mmss(S.tEnd - S.t0) : '–';
  return `<main class="page"><div class="live">
    <span class="d-mark">${I('check', 34, 2.2)}</span>
    <h1 class="t-display">Your form is live</h1>
    <p class="muted">Send the link to new tenants, or add it to your move-in email. You are notified when someone signs.</p>
    <div class="link-box"><input class="input" readonly value="https://forms.addo.dk/havnely/indflytning" aria-label="Link to the form"><button class="btn secondary" data-a="copy">${I('copy', 16)}Copy</button></div>
    <div class="result"><div><b>${t}</b><small>From PDF to live form</small></div><div><b>${c.q}</b><small>Questions, ${c.rules} with rules</small></div><div><b>${S.help}</b><small>Times you needed help</small></div></div>
    <div style="display:flex;gap:8px"><button class="btn secondary" data-a="signer">${I('phone', 16)}See it as a tenant</button><button class="btn primary" data-a="home">Back to forms</button></div>
  </div></main>`;
}

function modal() {
  if (S.modal === 'signer') return `<div class="scrim" data-a="close" role="dialog" aria-modal="true" aria-label="Tenant preview"><div style="display:grid;gap:12px;justify-items:center" data-stop>${signerScreen()}<button class="btn secondary" data-a="close" style="background:var(--surface)">Close preview</button></div></div>`;
  if (S.modal === 'help') return `<div class="scrim" data-a="close" role="dialog" aria-modal="true" aria-label="Help"><div class="modal" data-stop><div class="m-body">
      <div style="display:flex;align-items:center;gap:8px"><span style="color:var(--assist-ink)">${I('help', 22)}</span><h2>Help, in Danish or English</h2><button class="icon-btn sm" style="margin-left:auto" data-a="close" aria-label="Close">${I('x', 16)}</button></div>
      <div class="notice ai">${I('spark')}<span><b>Ask about this screen.</b> For example: “How do I show a question only to some tenants?”</span></div>
      <input class="input" placeholder="Write your question" aria-label="Your question">
      <div class="set-row" style="padding:0;border:0"><span class="set-text"><b>Talk to a person</b><small>Chat or phone, weekdays 8–17. Usually answers in a few minutes.</small></span><button class="btn secondary sm" data-a="close">Start chat</button></div>
    </div></div></div>`;
  if (S.modal && S.modal.startsWith('edit:')) {
    const s = S.sections.find((x) => x.id === S.modal.slice(5));
    return `<div class="scrim" data-a="close" role="dialog" aria-modal="true" aria-label="Change section"><div class="modal" data-stop><div class="m-body">
      <h2>Change “${esc(s.title)}”</h2>
      ${s.fields.map((f, j) => `<div class="prop-row ${f.on ? '' : 'off'}" style="box-shadow:none;background:var(--surface-2)"><label class="check"><input type="checkbox" ${f.on ? 'checked' : ''} data-a="toggle-field" data-s="${s.id}" data-f="${j}"><span class="sr-only">Keep</span></label><input class="input" value="${esc(f.label)}" data-in="label" data-s="${s.id}" data-f="${j}" aria-label="Question"><span class="p-type">${TYPE[f.type]}</span></div>`).join('')}
    </div><div class="card-foot"><button class="btn secondary" data-a="close">Cancel</button><button class="btn primary" data-a="accept" data-s="${s.id}">Save and mark as checked</button></div></div></div>`;
  }
  return '';
}

/* ---------- Render ---------- */
const VIEW = { overview, start: upload, upload, reading, editor, guided, publish, done };
function render() {
  const app = $('#app');
  const keep = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.in ? { k: document.activeElement.dataset.in, s: document.activeElement.selectionStart } : null;
  app.innerHTML = topbar() + taskbar() + (VIEW[S.screen] || overview)() + modal() + protobar() + (S.toast ? `<div class="toasts"><div class="toast">${I('check', 16)}${esc(S.toast)}</div></div>` : '') + (EMBED ? '' : `<p class="concept-note">Interview concept by Leonardo Bressan. Not made by or affiliated with Addo or Twoday. Names and data are fictional.</p>`);
  if (keep) { const el = app.querySelector(`[data-in="${keep.k}"]`); if (el) { el.focus(); try { el.setSelectionRange(keep.s, keep.s); } catch (e) {} } }
}

function runReading() {
  S.readN = 0; go('reading');
  const tick = () => { S.readN++; render(); if (S.readN < READ_STEPS.length) setTimeout(tick, 700); else setTimeout(() => { S.step = 0; go(S.v === 'a' ? 'editor' : 'guided'); }, 600); };
  setTimeout(tick, 700);
}

/* ---------- Actions ---------- */
const A = {
  home: () => go('overview'),
  noop: () => toast('Not part of this prototype'),
  start: () => { startTimer(); go('upload'); },
  'start-pdf': () => { startTimer(); go('upload'); },
  pick: () => runReading(),
  variant: (el) => { S.v = el.dataset.v; const u = new URL(location); u.searchParams.set('v', S.v); history.replaceState(null, '', u); if (S.screen === 'editor' || S.screen === 'guided') { S.step = 0; S.screen = S.v === 'a' ? 'editor' : 'guided'; } render(); },
  restart: () => { const v = S.v, task = S.task; S = fresh(); S.v = v; S.task = task; render(); },
  help: () => { S.help++; S.modal = 'help'; render(); },
  close: () => { S.modal = null; render(); },
  signer: () => { S.modal = 'signer'; render(); },
  focus: (el) => { S.focus = el.dataset.s; render(); const t = $('#sec-' + el.dataset.s); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'center' }); },
  accept: (el) => { const s = S.sections.find((x) => x.id === el.dataset.s); s.accepted = true; S.modal = null; S.focus = null; render(); },
  'accept-all': () => { S.sections.forEach((s) => (s.accepted = true)); render(); },
  edit: (el) => { S.modal = 'edit:' + el.dataset.s; render(); },
  'toggle-field': (el) => { const s = S.sections.find((x) => x.id === el.dataset.s); s.fields[+el.dataset.f].on = el.checked; render(); },
  'g-next': () => { S.step++; if (S.step > 0 && S.step <= S.sections.length) S.sections[S.step - 2] && (S.sections[S.step - 2].accepted = true); render(); window.scrollTo(0, 0); },
  'g-back': () => { if (S.step === 0) go('overview'); else { S.step--; render(); } },
  'to-publish': () => { if (S.v === 'b') S.sections.forEach((s) => (s.accepted = true)); if (S.sections.every((s) => s.accepted)) go('publish'); },
  'back-build': () => go(S.v === 'a' ? 'editor' : 'guided'),
  setting: (el) => { S.settings[el.dataset.k] = el.checked; render(); },
  lang: (el) => { S.settings.lang.en = el.checked; render(); },
  publish: () => { S.tEnd = Date.now(); S.forms = [liveForm()]; go('done'); },
  copy: async () => { try { await navigator.clipboard.writeText('https://forms.addo.dk/havnely/indflytning'); } catch (e) {} toast('Link copied'); }
};
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-a]');
  if (!el) return;
  if (el.classList.contains('scrim') && e.target.closest('[data-stop]')) return;
  if (el.tagName === 'A' || el.tagName === 'BUTTON' || el.classList.contains('scrim')) e.preventDefault();
  if (el.matches('input')) { A[el.dataset.a] && A[el.dataset.a](el); return; }
  A[el.dataset.a] && A[el.dataset.a](el);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && S.modal) A.close();
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.upload')) { e.preventDefault(); A.pick(); }
});
document.addEventListener('input', (e) => {
  const k = e.target.dataset.in; if (!k) return;
  if (k === 'label') { S.sections.find((x) => x.id === e.target.dataset.s).fields[+e.target.dataset.f].label = e.target.value; return; }
  S[k] = e.target.value;
});
document.addEventListener('dragover', (e) => { if (e.target.closest('.upload')) { e.preventDefault(); e.target.closest('.upload').classList.add('over'); } });
document.addEventListener('drop', (e) => { if (e.target.closest('.upload')) { e.preventDefault(); A.pick(); } });
setInterval(() => { const t = $('#timer'); if (t && S.t0 && !S.tEnd) t.textContent = mmss(Date.now() - S.t0); }, 1000);

if (SCREENS.includes(params.get('screen'))) jump(params.get('screen'));
render();
})();
