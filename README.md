<div dir="rtl">

<img src="brand/mark-256.png" width="88" height="88" alt="شعار انسياب">

# انسياب · Insiyab UI

**مكتبة واجهات تليق بالعربية، يصفو زجاجها وينساب خطها.**

*الانسياب* جريان الشيء في يسر بلا عائق، وهو ما تطمح إليه المكتبة في مظهرها
وفي العمل بها معًا.

تقوم المكتبة على الكتابة من اليمين إلى اليسار أصلًا لا إضافة، فلا ملف يعكس الصفحة
ولا قواعد تتجاوز `[dir=rtl]`. وخطوطها العربية واللاتينية مستضافة معها ومقسمة بـ
`unicode-range`، فلا تحمل الصفحة العربية من الخط إلا حروفها.

تجد كل مكوّناتها بأمثلتها في [صفحة العرض](https://mohammad-diab.github.io/insiyab-ui/demo/).

أضف هذه الوسوم إلى صفحتك، دون أدوات بناء ولا إطار عمل:

</div>

```html
<link rel="stylesheet" href="insiyab/insiyab.css">
<script src="insiyab/insiyab-boot.js"></script>
<script src="insiyab/insiyab.js" defer></script>
```

<div dir="rtl">

ولا حاجة بعدها إلى أي استدعاء.

</div>

---

> **Status: 0.7.1.** The core is in place: the application shell, the layout,
> type and utility layer, the components an application form or dashboard needs
> (pickers, steps and confirmation included), and a motion layer across all of
> them. The demo is a documentation site — one page per topic, in Arabic, inside
> the shell, with every example's markup printed under it, and a set of page
> templates (a dashboard, a list page, a detail page, settings, a review against
> criteria, a timed multi-step form, an error page, a login) built from the
> library's parts alone. Eighteen plugins: the Hijri calendar, the command palette,
> the one-time code, the phone number, the birth date, file upload, scrollspy, the timeline, the
> tree, the color picker, the carousel, charts, the month calendar, the sortable list,
> the picture viewer, the searchable pick, repeatable rows and the rich-text editor.
> Two wrappers cover the same classes: React components in
> [packages/react](packages/react/README.md), and Jinja macros in
> [packages/jinja](packages/jinja/README.md). The React package is on npm as
> `@insiyab/react`; the Jinja one lives in this repository and is not published. See [IDEA.md](IDEA.md) for the plan and the reasoning behind every decision.
>
> This README is still English-first. The docs, demo and marketing lead in Arabic
> by design — the demo site already does — and the rest is a writing job worth
> doing properly once the vocabulary has fully settled rather than twice.

## Getting started

The library is on npm as `insiyab`. Install it, or take the files from jsDelivr, or
copy them by hand; the files are the same three either way.

```sh
npm install insiyab      # the files are in node_modules/insiyab/dist/
```

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/insiyab@0.7.1/dist/insiyab.css">
<script src="https://cdn.jsdelivr.net/npm/insiyab@0.7.1/dist/insiyab-boot.js"></script>
<script src="https://cdn.jsdelivr.net/npm/insiyab@0.7.1/dist/insiyab.js" defer></script>
```

From jsDelivr the fonts come along on their own: the stylesheet asks for `fonts/`
beside it, and that is `dist/fonts/` in the same package. The plugins are under
`dist/plugins/` at the same address.

For a local copy, put what is in `dist/` into an `insiyab/` folder of its own, and
reference the first two:

```
your-project/
└── insiyab/
    ├── insiyab.css        ← or insiyab.min.css
    ├── insiyab-boot.js    ← in <head>, before first paint
    ├── insiyab.js         ← with defer
    ├── fonts/             ← 16 .woff2 files + their licenses
    └── plugins/           ← optional: only the ones you use
```

```html
<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">

  <link rel="stylesheet" href="insiyab/insiyab.css">
  <script src="insiyab/insiyab-boot.js"></script>
  <script src="insiyab/insiyab.js" defer></script>
</head>
<body>
  <div class="ins-glass" style="padding:20px">مرحبًا</div>
</body>
</html>
```

That is the whole setup. Three things are worth knowing about it:

**A small boot script in `<head>`, the rest deferred.** `insiyab-boot.js` (about
6 KB) runs before the first paint: it restores the theme, the sidebar state and the
brand color, so no page load flashes the wrong theme. `insiyab.js` and every plugin
load with `defer`, so they never hold up the page, and run in order after it. Page
code that calls `Insiyab` straight away goes in a deferred file after the library,
or inside `DOMContentLoaded`. The old single tag, `insiyab.js` in `<head>` with no
`defer`, still works exactly as before.

**There is no init call.** Events are delegated from the document, so a
`data-ins-*` element added to the page an hour later works with no help.
`Insiyab.init()` exists only for the few things that build DOM rather than listen
to it.

**The CSS is useful on its own.** Every static component works from the
stylesheet alone; the JavaScript is purely additive, for the parts that move.

### The fonts

`insiyab.css` asks for `fonts/` by relative path, so keep the folder beside the
stylesheet. Drop in only the CSS and you still get a working page — just the
fallback stack instead of the typography.

They are self-hosted rather than loaded from a CDN on purpose: a blocked or slow
font CDN means a page rendered in a fallback serif, and that happens on the
connections this library is published for. All three faces are
[SIL Open Font License 1.1](fonts/) — Tajawal, Inter and Cause — and their
licenses ship in `fonts/` because the OFL requires the license to travel with the
font.

## Theming

### One color

```html
<html data-ins-primary="#0F766E">
```

```js
Insiyab.brand('#0F766E');
```

Either one derives and applies the rest: the rgb triplet, the gradient end-stop,
the readable text shade and both page washes. The whole system tints from there —
shadows, glows, tints, focus rings, the page ground.

The label color on a filled surface is **measured, not assumed**. Hardcoding
white is a real failure for a mid-tone brand: white on a mid gold is about 2.4:1.
So `brand()` takes whichever of white and near-black actually measures better,
and then shifts the gradient's second stop *away* from that label — which means
the whole fill carries its own label by construction rather than by luck.

If you are using the CSS without the JavaScript, set the six brand tokens by hand
instead. Nothing else changes.

### A second color, saved, or on one element

```html
<html data-ins-primary="#0A7F5C" data-ins-accent="#2E7BF6">
```

```js
Insiyab.brand('#0A7F5C', { accent: '#2E7BF6' });                 // the accent: orbs, page mesh, second wash
Insiyab.brand('#0A7F5C', { accent: '#2E7BF6', persist: true });  // saved: painted before first paint next visit
Insiyab.brand('#B31F48', { scope: '#preview' });                 // one element, the page's brand untouched
Insiyab.brand(null);                                             // back to the stylesheet's colors, and forget the saved one
```

The accent is decorative only — nothing is read on top of it — so it is taken as
given and survives every theme change. Without one it is the gradient's end stop,
as before. A brand saved with `persist: true` is read by `insiyab-boot.js` before
the first paint and wins over `data-ins-primary`, so a brand that arrives from the
server after sign-in does not flash the default on the next visit; every later
`brand()` call updates it until `persist: false` or `brand(null)`.

`scope` writes the tokens on that element and adds `ins-brand-scope`, which
re-declares the dozen tokens built from the brand (`--ins-tone-brand-bg`, the glows,
the focus ring) so they resolve there. That rule is generated by `build.mjs` from the
token files, in both themes. `brand(null, { scope })` takes it off.

### Touch density

On a touch screen (`pointer: coarse`) the toolbar control, the small button, the
icon button, the close button, pagination pages and menu items are 44px high.
`data-ins-density="touch"` forces that on any pointer, `data-ins-density="compact"`
keeps the desk sizes on a touch screen; either goes on `<html>` or on any part of
the page. The field height (46px) does not change.

### Tones of your own

A pill and a badge paint from `--ins-mark`, `--ins-mark-bg` and `--ins-mark-bd`.
Besides `ok`, `warn`, `bad`, `info`, `brand` and `mute`, there are eight category
tones (`ins-pill--cat-1` … `--cat-8`, the same on `.ins-badge`), each readable in
both themes. For more, declare the three per theme and set them from a class:

```css
:root { --app-rose: #9F1239; --app-rose-bg: rgba(225, 29, 72, .10); --app-rose-bd: rgba(225, 29, 72, .20); }
:root[data-ins-theme="dark"] { --app-rose: #FDA4AF; --app-rose-bg: rgba(225, 29, 72, .18); --app-rose-bd: rgba(225, 29, 72, .28); }
/* and the same dark three under @media (prefers-color-scheme: dark) { :root:not([data-ins-theme="light"]) { … } } */
.tone-rose { --ins-mark: var(--app-rose); --ins-mark-bg: var(--app-rose-bg); --ins-mark-bd: var(--app-rose-bd); }
```

`<span class="ins-pill tone-rose">` — the library's defaults sit at zero
specificity, so the class wins wherever it is written.

### Light and dark

The library follows the operating system by default. An explicit choice wins over
it and is remembered:

```html
<button data-ins-theme-toggle>تبديل الوضع</button>
<button data-ins-theme-toggle="system">اتبع النظام</button>
```

```js
Insiyab.theme();          // 'light' | 'dark' — what the user is actually seeing
Insiyab.theme('dark');    // set, and remember
Insiyab.theme('system');  // forget, and follow the OS again
Insiyab.toggleTheme();
```

Dark is a second palette that was designed as one, not an inversion of the first.
Naive inversion of white-alpha glass gives milky gray panels with glaring white
rims; here the rim drops from 85% to 10%, the frost desaturates from 140% to
120%, the shadows go darker *and* stronger, the tints roughly double, and the
brand's readable shade flips direction entirely.

Pressing a `data-ins-theme-toggle` switch shows the change: the new palette grows
as a circle out of the switch until it covers the page. It is a View Transition,
so the browser animates two snapshots of the page rather than a transition on
every element. It costs the same whatever is on screen, and it covers gradients,
shadows and masks that a color transition cannot. Browsers without View
Transitions, reduced motion and `data-ins-fx="off"` all get the instant flip, and
so does `Insiyab.theme()`, which has no switch for the circle to start from.

## What is in it

The demo is online at <https://mohammad-diab.github.io/insiyab-ui/demo/> (or run
`node serve.mjs` for a local copy) — every component below has its own page
there, in Arabic, in both themes, with the markup of each example under it.

| Group | Classes |
|---|---|
| **Surfaces** | `.ins-glass` · `.ins-glass-inner` · `.ins-card` (a cover across its top with `.ins-card-media`, the text under it in `.ins-card-body`) · `.ins-panel` (`-head`, `-title`, `-ico`, `-body`, `-foot`, `-note`, `--alert`, `--open`) · `.ins-media` (a video or an embedded page at its ratio, shimmering until it loads) · `data-ins-ratio` (`4/3`, `1`, `21/9`; 16:9 without it) |
| **Data** | `.ins-table` (+ `-wrap`, `-wrap--sticky`, `-wrap--pin`, `-wrap--stack` (each row a card below 40rem, its values labelled by `data-label` on their cells); sections under `tr.ins-table-group` headings; a row that opens in place with `.ins-table-expand` in a `.ins-table-toggle` cell and a `tr.ins-table-detail` under it; a pressable `tr.is-clickable`; loading rows `tr.ins-table-skel`; a selected row via `aria-selected="true"`, `aria-current` or `.is-selected`; sortable columns via `th[data-ins-sort]`; a checkbox column `.ins-table-check` with `data-ins-select` and a `.ins-bulkbar`; editable cells via `data-ins-edit`; a cell's tone via `data-ins-tone` on a `td`, laid over the row's fill) · `.ins-stat` (6 tones, 3 sizes; `-trend`) · `.ins-delta` (`--up`, `--down`, `--flat`, `--invert`; `-ref`) · `.ins-pill` · `.ins-badge` · `.ins-money` · `.ins-num` · `.ins-avatar` (+ `.ins-avatars` group, `--more`) · `.ins-list` (`-item`, `-text`, `-title`, `-desc`, `-end`; items can be links) · `.ins-dl` (`--grid`) · `.ins-comment` (`-body`, `-head`, `-name`, `-time`, `-text`, `-actions`, `-replies`, `--own`) in `.ins-thread` · `.ins-numlist` (numbered items to move between: `-item` with `aria-current`, `--done`, `--right`, `--wrong`, `--flag`; a side list that folds by `.ins-numlist-fold`, or `--strip`, `--wrap`) · `.ins-meter` (a whole in parts: `.ins-meter-part` items with `data-ins-value` and the tones, `data-ins-max`, `--lg`) · generated content marked by `data-ins-generated` on any element (`.ins-generated`, `--icon`) |
| **Input** | `.ins-field` · `.ins-label` · `.ins-hint` · `.ins-input` / `.ins-select` (`--sm`, `--lg`; the open list styled like the menus where the browser allows `appearance: base-select`) · `.ins-textarea` · `.ins-check` (indeterminate via `data-ins-indeterminate`) · `.ins-switch` (+ `--card`, `-grid`) · `.ins-seg` · `.ins-search` · `.ins-input-group` + `.ins-addon` · `.ins-password-toggle` · a character or word counter via `data-ins-count` (`.ins-count`) · tile verdicts `.ins-tile--ok` / `--bad` and `--dense` · `.ins-switch--danger` · a blank inside running text `.ins-blank` (`--ok`, `--bad`) |
| **Pickers** | `.ins-combo` (`-list`, `-option`, `-empty`) · date and date range via `data-ins-date` (+ `.ins-date-btn`, `.ins-cal`) · time via `data-ins-time`, and a date with a time in one group (`data-ins-datetime`) · multi-select and tags `.ins-tags` (`-input`) · `.ins-chip` (`-x`; a filter chip with `data-ins-toggle`) in `.ins-chips` · `.ins-range` · number stepper `.ins-spin` in an `.ins-input-group` · `.ins-tile` (`-grid`, `-title`, `-desc`) for radio and checkbox cards · `.ins-matrix` (`--cards`, `-cell`, `-points`) with a total via `data-ins-sum`, a suggested choice via `data-ins-suggested` (`.ins-matrix-tag`; a row chosen otherwise is `.is-overridden`) |
| **Validation** | `aria-invalid="true"` · `:user-invalid` · `.ins-error` · `.ins-input--bad` / `.ins-select--bad` · `.ins-success` · `.ins-input--ok` · `.ins-req` · `form[data-ins-validate]` · `.ins-warning` (a warning that does not block the form) |
| **Buttons** | `.ins-btn` × `--primary` `--secondary` `--ghost[-danger/-success/-warning/-info]` `--success` `--danger` `--warning` `--info` `--bare`, × `--sm` `--lg` `--icon` `--full` `--lift` · toggle buttons via `data-ins-toggle` (`aria-pressed`) · `.ins-btn-group` (`--sm`; takes a split-button `.ins-pop`) · `.ins-close` (`--sm`, `--bare`) · busy `aria-busy="true"` (`data-ins-busy-press` keeps it pressable) · `--fab` (`--sm`, `--extended`) · `data-ins-dot` on any element |
| **Feedback** | `.ins-alert` (notched) · `.ins-toast` · `.ins-empty` · `.ins-progress` (native `<progress>`; `--sm`, `--lg`, `--ok`, `--warn`, `--bad`; indeterminate without `value`) · `.ins-ring` (`--lg`) · `.ins-skel` (`--text`, `--title`, `--circle`, `--block`) · `.ins-spinner` (`--sm`) · `.ins-loading` · `.ins-countdown` via `data-ins-countdown` (`--lg`; `data-ins-countdown-paused` waits; `data-ins-countdown-start`, `-stop`, `-restart` buttons drive it; `data-ins-countdown-pause-away` stops it while the window is away) · `.ins-save` (`data-ins-state`; `form[data-ins-autosave]`) · `.ins-progress-icon` (a ring that fills to `aria-valuenow`, or turns) · `.ins-gauge` (native `<meter>`; toned by its `low`, `high` and `optimum`; `--sm`, `--lg`) |
| **Overlay** | `.ins-dialog` (native `<dialog>`, `--sm`, `--lg`) · `.ins-drawer` (`--end`, `--bottom`) · `.ins-pop` (native `<details>`; hangs from the trigger's leading edge, `--end` for the trailing one; `-label`, `-item`, checkable items via `role="menuitemcheckbox|menuitemradio"`) · `.ins-pop-body--card` (+ `.ins-pop-title`, `.ins-pop-text`) · `.ins-tooltip` via `data-ins-tip` · confirmation via `data-ins-confirm` or `Insiyab.confirm()` |
| **Navigation** | `.ins-page-head` (`-text`) · `.ins-page-title` · `.ins-page-sub` · `.ins-page-actions` · `.ins-breadcrumb` · `.ins-tablist` · `.ins-tab` · `.ins-tabpanel` · `.ins-pagination` · `.ins-page` (`--prev`, `--next`) · `.ins-page-gap` · `.ins-navbar` (`--static`; `-brand`, `-toggle`, `-menu`, `-link`, `-end`) · `.ins-accordion` · `.ins-collapse` (`-body`) · `.ins-steps` (`-item`, `-label`; `--dots`, `--grid`; `.is-flagged`, `.is-error`) · `.ins-wizard` (`-body`, `-panel`, `-foot`, `-finish`) · `.ins-bottomnav` (`-item` with `aria-current`, `-ico`, `-label`, `-badge`) |
| **Shell** | `.ins-shell` · `.ins-shell-side` (brand, `-group`, `-link`, `-link-badge`, `-bottom`; a long name on two lines with `.ins-shell-brand--wrap`) · `.ins-topbar` · `.ins-zone` · `.ins-island` (`--icon`, `--title`, `--brand`) |
| **Layout** | `.ins-container` (`--narrow`, `--wide`) · `.ins-screen` (one card in the middle of the page) · `.ins-split` (`-pane`, `--v`; a dragged handle, kept by `data-ins-split`) · `.ins-viewer` (a document in a pane: `-bar`, `-title`, `-body`) · `.ins-brand` (`-name`, `-sub`) · `.ins-stack` · `.ins-row` · `.ins-cols-{2,3,4,6,12}` (+ `--fixed`) · `.ins-span-{2…12,full}` · `.ins-grid` · `.ins-toolbar` (its fields size to their content; `-grow` takes the rest) · `.ins-searchbar` |
| **Type** | `.ins-display` · `.ins-h1`–`.ins-h4` · `.ins-lead` · `.ins-eyebrow` · `.ins-prose` · `.ins-kbd` · `.ins-divider` (`--start`, `--v`) · `.ins-quote` (+ `-source`) · `.ins-ref` · `.ins-mark` (5 tones; `data-ins-note` ties it to a `.ins-note`) · `.ins-ico`, an icon from any set at the size of the text around it |
| **Utilities** | spacing `ins-{gap,m,mt,mb,ms,me,mx,my,p,pt,pb,ps,pe,px,py}-{0,1,2,3,4,5,6,8,12}` · flex `ins-flex`, `-wrap`, `ins-grow`, `ins-items-*`, `ins-self-*`, `ins-justify-*` · text `ins-text-{start,center,end,xs…xl,ok,warn,bad,info,brand}`, `ins-fw-*`, `ins-muted`, `ins-truncate`, `ins-clamp-{2,3}` · scroll `ins-scroll-smooth` · visibility `ins-hide-{below,above}-{sm,md,lg}`, `ins-hide-print`, `ins-print-only` |
| **Motion** | `[data-ins-reveal]` · `.ins-hoverable` · `.ins-anim-rise` · `.ins-anim-pop` · `.ins-anim-slide` |
| **Ground** | `.ins-orbs` / `.ins-orb-1..3` — injected for you; opt out with `data-ins-orbs="off"` |

Three things worth knowing about how these behave:

**Glass inside glass de-nests itself.** The inner surface drops its border,
shadow, sheen and blur automatically. A second frost over an already frosted
ground is what turns this design language to fog, so it is a rule at zero
specificity rather than a class anyone has to remember.

**The interactive components are built on platform elements.** The dialog is a
real `<dialog>` — Escape closes it, focus is trapped, and the top layer puts it
above every stacking context without a single `z-index`. The drawer is the same
element with an edge. The popover is a real `<details>`, so it opens and is
keyboard reachable with no script at all. **It does not close on Escape by
itself**: a bare `<details>` ignores Escape. Escape, the arrow keys, closing on choice and flipping at the
viewport edge all come from the script.

**The shell is two ideas.** The top bar is *islands, not a bar*: it is
transparent and holds floating glass pills, and frosts into a solid bar only once
the page scrolls under it. And the sidebar is glass rather than a brand-tinted
column — a tinted column becomes the second most saturated thing on screen after
the primary button, and then competes with it. Below 900px the sidebar becomes an
off-canvas drawer opened by `:target`, so it works with no JavaScript at all.

**Everything is namespaced** — classes `ins-`, tokens `--ins-*`, attributes
`data-ins-*`. Insiyab can be dropped into a page that already has Bootstrap or
Tailwind without a collision. (The dialog being `.ins-dialog` rather than
`.modal` is not politeness: Bootstrap's `.modal { display: none }` outranks the
UA's `dialog[open]`, so a dialog named that way opens, takes the top layer, and
paints nothing.)

## Layout, type and utilities

The plain-CSS layer every page sits on. Five decisions shape it:

**A page has two layouts, and the application is the main one.** Inside the
shell, `.ins-shell-content` fills the width the sidebar leaves, with no maximum:
8px at the top, 28px at the sides (16px below 900px) and 32px at the bottom. Add
`.ins-stack` to it to put 16px between the page's sections. For a simple page
without the shell, such as a personal page or a landing page, `.ins-container`
is a centered column of 75rem (`--narrow` 48rem, `--wide` 90rem), under an
`.ins-navbar`.

```html
<main class="ins-shell-content ins-stack">…</main>   <!-- application: full width -->
<main class="ins-container ins-stack">…</main>       <!-- simple page: centered -->
```

**The grids collapse on their own.** A `.ins-cols-*` grid holds its columns on a
desktop, drops to two at 900px (the same line at which the shell's sidebar
becomes a drawer, with spanned cells going full width), and to one on a phone.
So there are no per-breakpoint column classes to learn. `.ins-cols--fixed` opts
out, for grids whose column count *is* the content.

```html
<div class="ins-cols-12">
  <main class="ins-span-8">…</main>
  <aside class="ins-span-4">…</aside>
</div>
```

**The primitives own the gaps.** `.ins-stack`, `.ins-row`, `.ins-grid` and
`.ins-cols-*` space their children with `gap` and clear the children's own outer margins, so a
panel's 1.25rem doesn't stack on top of the gap. A margin utility on a child still
wins. In a stack, `ins-mt-auto` pushes an item to the bottom, and in a row,
`ins-ms-auto` pushes it to the far end.

**Utilities are logical, regular and quiet.** Step N is N × 4px on every family.
`s` and `e` are the inline start and end, so `ins-ms-4` is a right margin in
Arabic and a left one in English, from the same class, and there is no `ml` or
`mr`. They load after every component, so they win without `!important`. The one
exception is `[hidden]`: every component sets a `display`, which would otherwise
beat the attribute, so `<button class="ins-btn" hidden>` would still show.

**Written content is scoped.** `.ins-prose` styles paragraphs, lists, quotes,
code, tables and figures inside it and touches nothing outside it, because rules
on bare `ul` or `p` would restyle the host page's navs and menus. Inside it, Arabic
is never tracked and nothing is set in italic. None of the faces ships an italic,
and a synthesized one leans Arabic the wrong way, so emphasis is color. Code is an
isolated LTR island in either direction.

**A formula is an island too.** MathML's `<math>`, and what KaTeX or MathJax draws,
reads left to right inside an Arabic sentence, and one on a line of its own scrolls
sideways when it is too wide. The library draws no formula; it only gives it its place.

**A document beside its form** goes in the second pane of a split as `.ins-viewer`: a
bar with its title and buttons over a body that fills the pane and scrolls by itself.
An `<iframe name="doc">` in the body opens every link whose `target` is `doc`, so a
cited passage (`guide.pdf#page=4`) opens in place without a line of script.

```html
<section class="ins-split-pane">
  <div class="ins-viewer">
    <div class="ins-viewer-bar"><h3 class="ins-viewer-title">الدليل</h3>…</div>
    <div class="ins-viewer-body"><iframe name="doc" src="guide.pdf" title="الدليل"></iframe></div>
  </div>
</section>
```

**Smooth scrolling is opt-in.** Put `ins-scroll-smooth` on `<html>` and anchor
links glide to their target instead of jumping, or put it on any box that scrolls
by itself, such as a table wrap or a dialog body. It is off by default because a
glide suits a long document and slows down a page whose links jump between
distant screens. Reduced motion and `data-ins-fx="off"` turn it off again. With
or without it, an anchor inside the shell stops below the sticky top bar, not
behind it.

```html
<html class="ins-scroll-smooth">
<div class="ins-table-wrap ins-scroll-smooth">…</div>
```

Breakpoints, for `ins-hide-below-*` and `ins-hide-above-*`: **sm** 34rem ·
**md** 900px · **lg** 1200px. Each "above" class is the exact negation of its
"below" query, so no width shows both or neither.

## Pickers, steps and confirmation

The components that take a choice from the person. Each one starts from a
platform element and degrades to it.

**The date field is a native date input until the script arrives.** Mark it
`data-ins-date` inside an `.ins-input-group`:

```html
<div class="ins-input-group">
  <input class="ins-input" type="date" data-ins-date name="issued" value="2026-09-23">
</div>
```

The script turns it into a text field showing the date in the page's language,
adds the calendar button, and moves `name` to a hidden input that holds the ISO
string. So the server receives exactly what the native field would have sent. The
week starts where the locale says it does, which for Arabic is Saturday. The
digits are Latin, like every other figure in the library, unless the page asks
for others with `lang="ar-u-nu-arab"`. A typed date is read as ISO or in the
locale's own day/month order, in either set of digits. `min` and `max` still
apply, with messages in the page's language. The arrow keys move through the grid
in the page's direction, so in Arabic the left arrow is the next day.

For a range, point the two fields at each other with `data-ins-date-end` and
`data-ins-date-start`. The end cannot be set before the start. A new start that
falls after the end clears the end and opens its calendar, so moving a range a
week later takes two picks, not three.

**The autocomplete matches Arabic the way it is typed**, not the way it was
stored. Hamza seats, harakat and the tatweel are ignored, ة matches ه, ى matches
ي, and Arabic-Indic digits match Latin ones. «ادلب» finds إدلب and «اللاذقيه» finds
اللاذقيّة. The options are plain markup, and a hidden input receives the chosen
option's `data-value`:

```html
<div class="ins-combo">
  <input class="ins-input" aria-label="المدينة">
  <input type="hidden" name="city">
  <ul class="ins-combo-list">
    <li class="ins-combo-option" data-value="alp">حلب</li>
    <li class="ins-combo-empty">لا توجد مدينة بهذا الاسم</li>
  </ul>
</div>
```

**A wizard is a form in steps.** Next checks only the current step's fields,
with the browser's own validation, before it moves on. So a required field stops
the person on its own step, not at the end. Enter in a field means Next, and
focus moves to the step that arrives (its `autofocus` field if it has one). Without
the script it is one long form with the submit button at the bottom, which still
works. Around the panels, `.ins-wizard-body` makes the height change smoothly, and
the next step arrives from the end of the line: faded in over 16px by default, or
with `data-ins-wizard-motion="slide"` slid a whole step's width, the card growing
before a taller step and shrinking after a shorter one. `.ins-steps--dots` draws the
steps as dots. A step that must reach a server first cancels `ins:wizard-leave`: the
wizard waits, busy, until `Insiyab.wizard(w, 'next')` or `'stay'`. A panel with
`hidden` is skipped, `data-ins-wizard="restart"` goes back to the start, and
`data-ins-echo="#phone"` repeats an earlier answer on a later step. The login
template in the docs is built from these parts alone.

**A confirmation is one attribute.** `data-ins-confirm="حذف العملية؟"` on a link,
a submit button or any `data-ins-*` control asks first. On a yes, the original
click is replayed, so the link still navigates, and the button still submits its
form with its own name and value. Focus lands on Cancel, because a confirmation
that defaults to the destructive answer gets pressed through with Enter. A
control already styled as dangerous gets a red confirm button without being told.

**A form can ask before it is left.** `data-ins-guard` on a form makes leaving the
page while it holds changes it has not kept ask first: the browser's own question on
closing or reloading, and the library's confirmation on any link in the page, whose
click is made again on a yes. A sent form has nothing to lose. In a form that keeps
itself (`data-ins-autosave`), only a save still waiting, running or failed counts.
The value of the attribute is the question.

**A suggestion stays in sight.** `data-ins-suggested` on a matrix choice draws its cell
with a dashed rim and a tag («مقترح», or the attribute's value), which stays when
another cell is chosen; the row that differs from its suggestion is `.is-overridden`
(a hook with no look of its own), and `ins:matrix` reports each choice with
`{ el, row, input, value, suggested, overridden }`.

**Generated content says so.** `data-ins-generated` on a note, a paragraph, a pill, a
cell or a matrix card puts a spark and words first inside it («توليد آلي», or the
attribute's value). In a pill, a badge, a table cell or a matrix card the spark alone
is shown, and the words are its name and tooltip.

## Motion

Every component has an entrance and a hover, and all of it obeys one rule:
**nothing loops.** An entrance, a hover, a press — each pays its cost for its own
duration and stops. The two exceptions are the skeleton and the spinner, and both
mean "waiting".

That is a measurement, not a preference. Three decorative orbs drifting on a 14s
infinite animation cost **47% of a core, forever**, on a page where nothing else
was happening. The obvious diagnosis — re-blurring three blurred layers 60 times
a second — was wrong: with the blur removed and the drift left running the page
still burned 44.7%. What actually costs is the **backdrop-filter surfaces above
them**, because a frosted surface re-blurs whatever is behind it whenever that
changes, so anything moving anywhere underneath re-blurs most of the page every
frame. Stopping the drift took it to 4.8%.

So in a frosted design the choice is never cheap motion versus expensive motion —
it is **motion or frost**, and the frost is the design. `node build.mjs` refuses
to emit a stylesheet containing any `infinite` animation other than those two.

A second rule sits beside it: **nothing that cannot be clicked moves under the
pointer.** A static icon, a status pill, an avatar beside a name, a heading, a
panel: none of them react to hover, because anything that moves under the pointer
reads as a promise of a click. Each of those gets its hover only when it is itself
a link or a button, or when a page opts it in with `.ins-hoverable`.

A few of the gestures, so the vocabulary is legible:

- **Surfaces** rise toward the light — lift, longer shadow, brighter rim. The
  130° sheen deliberately does *not* move: it is the signature, and a signature
  that moves when you point at it is a gimmick.
- **A table row** fills on hover, and that is all. The 3px brand marker on its
  leading edge belongs to a selected row: `aria-selected="true"`, `aria-current`
  or `.is-selected`. It's the same marker the sidebar's selected item carries, with
  the same meaning: *this one is chosen*. It scales from the center rather than
  sliding, because a bar sliding the length of a wide row draws the eye *along* it.
- **The sidebar's marker** belongs to the selected item only. Hovering an item
  gives it a background, not a marker. When the selection moves, the marker
  travels the way the Windows 10 navigation pane's does: its far end shoots out
  to the new item, the near end catches up, and it settles, in 600ms with WinUI's
  two curves. A click that loads a new page leaves a note in `sessionStorage`,
  and the new page flies the marker from the old item to its own. A same-page
  `#` link, or `Insiyab.sidebarSelect()` in an app that swaps its own content,
  flies it right away. The sidebar also keeps its scroll position from page to
  page. On a fresh visit it brings the selected item into view if it would be
  out of sight. Both happen before the first paint, so the list never shows at
  the top first and then jumps.
- **Button icons** nudge toward the trailing edge — the direction the button
  sends you. Icon-only buttons grow instead, having nowhere to travel to.
- **Fields** brighten on hover but do not lift: the lift is what focus means, and
  spending it on hover leaves focus with nothing to say.
- **Overshoot easing** stays reserved for the parts whose whole job is to travel —
  the switch thumb, the checkbox tick, and the icon chips.

Turn it all off with `data-ins-fx="off"` on `<html>`, or a `[data-ins-fx]`
button. `prefers-reduced-motion` is honored separately and automatically.

## Attributes

Everything below works as markup, with no JavaScript in your page:

```html
<button data-ins-theme-toggle>…</button>          <!-- toggle light/dark -->
<button data-ins-theme-toggle="system">…</button> <!-- follow the OS again -->
<button data-ins-fx>…</button>                    <!-- reduce effects -->
<button data-ins-sidebar>…</button>               <!-- collapse the sidebar -->
<button data-ins-dialog="#confirm">…</button>     <!-- open a dialog -->
<button data-ins-dialog-close>…</button>          <!-- close the one it is in -->
<button data-ins-toast="تم الحفظ" data-ins-tone="ok">…</button>
<button class="ins-close" data-ins-dismiss aria-label="إغلاق"></button>  <!-- close what it is in -->
<button data-ins-dismiss="#notice">…</button>     <!-- …or the one it names -->
<button class="ins-tab" data-ins-tab="#general">…</button>  <!-- switch a tab panel -->
<button aria-label="حذف" data-ins-tip>…</button>  <!-- tooltip from aria-label -->
<span data-ins-tip="نص أطول" data-ins-tip-side="bottom">…</span>  <!-- top|bottom|start|end -->
<button class="ins-navbar-toggle" data-ins-navbar aria-label="القائمة"></button>
<button class="ins-password-toggle" data-ins-password aria-label="إظهار كلمة المرور"></button>
<form data-ins-validate>…</form>                 <!-- browser validation, in-field messages -->
<button class="ins-btn" data-ins-toggle>…</button> <!-- a toggle button: flips aria-pressed -->
<button class="ins-spin" data-ins-spin="down" aria-label="إنقاص"></button>  <!-- or "up"; beside a number input -->
<input type="checkbox" data-ins-indeterminate>    <!-- starts as "some selected" -->
<input type="date" data-ins-date>                 <!-- the date field, in an .ins-input-group -->
<input type="date" data-ins-date data-ins-date-end="#to">      <!-- the start of a range… -->
<input type="date" data-ins-date data-ins-date-start="#from">  <!-- …and its end -->
<input type="date" data-ins-date data-ins-locale="en">         <!-- a language other than the page's -->
<input type="date" data-ins-date data-ins-calendar="hijri">    <!-- Hijri, with the plugin: see Plugins -->
<button data-ins-wizard="next">…</button>         <!-- validate this step, then move; or "prev", "restart" -->
<p data-ins-echo="#phone"></p>                    <!-- a wizard step repeating an earlier field's value -->
<th data-ins-sort>…</th>                          <!-- a sortable column; data-sort-value on a cell when its text is not its value -->
<input type="checkbox" data-ins-select>          <!-- a row's box; ="all" in the header; the bar: data-ins-bulk="#table" -->
<td data-ins-edit>…</td>                          <!-- edit in place; ="number", or ="select" with data-ins-options="a|b" -->
<input type="time" data-ins-time step="900">      <!-- a time field in the page's language, with a list of times (on a <time>, the timeline plugin's relative time) -->
<input type="date" data-ins-date data-ins-format="yyyy-MM-dd">   <!-- shown in a format of your own; also on a time field: "hh:mm a" -->
<div class="ins-tags" data-ins-name="tags">…</div> <!-- several values as chips; with a .ins-combo-list, a multi-select -->
<textarea data-ins-count="words" data-ins-max="300"></textarea> <!-- a counter under it; or data-ins-count with maxlength -->
<mark class="ins-mark" data-ins-note="#n1">…</mark>     <!-- lights with its note, brings it into view, reads it out -->
<a href="/ops/7/delete" data-ins-confirm="حذف العملية؟">…</a>  <!-- ask first -->
<form data-ins-guard>…</form>                     <!-- ask before leaving with unsaved changes; its value is the question -->
<input type="radio" data-ins-suggested>           <!-- a matrix's suggested choice; its value is the tag's word -->
<p class="ins-note" data-ins-generated>…</p>      <!-- generated content, marked; its value is the words -->
<td data-ins-tone="warn">…</td>                   <!-- a table cell in a tone: ok, warn, bad, info, brand, mute -->
<img class="ins-card-media" data-ins-ratio="4/3"> <!-- a ratio for a card's cover or a media frame -->
<button data-ins-confirm="أرشفة؟" data-ins-confirm-ok="أرشفة" data-ins-confirm-tone="danger">…</button>
```

The calendar, the confirmation and the date messages speak Arabic or English,
whichever the nearest `lang` says; any other language gets English.
`data-ins-locale` on a date field overrides it for that field.

Only one section open at a time in an accordion is plain HTML: give the
`<details>` the same `name`.

On `<html>`: `data-ins-primary="#0F766E"`, `data-ins-accent="#2E7BF6"`,
`data-ins-theme="dark|light"`, `data-ins-orbs="off"`, `data-ins-fx="off"`,
`data-ins-scrollbar="lead"`, `data-ins-density="touch|compact"`,
`data-ins-date-format="yyyy-MM-dd"`, `data-ins-time-format="hh:mm a"`.

Date and time formats: `yyyy yy MM M dd d` (the numbers, in the calendar on
screen), `MMMM MMM` (the month's name in the field's language), `HH H hh h mm`, `a`
(AM or PM) and `'quoted text'`. Digits are Latin. The form still sends ISO, and
three typed numbers are read in the format's order. A datetime field takes the two
page-wide formats joined by a space, or one pattern of its own. The
script stamps `data-ins-js` itself before first paint. Every state that needs the
script keys on it: a hidden tab panel, a folded navbar menu, a show-password
button. So a page whose script failed shows all of it rather than hiding it.

## JavaScript API

The escape hatch, not the front door — prefer the attributes above.

```js
Insiyab.version                       // '0.7.1', stamped from package.json by the build
Insiyab.theme(mode?)                  // 'dark' | 'light' | 'system'
Insiyab.toggleTheme()
Insiyab.brand(hex?, options?)         // derive and apply a brand color; options: accent, persist, scope; null resets
Insiyab.toast(message, tone?)         // 'ok' | 'bad' | 'warn' | 'info'; gives back the element
Insiyab.toast(message, options)       // { tone, duration (ms, 0 stays), action: { label, run }, id }; gives back the id
Insiyab.toast.dismiss(id?)            // one toast by id or element; with nothing, all of them
Insiyab.busy(button, on?)             // whether a button is busy, or make it so: true or false
Insiyab.numlist(list, index?)         // a numbered list's current item, or make another one current
Insiyab.bottomNav(nav, index?)        // a bottom nav's current item, or move its pill to another
Insiyab.viewPicture(src, options?)    // the picture viewer (plugin); options: title, fill
Insiyab.pick(select)                  // open a searchable pick's list (plugin)
Insiyab.strings(lang, words?)         // read, replace or add the library's words; a plugin's under its name
Insiyab.words(el, table, name)        // a plugin's words for an element, with the page's on top
Insiyab.dialog(target, action?)       // 'open' | 'close' | omit to toggle — drawers too
Insiyab.dismiss(target)               // close what `target` sits in, as data-ins-dismiss does
Insiyab.tab(tab)                      // select a tab (element or selector)
Insiyab.navbar(target, open?)         // open, close or toggle a navbar's menu
Insiyab.sidebar(state?)               // 'open' | 'collapsed' | 'toggle'
Insiyab.sidebarSelect(link)           // move the selected sidebar item, marker and all
Insiyab.confirm(message, options?)    // Promise<boolean>; options: title, confirm, cancel, tone: 'danger'
Insiyab.wizard(target, step?)         // the current step (0-based), or go to one with no validation: a number, 'next', 'prev', 'restart'; 'stay' ends a wait
Insiyab.date(input, iso?)             // read a date field's ISO value, or set it ('' clears); a time field's HH:MM; a datetime's 2026-09-30T14:30
Insiyab.calendar(name, calendar?)     // register a calendar system for date fields, or look one up
Insiyab.norm(text)                    // text as the autocomplete compares it: no hamza seats or harakat, Latin digits
Insiyab.flyMarker(box, from, to, opts) // the sidebar's marker flight, for a list whose items have the same ::before marker
Insiyab.sort(th, dir?)                // sort a table by a column: 'ascending' | 'descending'; or (table, column, dir?)
Insiyab.selection(table, all?)        // the selected rows; true or false selects or clears them all
Insiyab.countdown(el, value?)         // seconds left, or start again: seconds, or the moment it ends
Insiyab.split(el, size?)              // a split's first pane share in percent, or set it
Insiyab.saveState(el, state, text?)   // 'saving' | 'saved' | 'error' | 'idle'
Insiyab.guard(form, state?)           // whether a guarded form has unsaved changes; false keeps it as saved, true marks it unsaved
Insiyab.init(scope?)                  // re-scan DOM you built yourself
Insiyab.define(name, fn)              // add your own builder to that scan
Insiyab.scrollTop()                   // reads whichever element is scrolling
Insiyab.color.derive(hex, theme, accent?) // the full token set, without applying it
Insiyab.color.contrast('#fff','#000') // WCAG ratio
Insiyab.color.labelFor(hex)           // '#ffffff' or '#111111', measured
Insiyab.color.shift(hex, amount)      // toward black (< 0) or white (> 0)
```

Events on `document`, each with a `detail`:

```js
document.addEventListener('ins:theme', (e) => console.log(e.detail.theme));
document.addEventListener('ins:sidebar', (e) => console.log(e.detail.state));
document.addEventListener('ins:seg', (e) => console.log(e.detail.value));
document.addEventListener('ins:tab', (e) => console.log(e.detail.tab, e.detail.panel));
document.addEventListener('ins:menu', (e) => console.log(e.detail.item, e.detail.checked));
document.addEventListener('ins:navbar', (e) => console.log(e.detail.open));
document.addEventListener('ins:dismiss', (e) => console.log(e.detail.target));
document.addEventListener('ins:toggle', (e) => console.log(e.detail.el, e.detail.pressed));
document.addEventListener('ins:combo', (e) => console.log(e.detail.value, e.detail.label));
document.addEventListener('ins:date', (e) => console.log(e.detail.value, e.detail.date));   // '2026-09-23', a local Date
document.addEventListener('ins:wizard', (e) => console.log(e.detail.step, e.detail.panel));
document.addEventListener('ins:wizard-leave', (e) => e.preventDefault()); // before Next moves: cancel to wait on a server
document.addEventListener('ins:sort', (e) => e.preventDefault());  // before rows move: cancel to sort on the server
document.addEventListener('ins:sortable', (e) => e.preventDefault()); // a sortable list's move (plugin): cancel to keep the order yourself
document.addEventListener('ins:numlist', (e) => console.log(e.detail.el, e.detail.index));
document.addEventListener('ins:numlist-fold', (e) => console.log(e.detail.open));
document.addEventListener('ins:bottomnav', (e) => console.log(e.detail.index, e.detail.again)); // again: the current item pressed
document.addEventListener('ins:pick', (e) => console.log(e.detail.value, e.detail.option)); // a searchable pick (plugin)
document.addEventListener('ins:select', (e) => console.log(e.detail.rows, e.detail.count));
document.addEventListener('ins:tags', (e) => console.log(e.detail.values, e.detail.added, e.detail.removed));
document.addEventListener('ins:time', (e) => console.log(e.detail.value));   // '14:30'
document.addEventListener('ins:countdown', (e) => console.log(e.detail.state)); // 'warn', then 'end'
document.addEventListener('ins:autosave', (e) => { e.preventDefault(); save(e.detail.data).then(e.detail.done); });
document.addEventListener('ins:matrix', (e) => console.log(e.detail.value, e.detail.suggested, e.detail.overridden));
document.addEventListener('ins:repeat', (e) => console.log(e.detail.action, e.detail.row)); // a repeat list's row added, or about to go (plugin): cancel to keep it
document.addEventListener('ins:chip-remove', (e) => e.preventDefault()); // keep the chip
document.addEventListener('ins:edit', (e) => save(e.detail.row, e.detail.value).catch(e.detail.revert)); // cancel to refuse
document.addEventListener('ins:calendar', (e) => console.log(e.detail.input, e.detail.calendar)); // after the footer switch
```

The date field, the stepper and the autocomplete also fire an ordinary `change` on
their field, so code that already listens for it needs no changes.

### RTL scrollbars

Chromium pins the *viewport's* scrollbar to the right regardless of `direction`,
so an RTL page gets it on the wrong side. The only fix is to stop scrolling the
viewport, which is a page-wide decision with real costs on mobile — so it is
opt-in:

```html
<html dir="rtl" data-ins-scrollbar="lead">
```

If you use it, read scroll offsets with `Insiyab.scrollTop()`: an element
scroller's `scroll` event never reaches `window`.

## Plugins

Anything that not every page needs ships as a plugin: a third file, loaded after
`insiyab.js`, that registers itself with it. A page that doesn't load one pays
nothing for it. The plugins are built into `dist/plugins/` from `src/plugins/`.

### Hijri calendar

```html
<script src="insiyab/insiyab-boot.js"></script>
<script src="insiyab/insiyab.js" defer></script>
<script src="insiyab/plugins/insiyab-hijri.js" defer></script>

<div class="ins-input-group">
  <input class="ins-input" type="date" data-ins-date data-ins-calendar="hijri" name="issued" value="2026-09-24">
</div>
```

The date field, shown and picked in the Hijri calendar: Umm al-Qura with
`hijri`, or the tabular calendar with `hijri-civil`. Put `data-ins-calendar` on
`<html>` to make every date field on the page Hijri, and give one field
`data-ins-calendar="gregory"` to opt it back out. A switch in the calendar's
footer flips the field to Gregorian and back, for the person who thinks in the
other calendar, and the field's text follows it.

**What the form sends does not change.** The hidden input holds the Gregorian
ISO date, exactly what a plain date field sends, so a server and a database need
nothing new. `min`, `max`, ranges and `Insiyab.date()` all stay Gregorian ISO;
their messages are written in whichever calendar is on screen. A typed Hijri date
is read day first, in either set of digits. A four-digit year past 1700 is read
as Gregorian, and a two-digit year as this Hijri century.

No date tables ship with it. Every current browser already knows both calendars
through `Intl`, so the plugin asks it. A browser without them, or a page that
asks for Hijri without loading the plugin, keeps a working Gregorian field and
says why in the console, once.

The plugin is built on a small calendar interface in the core. A calendar gives
its `Intl` id, the parts of a date, the date back from its parts, and the length
of a month; the Gregorian one is built in. Another calendar registers the same
way, with `Insiyab.calendar(name, calendar)`, documented where the interface is
defined in `insiyab.js`.

### Command palette

```html
<link rel="stylesheet" href="insiyab/plugins/insiyab-palette.css">
<script src="insiyab/insiyab-boot.js"></script>
<script src="insiyab/insiyab.js" defer></script>
<script src="insiyab/plugins/insiyab-palette.js" defer></script>

<dialog class="ins-dialog ins-palette" data-ins-palette data-ins-palette-from=".ins-shell-side">
  <div data-ins-palette-group="إجراءات">
    <a href="/invoices/new" data-keywords="new invoice">فاتورة جديدة<kbd class="ins-kbd">N</kbd></a>
    <button data-ins-theme-toggle>تبديل الوضع الداكن</button>
  </div>
</dialog>
```

One search box for every page and every command, opened with Ctrl/⌘+K, or `/`
when the person is not typing in a field. Both also work with an Arabic keyboard
layout on, where those keys type ن and ظ. **The items are the page's own links and
buttons**, so choosing one is clicking it. A link goes where it points, and a
button does whatever it already did: a `data-ins-*` attribute or a listener of
the page's own. The palette closes before the item runs, so an item that opens a
dialog opens it on top of the page.

- **Groups**: `data-ins-palette-group="…"` on an item or around several.
- **The navigation**: `data-ins-palette-from="selector"` also offers every link
  in there, with its icon and under its `.ins-shell-group` heading. It is read
  each time the palette opens. The shell's logo and any link with
  `data-ins-palette-skip` are left out, and a link already listed by hand is not
  listed twice.
- **Matching**: the same Arabic-aware matching as the autocomplete, over the name,
  then `data-keywords`, then the group. Every word typed has to match somewhere.
  Results rank by where the match falls: the start of the name first, then the
  start of a word (after the article ال too), then the middle, then a keyword.
- **Recent**: with nothing typed, the last five items chosen come first, kept in
  `localStorage`. `data-ins-palette-recent="0"` turns them off, and any other
  number changes the count.
- **Shortcuts**: `data-ins-palette-keys="mod+k /"` is the default, and
  `none` turns them off. Buttons that open the palette get `aria-keyshortcuts`.

```js
Insiyab.palette.add([                            // makes the dialog too, if there is none
  { label: 'فاتورة جديدة', group: 'إجراءات', icon: '#i-plus', hint: 'N', keywords: ['new'], run: openForm },
  { label: 'التقارير', href: '/reports' }
]);                                              // returns the elements; .remove() one to drop it
Insiyab.palette('open');                         // 'close', 'toggle'; or ('#pal', 'open')
document.addEventListener('ins:palette', (e) => {
  e.detail.label; e.detail.key; e.detail.item;   // before the item runs; preventDefault() stops it
});
```

For assistive technology, the field is a `combobox` and the results a `listbox` of
labeled groups. Focus stays in the field while the arrow keys move
`aria-activedescendant`, and the number of results is announced as the person
types.

### One-time code

```html
<link rel="stylesheet" href="insiyab/plugins/insiyab-otp.css">
<script src="insiyab/plugins/insiyab-otp.js" defer></script>

<input data-ins-otp="6" name="code" aria-label="رمز التحقق" required>
```

The verification-code field, drawn as one box per digit. **It stays one input**:
the boxes are drawn over a single real field. The phone's "code from Messages"
suggestion (`autocomplete="one-time-code"`), a paste of the whole code, a password
manager and a screen reader all see one ordinary text field. Without the script,
that plain field is all there is.

Typing always goes at the end, and Backspace takes the last character off.
Arabic-Indic digits are read as Latin ones, and a paste keeps only the code, so
«رمزك هو ١٢٣ ٤٥٦» fills 123456. An incomplete code is invalid, with a message.

- `data-ins-otp="6"`: the number of boxes, 4 to 10. Without a value, the field's
  `maxlength` is used, or 6.
- `data-ins-otp-chars="alnum"`: letters too, upper-cased.
- `data-ins-otp-submit`: submits the form when the last box fills.
- `aria-invalid="true"` after the server turns a code down: the boxes turn red,
  and the mark comes off by itself as the code is typed again.

```js
document.addEventListener('ins:otp', (e) => verify(e.detail.value));   // the code is complete
Insiyab.otp('#code');           // read it
Insiyab.otp('#code', '');       // clear it, quietly
```

### Phone number

```html
<link rel="stylesheet" href="insiyab/plugins/insiyab-phone.css">
<script src="insiyab/plugins/insiyab-phone.js" defer></script>

<div class="ins-input-group">
  <input class="ins-input" data-ins-phone name="mobile" value="+966501234567">
</div>
```

A phone field with its country. A button at the start of the group picks the
country from a list you can search in Arabic, in English, by two-letter code or
by dial code. The field shows the number the way it's written at home
(050 123 4567) and groups it as it's typed, keeping the caret after the same
digit. **What the form sends is E.164**: a hidden input takes over the field's
`name`, as with the date field, and holds +966501234567 whatever was typed (a
leading 0, spaces, Arabic-Indic digits, the country code in front). A number typed
or pasted with + or 00 picks its own country. Shared codes are narrowed by what
follows them, so +1 876 is Jamaica and +7 7 is Kazakhstan.

Every country is in the list, with names from the browser (`Intl.DisplayNames`,
in the page's language), so no name table ships. The Arab countries, plus the US
and Canada, the UK, France, Germany, Turkey, India and Pakistan, have their number
lengths checked and are grouped as they're written there. Any other country gets
the international limit of 15 digits and no grouping. A number of the wrong length
is invalid, with a message naming the country.

- `data-ins-phone-country="AE"`: the country to start in. Without it, the plugin
  uses the number's own country, then the page's region (`lang="ar-EG"`), then
  Saudi Arabia.
- `data-ins-phone-preferred="SA,AE,KW"`: listed first.
- `data-ins-phone-only="SA,AE"`: the only countries offered. A number from
  anywhere else is refused, with a message.
- With no `placeholder` of its own, the field shows an example from its country.

```js
Insiyab.phone('#mobile');                  // { value: '+966501234567', country: 'SA', valid: true }
Insiyab.phone('#mobile', '+97142345678');  // set it, country and all, quietly
document.addEventListener('ins:phone', (e) => console.log(e.detail.value, e.detail.country, e.detail.valid));
```

### Birth date

```html
<link rel="stylesheet" href="insiyab/plugins/insiyab-birthdate.css">
<script src="insiyab/plugins/insiyab-birthdate.js" defer></script>

<input type="date" name="birth" data-ins-birth required>
```

A date of birth is a date the person knows by heart, so they type it rather than
hunt for it in a calendar. The date input becomes a control as tall as any input,
with day, month and year typed in place, in reading order (right to left on an
Arabic page), and a button that opens three columns in a popover under it (also
Alt+Down; Done, Esc or a click outside close it). Once the date is complete, a line
under the field reads it back with its weekday, the age and, on an Arabic page, the
Hijri date. `data-ins-birth="inline"` is the large layout for a screen that asks
only this: each part a big block whose number grows in the middle, with its column
right under it and no popover.

**What the form sends does not change.** The original input stays in the form as
a hidden input with its `name`, holding the ISO date, and fires `input` and
`change` when it changes. `value` starts the field, a form reset brings it back,
and `required` blocks an empty field; a half-typed date is invalid, with a message.

Typing:

- A day that can only be one number gets its zero and moves on: `4` is `04`.
- After a one-digit day or month, `/`, `.`, Enter or Tab close it: `2/3/93`.
- A digit that does not fit carries into the next field, so `22193` is 22/01/1993.
- A two-digit year fills its century: `93` is 1993 and `12` is 2012.
- A digit that would make an impossible date (31 February, month 13) is refused.
- Backspace in an empty field steps back into the one before; Esc clears it all.
- A paste is read in any common form: ISO, digits, Egyptian, Levantine, Maghrebi
  or English month names, or a Hijri date such as «29 رجب 1413».
- Each field is a real input with `inputmode="decimal"` and `autocomplete="bday-*"`,
  so a phone opens its number pad and the browser can fill a saved birthday.

The columns scroll with a finger, the wheel, a click or the arrow keys, and a mouse drag moves
them row for row, with a fling when let go at speed. A column not yet touched is
faded and does not count, so the date is complete once all three are chosen, with
no confirm button. They start in the middle, so any date is as close as possible:
day 16, June, and the year of age 31, the world median age.

- `data-ins-age-min="18"`: the youngest age accepted; the year column ends there.
- `data-ins-age-max="100"`: the oldest age, 120 by default.
- `data-ins-age-start="25"`: the age the year column starts at, 31 by default.

```js
document.addEventListener('ins:birth', (e) => console.log(e.detail.value, e.detail.date));
Insiyab.birth('#birth');                 // the ISO date, or ''
Insiyab.birth('#birth', '1993-01-22');   // set it, quietly; '' clears it
Insiyab.birth.reconfigure('#birth');     // after changing the age attributes
```

### File upload

```html
<link rel="stylesheet" href="insiyab/plugins/insiyab-file.css">
<script src="insiyab/plugins/insiyab-file.js" defer></script>

<input type="file" name="docs" multiple accept=".pdf,image/*"
       data-ins-file data-ins-file-max="5MB" data-ins-file-count="5">
```

A drop zone, with the chosen files listed under it: a thumbnail for an image, the
file type for anything else, the name, the size, and the library's close button to
remove it. **The files stay in the real input.** Every change (a pick, a drop, a
paste, a removal) is written back to the input's own `files`, so the form sends
exactly what's listed and the server needs nothing new. The input stays in the tab
order under its label, so the keyboard and screen readers use the browser's own
file button; the zone is for the pointer, and it shows the input's focus.

- `accept`, `data-ins-file-max` and `data-ins-file-count` are checked for drops
  and pastes too, which never pass through the picker. A file outside the limits
  isn't added, and the field says which file and why.
- With `multiple`, a new pick adds to the list; without it, a new pick replaces
  the file.
- `data-ins-file-note="…"` replaces the small print the zone builds from the
  limits.
- `class="ins-file--compact"` on the input gives a button and the list, with no
  zone.
- An `<div class="ins-file">` already around the input is kept rather than wrapped
  again, so a framework or template that rendered it keeps owning the input.

To upload on the spot, add `data-ins-file-upload`. Every file added then fires
`ins:file`, and the page sends it with whatever request its server expects. The
input sends no files of its own: each finished upload leaves a hidden input, under
the field's name, holding the id the page gave. The field is invalid while any file
is still uploading or has failed.

```js
document.addEventListener('ins:file', async (e) => {
  if (!e.detail.upload) return;
  const file = e.detail.file;
  try {
    Insiyab.file.done(file, await send(file, (f) => Insiyab.file.progress(file, f)));
  } catch {
    Insiyab.file.fail(file, 'تعذر الرفع');
  }
});
Insiyab.file('#docs');       // the files in the list
Insiyab.file('#docs', []);   // empty it
```

### Scrollspy

```html
<link rel="stylesheet" href="insiyab/plugins/insiyab-scrollspy.css">   <!-- only for .ins-toc -->
<script src="insiyab/plugins/insiyab-scrollspy.js" defer></script>

<nav class="ins-toc" data-ins-scrollspy aria-label="في هذه الصفحة">
  <a href="#intro">مقدمة</a>
  <a href="#setup">الإعداد</a>
</nav>
```

The link whose section is being read gets `is-active` and `aria-current="location"`,
and that's all it touches, so any nav works: a navbar, a row of tabs, a contents
list. The current section is the last one whose top has passed a line a third of
the way down whatever scrolls it. That can be the page, the body under
`data-ins-scrollbar="lead"`, or a box with its own scrollbar, and it's found
automatically. `data-ins-scrollspy-offset="80"` puts the line that many pixels from
the top instead. At the very end of the scroll the last section is current, however
short it is. A click marks its link at once, and the marker stays put during the
scroll that click starts.

The stylesheet is optional, and only carries `.ins-toc`: a contents list that
sticks under the top bar (`--ins-toc-top`), with `.ins-toc-title` and
`.ins-toc-sub` for a deeper heading. It is drawn like the sidebar and behaves
like it: a glass card of rounded entries, the current one raised with the brand
marker, and the marker flies from entry to entry the way the sidebar's does
(`Insiyab.flyMarker`, the same code).
`ins:scrollspy` reports each change, and `Insiyab.scrollspy(nav)` measures again.

### Timeline

```html
<link rel="stylesheet" href="insiyab/plugins/insiyab-timeline.css">
<script src="insiyab/plugins/insiyab-timeline.js" defer></script>   <!-- only for relative times -->

<ol class="ins-timeline">
  <li class="ins-timeline-item ins-timeline-item--ok">
    <span class="ins-timeline-title">تم الدفع</span>
    <time class="ins-timeline-time" datetime="2026-09-24T09:15" data-ins-time></time>
    <p class="ins-timeline-body">…</p>
  </li>
  <li class="ins-timeline-item is-current">…</li>
  <li class="ins-timeline-item is-pending">…</li>
</ol>
```

What happened, in order: a list, a rule down its start side, and a dot on the rule
for each event, with the rule ending at the last one. It uses the usual tones
(`--ok`, `--bad`, `--warn`, `--info`), plus `is-current` for the step in progress
(a halo) and `is-pending` for steps still to come (hollow dots on a dashed rule).
Other pieces:

- A `.ins-timeline-ico` as an item's first child replaces the dot with an icon chip
  in the tone.
- A `.ins-timeline-day` item is a date heading.
- `.ins-timeline--compact` is for a narrow column.
- `.ins-timeline--split` puts events on both sides of a center rule once the
  timeline itself (not the screen) is wide enough.

The timeline is pure CSS. The script only writes relative times into any
`<time datetime data-ins-time>` on the page, in the page's language and from
`Intl` («قبل 5 دقائق», «أمس», «خلال ساعتين»). Past a week it writes the date
instead, and `data-ins-time="date"` always writes the date. The full date and time
go in the title, the text refreshes every minute, and `Insiyab.time()` rewrites it
on demand.

### Tree

```html
<link rel="stylesheet" href="insiyab/plugins/insiyab-tree.css">
<script src="insiyab/plugins/insiyab-tree.js" defer></script>

<ul class="ins-tree" data-ins-tree aria-label="الملفات">
  <li data-open>
    <span>المستندات</span>
    <ul>
      <li><a href="/docs/contract.pdf">العقد.pdf</a></li>
    </ul>
  </li>
</ul>
```

Nested lists as a tree (folders, categories, an org chart). Each item's first
element is its label: text in a span, a link, or an `.ins-check` label. A nested
list is the item's branch, closed unless the item has `data-open`. Without the
script it's the nested list with every branch showing.

The tree is one tab stop, and the arrow keys walk it like a file tree:

- Up and Down move between the rows that are showing, and Home and End jump to
  the first and last.
- The inward arrow opens a branch, then steps into it. That's ← in Arabic and →
  in English.
- The outward arrow closes a branch or steps out to its parent.
- `*` opens every sibling branch, and typing a letter jumps to the next row that
  starts with it.
- Enter follows a link or selects the row. Space selects it, or ticks the box in
  a tree of checkboxes.

A row can also be written out as `<div class="ins-tree-row">` holding the label;
the plugin then keeps it instead of building one, which is what the React wrapper
does.

With `data-ins-tree-checks`, the checkboxes cascade. Ticking a branch ticks
everything in it, and a partly ticked branch shows as mixed (`aria-checked="mixed"`,
and not sent with the form). `data-ins-tree-select="none"` gives a tree that only
navigates.

```js
document.addEventListener('ins:tree', (e) => e.detail.action);  // select, open, close, check
Insiyab.tree('#node-42', 'select');   // also opens the way to it
Insiyab.tree('#files', 'open');       // every branch; or 'close'
Insiyab.tree('#files');               // the selected item, or the ticked ones
```

### Color picker

```html
<link rel="stylesheet" href="insiyab/plugins/insiyab-color.css">
<script src="insiyab/plugins/insiyab-color.js" defer></script>

<input type="color" data-ins-color name="brand" value="#4c1d95">
```

A color field that tells you whether the color can carry text. The field becomes
a hex field with a swatch in front of it, in an input group. It keeps its name and
sends `#rrggbb`, exactly what the browser's own color input sends. The swatch
opens the picker:

- a square for saturation and brightness, which you can drag, or use with the
  arrow keys (Shift for steps of ten)
- a hue slider
- preset swatches: the page's brand color and a palette around it, or your own
  list in `data-ins-color-swatches`, or none with `none`
- the eyedropper, where the browser has one
- the color's **contrast** against white and against black, from the core's
  `Insiyab.color.contrast`, marked against the 4.5:1 that body text needs

A hex can also be typed as `#abc`, `abc` or `aabbcc`, and is written out in full
when the field is left. `input` fires while the color moves, and `change` and
`ins:color` fire when it's set. `Insiyab.colorField(field, value?)` reads or sets
it; `Insiyab.color` stays the core's color maths.

### Carousel

```html
<link rel="stylesheet" href="insiyab/plugins/insiyab-carousel.css">
<script src="insiyab/plugins/insiyab-carousel.js" defer></script>

<div class="ins-carousel" data-ins-carousel aria-label="أعمال مختارة">
  <div>…</div>
  <div>…</div>
</div>
```

Slides in a row. The row is the browser's own scroll-snap scroller, so a finger,
a trackpad and Shift+wheel all move it, and without the script it's still a row
that swipes. The script adds what a scroller can't say about itself:

- previous and next buttons, which step aside at the ends
- a dot for each stop
- the arrow keys in the page's reading direction, plus Home and End
- `role="region"` with `aria-roledescription`, and «2 من 5» on each slide for a
  screen reader, with changes announced politely

`.ins-carousel--2` and `--3` show two or three slides at a time when the carousel
itself (not the screen) is wide enough. `--peek` shows the edge of the next slide,
and `data-ins-carousel-dots="off"` drops the dots.

**It never moves on its own.** Nothing in this library does: a slide that leaves
while someone is reading it is the reason. Under `prefers-reduced-motion` it moves
without sliding. `ins:carousel` reports the slide in view, and
`Insiyab.carousel(el, n?)` reads the current stop or moves to one.

### Charts

```html
<link rel="stylesheet" href="insiyab/plugins/insiyab-chart.css">
<script src="insiyab/plugins/insiyab-chart.js" defer></script>

<figure class="ins-chart" data-ins-chart="bar">
  <table>
    <thead><tr><th></th><th>الطلبات</th><th>المرتجعات</th></tr></thead>
    <tbody><tr><th>يناير</th><td>120</td><td>14</td></tr>…</tbody>
  </table>
</figure>
```

Small SVG charts drawn from a table: the first column names the categories, the
header row the series. The table stays in the page, out of sight, so a screen
reader reads the numbers; the drawing is hidden from it. Types: `bar` (grouped, or
stacked with `data-ins-stack`), `hbar`, `histogram` (bars that touch; several
series overlap, to compare two distributions), `line`, `area`, `donut` (with
`data-ins-center` and `data-ins-center-label`) and `spark`, a line the size of a
word. With no table, `data-ins-values="3,5,4"` is one series.

The categories run in the page's reading direction (`dir="ltr"` on the figure for
the other way), figures are in the page's language with Latin digits, and pointing
at a bar, a point or a slice shows its value. Six series colors, the brand first
and then the tones, as `--ins-chart-1` … `--ins-chart-6`; the plot is
`--ins-chart-h` tall. It redraws when its box changes size. `Insiyab.chart(el,
{ type, labels, series: [{ name, values }] })` draws from data and writes the table
for it, or with no data draws again from the table.

`scatter` is a point per row: the first column of figures runs along, each one after
it is a series up the side, and the row's name and both values show under the
pointer; each axis is named from its column's head. `data-ins-ref="diagonal"` draws
the line where the two values are equal (both axes then share one scale), or
`data-ins-ref="50"` a level line at that value. `heatmap` draws the table as a grid of
cells, rows by columns, each as deep in `--ins-chart-heat` (the brand) as its value is
high, its figure on the cell where it fits and a scale under it; `data-ins-min` and
`data-ins-max` fix the two ends.

`radar` is a spoke per category and a polygon per series, with dots the tooltip
reads; the first spoke points up and the rest go round clockwise, counter-clockwise
on a right-to-left page. Its rings run to the round value above the largest, or to
`data-ins-max` (and from `data-ins-min`). `data-ins-currency="USD"` writes every
value as money: compact on an axis and in a large donut total, in full in the
tooltip, the legend and the hidden table. For anything else, a function:

```js
Insiyab.chart(el, {
  type: 'line', labels, series,
  currency: 'SYP',                 // or null to take it off; `stack: true|false` the same way
  max: 100,                        // a radar's outer ring or a heatmap's deepest value (and `min`)
  ref: 'diagonal',                 // a scatter's reference line, or a value
  format: (value, where) => where === 'tip' ? value + ' %' : null
});
Insiyab.chart.release(el);         // stop watching a figure you are taking away
```

`where` is `'axis'`, `'tip'`, `'legend'`, `'total'` (a donut's centre) or `'aria'`
(the hidden table's cells, or the figure's label when it has no table); returning
`null` or nothing keeps the built-in format. The table written from data keeps each
figure in `data-value`. A figure that leaves the page is let go by itself the next
time it would have been measured; `release` does it at once.

### Month calendar

```html
<link rel="stylesheet" href="insiyab/plugins/insiyab-month.css">
<script src="insiyab/plugins/insiyab-month.js" defer></script>

<div class="ins-month" data-ins-month="2026-09">
  <ul class="ins-month-events">
    <li data-date="2026-09-03" data-time="14:30" data-tone="warn"><a href="…">تسليم الطلب</a></li>
  </ul>
</div>
```

A month on a grid with each day's events, drawn from the list inside it. The week
starts on the day the page's language starts it; month and day names are in that
language with Latin digits; today is marked. A day shows three events and a count
of the rest, and a link stays a link; below 34rem the events become dots. The
header goes back, on, or to today, and says so with `ins:month` ({ el, month }), so
a page can load that month's events and call `Insiyab.month(el, { events: [{ date,
title, href, tone, time }] })`. A click on a day, not on an event, is
`ins:month-day` ({ el, date }).

`data-ins-view="week"` or `"day"` draws that view by the hour for the day in
`data-ins-date`, each event as tall as its `data-duration` (minutes); a switch in the
header moves between the month, week and day (`data-ins-view-switch="off"` hides it).
Only the work hours show, 6 to 18 or `data-ins-day-hours="8-17"`: an event wholly
outside them is counted in a band above or below, which opens the whole day at it
when pressed, and one across their edge is cut there with square corners. A
work-hours toggle in the header, or `data-ins-work-hours="off"`, shows the whole day
in a scroll box as tall as the work hours (`data-ins-hours-switch="off"` hides the
toggle). Moving the week or day is `ins:month-date` ({ el, date }), switching the
view is `ins:month-view` ({ el, view }), and a press on the hours says
`ins:month-day` with its `time`; events take a `duration` too.

An event with an `id` (`data-id` on its item) and no link is a button, and a press
on any event says `ins:month-event` ({ el, id, date, event }), where `event` is the
data it was drawn from. The tones take the eight categories as well (`cat-1` …
`cat-8`, as the pills do), and an event's `className` goes on its chip, for a tone of
your own.

### Sortable list

```html
<link rel="stylesheet" href="insiyab/plugins/insiyab-sortable.css">
<script src="insiyab/plugins/insiyab-sortable.js" defer></script>

<ul class="ins-sortable" data-ins-sortable aria-label="قائمة المهام">
  <li><button class="ins-sortable-handle" type="button"></button> أحمد</li>
  <li><button class="ins-sortable-handle" type="button"></button> سارة</li>
  <li data-ins-sortable-fixed>اجتماع ١٠:٣٠</li>
</ul>
```

A list put in order by dragging or from the keys. Its element children are the
items (a `<template>` among them is not one). One with a handle (`.ins-sortable-handle`, a grip drawn by the stylesheet,
named «اسحب لإعادة الترتيب» when it has no name) moves by it; one without moves by
any part that is not a control of its own, and is made a focus stop.
`data-ins-sortable-fixed` keeps an item where it is (the others pass it), and
`aria-disabled="true"` on the list stops it. `data-ins-sortable="x"` is a row, which
runs the way the page reads.

A mouse or a pen picks an item up once it has moved a few pixels, so a click is
still a click; a finger on a handle at once, and on an item without one after a short
hold, so the page still scrolls under a swipe. The others make room as it passes, and
the box it is in (or the page) scrolls while it is held near the edge. From the keys,
Space or Enter picks the focused item up, the arrows move it a place (Home and End to
either end), Space or Enter puts it down, Escape takes it back and Tab puts it down
where it is; each step is read out, with the item's `data-ins-sortable-label` or its
text.

Every move asks first with `ins:sortable` ({ el, item, from, to, keyboard }),
cancelable; nothing cancelled, the item moves in the page. A page that keeps the
order itself cancels it and draws the list again in the new order: the items glide
from where they were drawn to where they land, and back if the list is never redrawn.
`Insiyab.sortable(list)` prepares a list built after the page loaded (items added to
a prepared list are seen by themselves) and gives its items. The words are under
`sortable` in `Insiyab.strings`.

### Repeatable rows

```html
<link rel="stylesheet" href="insiyab/plugins/insiyab-repeat.css">
<script src="insiyab/plugins/insiyab-repeat.js" defer></script>

<ol class="ins-repeat" data-ins-repeat="items" data-ins-repeat-min="1" data-ins-repeat-max="10" aria-label="البنود">
  <li class="ins-repeat-row">
    <input class="ins-input" name="items[0][name]" aria-label="الصنف">
    <button class="ins-repeat-remove" type="button" data-ins-repeat-remove></button>
  </li>
  <template>
    <li class="ins-repeat-row">
      <input class="ins-input" name="items[#][name]" aria-label="الصنف">
      <button class="ins-repeat-remove" type="button" data-ins-repeat-remove></button>
    </li>
  </template>
</ol>
<button class="ins-btn" type="button" data-ins-repeat-add>إضافة بند</button>
```

A list of field groups that grows from its `<template>` and shrinks. Every child of the
list but the template is a row. `data-ins-repeat-add` adds a row to the list it names
(`="#items"`), or else to the nearest one before or after it, and focus goes to the new
row's first field; `data-ins-repeat-remove` takes its own row away, and focus goes to
the row that took its place. `data-ins-repeat-min` fills the list to that many rows and
turns the remove buttons off there, `data-ins-repeat-max` turns the add buttons off.

After every change each row's names and ids follow its place: `items[3][name]` (or
`[items][3]` further in a name) and `items-3-name` in `id`, `for` and the `aria-` ids
that point at them. Write `#` for the number in the template. Lists nest when their
names differ (`items[0][options][2][label]`), and `.ins-repeat-num` shows a row's place
from one. With `data-ins-sortable` on the same list (the sortable plugin) the rows also
move by drag or from the keys, and are numbered again after each move.

`ins:repeat` goes out from the list after a row is added and before one is removed
({ el, action, row, index, count }); cancel a removal to keep the row. A change also
fires `change` on the list, so a form that keeps itself or guards itself sees it, and
it is read out. `Insiyab.repeat(list)` gives the rows, `(list, 'add')` adds one and
`(list, 'remove', row or index)` takes one away. The words are under `repeat` in
`Insiyab.strings`.

### Rich-text editor

```html
<link rel="stylesheet" href="insiyab/plugins/insiyab-editor.css">
<script src="insiyab/plugins/insiyab-editor.js" defer></script>

<label class="ins-label" for="notes">الملاحظات</label>
<textarea class="ins-textarea" id="notes" name="notes" data-ins-editor></textarea>
```

A `<textarea>` becomes a small editor: headings, bold, emphasis, bulleted and numbered
lists, and links, or only the tools its value names (`data-ins-editor="bold italic
link"`, from `h2 h3 bold italic ul ol link`). The textarea stays the form's field,
out of sight, and holds the HTML: only `p`, `br`, `h2`, `h3`, `strong`, `em`, `ul`,
`ol`, `li` and `a` (http, https, mailto, tel or the same site), so the form sends what
it always sent. Without the script it is the plain textarea. Its label, hint,
placeholder, `required`, `disabled` and `readonly` carry over, and every change is an
`input` on the textarea.

Pasted or dropped content is brought down to the same tags first. Emphasis is colour,
as everywhere in `.ins-prose`. Ctrl+B, Ctrl+I and Ctrl+K (a link) work on any keyboard
layout, Alt+F10 reaches the toolbar, which is one Tab stop moved along by the arrows,
and Esc goes back to the text. `data-ins-height` on the textarea is the least height
of the writing area. `Insiyab.editor(el)` gives the HTML, `Insiyab.editor(el, html)`
sets it (cleaned), and `Insiyab.editor.clean(html)` is the cleaning on its own. A
server must still clean what it receives. The words are under `editor` in
`Insiyab.strings`.

### Picture viewer

```html
<link rel="stylesheet" href="insiyab/plugins/insiyab-picture.css">
<script src="insiyab/plugins/insiyab-picture.js" defer></script>

<button class="ins-btn" type="button" data-ins-picture="photo.jpg" data-ins-picture-title="الواجهة">عرض الصورة</button>
```

A picture in a dialog of its own. Framed, it is fitted and never shown past its own
size; the wheel zooms about the pointer, a drag or the arrows move it, and the dialog
does not resize while zooming. `data-ins-picture-fill` (always, on a narrow window)
fills the window: a tap zooms in about the point and a second one fits it again. With
a mouse the zoom buttons show; under a finger they are left out and two fingers pinch.
Esc, a press outside or the cross closes it, and the focus goes back to its button.
From script: `Insiyab.viewPicture(src, { title, fill })`.

### Searchable pick

```html
<link rel="stylesheet" href="insiyab/plugins/insiyab-pick.css">
<script src="insiyab/plugins/insiyab-pick.js" defer></script>

<select class="ins-select" name="city" data-ins-pick>
  <option value="">اختر مدينة</option>
  <optgroup label="سوريا">
    <option value="dam" data-ins-keywords="Damascus">دمشق</option>
    <option value="alp">حلب</option>
  </optgroup>
</select>
```

A native `<select>` gains a field whose list searches as you type: every typed word
anywhere in an option's text or its `data-ins-keywords`, Arabic folded, with each
`<optgroup>` as a heading. The arrows move the highlight without choosing, Enter or a
click picks, Esc closes unchanged, and a screen reader hears the active option and the
count of results. The select keeps its value, its `change` event and its form
validation; a script that sets `select.value` dispatches `change` so the field follows.
On a narrow screen, or with `data-ins-pick="dialog"`, the list opens in a dialog.
`data-ins-pick-search` and `data-ins-pick-empty` change the search's placeholder and
the empty line; a pick raises `ins:pick`.

## React

`@insiyab/react`, on npm and in [packages/react](packages/react/README.md), is a set of React components over the same classes and attributes: the CSS
stays the source of truth, and the core script still does the behavior, loaded in
`<head>` as on any page.

```jsx
<Field label="التاريخ">
  <DateField name="delivery" value={date} onValueChange={setDate} />
</Field>
```

Each component renders the markup this README shows. What only needs attributes is
rendered complete, so a server-rendered page hydrates without a mismatch. What the
core rebuilds (the date field, most plugins) is handed to it only after React has
mounted. The test for it builds every docs example with the components and compares
the result, once the core has built both, with the example itself.

## Jinja

The `insiyab` Python package, in [packages/jinja](packages/jinja/README.md) and not
published to PyPI, is a set of Jinja macros that write the markup this README
shows, with the library's files in the package and one call to set it up: `insiyab.init_app(app)` for Flask, or
`insiyab.register(env)` for any Jinja2 environment.

```jinja
{% import "insiyab/ui.html" as ins %}
{{ ins.head(plugins=['phone']) }}
{% call ins.field('الهاتف', id='mobile') %}{{ ins.phone(id='mobile', name='mobile') }}{% endcall %}
```

Its test renders the same docs examples as the React wrapper's and compares them the
same way.

## Development

Node 18+ for the build; nothing else, and no dependencies at all.

```sh
node build.mjs           # src/css/*.css + src/js → dist/, and demo/src → demo/
node build.mjs --check    # build and verify, write nothing
node serve.mjs            # then open http://localhost:4173
```

**The demo is generated.** Edit `demo/src/`, never the `demo/*.html` it writes:

```
demo/src/site.mjs         the page list — sidebar order, titles, search terms
demo/src/layout.html      the shell every page is poured into
demo/src/pages/<slug>.html one fragment per page, content only
demo/assets/              the docs site's own CSS and JS — not part of the library
brand/                    the logo: svg, png and ico, written by packages/avalonia/tools/BrandGen
```

In a fragment, `<demo-example>…</demo-example>` renders its markup live and prints
the same markup, highlighted, under it — so an example and its listing cannot
drift apart. `<demo-code lang="js">` is a listing on its own. The build fails on a
page missing from the list, a link to a page that does not exist, an icon the
sprite does not have, or a section heading with no `id`.

**Serve the demo, do not open the file.** Over `file://` the self-hosted faces
count as cross-origin, the browser blocks them, and the typography silently falls
back to a system serif — which hides the most visible part of any change.

The stylesheet is authored in parts under `src/css/` and concatenated in filename
order. One hand-maintained 4,000-line file is unmaintainable by month three; a
build script is not. The build also:

- duplicates the dark palette into a `prefers-color-scheme` variant, so it is
  written once rather than twice, and gives every component rule keyed on
  `:root[data-ins-theme="dark"]` the same twin, in place, so an OS set to dark
  paints exactly what an explicit dark choice does;
- fails if any `--dk-*`, `--bs-*` or other pre-rename token survives;
- fails if any `var()` reads a token nothing declares — an undefined custom
  property invalidates its whole declaration silently, which is how three
  shadows in the original sheet were dead for months.

### Tests

```sh
node test/run.mjs                 # build, then every test/*.test.mjs
node test/run.mjs sidebar dark    # only the files whose names contain a word
node test/run.mjs --verbose       # every check, not only failures
```

About 860 checks in twenty-four files, each driving a real headless Chrome with real
key and pointer events, on a throwaway profile, against a server the runner
starts on a free port. Needs Chrome, found in the usual places or through
`CHROME`, and no npm packages for the library's own tests: the driver is a small
DevTools-protocol client in `test/lib/`. The wrappers' tests need their own
tools: `npm install` in `packages/react`, and Python 3.8+ with Jinja2 (and Flask)
for `packages/jinja`. Each is reported as skipped without them.
A file that hangs is stopped after three minutes, with its browser, and reported
as failed; `INS_TEST_TIMEOUT` (seconds) changes the limit.

Component behavior is tested on `test/fixtures/`, which exists only for the
tests, so the docs can change their examples without breaking them. The
shell-level behavior is tested on the docs site, because it needs a real
multi-page shell: the theme sweep, the sidebar marker and its scroll, and OS dark
mode compared element by element with an explicit dark choice.

## License

Apache-2.0 for the code — see [LICENSE](LICENSE) and [NOTICE](NOTICE). The bundled
fonts are SIL Open Font License 1.1, with their own licenses in [`fonts/`](fonts/).
The icons in the docs derive from Lucide, see [THIRD-PARTY-NOTICES](THIRD-PARTY-NOTICES).
