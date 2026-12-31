# AGENTS.md · Addo Forms

Instructions for coding agents (Claude Code and others) that write or change front end for Addo Forms. A person reviews every change before it reaches staging. Engineering owns the sections marked **Engineering**: add your stack, naming and test rules there so generated code fits the codebase.

## What this repository is

- `index.html`, `app.js`: a clickable prototype of the key task, from a customer's PDF to a live form, in two variants (A "Generate, then edit", B "Guided, step by step"). Everything is simulated in the browser.
- `tokens.json`: the single source for colour, type, spacing, radius, elevation, motion and layout. `tokens.css` is generated from it.
- `styles.css`: components and layout. Reads only from tokens.
- `icons.js`: the icon set, `icon(name, size)`.
- `ui/src/components.js`: the web components `<addo-button>`, `<addo-tag>`, `<addo-field>`, `<addo-notice>`, `<addo-card>`. `ui/addo-ui.js` is generated from it and `icons.js` by `node tools/build-ui.js`. Prefer these elements over hand-written markup.
- `design-system/`: the documentation site. It loads the product's own `tokens.css` and `styles.css`, so every example is the real component.
- `assets/brand/`: Addo's logo files. Never edit them.

## Commands

```sh
python3 tools/build-tokens.py      # after any change to tokens.json
node tools/build-ui.js             # after any change to icons.js or ui/src/
python3 tools/ui-test.py           # web components must match the markup: 21 of 21
node --check app.js && node --check design-system/ds.js
python3 -m http.server 8765         # open / and /design-system/ and check the console
```

## Hard rules

0. **No decoration.** Plain backgrounds: no blobs, circles, glows or gradients behind content. Glass is for actions and key surfaces only.
1. **Tokens only.** Never write a literal colour, size, radius, shadow or duration in CSS or markup. If a value is missing, add it to `tokens.json` with `source` and `usage`, then run the build.
2. **One primary button per screen** (`.btn.primary`, orange glass), for the next step. Everything else is `secondary` or `ghost`.
3. **Status in words.** Every status colour comes with a word or a check ("Signed", "Live"). Never colour alone.
4. **Orange is the one accent, used as glass.** No blue and no other hues: the base is `--black`, `--ink`, `--anthracite`, greys and white. Text on orange fills and glass is `--accent-on` (dark); orange as text is `--accent-text`. Only the primary action uses `--glass-accent`; soft glass (`--glass-accent-soft`) can repeat. Every glass surface has a solid fallback under `prefers-reduced-transparency`.
5. **AI suggests, people decide.** Anything drafted by AI is marked (`.q.ai`, `.sugg`, `.tag.ai`) until a person checks it. Never publish or send without an explicit action from the person.
6. **Accessibility is not optional.** Text passes WCAG 2.2 AA (4.5:1) on its surface; control borders and focus rings pass 3:1. Every field has a visible label; every icon-only button has an `aria-label`. Keyboard: Tab reaches everything, Esc closes dialogs.
7. **Local by default.** MitID signing, prefill from MitID and e-Boks delivery are the defaults in any signing flow. Danish first, English always available.
8. **Fair pricing.** Any action that costs credits shows the cost and the balance on the same screen.

## Content

- Sentence case everywhere. Buttons say what they do: "Publish form", not "Submit".
- Plain words: "form", "rule", "Looks right". Not "schema", "conditional logic", "accept suggestion".
- Dates dd/mm/yyyy, money in kr. Demo data is fictional: Havnely Ejendomme, Mette Holm, Jonas Kjær Madsen.
- Every public page keeps the note: "Interview concept by Leonardo Bressan. Not made by or affiliated with Addo or Twoday."

## Before you finish

- Open every prototype screen (`?screen=home|overview|sent|templates|upload|reading|editor|guided|test|publish|done|signer|responses|integrations|plan`) and every design-system page; the console must be clean.
- If you changed a component, update its page in `design-system/ds.js` and the changelog there.
- Commit messages: imperative subject, a short body saying why.

## Engineering

- Stack and framework: _to be filled in by the Addo Forms team_.
- Component naming and file structure: _to be filled in_.
- Tests that must pass before staging: _to be filled in_.
- Release: staging first; production behind a flag, starting with 15% of customers.
