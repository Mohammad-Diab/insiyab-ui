/* Small apps for the components added for adopting apps: the data table, the sortable list, charts and the month calendar from data, links through a router, the confirmation, toasts, the date and time fields with props that change after mount, the notification bell, chips and tags, the meter, the progress icon, a field's warning and the picture viewer, the pick, the numbered list and the bottom nav when the page keeps their value, cell tones and generated cells, scatter and heatmap charts, the leave guard, repeatable rows, the editor and a matrix whose page keeps its value, and the provider. Each is mounted on its own in the parity page, used with real clicks and keys, and read back. */
import { createContext, forwardRef, useContext, useRef, useState, type MouseEvent, type ReactElement } from 'react';
import {
  BirthDateField, BottomNav, BottomNavItem, BrandScope, Breadcrumb, Button, Chart, Chip, Chips, CloseButton, ConfirmDialog, DataTable, DateField, DateTimeField, Editor, Field, Form, Input, InsiyabProvider,
  List, ListItem, Loading, Matrix, Menu, MenuItem, Meter, MonthCalendar, Navbar, NavbarLink, NotificationBell, NumList, Pagination, PickSelect, Pill, ProgressIcon, RepeatList, Sidebar, SidebarLink, SortableList,
  Tags, TimeField, Tooltip, guard, useBrand, useToast, viewPicture, type DataSort, type MeterPart, type MonthEvent, type MonthView, type NotificationItem, type RepeatChange, type RowKey
} from '../src/index.js';

/* ------------------------------------------------------------ a tiny router */
/* What react-router's Link and NavLink do that matters here: `to`, a click that navigates without loading, and on NavLink, `aria-current` and an `active` class that follow the location. */
const Route = createContext({ path: '/a', go: (_: string) => {} });

type LinkProps = { to?: string; replace?: boolean; state?: unknown; end?: boolean; className?: string; onClick?: (e: MouseEvent<HTMLAnchorElement>) => void; [k: string]: unknown };
const FakeLink = forwardRef<HTMLAnchorElement, LinkProps>(function FakeLink({ to, replace, state, end, onClick, ...rest }, ref) {
  const r = useContext(Route);
  return (
    <a
      ref={ref}
      {...rest}
      href={String(to)}
      data-to={String(to)}
      onClick={(e) => {
        (onClick as ((e: MouseEvent<HTMLAnchorElement>) => void) | undefined)?.(e);
        e.preventDefault();
        r.go(String(to));
      }}
    />
  );
});
const FakeNavLink = forwardRef<HTMLAnchorElement, LinkProps>(function FakeNavLink({ className, ...rest }, ref) {
  const r = useContext(Route);
  const active = r.path === rest.to;
  const current = (rest['aria-current'] as string | undefined) ?? 'page';
  return <FakeLink ref={ref} {...rest} className={[className, active ? 'active' : null].filter(Boolean).join(' ')} aria-current={active ? current : undefined} />;
});

function RouterApp() {
  const [path, go] = useState('/a');
  return (
    <Route.Provider value={{ path, go }}>
      <InsiyabProvider renderLink={(p) => <FakeLink {...p} to={p.href} />}>
        <Sidebar id="r-side" label="أقسام" style={{ position: 'relative', inlineSize: '16rem' }}>
          <SidebarLink as={FakeNavLink} to="/a" id="r-a">أ</SidebarLink>
          <SidebarLink as={FakeNavLink} to="/b" id="r-b">ب</SidebarLink>
        </Sidebar>
        <Navbar id="r-nav" brand="س" static>
          <NavbarLink as={FakeNavLink} to="/a" id="rn-a">أ</NavbarLink>
          <NavbarLink as={FakeNavLink} to="/b" id="rn-b">ب</NavbarLink>
        </Navbar>
        <Button href="/b" id="r-btn">إلى ب</Button>
        <List>
          <ListItem href="/a" id="r-li" title="أ" />
        </List>
        <Menu id="r-menu" label="قائمة">
          <MenuItem href="/b" id="r-mi">ب</MenuItem>
        </Menu>
        <Pagination id="r-pages" page={1} count={3} href={(n) => '/p/' + n} as={FakeLink} />
        <Breadcrumb id="r-bc" items={[{ label: 'الرئيسية', href: '/' }, { label: 'هنا' }]} />
        <output id="r-path">{path}</output>
      </InsiyabProvider>
    </Route.Provider>
  );
}

/* ------------------------------------------------------------ confirmation */
function ConfirmApp() {
  const [open, setOpen] = useState(false);
  const [log, setLog] = useState('');
  const tries = useRef(0);
  return (
    <>
      <Button id="cf-open" onClick={() => setOpen(true)}>احذف</Button>
      <ConfirmDialog
        id="cf"
        open={open}
        onOpenChange={setOpen}
        danger
        title="حذف العميل"
        message="لا يمكن التراجع عن هذا."
        typeToConfirm="حذف"
        confirmLabel="احذف"
        onConfirm={() =>
          new Promise<void>((resolve, reject) =>
            setTimeout(() => {
              tries.current++;
              if (tries.current === 1) reject(new Error('رفض الخادم الطلب'));
              else {
                setLog((l) => l + 'done');
                resolve();
              }
            }, 400)
          )
        }
        onCancel={() => setLog((l) => l + 'cancel')}
      />
      <output id="cf-log">{log}</output>
    </>
  );
}

/* ------------------------------------------------------------------ toasts */
function ToastApp() {
  const toast = useToast();
  const [ids, setIds] = useState('');
  return (
    <>
      <Button id="ts-ok" onClick={() => setIds(toast.success('حُفظ', { id: 'ts-a', duration: 0, action: { label: 'تراجع', run: () => setIds('undone') } }) ?? '')}>نجاح</Button>
      <Button id="ts-bad" onClick={() => setIds(toast.error('تعذّر الحفظ', { duration: 0 }) ?? '')}>خطأ</Button>
      <Button id="ts-off" onClick={() => toast.dismiss()}>أغلق الكل</Button>
      <output id="ts-id">{ids}</output>
    </>
  );
}

/* ------------------------------------------------- fields with changing props */
function FieldsApp() {
  const [min, setMin] = useState('2026-09-01');
  const [date, setDate] = useState('2026-09-15');
  const [time, setTime] = useState('14:30');
  const [fmt, setFmt] = useState('hh:mm a');
  const [dt, setDt] = useState('2026-09-30T09:00');
  const [birth, setBirth] = useState('');
  return (
    <form id="f-form">
      <DateField id="f-date" name="fd" value={date} min={min} format="yyyy-MM-dd" onValueChange={setDate} />
      <Button id="f-min" onClick={() => setMin('2026-09-20')}>حدّ أدنى</Button>
      <output id="f-date-out">{date}</output>
      <TimeField id="f-time" name="ft" value={time} format={fmt} onValueChange={setTime} />
      <Button id="f-fmt" onClick={() => setFmt('HH:mm')}>٢٤ ساعة</Button>
      <Button id="f-time-set" onClick={() => setTime('08:05')}>٨:٠٥</Button>
      <output id="f-time-out">{time}</output>
      <DateTimeField id="f-dt" name="fdt" value={dt} format="yyyy-MM-dd hh:mm a" onValueChange={setDt} />
      <output id="f-dt-out">{dt}</output>
      <BirthDateField id="f-birth" name="fb" defaultValue="1990-05-06" minAge={18} onValueChange={setBirth} />
      <output id="f-birth-out">{birth}</output>
    </form>
  );
}

/* --------------------------------------------------------------- the bell */
const BELL = (
  <svg className="ico" viewBox="0 0 24 24">
    <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
  </svg>
);
function NotifyApp() {
  const [items, setItems] = useState<NotificationItem[]>([
    { id: 'n1', title: 'موعد جديد', time: 'الآن', unread: true },
    { id: 'n2', title: 'طلب إلغاء', unread: true },
    { id: 'n3', title: 'تم الحفظ' }
  ]);
  const [log, setLog] = useState('');
  return (
    <>
      <NotificationBell
        id="nb"
        icon={BELL}
        items={items}
        onRead={(id, all) => {
          setLog((l) => l + (all ? 'all' : id));
          setItems((list) => list.map((i) => (all || i.id === id ? { ...i, unread: false } : i)));
        }}
        footer={<a href="#all">عرض الكل</a>}
      />
      <Button id="nb-add" onClick={() => setItems((l) => [{ id: 'n4', title: 'رسالة', unread: true }, ...l])}>أضف</Button>
      <output id="nb-log">{log}</output>
    </>
  );
}

/* ------------------------------------------------------------ chips, tags */
const cities = [
  { value: 'ruh', label: 'الرياض' },
  { value: 'jed', label: 'جدّة' },
  { value: 'dam', label: 'دمشق' }
];
function TagsApp() {
  const [vals, setVals] = useState(['ruh']);
  const [chips, setChips] = useState(['أ', 'ب']);
  return (
    <>
      <Tags id="tg" name="cities" options={cities} value={vals} onValueChange={setVals} aria-label="المدن" />
      <output id="tg-out">{vals.join(',')}</output>
      <Chips id="chs" label="فلاتر">
        {chips.map((c) => (
          <Chip key={c} id={'ch-' + chips.indexOf(c)} onRemove={() => setChips((l) => l.filter((x) => x !== c))}>
            {c}
          </Chip>
        ))}
      </Chips>
      <output id="ch-out">{chips.join(',')}</output>
    </>
  );
}

/* ----------------------------------------------------------------- provider */
function BrandButton() {
  const [color, setColor] = useState<string | null | undefined>(undefined);
  useBrand(color, { accent: '#2E7BF6' });
  return (
    <>
      <Button id="pv-brand" onClick={() => setColor('#0A7F5C')}>علامة</Button>
      <Button id="pv-unbrand" onClick={() => setColor(null)}>بلا علامة</Button>
    </>
  );
}
function ProviderApp() {
  return (
    <InsiyabProvider lang="en" strings={{ close: 'Dismiss', ok: 'Fine' }}>
      <div lang="en" dir="ltr">
        <CloseButton id="pv-close" />
        <Loading id="pv-loading" />
        <Pagination id="pv-pages" page={2} count={3} onPageChange={() => {}} />
        <Tooltip content="Delete the order" side="bottom">
          <button id="pv-tip" type="button">×</button>
        </Tooltip>
        <BrandScope id="pv-scope" primary="#B31F48" accent="#E07A1F">
          <Pill tone="brand" id="pv-pill">x</Pill>
        </BrandScope>
        <Pill tone="cat-3" id="pv-cat">c</Pill>
        <BrandButton />
      </div>
    </InsiyabProvider>
  );
}

/* --------------------------------------------------------------- data table */
interface Order { id: number; name: string; owner: string; amount: number }
const ORDERS: Order[] = [
  { id: 1, name: 'ليلى', owner: 'سامر', amount: 120 },
  { id: 2, name: 'عمر', owner: 'سامر', amount: 40 },
  { id: 3, name: 'سارة', owner: 'هالة', amount: 300 },
  { id: 4, name: 'كريم', owner: 'هالة', amount: 75 }
];
function TableApp() {
  const [sort, setSort] = useState<DataSort | null>(null);
  const [picked, setPicked] = useState<RowKey[]>([]);
  const [open, setOpen] = useState<RowKey[]>([]);
  const [mode, setMode] = useState<'rows' | 'loading' | 'empty'>('rows');
  const [narrow, setNarrow] = useState(false);
  const [log, setLog] = useState('');
  /* Sorted "on the server": React's own order, never the core's. */
  const rows = sort ? [...ORDERS].sort((a, b) => (sort.key === 'amount' ? a.amount - b.amount : a.name.localeCompare(b.name, 'ar')) * (sort.dir === 'asc' ? 1 : -1)) : ORDERS;
  const grouped = !sort;
  return (
    <div style={{ inlineSize: narrow ? '22rem' : '48rem' }}>
      <Button id="dt-load" onClick={() => setMode('loading')}>تحميل</Button>
      <Button id="dt-empty" onClick={() => setMode('empty')}>فارغ</Button>
      <Button id="dt-rows" onClick={() => setMode('rows')}>صفوف</Button>
      <Button id="dt-narrow" onClick={() => setNarrow((n) => !n)}>ضيق</Button>
      <DataTable<Order>
        id="dt"
        aria-label="الطلبات"
        columns={[
          { key: 'name', header: 'العميل', sortable: true },
          { key: 'owner', header: 'المسؤول' },
          { key: 'amount', header: 'المبلغ', sortable: true, numeric: true, render: (r) => r.amount + ' $' }
        ]}
        rows={mode === 'rows' ? rows : []}
        rowKey="id"
        loading={mode === 'loading'}
        empty="لا طلبات"
        sort={sort}
        onSortChange={setSort}
        onRowClick={(r) => setLog((l) => l + 'r' + r.id)}
        renderDetail={(r) => <p id={'dt-detail-' + r.id}>تفاصيل {r.name}</p>}
        canExpand={(r) => r.id !== 4}
        expanded={open}
        onExpandedChange={setOpen}
        groupBy={grouped ? (r) => r.owner : undefined}
        groupHeader={(g, list) => `${g} (${list.length})`}
        selectable
        selection={picked}
        onSelectionChange={setPicked}
        bulkActions={<Button id="dt-bulk" size="sm">تصدير</Button>}
      />
      <output id="dt-sort">{sort ? sort.key + ':' + sort.dir : ''}</output>
      <output id="dt-picked">{picked.join(',')}</output>
      <output id="dt-open">{open.join(',')}</output>
      <output id="dt-log">{log}</output>
    </div>
  );
}

/* ------------------------------------------------------------ sortable list */
interface Task { id: string; name: string; fixed?: boolean }
function SortApp() {
  const [queue, setQueue] = useState<Task[]>([
    { id: 'a', name: 'أحمد' },
    { id: 'b', name: 'بشرى' },
    { id: 'm', name: 'اجتماع ١٠:٣٠', fixed: true },
    { id: 'c', name: 'جمال' }
  ]);
  const [keep, setKeep] = useState(false);
  const [log, setLog] = useState('');
  return (
    <div style={{ inlineSize: '24rem' }}>
      <SortableList<Task>
        id="sl"
        label="قائمة المهام"
        items={queue}
        itemKey="id"
        handle
        isFixed={(p) => !!p.fixed}
        itemLabel={(p) => p.name}
        onReorder={(next, move) => {
          setLog((l) => l + `${move.from}>${move.to}${move.keyboard ? 'k' : ''};`);
          if (!keep) setQueue(next);
        }}
        renderItem={(p, { handle }) => (
          <div className="ins-card ins-flex ins-items-center ins-gap-2" id={'sl-' + p.id} style={{ padding: '.5rem' }}>
            {handle}
            <span>{p.name}</span>
          </div>
        )}
      />
      <Button id="sl-keep" onClick={() => setKeep(true)}>ثبّت</Button>
      <output id="sl-order">{queue.map((p) => p.id).join('')}</output>
      <output id="sl-log">{log}</output>
    </div>
  );
}

/* -------------------------------------------------------------------- chart */
function ChartApp() {
  const [values, setValues] = useState([1200, 3400, 2100]);
  const [shown, setShown] = useState(true);
  const [refLine, setRefLine] = useState<'diagonal' | number>('diagonal');
  return (
    <div lang="en" dir="ltr" style={{ inlineSize: '36rem' }}>
      {shown && (
        <Chart
          id="ch-bar"
          type="bar"
          labels={['Jan', 'Feb', 'Mar']}
          series={[{ name: 'Collected', values }]}
          currency="USD"
          height={200}
          colors={['#1D9E75']}
          caption="Collected per month"
        />
      )}
      <Chart
        id="ch-radar"
        type="radar"
        labels={['Total', 'Attendance', 'Cancelled', 'No-show', 'Response']}
        series={[
          { name: 'Branch A', values: [80, 90, 10, 5, 70] },
          { name: 'Branch B', values: [60, 75, 20, 15, 90] }
        ]}
        max={100}
        format={(v, where) => (where === 'tip' ? v + '%' : undefined)}
        height="16rem"
      />
      <Chart id="ch-scatter" type="scatter" labels={['a', 'b', 'c', 'd']} series={[{ name: 'Planned', values: [2, 4, 6, 8] }, { name: 'Actual', values: [3, 4, 5, 9] }]} refLine={refLine} height={200} />
      <Chart id="ch-heat" type="heatmap" labels={['Mon', 'Tue']} series={[{ name: 'AM', values: [1, 4] }, { name: 'PM', values: [2, 8] }]} max={10} height={160} />
      <Button id="ch-level" onClick={() => setRefLine(5)}>level</Button>
      <Button id="ch-more" onClick={() => setValues([5000, 400, 900])}>بيانات</Button>
      <Button id="ch-hide" onClick={() => setShown(false)}>إخفاء</Button>
    </div>
  );
}

/* ----------------------------------------------------------- month calendar */
function MonthApp() {
  const [date, setDate] = useState('2026-09-14');
  const [view, setView] = useState<MonthView>('month');
  const [log, setLog] = useState('');
  const [events, setEvents] = useState<MonthEvent[]>([
    { id: 'e1', date: '2026-09-14', time: '09:30', title: 'ليلى', tone: 'ok' },
    { id: 'e2', date: '2026-09-14', time: '11:00', title: 'عمر', tone: 'cat-3', duration: 30 }
  ]);
  return (
    <div style={{ inlineSize: '56rem' }}>
      <MonthCalendar
        id="mc"
        events={events}
        date={date}
        onDateChange={setDate}
        view={view}
        onViewChange={setView}
        workHours={[8, 17]}
        onEventClick={(e) => setLog((l) => l + 'e:' + e.id + ';')}
        onDayClick={(d, t) => setLog((l) => l + 'd:' + d + (t ? '@' + t : '') + ';')}
      />
      <Button id="mc-add" onClick={() => setEvents((l) => [...l, { id: 'e3', date: '2026-09-20', title: 'سارة', tone: 'bad' }])}>أضف</Button>
      <Button id="mc-week" onClick={() => setView('week')}>أسبوع</Button>
      <output id="mc-date">{date}</output>
      <output id="mc-view">{view}</output>
      <output id="mc-log">{log}</output>
    </div>
  );
}

/* ------------------------------------------------- meter, icon, warning, picture */
const PIC = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='30'%3E%3Crect width='40' height='30' fill='%23888'/%3E%3C/svg%3E";
function PartsApp() {
  const [parts, setParts] = useState<MeterPart[]>([
    { key: 'a', value: 2, label: 'أ', tone: 'ok' },
    { key: 'b', value: 1, label: 'ب' }
  ]);
  const [max, setMax] = useState<number | undefined>(undefined);
  const [pct, setPct] = useState<number | undefined>(40);
  const [working, setWorking] = useState(true);
  const [err, setErr] = useState<string | undefined>(undefined);
  return (
    <div>
      <Meter id="fm" label="المساحة" parts={parts} max={max} />
      <Button id="fm-add" onClick={() => setParts((l) => [...l, { key: 'c', value: 3, label: 'ج', tone: 'warn' }])}>أضف</Button>
      <Button id="fm-hide" onClick={() => setParts((l) => l.map((p) => (p.key === 'a' ? { ...p, hidden: true } : p)))}>أخفِ</Button>
      <Button id="fm-max" onClick={() => setMax(10)}>الكل</Button>
      <ProgressIcon id="fp" busy={working} value={pct} label="تنزيل">
        <svg className="ico" viewBox="0 0 24 24" />
      </ProgressIcon>
      <Button id="fp-80" onClick={() => setPct(80)}>٨٠</Button>
      <Button id="fp-unknown" onClick={() => setPct(undefined)}>؟</Button>
      <Button id="fp-done" onClick={() => setWorking(false)}>تم</Button>
      <Field id="fw" label="الاسم" controlId="fw-name" warning="يشبه اسمًا موجودًا." error={err}>
        <Input defaultValue="name" />
      </Field>
      <Button id="fw-err" onClick={() => setErr('محجوز.')}>خطأ</Button>
      <Button id="pic" variant="secondary" picture={PIC} pictureTitle="صورة تجريبية">عرض</Button>
      <Button id="pic-fn" onClick={() => viewPicture(PIC, { title: 'من الدالة' })}>دالة</Button>
    </div>
  );
}

/* ------------------------------------------- values the page keeps */
function PicksApp() {
  const [log, setLog] = useState('');
  return (
    <div>
      <PickSelect id="pk" aria-label="الصنف" value="a" onValueChange={(v) => setLog((l) => l + 'p:' + v + ';')} options={[{ value: 'a', label: 'تفاح' }, { value: 'b', label: 'جزر' }]} />
      <NumList id="nk" label="البنود" shape="strip" value={0} onValueChange={(i) => setLog((l) => l + 'n:' + i + ';')} items={[{ ariaLabel: 'البند 1' }, { ariaLabel: 'البند 2' }, { ariaLabel: 'البند 3' }]} />
      <BottomNav id="bk" label="الأقسام" value="a" onValueChange={(v) => setLog((l) => l + 'b:' + v + ';')} style={{ position: 'static' }}>
        <BottomNavItem id="bk-a" value="a" icon={<span>أ</span>} label="أ" />
        <BottomNavItem id="bk-b" value="b" icon={<span>ب</span>} label="ب" />
      </BottomNav>
      <output id="pk-log">{log}</output>
    </div>
  );
}

/* ------------------------------------------------ cell tones, generated cells */
function CellsApp() {
  return (
    <DataTable
      id="ct"
      rowKey="id"
      rows={[{ id: 1, name: 'أ', stock: 92, summary: 'متوفر' }, { id: 2, name: 'ب', stock: 4, summary: 'يقترب من النفاد' }]}
      columns={[
        { key: 'name', header: 'الصنف' },
        { key: 'stock', header: 'المخزون', numeric: true, tone: (r) => (r.stock < 10 ? 'bad' : undefined) },
        { key: 'summary', header: 'الملخص', generated: (r) => (r.id === 2 ? 'ملخص آلي' : false) }
      ]}
    />
  );
}

/* ----------------------------------------------------------- the leave guard */
function GuardApp() {
  const [log, setLog] = useState('');
  const [dirty, setDirty] = useState<boolean | undefined>(undefined);
  const form = useRef<HTMLFormElement>(null);
  return (
    <div>
      <Form id="gd" ref={form} guard="لم تُحفظ المسودة. أتغادر؟" dirty={dirty} onSubmit={(e) => e.preventDefault()}>
        <Input id="gd-name" name="title" aria-label="العنوان" defaultValue="" />
      </Form>
      <a id="gd-link" href="/elsewhere" onClick={(e) => { e.preventDefault(); setLog((l) => l + 'nav;'); }}>صفحة أخرى</a>
      <Button id="gd-saved" onClick={() => setDirty(false)}>حُفظ</Button>
      <Button id="gd-mark" onClick={() => setDirty(true)}>تغيّر</Button>
      <Button id="gd-ask" onClick={() => setLog((l) => l + 'dirty:' + guard(form.current!) + ';')}>اسأل</Button>
      <output id="gd-log">{log}</output>
    </div>
  );
}

/* ---------------------------------------------------------- repeatable rows */
interface Line {
  id: number;
  name: string;
}
function RepeatApp() {
  const next = useRef(10);
  const [lines, setLines] = useState<Line[]>([{ id: 1, name: 'أول' }, { id: 2, name: 'ثانٍ' }]);
  const [steps, setSteps] = useState<Line[]>([{ id: 1, name: 'أ' }, { id: 2, name: 'ب' }, { id: 3, name: 'ج' }]);
  const [log, setLog] = useState('');
  const note = (c: RepeatChange<Line>) => setLog((l) => l + c.action[0] + c.index + ';');
  return (
    <form id="rp-form">
      <RepeatList
        id="rp"
        label="البنود"
        name="items"
        min={1}
        max={3}
        addLabel="إضافة بند"
        items={lines}
        itemKey="id"
        create={() => ({ id: next.current++, name: '' })}
        onItemsChange={(l, c) => { setLines(l); note(c); }}
        renderRow={(line, row) => (
          <>
            {row.number}
            <Input
              id={row.id('name')}
              name={row.name('name')}
              aria-label="الصنف"
              value={line.name}
              onChange={(e) => { const v = e.target.value; setLines((all) => all.map((x) => (x.id === line.id ? { ...x, name: v } : x))); }}
            />
            {row.remove}
          </>
        )}
      />
      <RepeatList
        id="rs"
        label="الخطوات"
        name="steps"
        sortable
        items={steps}
        itemKey="id"
        create={() => ({ id: next.current++, name: '' })}
        onItemsChange={(l, c) => { setSteps(l); note(c); }}
        renderRow={(st, row) => (
          <>
            {row.handle}
            {row.number}
            <span className="ins-grow">{st.name}</span>
            {row.remove}
          </>
        )}
      />
      <output id="rp-log">{log}</output>
    </form>
  );
}

/* ----------------------------------------------------------- the editor */
function EditorApp() {
  const [html, setHtml] = useState('<p>نص <strong>أول</strong></p>');
  const [log, setLog] = useState('');
  const [locked, setLocked] = useState(false);
  const [err, setErr] = useState<string | undefined>(undefined);
  const [shown, setShown] = useState(true);
  return (
    <div>
      {shown && (
        <Field label="الملاحظات" controlId="ed" error={err}>
          <Editor name="notes" tools={['bold', 'italic', 'link']} height={160} value={html} disabled={locked} onValueChange={setHtml} onChange={(e) => setLog((l) => l + e.type + ';')} />
        </Field>
      )}
      <output id="ed-html">{html}</output>
      <output id="ed-log">{log}</output>
      <Button id="ed-set" onClick={() => setHtml('<p>من <em>الصفحة</em></p>')}>ضع</Button>
      <Button id="ed-lock" onClick={() => setLocked((v) => !v)}>قفل</Button>
      <Button id="ed-err" onClick={() => setErr('مطلوب.')}>خطأ</Button>
      <Button id="ed-hide" onClick={() => setShown(false)}>إخفاء</Button>
    </div>
  );
}

/* --------------------------------------------- a matrix whose page keeps its value */
function MarksApp() {
  const [log, setLog] = useState('');
  return (
    <div>
      <Matrix
        id="mk"
        cards
        columns={[{ value: '1', label: 'أ', points: '1' }, { value: '2', label: 'ب', points: '2' }]}
        rows={[{ name: 'mk-a', label: 'الصف', suggested: '1', cells: { '1': 'الأول.', '2': 'الثاني.' } }]}
        value={{ 'mk-a': '1' }}
        onValueChange={(_, c) => setLog((l) => l + c.row + '=' + c.value + (c.overridden ? '!' : '') + ';')}
      />
      <output id="mk-log">{log}</output>
    </div>
  );
}

export const extras: Record<string, () => ReactElement> = {
  table: () => <TableApp />,
  sortable: () => <SortApp />,
  chart: () => <ChartApp />,
  month: () => <MonthApp />,
  router: () => <RouterApp />,
  confirm: () => <ConfirmApp />,
  toast: () => <ToastApp />,
  fields: () => <FieldsApp />,
  notify: () => <NotifyApp />,
  tags: () => <TagsApp />,
  provider: () => <ProviderApp />,
  parts: () => <PartsApp />,
  picks: () => <PicksApp />,
  cells: () => <CellsApp />,
  guard: () => <GuardApp />,
  repeat: () => <RepeatApp />,
  editor: () => <EditorApp />,
  marks: () => <MarksApp />
};
