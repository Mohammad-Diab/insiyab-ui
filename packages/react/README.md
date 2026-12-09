<img src="https://raw.githubusercontent.com/Mohammad-Diab/insiyab-ui/main/brand/mark-256.png" width="88" height="88" alt="Insiyab logo">

# @insiyab/react

React components for [Insiyab](https://github.com/Mohammad-Diab/insiyab-ui#readme). They are thin covers over the
library's classes and attributes, not a second implementation. The CSS stays the
source of truth, and the core script (`insiyab.js`) does the behavior: the date
picker, the tabs' arrow keys, the menus, the dialogs, the plugins. A component
renders the markup the docs show and keeps React's state in step with what the core
does to it.

The core is on npm; this package is not published. Build it in this folder (see
[Building](#building)) and add it to your app by path:

```sh
npm install insiyab
npm install path/to/insiyab-ui/packages/react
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
  `Otp` and `FileField`. Form libraries that register by `ref` (React Hook Form) get
  the input.
- **`Field` wires its control.** The label's `for`, the control's `id`, and
  `aria-describedby` naming the hint and the message are all set for you. `error`
  shows a message and marks the control invalid. Inside `<Form validate>`, each field
  gets the empty message the core fills with the browser's own words, and
  `validationMessage` replaces those words.
- **Values are controlled or not, as React's own inputs are.** `value` with
  `onValueChange`, or `defaultValue`. The same goes for `open`/`onOpenChange`,
  `step`/`onStepChange`, `pressed`/`onPressedChange` and `checked`/`onCheckedChange`.
  A controlled value the page refuses to change is put back.
- **The docs' attributes are props.** On `Button` and `CloseButton`: `tip`,
  `confirm` (with `confirmOk`, `confirmTone`), `toast` (with `toastTone`) and
  `dismiss`. They render exactly the attribute, so the behavior is the core's.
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
| Layout | `Container` `Stack` `Row` `Cols` `Grid` `Toolbar` `FieldRow` `FormCommit` |
| Type | `Display` `Heading` `Lead` `Eyebrow` `Prose` `Kbd` `Num` `Money` `Divider` |
| Surfaces | `Glass` `Card` `Panel` (`PanelHead` `PanelBody` `PanelFoot`) |
| Data | `DataTable` `Table` `Stat` `Pill` `Badge` (both with the category tones `cat-1`…`cat-8`) `Avatar` `List` `ListItem` `Chip` `Chips` `Tags` |
| Buttons | `Button` `ButtonGroup` `ToggleButton` `CloseButton` `Icon` |
| Forms | `Form` `Field` `Input` `Select` `Textarea` `InputGroup` `Addon` `Check` `Radio` `Switch` `SwitchGrid` `Tile` `TileGrid` `Search` `PasswordInput` `NumberInput` `Range` `Seg` |
| Pickers | `Combo` `DateField` (a range: `rangeEnd`/`rangeStart` name the other field's id) `DateTimeField` `TimeField` (all three take `format`) |
| Feedback | `Alert` `Empty` `Progress` `Ring` `Skeleton` `Spinner` `Loading` |
| Overlay | `Dialog` `ConfirmDialog` `Drawer` `Menu` `Popover` `MenuItem` `MenuCheckbox` `MenuRadio` `MenuLabel` `MenuSeparator` `MenuGroup` `Tooltip` |
| Navigation | `PageHead` `Breadcrumb` `Tabs` `TabList` `Tab` `TabPanel` `Pagination` `Navbar` `NavbarLink` `Accordion` `Collapse` `Steps` (`dots`) `Wizard` (`motion="pane"` or `"slide"`, `dots`) `WizardPanel` |
| Shell | `Shell` `Sidebar` `SidebarBrand` `SidebarGroup` `SidebarLink` `SidebarToggle` `Topbar` `TopbarTitle` `Island` `ThemeToggle` |
| Plugins | `Otp` `PhoneField` `FileField` `ColorField` `Tree` `Timeline` `TimelineItem` `TimelineDay` `RelativeTime` `Carousel` `Toc` `useScrollspy` `CommandPalette` `NotificationBell` (notify) `BirthDateField` (birthdate) `Chart` (chart) `MonthCalendar` (month) `SortableList` (sortable) |
| App | `InsiyabProvider` `BrandScope` `useBrand` `useToast` `useStrings` |

The Hijri calendar is a prop, not a component: `<DateField calendar="hijri" />` once
its plugin is loaded. Each plugin component needs its plugin's script (and
stylesheet) on the page, as on a plain page.

The functions are the core's, safe to call on a server, where they do nothing:
`toast(message, tone)` (the element) or `toast(message, { tone, duration, action, id })`
(the id), `dismissToast(id?)`, `confirm(message, options)` (a `Promise<boolean>`),
`theme(mode)`, `toggleTheme()`, `brand(hex, { accent, persist, scope })`,
`strings(lang, words)` and `sidebar(state)`. `core()` returns `window.Insiyab` itself,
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
  brand={{ primary: clinic.primary, accent: clinic.accent, persist: true }}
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

<SidebarLink as={NavLink} to="/patients" icon={<Icon name="i-users" />}>المرضى</SidebarLink>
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
  danger title="حذف المريض" message="لا يمكن التراجع عن هذا."
  typeToConfirm="حذف"
  onConfirm={() => api.deletePatient(id)}      // a promise: busy until it settles; a rejection stays open with its message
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

## Tables, lists, charts, calendars

```jsx
<DataTable
  columns={[
    { key: 'name', header: 'المريض', sortable: true },
    { key: 'doctor', header: 'الطبيب' },
    { key: 'amount', header: 'المبلغ', numeric: true, sortable: true, render: (r) => formatMoney(r.amount) }
  ]}
  rows={data?.rows ?? []}
  rowKey="id"
  loading={isLoading}
  empty="لا زيارات"
  sort={sort} onSortChange={setSort}              // { key, dir: 'asc' | 'desc' }: fetch in that order
  onRowClick={(r) => navigate('/visits/' + r.id)}  // Enter and Space too
  renderDetail={(r) => <VisitSummary visit={r} />} expanded={open} onExpandedChange={setOpen}
  groupBy={(r) => r.doctor} groupHeader={(g, rows) => g + ' · ' + rows.length}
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
<Chart type="radar" labels={axes} series={clinics} max={100} format={(v, where) => (where === 'tip' ? v + '%' : undefined)} />
<Chart type="bar" labels={names} series={[completed, noShow]} colors={['#1D9E75', '#FB7185']} caption="الأسبوع" />
```

`Chart` draws with the chart plugin: `bar`, `hbar`, `histogram`, `line`, `area`,
`donut`, `spark` and `radar`. `currency` writes money (compact on the axes);
`format(value, where)` writes anything else (`where` is `axis`, `tip`, `legend`,
`total` or `aria`). `stack`, `max`/`min` (a radar's scale), `height`,
`colors` (the series' colours, six at most), `center`/`centerLabel` (a donut). It is
drawn again when the data changes, and let go when it unmounts.

```jsx
<MonthCalendar
  events={appointments.map((a) => ({ id: a.id, date: a.day, time: a.time, duration: 30, title: a.patient, tone: TONE[a.status] }))}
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
  tags, the provider), each mounted alone and used with real clicks and keys.

Without `node_modules` here, the root test run reports this file as skipped.

## Building

```sh
npm run build    # tsc: dist/*.js and dist/*.d.ts, one per source file
```
