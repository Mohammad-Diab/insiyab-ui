<img src="https://raw.githubusercontent.com/Mohammad-Diab/insiyab-ui/main/brand/mark-256.png" width="88" height="88" alt="Insiyab logo">

# @insiyab/react

React components for [Insiyab](https://github.com/Mohammad-Diab/insiyab-ui#readme). They are thin covers over the
library's classes and attributes, not a second implementation. The CSS stays the
source of truth, and the core script (`insiyab.js`) does the behavior: the date
picker, the tabs' arrow keys, the menus, the dialogs, the plugins. A component
renders the markup the docs show and keeps React's state in step with what the core
does to it.

Both are on npm, and their versions move together:

```sh
npm install insiyab @insiyab/react
```

React 18 or later; the tests run on React 19. Written in TypeScript; the types ship
with it.

## Loading the core

The components need the stylesheet and the script on the page, as any Insiyab page
does. Put them in `<head>`: the small boot script sets the theme before the first
paint, and the rest is deferred, which still runs before the app's own module:

```html
<link rel="stylesheet" href="/insiyab/insiyab.css">
<script src="/insiyab/insiyab-boot.js"></script>
<script src="/insiyab/insiyab.js" defer></script>
<!-- and each plugin you use, after it -->
<link rel="stylesheet" href="/insiyab/plugins/insiyab-phone.css">
<script src="/insiyab/plugins/insiyab-phone.js" defer></script>
```

With a bundler you can import them instead, before the app renders. Keep the
`insiyab-boot.js` tag in `<head>` then, or a dark-mode visit flashes the light theme once:

```js
import 'insiyab/css';
import 'insiyab';
import 'insiyab/plugins/insiyab-phone.js';
```

The package never imports the core itself. It calls `window.Insiyab` when it needs
it, so a component rendered on a server or before the script arrives just renders
its markup.

**Next.js and other server rendering.** The core stamps `<html>` before the first
paint (`data-ins-js`, the theme, the brand color), so give the root element
`suppressHydrationWarning`, as any theme script needs:

```jsx
<html lang="ar" dir="rtl" suppressHydrationWarning>
```

The components carry `'use client'` where they need it. The rest is covered by the
design: see "How it works".

## Using it

```jsx
import { Panel, Field, Input, DateField, Button, toast } from '@insiyab/react';

export function Delivery() {
  const [date, setDate] = useState('2026-09-30');
  return (
    <Panel title="التسليم" footer={<Button variant="primary" onClick={() => toast('حُفظ', 'ok')}>حفظ</Button>}>
      <Field label="العنوان" hint="الشارع والمبنى" required>
        <Input name="address" />
      </Field>
      <Field label="التاريخ">
        <DateField name="delivery" value={date} onValueChange={setDate} min="2026-09-23" />
      </Field>
    </Panel>
  );
}
```

The same conventions hold throughout:

- **Props are the class's modifiers.** `variant`, `size`, `tone`, `card`, `flush`,
  `iconOnly`… each maps to one class from the docs. Anything else is passed on as
  an attribute, so `className`, `id`, `aria-*` and `data-*` work everywhere. A
  utility class goes in `className`.
- **Composite fields put `ref` and the input's attributes on the real input**, and
  `className`/`style` on the outermost element, the one you see. `inputClassName`
  reaches the input itself. This covers `Check`, `Switch`, `Tile`, `Search`,
  `PasswordInput`, `NumberInput`, `DateField`, `Combo`, `PhoneField`, `ColorField`,
  `PickSelect`, `Editor`, `Otp` and `FileField`. Form libraries that register by `ref` (React Hook Form) get
  the input.
- **`Field` wires its control.** The label's `for`, the control's `id`, and
  `aria-describedby` naming the hint and the message are all set for you. `error`
  shows a message and marks the control invalid. Inside `<Form validate>`, each field
  gets the empty message the core fills with the browser's own words, and
  `validationMessage` replaces those words.
- **Values are controlled or not, as React's own inputs are.** `value` with
  `onValueChange`, or `defaultValue`. The same goes for `open`/`onOpenChange`,
  `step`/`onStepChange`, `pressed`/`onPressedChange`, `folded`/`onFoldedChange` and `checked`/`onCheckedChange`.
  A controlled value the page refuses to change is put back.
- **The docs' attributes are props.** On `Button` and `CloseButton`: `tip`,
  `confirm` (with `confirmOk`, `confirmTone`), `toast` (with `toastTone`) and
  `dismiss`. They render exactly the attribute, so the behavior is the core's.
  `Button` also takes `busy` (with `busyPress`), `fab` (with `extended`), `dot` and
  `picture` (with `pictureTitle` and `pictureFill`).
- **Text defaults are Arabic**, like the library: `CloseButton`'s «إغلاق»,
  `Pagination`'s «السابق»/«التالي». They come from one table (`WRAPPER_STRINGS`, Arabic
  and English); `<InsiyabProvider lang="en">` switches it, its `strings` replace any of
  them, and every one is still a prop.
- **Links take `as`, or the provider's `renderLink`.** `SidebarLink`, `NavbarLink`,
  `MenuItem`, `ListItem`, `Button` with `href`, `Pagination` with `href` and
  `Breadcrumb` draw their links the same way; see [Routers](#routers).
- **No icons ship.** Pass your own element to `icon`. `<Icon name="i-check" />` is
  the `<svg class="ico"><use href="#i-check"/></svg>` the docs use with a sprite.

## Components

| Group | Components |
|---|---|
| Layout | `Container` `Stack` `Row` `Cols` `Grid` `Toolbar` `FieldRow` `FormCommit` `Viewer` |
| Type | `Display` `Heading` `Lead` `Eyebrow` `Prose` `Kbd` `Num` `Money` `Divider` |
| Surfaces | `Glass` `Card` (`CardMedia` `CardBody`) `Media` `Panel` (`PanelHead` `PanelBody` `PanelFoot`) |
| Data | `DataTable` (a column's `tone` and `generated`) `Table` `Stat` `Pill` `Badge` (both with the category tones `cat-1`…`cat-8`, and `generated`) `Generated` `Avatar` `List` `ListItem` `Chip` `Chips` `Tags` |
| Buttons | `Button` `ButtonGroup` `ToggleButton` `CloseButton` `Icon` |
| Forms | `Form` `Field` `Input` `Select` `Textarea` `InputGroup` `Addon` `Check` `Radio` `Switch` `SwitchGrid` `Tile` `TileGrid` `Search` `PasswordInput` `NumberInput` `Range` `Seg` `Blank` `Matrix` `RepeatList` |
| Pickers | `Combo` `DateField` (a range: `rangeEnd`/`rangeStart` name the other field's id) `DateTimeField` `TimeField` (all three take `format`) |
| Feedback | `Alert` `Empty` `Progress` `Ring` `ProgressIcon` `Meter` `Gauge` `Skeleton` `Spinner` `Loading` |
| Overlay | `Dialog` `ConfirmDialog` `Drawer` `Menu` `Popover` `MenuItem` `MenuCheckbox` `MenuRadio` `MenuLabel` `MenuSeparator` `MenuGroup` `Tooltip` |
| Navigation | `PageHead` `Breadcrumb` `Tabs` `TabList` `Tab` `TabPanel` `Pagination` `Navbar` `NavbarLink` `Accordion` `Collapse` `Steps` (`dots`) `NumList` `Wizard` (`motion="pane"` or `"slide"`, `dots`) `WizardPanel` |
| Shell | `Shell` `Sidebar` `SidebarBrand` `SidebarGroup` `SidebarLink` `SidebarToggle` `Topbar` `TopbarTitle` `Island` `BottomNav` `BottomNavItem` `ThemeToggle` |
| Plugins | `Otp` `PhoneField` `FileField` `ColorField` `Tree` `Timeline` `TimelineItem` `TimelineDay` `RelativeTime` `Carousel` `Toc` `useScrollspy` `CommandPalette` `NotificationBell` (notify) `BirthDateField` (birthdate) `Chart` (chart) `MonthCalendar` (month) `SortableList` (sortable) `PickSelect` (pick) `Editor` (editor) `viewPicture` and `Button`'s `picture` (picture) |
| App | `InsiyabProvider` `BrandScope` `useBrand` `useToast` `useStrings` |

The Hijri calendar is a prop, not a component: `<DateField calendar="hijri" />` once
its plugin is loaded. Each plugin component needs its plugin's script (and
stylesheet) on the page, as on a plain page.

The functions are the core's, safe to call on a server, where they do nothing:
`toast(message, tone)` (the element) or `toast(message, { tone, duration, action, id })`
(the id), `dismissToast(id?)`, `confirm(message, options)` (a `Promise<boolean>`),
`theme(mode)`, `toggleTheme()`, `brand(hex, { accent, persist, scope })`,
`strings(lang, words)`, `sidebar(state)`, `viewPicture(src, { title, fill })` (a `Promise` that settles when the viewer closes), `guard(form, state?)` (whether a guarded form has unsaved changes; `false` keeps it as saved, `true` marks it unsaved) and `cleanEditorHtml(html)` (the editor plugin's cleaning on its own). `core()` returns `window.Insiyab` itself,
typed, for anything else.

The hooks: `useTheme()` returns the theme showing and a setter;
`useInsiyabEvent('ins:…', handler)` listens to any of the core's events; `useToast()`
gives `show`, `success`, `error` (announced as an alert), `warn`, `info` and `dismiss`;
`useBrand(primary, { accent, persist })` sets the page's brand while mounted; and
`useStrings()` gives the components' words in the provider's language.

## The provider

None of it is required; without it the components are Arabic and draw plain `<a>`s.

```jsx
<InsiyabProvider
  lang="ar"
  strings={{ close: 'إغلاق النافذة', ok: 'نعم', notify: { title: 'التنبيهات' } }}
  brand={{ primary: account.primary, accent: account.accent, persist: true }}
  density="touch"
  dateFormat="yyyy-MM-dd"
  timeFormat="hh:mm a"
  renderLink={({ href, ...p }) => <Link to={href} {...p} />}
>
  <App />
</InsiyabProvider>
```

- `strings` replaces the components' words (`WrapperStrings`) and is handed to the
  core as well (`Insiyab.strings`), so the calendar, the core's confirmation and the
  plugins (under their names) say the same. It is handed over while rendering, before
  the fields below build. Keep the object stable (a constant, or `useMemo`).
- `brand` is `useBrand`. With `persist`, `insiyab-boot.js` paints it before the first
  paint of the next visit.
- `density`, `dateFormat` and `timeFormat` are the attributes on `<html>`
  (`data-ins-density`, `data-ins-date-format`, `data-ins-time-format`), removed when
  the provider goes.
- `<BrandScope primary accent>` is a part of the page in a brand of its own, for a
  preview: `Insiyab.brand(primary, { scope })` on its element.

## Routers

Every component that draws a link draws it one way: as the component in its `as`
prop, else through the provider's `renderLink`, else as an `<a>`.

```jsx
import { Link, NavLink } from 'react-router';

<SidebarLink as={NavLink} to="/customers" icon={<Icon name="i-users" />}>العملاء</SidebarLink>
<NavbarLink as={NavLink} to="/" end>الرئيسية</NavbarLink>
<MenuItem as={Link} to="/settings">الإعدادات</MenuItem>
<Button href="/new">موعد جديد</Button>                     {/* through renderLink */}
<Pagination page={page} count={9} href={(n) => `?page=${n}`} as={Link} />  {/* `to` too */}
```

With `as`, the router's own props (`to`, `end`, `replace`, `state`) pass straight
through, and a `NavLink`'s active state is the current page: it sets `aria-current`,
which the navbar, the list and the menu already style, and a `SidebarLink` with no
`current` watches it and moves the marker, flight and all, as `current` does.
`Pagination` and `Breadcrumb` work their addresses out themselves, so with `as` they
pass each one as both `href` and `to`. `Breadcrumb`'s own `renderLink(crumb)` still
works; `as` and the provider's `renderLink` are the same thing for every component.

## Confirmation, toasts, fields

```jsx
<ConfirmDialog
  open={open} onOpenChange={setOpen}
  danger title="حذف العميل" message="لا يمكن التراجع عن هذا."
  typeToConfirm="حذف"
  onConfirm={() => api.deleteCustomer(id)}      // a promise: busy until it settles; a rejection stays open with its message
/>

const toast = useToast();
toast.success('حُفظ');
const id = toast.show('جارٍ الرفع…', { duration: 0 });
toast.dismiss(id);
toast.info('حُذف الموعد', { action: { label: 'تراجع', run: undo } });

<TimeField name="at" value={time} onValueChange={setTime} format="hh:mm a" min="08:00" max="20:00" step={15} />
<DateTimeField name="when" value={when} onValueChange={setWhen} format="yyyy-MM-dd hh:mm a" />
<NotificationBell icon={<BellIcon />} items={items} onRead={(id, all) => markRead(id, all)} footer={<Link to="/notifications">عرض الكل</Link>} />
<Tags name="tags" options={options} value={tags} onValueChange={setTags} />
<Pill tone="cat-3">في الغرفة</Pill>   {/* or className="tone-rose", a tone of your own */}
```

A prop of a core-built field that changes after mount reaches the core: `min`,
`max`, `format` and `step` are written again and the value re-shown and re-checked,
without reporting a change.

## Busy buttons, the dot, meters

```jsx
<Button variant="primary" busy={saving}><Icon name="i-check" />حفظ</Button>
<Button variant="danger" busy={running} busyPress onClick={stop}>إيقاف</Button>
<Button variant="primary" fab aria-label="إضافة"><Icon name="i-plus" /></Button>
<Button variant="primary" fab extended><Icon name="i-plus" />إضافة</Button>
<Button variant="ghost" iconOnly dot={hasNew} aria-label={hasNew ? 'الرسائل، فيها جديد' : 'الرسائل'}><Icon name="i-bell" /></Button>
<Button variant="secondary" picture="/photos/view.jpg" pictureTitle="منظر">عرض الصورة</Button>

<Meter label="مساحة التخزين" max={128} parts={[
  { value: 25, label: 'الصور', figure: '25 GB', tone: 'ok' },
  { value: 40, label: 'التطبيقات', figure: '40 GB', tone: 'brand' }
]} />
<ProgressIcon busy={downloading} value={percent} label="تنزيل الملف"><Icon name="i-download" /></ProgressIcon>

<Field label="اسم المستخدم" warning="يشبه اسمًا موجودًا، فتأكد منه.">…</Field>
<Switch danger label="حذف المسودّات تلقائيًا" />
<Tile name="choice" value="b" defaultChecked disabled verdict="bad" dense title="الثاني" />
```

- **`busy`** is the core's busy button: the leading icon turns into a spinner of the same size (or a spinner turns over the words), the button keeps its width, gets `aria-disabled` and drops presses, and keeps its focus. `busyPress` keeps it pressable, for a Stop button. `loading` is still there: a spinner in front and the button disabled.
- **`fab`** floats the button at the end of the screen's foot, above the safe area and above a visible `BottomNav`. `size="sm"` makes it 44px; `extended` makes it a pill with words.
- **`dot`** is the new-item dot, on `Button`, `ToggleButton`, `Island`, `SidebarLink`, `NavbarLink`, `Tab` and `BottomNavItem`. A screen reader does not hear it, so say "new" in the name as well.
- **`picture`** opens the picture plugin's viewer (zoom by the wheel, a pinch, a tap or the keys; drag to move). On a link, `picture` (`true`) takes the `href`, and the link is drawn as a plain `<a>`, not through `renderLink`, so a router does not navigate first. `viewPicture(src, { title, fill })` opens it from code.
- **`Meter`** is a whole in parts: one piece of the bar per part, its length the part's `value`; `max` leaves the rest empty; a part with `hidden` leaves both the bar and the legend. `tone` is `ok`, `info`, `warn`, `bad`, `brand` or `mute`.
- **`ProgressIcon`** shrinks its icon inside a ring that fills to `value` and keeps turning while `busy`; without `value` a short arc turns. With `label` it is read as a progress bar; inside a button leave `label` out and say the state in the button's name.
- **`Field`'s `warning`** is a notice in the warning tone: it describes the control, but does not mark it invalid or block the form. An `error` takes its place. **`Tile`**'s `verdict` (`ok` or `bad`) colours a judged choice and adds a tick or a cross, with the verdict read after the title (`verdictLabel`, «، صحيح» / «، خطأ» by default); `dense` tightens it. **`Switch`**'s `danger` turns the track the danger tone when on.

## Numbered lists, the bottom nav, long lists to pick from

```jsx
<NumList
  label="البنود" title="البنود" foldable foot={`أُنجز ${done} من ${entries.length}`}
  items={entries.map((e, i) => ({ key: e.id, label: e.title, state: e.done ? 'done' : undefined, flag: e.flagged, ariaLabel: `البند ${i + 1}${e.done ? '، تم' : ''}` }))}
  value={at} onValueChange={setAt}
/>
<NumList label="البنود" shape="strip" items={entries.map(() => ({}))} value={at} onValueChange={setAt} />

<BottomNav label="الأقسام" value={section} onValueChange={setSection} onReselect={() => window.scrollTo({ top: 0 })} className="ins-hide-above-md">
  <BottomNavItem value="home" icon={<Icon name="i-home" />} label="الرئيسية" />
  <BottomNavItem value="inbox" icon={<Icon name="i-inbox" />} label="الوارد" badge={unread || null} />
  <BottomNavItem value="me" icon={<Icon name="i-user" />} label="الحساب" dot={hasNew} />
</BottomNav>

<Field label="الصنف">
  <PickSelect name="kind" value={kind} onValueChange={setKind} placeholder="اختر صنفًا" options={[
    { group: 'فواكه', options: [{ value: 'apple', label: 'تفاح', keywords: 'apple' }] },
    { group: 'خضار', options: [{ value: 'tomato', label: 'بندورة', keywords: 'طماطم tomato' }] }
  ]} />
</Field>
```

- **`NumList`** is the core's numbered list: one Tab stop, the arrows (along the reading direction in a strip), Home and End, Enter or Space to pick. `value` is the current item's place from 0; the core keeps it in view. `shape` is `list` (a side list with `title`, a fold button with `foldable`, and `foot`), `strip` or `wrap`. Each item takes `state` (`done`, `right`, `wrong`), `flag`, and `ariaLabel`, which should say its state in words. `href` makes an item a link (`as` for a router's).
- **`BottomNav`** is a phone's main pages at the screen's foot; hide it on wide screens with `ins-hide-above-md`. A press flies the pill to the new item and calls `onValueChange`; a press on the current item calls `onReselect` instead. Items are buttons, or links with `href` (and `as`, or the provider's `renderLink`). With a router, give each item its path as `value` and pass the current path as `value`; use a plain `Link` as `as`, not a `NavLink`, whose own `aria-current` would fight the pill.
- **`PickSelect`** is the pick plugin's searchable list over a real `<select>`, which keeps the form's value: search as you type (Arabic folded, any order of words, `keywords` too), groups under headings, a dialog on a phone (`dialog` for every screen). `onChange` and `onValueChange` hear a choice. `core()?.pick?.(ref.current)` opens it from code. Needs `insiyab-pick.js` and its stylesheet.

## Covers, frames, a document beside a form, small parts

```jsx
<Card as="article">
  <CardMedia src="/photos/hills.jpg" alt="" ratio="4/3" />
  <CardBody><h3 className="ins-h4">رحلة إلى الجبل</h3><p className="ins-muted">يومان بين القرى والينابيع.</p></CardBody>
</Card>
<Media ratio="21/9"><iframe src="/embed/map" title="الخريطة" loading="lazy" /></Media>

<Viewer title="الدليل" actions={<Button variant="ghost" size="sm" href="/guide.pdf" target="_blank">فتح في نافذة</Button>}>
  <iframe name="doc" src="/guide.pdf" title="الدليل" />
</Viewer>

<p className="ins-prose">عاصمة سوريا هي <Blank name="capital" aria-label="العاصمة" verdict={judged ? (right ? 'ok' : 'bad') : undefined} />.</p>
<Gauge min={0} max={100} value={85} low={20} high={60} optimum={100} aria-label="شحن البطارية">85%</Gauge>
<SidebarBrand href="/" mark="ج" name="جمعية أصدقاء المكتبة العامة" sub="الإدارة" wrap />

<Generated className="ins-note ins-note--info">يغلب على الطلبات المرتجعة عيب في التغليف.</Generated>
<Pill tone="info" generated>مسودة</Pill>
<DataTable rowKey="id" rows={rows} columns={[
  { key: 'stock', header: 'المخزون', numeric: true, tone: (r) => (r.stock < 10 ? 'bad' : undefined) },
  { key: 'summary', header: 'الملخص', generated: (r) => r.auto && 'ملخص آلي' }
]} />
```

- **`CardMedia`** is a card's cover, its first child: an `img` (or `as="picture"`, `as="video"`) cut to fill `ratio` (`4/3`, `1`, `21/9`; 16:9 without it). **`CardBody`** holds the text under it. **`Media`** is a frame for a video or an embedded page at its ratio, shimmering until what it holds has loaded.
- **`Viewer`** is a document in a pane (the second pane of a split): a bar with `title` and `actions` over a body that fills the pane and scrolls by itself. An `<iframe name="doc">` in it opens every link whose `target` is `doc`, with no script.
- **`Blank`** is a field inside running text, on the line's baseline at the text's size; `verdict` is `ok` or `bad`, and `size` fixes its width. Give it an `aria-label`.
- **`Gauge`** is the native `<meter>`: a value in a known range, toned by the browser's own judgement when `low`, `high` and `optimum` are given; `size` is `sm` or `lg`. For work in progress use `Progress`; for a whole in parts, `Meter`.
- **`SidebarBrand`'s `wrap`** puts a long name on two balanced lines, a step smaller, instead of cutting it short.
- **`generated`** marks content the system wrote itself. On `Pill`, `Badge` and a `DataTable` column (a function of the row) it is the spark alone, its words («توليد آلي», or the string given) its name and tooltip; `<Generated as="p">` puts the spark and the words first in any element. **`tone`** on a `DataTable` column colours a cell (`ok`, `warn`, `bad`, `info`, `brand`, `mute`) over its row's fill; say what it means in the cell too. In a plain `Table`, write `data-ins-tone` on the `td`.
- Nothing to do for the row hover on light tables or a formula in Arabic text: the stylesheet does both. A `<math>` (or KaTeX, MathJax) inside `Prose` reads left to right.

## Repeatable rows, the editor, a matrix, leaving a form

```jsx
<RepeatList
  label="بنود الطلب" name="items" min={1} max={10} addLabel="إضافة بند"
  items={lines} itemKey="id" create={() => ({ id: crypto.randomUUID(), name: '', qty: 1 })}
  onItemsChange={setLines}
  renderRow={(line, row) => (
    <>
      {row.number}
      <Input name={row.name('name')} aria-label="الصنف" value={line.name} onChange={…} />
      <Input name={row.name('qty')} type="number" aria-label="الكمية" value={line.qty} onChange={…} />
      {row.remove}
    </>
  )}
/>

<Field label="الملاحظات">
  <Editor name="notes" value={html} onValueChange={setHtml} tools={['h2', 'bold', 'italic', 'ul', 'link']} height={200} />
</Field>

<Matrix
  cards
  columns={[{ value: '1', label: 'ضعيف', points: '1' }, { value: '3', label: 'جيد', points: '3' }, { value: '5', label: 'ممتاز', points: '5' }]}
  rows={criteria.map((c) => ({ name: c.id, label: c.title, cells: c.levels, suggested: c.proposal }))}
  value={answers} onValueChange={(next) => setAnswers(next)}
/>

<Form guard dirty={formState.isDirty} onSubmit={save}>…</Form>
```

- **`RepeatList`** is rows the user adds and removes, in the repeat plugin's look (`insiyab-repeat.css`; its script is not needed). The rows are React's: `items`, `create` for a new one, and `onItemsChange(items, { action, item, index })`. `renderRow` places what it is handed: `row.number`, `row.remove` (off at `min`), and with `sortable` `row.handle`, the rows then moving by drag or from the keys through the sortable plugin. `row.name('qty')` is `items[2][qty]` and `row.id('qty')` `items-2-qty`, numbered by place as the plugin numbers them, so a plain form post reads them as a list. The add button turns off at `max`. After a change, focus goes where the plugin puts it (the new row's first field, or the row that took the removed one's place), the change is read out, and a `change` event goes out from the list, so a form that saves itself sees it. A new row slides in and a removed one folds shut as the plugin's do (a copy of it, its fields off), unless motion is off.
- **`Editor`** is the editor plugin over a real `<textarea>`, which stays the form's field and holds clean HTML: only `p`, `br`, `h2`, `h3`, `strong`, `em`, `ul`, `ol`, `li` and safe links. `value` is written in (cleaned) whenever it changes, and not reported back. Every edit reaches `onValueChange(html)`, and `onChange` hears it as the textarea's native `input` event (React never sees the plugin's writes), which is what a form library's `register` needs. `tools` and `height` are read when it is built: a new `tools` builds it again. `disabled`, `readOnly` and a `Field`'s message reach the writing area. A server must still clean what it receives. Needs `insiyab-editor.js` and its stylesheet; without them it is the plain textarea.
- **`Matrix`** is a choice matrix from data: a radio per row and column, or with `cards` a card around each radio, its `points` and its words. `suggested` on a row draws that answer's cell with a dashed rim and a tag («مقترح», or `suggestedLabel`) that stays when another is chosen. A row answered otherwise gets `.is-overridden`, and `onValueChange` says so (`{ row, value, suggested, overridden }`). Each radio is named by its row and column, as the core names them.
- **`Form`'s `guard`** asks before the page is left while the form holds changes it has not kept: the browser's own question on closing or reloading, and the library's confirmation on any link in the page. That includes a router's `Link` and the provider's `renderLink`, since they draw `<a href>`: the click is held and made again on a yes, so the router navigates then. A string is the question. A form React sends itself (`onSubmit` with `preventDefault`) is not kept by sending: once the save has gone through, pass `dirty={false}` or call `guard(form, false)`. `dirty` hands the guard what the page knows, a form library's `isDirty` say: `true` marks the form unsaved, `false` keeps what it holds now as saved. `guard(form)` tells whether it has anything to lose.

Back and forward, and `navigate()` from code, are the router's to block. With React Router:

```jsx
const form = useRef(null);
const blocker = useBlocker(({ historyAction }) => historyAction === 'POP' && !!form.current && guard(form.current));
useEffect(() => {
  if (blocker.state === 'blocked') confirm('في الصفحة تغييرات لم تُحفظ بعد.', { title: 'أتغادر الصفحة؟', tone: 'danger' }).then((yes) => (yes ? blocker.proceed() : blocker.reset()));
}, [blocker]);

<Form ref={form} guard>…</Form>
```

Link clicks are left to the core there (`historyAction` is `PUSH` for them), or the question would come twice.

## Tables, lists, charts, calendars

```jsx
<DataTable
  columns={[
    { key: 'name', header: 'العميل', sortable: true },
    { key: 'owner', header: 'المسؤول' },
    { key: 'amount', header: 'المبلغ', numeric: true, sortable: true, render: (r) => formatMoney(r.amount) }
  ]}
  rows={data?.rows ?? []}
  rowKey="id"
  loading={isLoading}
  empty="لا طلبات"
  sort={sort} onSortChange={setSort}              // { key, dir: 'asc' | 'desc' }: fetch in that order
  onRowClick={(r) => navigate('/orders/' + r.id)}  // Enter and Space too
  renderDetail={(r) => <OrderSummary order={r} />} expanded={open} onExpandedChange={setOpen}
  groupBy={(r) => r.owner} groupHeader={(g, rows) => g + ' · ' + rows.length}
  selectable selection={picked} onSelectionChange={setPicked}
  bulkActions={<Button size="sm">تصدير</Button>}
  sticky height="28rem" toolbar={<Search … />}
/>
```

- **Sorting is the page's.** A sortable heading is a button in a `th` with
  `aria-sort`; a press asks `onSortChange` for the next order (the same column turns
  round). The core's own sort is told no, so the rows stay in the order `rows` gives.
- **Sections** are runs of rows with the same `groupBy`, each a `<tbody>` under a
  `<th scope="rowgroup">` heading, and each its own card.
- **The selection** is React's: checkboxes in `.ins-table-check` cells, the header box
  ticked, mixed or clear, Shift ticks the rows between, and the `.ins-bulkbar` shows
  the count (read out) and `bulkActions` while anything is ticked.
- **Narrow screens**: below 40rem of its box each row is a card, every value under its
  column's heading (`label`, else the header when it is text). `stack={false}` keeps
  the table; `pin` keeps the first column in view instead.
- `rowKey` is a field or a function; `expanded`, `selection` and `sort` each have a
  `default…` for an uncontrolled table.

```jsx
<SortableList
  items={queue} itemKey="id" onReorder={(next, { from, to }) => save(next)}
  handle isFixed={(p) => p.status === 'in_room'} itemLabel={(p) => p.name}
  renderItem={(p, { handle }) => <div className="card">{handle}{p.name}</div>}
/>
```

The sortable plugin drags (mouse, finger, pen), scrolls the box near its edge, moves
from the keys (Space, the arrows, Home/End, Space, Escape) and reads each step out.
The order is React's: each move the plugin asks for is told no and handed to
`onReorder`, and the items glide to where React draws them, or back if `items`
never changes. `handle` hands `renderItem` a grip to place (`null` on a fixed
item); without it the whole item is the grip. `orientation="horizontal"` is a row in
the page's direction.

```jsx
<Chart type="line" labels={days} series={[{ name: 'المحصّل', values }]} currency="SYP" height={240} />
<Chart type="radar" labels={axes} series={branches} max={100} format={(v, where) => (where === 'tip' ? v + '%' : undefined)} />
<Chart type="bar" labels={names} series={[completed, noShow]} colors={['#1D9E75', '#FB7185']} caption="الأسبوع" />
<Chart type="scatter" labels={tasks} series={[planned, actual]} refLine="diagonal" />
```

`Chart` draws with the chart plugin: `bar`, `hbar`, `histogram`, `line`, `area`,
`donut`, `spark`, `radar`, `scatter` and `heatmap`. `currency` writes money (compact on the axes);
`format(value, where)` writes anything else (`where` is `axis`, `tip`, `legend`,
`total` or `aria`). `stack`, `max`/`min` (a radar's scale), `height`,
`colors` (the series' colours, six at most), `center`/`centerLabel` (a donut). `scatter` takes the first series along and each one after it up, a point per label; `refLine` (`diagonal`, or a value) draws a reference line. `heatmap` is a cell per label and series, as deep as its value; `min`/`max` fix its two ends. It is
drawn again when the data changes, and let go when it unmounts.

```jsx
<MonthCalendar
  events={bookings.map((a) => ({ id: a.id, date: a.day, time: a.time, duration: 30, title: a.name, tone: TONE[a.status] }))}
  date={day} onDateChange={setDay} view={view} onViewChange={setView}
  workHours={[8, 17]}
  onEventClick={(e) => open(e.id)} onDayClick={(date, time) => book(date, time)}
/>
```

`MonthCalendar` is the month plugin from data: the month, the week and the day by the
hour, with the plugin's header. `date` and `view` are controlled or not, and a move
the plugin makes is reported and put back if the page keeps its own. An event with an
`id` and no `href` is a button; `tone` takes the four states and `cat-1` … `cat-8`,
and `className` a tone of your own. There is no dragging.

## How it works

The core changes the DOM it is given, and React assumes it owns the DOM it rendered.
The wrapper keeps the two apart in three ways, and the tests check each one.

1. **What only needs attributes is rendered complete.** The tabs' roles and ids, a
   menu's roles, the combobox pattern, a field's `aria-describedby`: the core's
   builders would stamp them, so the components render them already. The server's
   HTML and the built page are then the same, and hydration finds nothing to
   disagree with.
2. **What gets rebuilt is triggered only after mount.** The date field, the phone,
   color, OTP and file fields, the tree, the carousel, the palette and relative
   times: their trigger attribute (`data-ins-date`, `data-ins-phone`…) is never
   rendered. Each component sets it once mounted, then calls `Insiyab.init`. The
   core's own scan, which can run before React hydrates, finds nothing to rebuild,
   and without script the server's HTML is the plain field.
3. **What the core moves is rendered where the core keeps it.** The OTP box, the
   file box, the carousel's track, the tree's rows and the color field's group are
   already in the markup, so the plugins adopt them and never move a node React owns.
   Attributes the core takes over after building are read back rather than
   re-asserted: the date field's `type` and `name`, a shown password's `type`. React
   19 writes an input's `type` and `name` on every update. The hidden input the phone
   plugin adds outside the field is removed when the field unmounts.

Some things follow from that:

- A `Tree` whose shape changes (items added or removed) is rebuilt from scratch, and
  so is a `Carousel` whose slide count changes. Changing a label's text is an
  ordinary update.
- `DataTable` and `SortableList` say no to a core event the way `Chip` does:
  `ins:sort` for the table, `ins:sortable` for the list. `Chart` and `MonthCalendar`
  take their data as `CommandPalette` does, and the figure or the box they render is
  the plugin's inside.
- `CommandPalette` takes its items as data (`items={[{ label, href | run, group }]}`),
  because the plugin builds the whole dialog. Changing the array replaces them.
- A `SidebarLink`'s `current` is drawn from the first render. After that, a moved
  `current` is handed to `Insiyab.sidebarSelect`, so the marker flies between the
  links. With a router's `NavLink` and no `current`, its `aria-current` is watched
  instead.
- `TimeField` is rendered already inside the `.ins-time` box the core keeps it in, and
  the core builds it there rather than wrapping it.
- `NotificationBell`'s items are React's. The plugin adds its count and hidden
  "unread" words beside them, and an item it marks read on a press is put back if
  `items` still says unread after `onRead`.
- `Chip` and `Tags` say no to the core's `ins:chip-remove` and call `onRemove` or
  `onValueChange` instead, so a chip leaves when React's list says so. A chip the core
  adds to `Tags` makes way for the one React draws.
- `Button`'s `busy` is set once mounted, through `Insiyab.busy`, never rendered, so the spinner the core puts in the button is never in the server's HTML.
- The new-item dot is drawn by React (`<span class="ins-dot">` last in the element), so the core finds it already there and adds none.
- `Meter` renders its bar's box empty and leaves it to the core, which draws the pieces from the legend React renders and draws them again when it changes. React never reads or writes inside that box.
- `ProgressIcon` and `Ring` render the `--ins-value` the core would write, and tell React not to mind the core writing it again before hydration.
- `NumList` renders the current item and the one Tab stop exactly as the core would set them. A press the core makes current is reported, and put back if a controlled `value` stays; so is a fold.
- A `BottomNavItem`'s `aria-current` is drawn from the first render, as `SidebarLink`'s `current` is. After that the core moves it, so the pill flies: a press, a new `value`, or a press the page refuses, which flies it back.
- `PickSelect` is built after mount. The core does not watch `select.value`, so after React sets a value the component has the plugin read the select again (`Insiyab.init` on it); after a choice the page refuses, React puts the option back and the plugin reads it again. The plugin's button sits beside the select inside the component's box, so it leaves with it.
- `CardMedia` and `Media` render the `--ins-ratio` the core writes from `data-ins-ratio`, and tell React not to mind the core writing it again (and a frame's `is-loaded`) before hydration.
- The generated mark is drawn by React, first in its element, so the core finds it already there and adds none.
- `RepeatList` and `Matrix` are drawn whole by React. The repeat plugin's script would clone rows from a template React does not own, so the list only borrows its stylesheet; the matrix renders the names, the tag and the overridden row the core's builder would add, so a server-rendered matrix hydrates as it is.
- `Editor` is built after mount, as the date field is. The plugin moves the textarea into the editor's box, inside the component's own box, so React never loses track of it, and it goes when the component does.
- `Form`'s `guard` renders `data-ins-guard` and has the core scan the form's parent once mounted, since the core's guard builder looks for forms inside what it scans.

## Tests

From the repository root, after `npm install` in this folder:

```sh
node test/run.mjs react
```

- Parity: every example in `test/fixtures/parity/`, copied from the docs, is built
  here with these components and compared, once the core has built both, element by
  element and attribute by attribute. Ids are compared by position.
- Hydration: an app of the stateful components, rendered with `react-dom/server`,
  then hydrated after the core's scan has already run over it, in Strict Mode, with
  React's development build. A mismatch or a warning fails the test.
- Behavior: real clicks and keys on that app, read back from React state.
- Import: the same app bundled with the core and its plugins `import`ed, as a
  bundled app would load them, and mounted from nothing.
- Adoption: small apps in `test/extras.tsx` (the data table, the sortable list,
  charts and the month calendar from data, links through a router stand-in, the
  confirmation, toasts, fields whose props change after mount, the bell, chips and
  tags, the meter, the progress icon, a field's warning, the picture viewer, the pick,
  the numbered list and the bottom nav when the page keeps their value, cell tones and
  generated cells, scatter and heatmap charts, the leave guard, repeatable rows, the
  editor, and a matrix whose page keeps its value, the provider), each mounted alone and
  used with real clicks and keys.

Without `node_modules` here, the root test run reports this file as skipped.

## Building

```sh
npm run build    # tsc: dist/*.js and dist/*.d.ts, one per source file
```
