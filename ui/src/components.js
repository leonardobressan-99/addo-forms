/* Addo UI web components.
 *
 * Each element renders the exact markup the Addo Forms prototype uses, in the
 * light DOM, so tokens.css and styles.css style it with no extra CSS. The host
 * element is display: contents, so it never changes layout.
 *
 *   <addo-button variant="primary" icon="play">Publish form</addo-button>
 *   <addo-tag tone="ok" dot>Live</addo-tag>
 *   <addo-field label="Email" type="email" hint="We send the signed copy here."></addo-field>
 *   <addo-notice tone="ai" heading="Built from your PDF.">Check each section.</addo-notice>
 *   <addo-card heading="How tenants sign">…<addo-button slot="foot">Back</addo-button></addo-card>
 */

const TAGS = ['addo-button', 'addo-tag', 'addo-field', 'addo-notice', 'addo-card'];
if (!document.querySelector('style[data-addo-ui]')) {
  const s = document.createElement('style');
  s.dataset.addoUi = '';
  s.textContent = `${TAGS.join(',')}{display:contents}`;
  document.head.appendChild(s);
}
const svg = (name, size) => { const t = document.createElement('template'); t.innerHTML = icon(name, size); return t.content.firstElementChild; };
let uid = 0;
const nextId = (p) => `${p}-${++uid}`;

/** Base: keeps the author's child nodes and re-renders when attributes change. */
class AddoElement extends HTMLElement {
  connectedCallback() { if (!this._content) this._content = [...this.childNodes]; this._ready = true; this.render(); }
  attributeChangedCallback() { if (this._ready) this.render(); }
  bool(n) { return this.hasAttribute(n) && this.getAttribute(n) !== 'false'; }
  slotted(name) { return this._content.filter((n) => n.nodeType === 1 && n.getAttribute('slot') === name); }
  unslotted() { return this._content.filter((n) => !(n.nodeType === 1 && n.hasAttribute('slot'))); }
}

/* ---------- Button ---------- */
const BUTTON_VARIANTS = ['primary', 'secondary', 'dark', 'ghost', 'danger'];
class AddoButton extends AddoElement {
  static observedAttributes = ['variant', 'size', 'icon', 'icon-end', 'block', 'disabled', 'href', 'type', 'label', 'data-extra'];
  render() {
    const href = this.getAttribute('href');
    let el = this._el;
    if (!el || (href ? el.tagName !== 'A' : el.tagName !== 'BUTTON')) { el = document.createElement(href ? 'a' : 'button'); this.replaceChildren(el); this._el = el; }
    const v = this.getAttribute('variant'), size = this.getAttribute('size');
    const cls = ['btn', BUTTON_VARIANTS.includes(v) ? v : 'secondary'];
    if (size === 'sm' || size === 'lg') cls.push(size);
    if (this.bool('block')) cls.push('block');
    if (this.dataset.extra) cls.push(this.dataset.extra);
    el.className = cls.join(' ');
    if (href) el.setAttribute('href', href);
    else { el.type = this.getAttribute('type') || 'button'; el.disabled = this.bool('disabled'); }
    const label = this.getAttribute('label');
    if (label) el.setAttribute('aria-label', label); else el.removeAttribute('aria-label');
    const s = size === 'sm' ? 15 : 16, a = this.getAttribute('icon'), b = this.getAttribute('icon-end');
    el.replaceChildren(...(a ? [svg(a, s)] : []), ...this._content, ...(b ? [svg(b, s)] : []));
  }
  focus(o) { this._el?.focus(o); }
  get disabled() { return this.bool('disabled'); }
  set disabled(v) { this.toggleAttribute('disabled', !!v); }
}

/* ---------- Tag ---------- */
const TAG_TONES = ['info', 'ai', 'dark', 'ok', 'warn', 'err'];
class AddoTag extends AddoElement {
  static observedAttributes = ['tone', 'dot', 'icon'];
  render() {
    const t = this.getAttribute('tone');
    const el = this._el || (this._el = document.createElement('span'));
    el.className = ['tag', TAG_TONES.includes(t) ? t : '', this.bool('dot') ? 'dot' : ''].filter(Boolean).join(' ');
    const ic = this.getAttribute('icon');
    el.replaceChildren(...(ic ? [svg(ic, 12)] : []), ...this._content);
    if (el.parentNode !== this) this.replaceChildren(el);
  }
}

/* ---------- Field ---------- */
class AddoField extends AddoElement {
  static observedAttributes = ['label', 'hint', 'error', 'name', 'value', 'placeholder', 'type', 'multiline', 'disabled', 'required', 'readonly', 'autocomplete'];
  render() {
    const multi = this.bool('multiline');
    if (!this._wrap || (multi ? this._input.tagName !== 'TEXTAREA' : this._input.tagName !== 'INPUT')) {
      const prev = this._input?.value;
      this._wrap = document.createElement('div');
      this._labelEl = document.createElement('label');
      this._input = document.createElement(multi ? 'textarea' : 'input');
      this._input.id = nextId('addo-field');
      this._labelEl.htmlFor = this._input.id;
      this._hint = document.createElement('span');
      this._err = document.createElement('span');
      this._err.className = 'error';
      if (prev != null) this._input.value = prev; else if (this.hasAttribute('value')) this._input.value = this.getAttribute('value');
      this.replaceChildren(this._wrap);
    }
    const i = this._input, err = this.getAttribute('error'), hint = this.getAttribute('hint');
    this._wrap.className = err ? 'field invalid' : 'field';
    this._labelEl.replaceChildren(document.createTextNode(this.getAttribute('label') || ''));
    if (this.bool('required')) { const r = document.createElement('span'); r.className = 'req'; r.setAttribute('aria-hidden', 'true'); r.textContent = '*'; this._labelEl.append(r); }
    i.className = multi ? 'textarea' : 'input';
    if (!multi) i.type = this.getAttribute('type') || 'text';
    for (const a of ['name', 'placeholder', 'autocomplete']) { const v = this.getAttribute(a); if (v == null) i.removeAttribute(a); else i.setAttribute(a, v); }
    i.disabled = this.bool('disabled'); i.required = this.bool('required'); i.readOnly = this.bool('readonly');
    const parts = [this._labelEl, i];
    if (hint) { this._hint.className = 'hint'; this._hint.id = i.id + '-hint'; this._hint.textContent = hint; parts.push(this._hint); }
    if (err) { this._err.id = i.id + '-err'; this._err.replaceChildren(svg('alert', 14), document.createTextNode(err)); parts.push(this._err); }
    const desc = [hint && this._hint.id, err && this._err.id].filter(Boolean).join(' ');
    if (desc) i.setAttribute('aria-describedby', desc); else i.removeAttribute('aria-describedby');
    i.toggleAttribute('aria-invalid', !!err);
    this._wrap.replaceChildren(...parts);
  }
  get value() { return this._input ? this._input.value : this.getAttribute('value') || ''; }
  set value(v) { if (this._input) this._input.value = v; else this.setAttribute('value', v); }
  get input() { return this._input; }
  focus(o) { this._input?.focus(o); }
}

/* ---------- Notice ---------- */
const NOTICE_TONES = ['ok', 'warn', 'err', 'ai'];
const NOTICE_ICON = { ok: 'check', warn: 'alert', err: 'alert', ai: 'spark' };
class AddoNotice extends AddoElement {
  static observedAttributes = ['tone', 'heading', 'icon'];
  render() {
    const t = this.getAttribute('tone');
    const el = this._el || (this._el = document.createElement('div'));
    el.className = NOTICE_TONES.includes(t) ? `notice ${t}` : 'notice';
    el.setAttribute('role', t === 'err' ? 'alert' : 'status');
    const text = document.createElement('span');
    const h = this.getAttribute('heading');
    if (h) { const b = document.createElement('b'); b.textContent = h; text.append(b, ' '); }
    text.append(...this.unslotted());
    const act = this.slotted('action'); act.forEach((n) => (n.localName === 'addo-button' ? (n.dataset.extra = 'notice-act') : n.classList.add('notice-act')));
    el.replaceChildren(svg(this.getAttribute('icon') || NOTICE_ICON[t] || 'info', 18), text, ...act);
    if (el.parentNode !== this) this.replaceChildren(el);
  }
}

/* ---------- Card ---------- */
class AddoCard extends AddoElement {
  static observedAttributes = ['heading', 'level', 'pad'];
  render() {
    const el = this._el || (this._el = document.createElement('div'));
    el.className = 'card';
    const parts = [], h = this.getAttribute('heading');
    if (h) {
      const head = document.createElement('div'); head.className = 'card-head';
      const tag = document.createElement(this.getAttribute('level') === '2' ? 'h2' : 'h3');
      tag.textContent = h; tag.className = 't-heading';
      head.append(tag, ...this.slotted('actions'));
      parts.push(head);
    }
    const body = document.createElement('div'); body.className = 'card-pad'; body.append(...this.unslotted()); parts.push(body);
    const foot = this.slotted('foot');
    if (foot.length) { const f = document.createElement('div'); f.className = 'card-foot'; f.append(...foot); parts.push(f); }
    el.replaceChildren(...parts);
    if (el.parentNode !== this) this.replaceChildren(el);
  }
}

const define = (n, c) => { if (!customElements.get(n)) customElements.define(n, c); };
define('addo-button', AddoButton); define('addo-tag', AddoTag); define('addo-field', AddoField); define('addo-notice', AddoNotice); define('addo-card', AddoCard);
window.AddoUI = { version: VERSION, icon, ICONS, AddoButton, AddoTag, AddoField, AddoNotice, AddoCard };
