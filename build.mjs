/* ==========================================================================
   Insiyab · build
   ==========================================================================

   You get a build step; the people using the library do not. This concatenates
   src/css/*.css in filename order into one stylesheet, copies the script and the
   fonts, and writes a minified stylesheet beside them.

   No dependencies, on purpose: `node build.mjs` and nothing else. A release
   pipeline that needs installing is one more reason the two-file promise quietly
   stops being true.

     node build.mjs            build into dist/
     node build.mjs --check    build, verify, write nothing

   Run it from the repository root.
   ========================================================================== */

import { readFile, writeFile, mkdir, readdir, copyFile, rm } from 'node:fs/promises';
import { join, basename } from 'node:path';
import vm from 'node:vm';
import { buildSite } from './demo/src/site.mjs';

const CHECK = process.argv.includes('--check');
const SRC_CSS = 'src/css';
const SRC_JS = 'src/js/insiyab.js';
const FONTS = 'fonts';
const DIST = 'dist';

const problems = [];
const fail = (msg) => problems.push(msg);

/* --------------------------------------------------------------------------
   The dark palette, written once and shipped twice.

   src/css/03-tokens-dark.css carries exactly one rule, keyed on the explicit
   attribute. The library also has to follow the operating system when the user
   has expressed no preference, and CSS has no way to give one declaration block
   two homes — so the block is duplicated here instead of by hand. Duplicating
   per-theme values by hand is how the segmented control broke in the source
   sheet: four copies, two per theme, and one of them got missed.

   The copy is emitted with its comments stripped. They are already above the
   original twenty lines up, and repeating them would nearly double the file for
   no reader's benefit.
   -------------------------------------------------------------------------- */

const DARK_SELECTOR = ':root[data-ins-theme="dark"]';

function expandDark(css, file) {
  const open = `${DARK_SELECTOR} {`;
  const start = css.indexOf(open);
  if (start === -1) {
    fail(`${file}: expected a rule for ${DARK_SELECTOR} and found none — the dark theme would only work when explicitly set.`);
    return css;
  }
  if (css.indexOf(open, start + 1) !== -1) {
    fail(`${file}: found more than one ${DARK_SELECTOR} rule. The build duplicates exactly one; merge them.`);
    return css;
  }

  /* The block contains no nested braces — only comments, rgba() and
     linear-gradient() — so the first closing brace in column zero ends it. If
     that ever stops being true this assertion is what will say so. */
  const end = css.indexOf('\n}', start);
  if (end === -1) {
    fail(`${file}: the ${DARK_SELECTOR} rule has no closing brace in column zero.`);
    return css;
  }

  const body = css.slice(start + open.length, end);
  if (body.includes('{')) {
    fail(`${file}: the dark rule now contains a nested block, which this duplication cannot handle safely.`);
    return css;
  }

  const declarations = body
    .replace(/\/\*[\s\S]*?\*\//g, '')          /* the comments live above the original */
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => `    ${line}`)
    .join('\n');

  const media = [
    '',
    '/* The same block, reached by the operating system instead of by an explicit',
    '   choice. Emitted by build.mjs from the rule above — do not edit it here, and',
    '   do not hand-write a third copy. `:not([data-ins-theme="light"])` is what lets',
    "   a user who has chosen light keep it on a machine set to dark: the explicit",
    '   attribute always wins over the preference. */',
    '@media (prefers-color-scheme: dark) {',
    '  :root:not([data-ins-theme="light"]) {',
    declarations,
    '  }',
    '}'
  ].join('\n');

  return `${css.slice(0, end + 2)}\n${media}\n${css.slice(end + 2)}`;
}

/* --------------------------------------------------------------------------
   The component rules, twinned the same way.

   The palette is not the only thing that changes in the dark: nineteen rules in
   the components are keyed on `:root[data-ins-theme="dark"]` too — the select's
   chevron, the shell title, the active sidebar link, the glass sheen. Duplicating
   only the palette left every one of them light on a machine set to dark with no
   explicit choice made: 240 painted differences across nine demo pages, measured
   against the same pages with dark chosen by hand.

   So each such rule gets a twin for the operating system, emitted directly after
   it — inside the same `@supports` block when it sits in one — so it keeps its
   place in the cascade. `:root:not([data-ins-theme="light"])` has exactly the
   specificity of `:root[data-ins-theme="dark"]`, so the twin also wins and loses
   exactly where the original does. Only the dark selectors of a list are twinned.

   Comments and strings are masked before any brace is looked for, so a `{` or a
   `;` inside a `url("data:...")` or a comment cannot be mistaken for structure. A
   dark rule with a nested block in it fails the build rather than being guessed at.
   -------------------------------------------------------------------------- */

const OS_DARK_SELECTOR = ':root:not([data-ins-theme="light"])';

/* The same text, with every comment and string blanked to spaces: same length, so
   an index into one is an index into the other. */
function masked(css) {
  let out = '';
  let i = 0;
  while (i < css.length) {
    if (css[i] === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2);
      const stop = end === -1 ? css.length : end + 2;
      out += css.slice(i, stop).replace(/[^\n]/g, ' ');
      i = stop;
    } else if (css[i] === '"' || css[i] === "'") {
      let j = i + 1;
      while (j < css.length && css[j] !== css[i]) j += (css[j] === '\\' ? 2 : 1);
      out += ' '.repeat(Math.min(j + 1, css.length) - i);
      i = j + 1;
    } else {
      out += css[i++];
    }
  }
  return out;
}

/* A selector list, split on its top-level commas only — `:is(a, b)` is one. */
function splitSelectors(prelude) {
  const out = [];
  let depth = 0, cur = '';
  for (const ch of prelude) {
    if (ch === '(' || ch === '[') depth++;
    if (ch === ')' || ch === ']') depth--;
    if (ch === ',' && depth === 0) { out.push(cur); cur = ''; } else cur += ch;
  }
  out.push(cur);
  return out.map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
}

function twinDarkRules(css, file) {
  const m = masked(css);
  const starts = new Set();
  /* Found in the original text — the selector's own `"dark"` is a string, and the
     masked copy has blanked it — and kept only where the masked copy still has the
     colon, which is to say outside a comment. */
  for (let at = css.indexOf(DARK_SELECTOR); at !== -1; at = css.indexOf(DARK_SELECTOR, at + 1)) {
    if (m[at] !== ':') continue;
    let s = at;
    while (s > 0 && !'{};'.includes(m[s - 1])) s--;
    starts.add(s);
  }

  const twins = [];
  for (const s of starts) {
    const open = m.indexOf('{', s);
    const close = m.indexOf('}', open);
    const inner = m.indexOf('{', open + 1);
    if (open === -1 || close === -1) { fail(`${file}: a ${DARK_SELECTOR} rule has no block.`); continue; }
    if (inner !== -1 && inner < close) {
      fail(`${file}: a ${DARK_SELECTOR} rule contains a nested block, which the OS-dark twin cannot copy safely.`);
      continue;
    }
    const selectors = splitSelectors(css.slice(s, open).replace(/\/\*[\s\S]*?\*\//g, ''))
      .filter((sel) => sel.includes(DARK_SELECTOR))
      .map((sel) => sel.split(DARK_SELECTOR).join(OS_DARK_SELECTOR));
    const first = s + m.slice(s).search(/\S/);
    const indent = css.slice(css.lastIndexOf('\n', first) + 1, first).replace(/\S/g, '');
    const declarations = css.slice(open + 1, close)
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .split('\n').map((line) => line.trim()).filter(Boolean)
      .map((line) => `${indent}    ${line}`).join('\n');
    twins.push({
      at: close + 1,
      text: [
        '',
        `${indent}/* The rule above, for an OS set to dark — emitted by build.mjs. */`,
        `${indent}@media (prefers-color-scheme: dark) {`,
        `${indent}  ${selectors.join(`,\n${indent}  `)} {`,
        declarations,
        `${indent}  }`,
        `${indent}}`
      ].join('\n')
    });
  }

  let out = css;
  for (const t of twins.sort((a, b) => b.at - a.at)) out = out.slice(0, t.at) + t.text + out.slice(t.at);
  return { css: out, count: twins.length };
}

/* --------------------------------------------------------------------------
   Minify: comments out, whitespace collapsed, and nothing else.

   Deliberately not a real minifier. Rewriting punctuation — dropping the space
   after a colon, collapsing the last semicolon in a block — is where a
   hand-rolled one breaks a selector like `html[dir="ltr"] :is(h1, h2, h3)`, and
   a stylesheet that is 8% smaller and subtly wrong is a bad trade. Comments are
   most of the weight in these files anyway, and gzip does the rest.
   -------------------------------------------------------------------------- */

/* A single pass that knows where it is. The first version of this tried to find
   strings with a regex and check them for comment markers, and it was wrong in
   both directions: `a date input's own picker` inside a comment looks exactly
   like the start of a quoted string, so prose with an apostrophe in it tripped
   the guard, while a genuine `/*` inside a real string would still have slipped
   through once the comment strip ran. Tracking the state is both simpler and
   actually correct — and it is the only way to collapse whitespace without
   collapsing it inside a font-family name too. */
function minify(css) {
  let out = '';
  let i = 0;
  const n = css.length;

  while (i < n) {
    const c = css[i];

    /* A comment: consume to the terminator, emit nothing. */
    if (c === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2);
      if (end === -1) {
        fail('minify: unterminated comment in the built stylesheet.');
        return css;
      }
      i = end + 2;
      continue;
    }

    /* A string: emit verbatim, escapes included. Whitespace inside it is content
       ("Cascadia Mono" is two words) and comment markers inside it are content
       too, which is exactly the case the old regex could not see. */
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < n && css[j] !== c) j += (css[j] === '\\' ? 2 : 1);
      if (j >= n) {
        fail(`minify: unterminated ${c === '"' ? 'double' : 'single'}-quoted string.`);
        return css;
      }
      out += css.slice(i, j + 1);
      i = j + 1;
      continue;
    }

    /* Runs of whitespace become one space. Not removed outright: the space in
       `html[dir="ltr"] :is(h1, h2, h3)` is a descendant combinator, and dropping
       it silently changes which elements the rule matches. */
    if (c === ' ' || c === '\t' || c === '\n' || c === '\r' || c === '\f') {
      let j = i;
      while (j < n && /\s/.test(css[j])) j++;
      if (out && !out.endsWith(' ')) out += ' ';
      i = j;
      continue;
    }

    out += c;
    i++;
  }

  return out.trim();
}

/* --------------------------------------------------------------------------
   Sanity checks on the built stylesheet. Cheap, and each one has cost a render
   at some point.
   -------------------------------------------------------------------------- */

function verify(css) {
  const bare = css.replace(/\/\*[\s\S]*?\*\//g, '');

  const open = (bare.match(/{/g) || []).length;
  const close = (bare.match(/}/g) || []).length;
  if (open !== close) fail(`unbalanced braces in the built stylesheet: ${open} open, ${close} close.`);

  /* The rename is the whole point of the extraction; a survivor means a rule is
     reading a token that no longer exists, which fails silently. */
  const leftovers = [...new Set(bare.match(/--(?:dk|bs|tone|net|sweep|shell)-[a-z0-9-]+/g) || [])];
  if (leftovers.length) fail(`un-renamed tokens still referenced: ${leftovers.join(', ')}`);

  /* Every var() that is read must also be declared somewhere in the bundle. An
     undefined custom property makes the whole declaration invalid at
     computed-value time, so the rule simply does nothing and says nothing — which
     is exactly how three shadows in the source sheet were dead for months. */
  const declared = new Set((bare.match(/--ins-[a-z0-9-]+(?=\s*:)/g) || []));
  const used = new Set((bare.match(/var\(\s*(--ins-[a-z0-9-]+)/g) || [])
    .map((m) => m.replace(/var\(\s*/, '')));
  const undeclared = [...used].filter((name) => !declared.has(name));
  if (undeclared.length) fail(`var() reads tokens nothing declares: ${undeclared.join(', ')}`);

  /* The same failure class one level up: an `animation` naming a keyframe set that
     does not exist is not an error, it simply does nothing — and it does nothing
     silently, which is how a component ends up with no entrance and nobody notices
     for a release. Cheap to check, given the parts are concatenated in one order and
     a keyframe defined in a later file is still in scope for an earlier rule. */
  const frames = new Set((bare.match(/@keyframes\s+([A-Za-z0-9_-]+)/g) || [])
    .map((m) => m.replace(/@keyframes\s+/, '')));
  const animated = new Set();
  for (const decl of bare.match(/animation(?:-name)?\s*:[^;}]+/g) || []) {
    for (const word of decl.split(':')[1].split(/[,\s]+/)) {
      /* Anything that is not a time, a count, a function or a keyword is a name. */
      if (/^ins-[A-Za-z0-9_-]+$/.test(word)) animated.add(word);
    }
  }
  const missing = [...animated].filter((name) => !frames.has(name));
  if (missing.length) fail(`animation names keyframes nothing defines: ${missing.join(', ')}`);

  /* Ambient motion is the one thing this design cannot afford — see the measurement
     in 18-motion.css. Two exceptions, both meaning "waiting". */
  const ALLOWED_INFINITE = ['ins-skel', 'ins-spin'];
  for (const decl of bare.match(/animation[^;}]*infinite[^;}]*/g) || []) {
    if (!ALLOWED_INFINITE.some((name) => decl.includes(name))) {
      fail(`an infinite animation outside the skeleton and the spinner: ${decl.trim()}`);
    }
  }

  return { open, declared: declared.size, used: used.size, frames: frames.size };
}

/* -------------------------------------------------------------------------- The brand on one element. `Insiyab.brand(hex, { scope: el })` writes the eleven brand tokens on an element instead of the root, for a preview of a colour that is not the page's. Those eleven are not the whole story: a dozen more are built *from* them on :root (`--ins-tone-brand-bg: rgba(var(--ins-primary-rgb), .12)`, the glows, the focus ring), and a custom property is resolved where it is declared, so on :root they keep the page's colour whatever the element under them says. The scope has to declare them again, with the same values, for them to be resolved there. Written by hand that would be a second copy of every brand-built token, the copy the dark palette's twin above exists to avoid. So it is computed: every token in 02/03 whose value reaches a brand token, directly or through another, light and dark, under `.ins-brand-scope`, which brand() adds to the element. -------------------------------------------------------------------------- */

const NL = '\n';
const BRAND_TOKENS = ['primary', 'primary-dark', 'primary-darker', 'primary-rgb', 'grad-rgb', 'accent-rgb',
  'on-primary', 'primary-mid', 'on-primary-mid', 'wash-1', 'wash-2'];

async function brandScopeRule() {
  const tokens = async (file) => new Map([...(await readFile(join(SRC_CSS, file), 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '')
    .matchAll(/--ins-([a-z0-9-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
  const light = await tokens('02-tokens.css');
  const dark = await tokens('03-tokens-dark.css');
  const base = new Set(BRAND_TOKENS);
  for (const name of base) if (!light.has(name)) fail(`brand scope: --ins-${name} is not declared in 02-tokens.css.`);
  const reads = (value) => [...value.matchAll(/var\(\s*--ins-([a-z0-9-]+)/g)].map((m) => m[1]);
  const built = (set) => {
    const out = new Set();
    for (let grew = true; grew;) {
      grew = false;
      for (const [name, value] of set) {
        if (base.has(name) || out.has(name)) continue;
        if (reads(value).some((r) => base.has(r) || out.has(r))) { out.add(name); grew = true; }
      }
    }
    return out;
  };
  const names = [...new Set([...built(light), ...built(new Map([...light, ...dark]))])].filter((n) => light.has(n)).sort();
  if (!names.length) fail('brand scope: no token is built from the brand tokens, which cannot be right.');
  const block = (selector, map) => [`${selector} {`, ...names.filter((n) => map.has(n)).map((n) => `  --ins-${n}: ${map.get(n)};`), '}'].join(NL);
  return [
    '/* The brand on one element: the tokens built from the brand tokens, declared again',
    '   where `Insiyab.brand(hex, { scope })` put its own. Emitted by build.mjs from',
    '   02-tokens.css and 03-tokens-dark.css; do not edit it here. */',
    block('.ins-brand-scope', light),
    block(`${DARK_SELECTOR} .ins-brand-scope`, dark),
    ''
  ].join(NL);
}

/* -------------------------------------------------------------------------- */

const files = (await readdir(SRC_CSS)).filter((f) => f.endsWith('.css')).sort();
if (!files.length) fail(`${SRC_CSS}: no stylesheets found.`);

const parts = [];
let darkTwins = 0;
for (const file of files) {
  let css = await readFile(join(SRC_CSS, file), 'utf8');
  if (file.includes('tokens-dark')) {
    css = expandDark(css, file);
  } else {
    const twinned = twinDarkRules(css, file);
    css = twinned.css;
    darkTwins += twinned.count;
  }
  parts.push(css.trimEnd());
  if (file.includes('tokens-dark')) {
    const scope = twinDarkRules(await brandScopeRule(), 'brand scope');
    darkTwins += scope.count;
    parts.push(scope.css.trimEnd());
  }
}

const pkg = JSON.parse(await readFile('package.json', 'utf8'));
const banner = `/*! Insiyab UI v${pkg.version} · ${pkg.homepage || 'insiyab'} · Apache-2.0 (fonts: OFL 1.1, see fonts/LICENSE-*.txt) */\n`;

const css = banner + parts.join('\n\n') + '\n';

/* The version is written once, in package.json, and stamped into the script here.
   The source declares `var VERSION = 'dev';` — exactly that line, exactly once — so
   a script read unbuilt says so, and a built one can never disagree with the
   package it shipped in. */
const VERSION_LINE = "var VERSION = 'dev';";
const source = await readFile(SRC_JS, 'utf8');
const versionLines = source.split(VERSION_LINE).length - 1;
if (versionLines !== 1) fail(`${SRC_JS}: expected \`${VERSION_LINE}\` exactly once for the build to stamp, found ${versionLines}.`);
const js = banner + source.replace(VERSION_LINE, `var VERSION = '${pkg.version}';`);

/* insiyab-boot.js: the `boot{ … }boot` regions of the script, for a sync tag in <head> while insiyab.js is deferred. */
const bootParts = [...js.matchAll(/\/\* boot\{ \*\/\r?\n([\s\S]*?)\/\* \}boot \*\//g)].map((m) => m[1]);
if (!bootParts.length) fail(`${SRC_JS}: no boot{ … }boot regions found.`);
const bootBody = bootParts.join('\n').replace(/\/\*[\s\S]*?\*\//g, '').split(/\r?\n/).filter((l) => l.trim()).join('\n');
const boot = banner + "(function (window, document) {\n  'use strict';\n" + bootBody +
  "\n  earlyPaint(false);\n  window.InsiyabBoot = { version: VERSION };\n}(window, document));\n";
try { new vm.Script(boot, { filename: 'insiyab-boot.js' }); } catch (e) { fail(`insiyab-boot.js does not parse: ${e.message}`); }

// The stylesheet's brand defaults are brand()'s own output for the default primary, so a changed shift in the script shows up here.
await (async () => {
  const stub = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : stub), apply: () => stub, construct: () => stub, set: () => true, has: () => true });
  const context = vm.createContext({ window: stub, document: stub });
  let derive;
  try { vm.runInContext(bootBody + '\n;globalThis.__derive = derive;', context); derive = context.__derive; } catch (e) { fail(`brand defaults: the boot code does not run on its own: ${e.message}`); return; }
  const derived = Object.keys(derive('#4C1D95', 'light')).join(', ');
  if (derived !== BRAND_TOKENS.join(', ')) fail(`brand scope: brand() derives ${derived}, but build.mjs lists ${BRAND_TOKENS.join(', ')}.`);
  const tokensOf = async (file) => {
    const text = (await readFile(join(SRC_CSS, file), 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '');
    return Object.fromEntries([...text.matchAll(/--ins-([a-z0-9-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
  };
  const light = await tokensOf('02-tokens.css');
  const dark = { ...light, ...(await tokensOf('03-tokens-dark.css')) };
  for (const [theme, set] of [['light', light], ['dark', dark]]) {
    const want = derive(set.primary, theme);
    for (const [name, value] of Object.entries(want)) {
      if ((set[name] || '').toLowerCase() !== String(value).toLowerCase()) fail(`brand defaults: --ins-${name} on ${theme} is ${set[name] || 'missing'}, brand() derives ${value} from ${set.primary}.`);
    }
  }
})();
const min = banner + minify(css);

/* Plugins: one file per plugin in src/plugins/, shipped beside the core as
   dist/plugins/insiyab-<name>.js (and .css, with a minified copy, when a plugin
   has styles). Each is loaded after insiyab.js and registers itself with it; none
   is part of the two files, so a page pays only for the plugins it loads. */
const SRC_PLUGINS = 'src/plugins';
const plugins = [];
/* A plugin's stylesheet is held to the core's rules: an explicit-dark rule gets its
   OS-dark twin, and every token it reads must be declared — by the core, which is
   always loaded under it, or by the plugin itself. */
const coreTokens = new Set(css.replace(/\/\*[\s\S]*?\*\//g, '').match(/--ins-[a-z0-9-]+(?=\s*:)/g) || []);
for (const file of (await readdir(SRC_PLUGINS).catch(() => [])).sort()) {
  const ext = file.slice(file.lastIndexOf('.'));
  if (ext !== '.js' && ext !== '.css') continue;
  const base = `insiyab-${file.slice(0, -ext.length)}`;
  let source = await readFile(join(SRC_PLUGINS, file), 'utf8');
  if (ext === '.css') {
    source = twinDarkRules(source, file).css;
    const bare = source.replace(/\/\*[\s\S]*?\*\//g, '');
    const own = new Set(bare.match(/--ins-[a-z0-9-]+(?=\s*:)/g) || []);
    const unread = [...new Set((bare.match(/var\(\s*(--ins-[a-z0-9-]+)/g) || []).map((m) => m.replace(/var\(\s*/, '')))]
      .filter((name) => !coreTokens.has(name) && !own.has(name));
    if (unread.length) fail(`${SRC_PLUGINS}/${file}: var() reads tokens nothing declares: ${unread.join(', ')}`);
  }
  const text = banner + source;
  plugins.push({ name: base + ext, text });
  if (ext === '.css') plugins.push({ name: `${base}.min.css`, text: banner + minify(source) });
}

const stats = verify(css);

if (problems.length) {
  console.error('\nbuild failed:\n');
  for (const p of problems) console.error(`  · ${p}`);
  console.error('');
  process.exit(1);
}

const kb = (s) => `${(Buffer.byteLength(s) / 1024).toFixed(1)} KB`;

/* The demo site is built from the same run, so a library change and the pages
   that document it can never drift a build apart. Its checks — a page missing
   from the list, a link to a page that does not exist, an unclosed example —
   fail the build exactly as a broken stylesheet does. */
const site = await buildSite({ check: CHECK, version: pkg.version });
if (site.problems.length) {
  console.error('\ndemo site failed:\n');
  for (const p of site.problems) console.error(`  · ${p}`);
  console.error('');
  process.exit(1);
}

if (CHECK) {
  console.log(`check passed · ${files.length} parts · ${stats.declared} tokens declared, ${stats.used} read · ${darkTwins} OS-dark twins`);
  console.log(`               insiyab.css ${kb(css)} · min ${kb(min)} · insiyab.js ${kb(js)}`);
  console.log(`               plugins: ${plugins.map((p) => p.name).join(', ') || 'none'}`);
  console.log(`               demo: ${site.pages} pages`);
  process.exit(0);
}

await rm(DIST, { recursive: true, force: true });
await mkdir(join(DIST, 'fonts'), { recursive: true });

await writeFile(join(DIST, 'insiyab.css'), css, 'utf8');
await writeFile(join(DIST, 'insiyab.min.css'), min, 'utf8');
await writeFile(join(DIST, 'insiyab.js'), js, 'utf8');
await writeFile(join(DIST, 'insiyab-boot.js'), boot, 'utf8');
if (plugins.length) {
  await mkdir(join(DIST, 'plugins'), { recursive: true });
  for (const p of plugins) await writeFile(join(DIST, 'plugins', p.name), p.text, 'utf8');
}

/* The fonts ship with the package because insiyab.css asks for them by relative
   path, and the licences ship because the OFL requires them to travel along. */
for (const font of await readdir(FONTS)) {
  await copyFile(join(FONTS, font), join(DIST, 'fonts', basename(font)));
}

console.log(`built dist/ · ${files.length} parts · ${stats.declared} tokens declared, ${stats.used} read`);
console.log(`  insiyab.css      ${kb(css)}`);
console.log(`  insiyab.min.css  ${kb(min)}`);
console.log(`  insiyab.js       ${kb(js)}`);
console.log(`  insiyab-boot.js  ${kb(boot)}`);
console.log(`  fonts/           ${(await readdir(join(DIST, 'fonts'))).length} files`);
for (const p of plugins) console.log(`  plugins/${p.name.padEnd(8)} ${kb(p.text)}`);
console.log(`  demo/            ${site.pages} pages`);
console.log('\nnote: insiyab.js is shipped unminified — a hand-rolled JS minifier is not');
console.log('      worth the risk, and a real one would break the no-dependencies rule.');
