// brand() with a second colour: the accent derived on its own and kept across theme changes, saved for the boot script to paint before first paint, and a brand on one element (a preview) that leaves the page's alone.
import { launch, BASE } from './lib/cdp.mjs';
import { suite } from './lib/check.mjs';
const { ok, end } = suite();
const b = await launch();
const E = (js) => b.evaluate(js);
const URL = `${BASE}/test/fixtures/brand-boot.html`;

await b.size(1200, 900);
await b.goto(URL);
await E(`localStorage.clear(); 0`);

const rootVar = (name) => E(`getComputedStyle(document.documentElement).getPropertyValue('--ins-${name}').trim()`);
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ');

// ------------------------------------------------------------------ derive
const plain = await E(`Insiyab.color.derive('#0A7F5C', 'light')`);
ok('derive: without an accent, the accent is the gradient end, as before', plain['accent-rgb'] === plain['grad-rgb'], JSON.stringify(plain));
const light = await E(`Insiyab.color.derive('#0A7F5C', 'light', '#2E7BF6')`);
const dark = await E(`Insiyab.color.derive('#0A7F5C', 'dark', '#2E7BF6')`);
ok('derive: an accent gives its own triplet', light['accent-rgb'] === rgb('#2E7BF6') && dark['accent-rgb'] === rgb('#2E7BF6'), light['accent-rgb']);
ok('derive: the second wash is the accent at 94% toward white, in light', light['wash-2'] === (await E(`Insiyab.color.shift('#2E7BF6', 0.94)`)), light['wash-2']);
ok('derive: and the near-black constant in dark', dark['wash-2'] === '#12141a');
ok('derive: the primary\'s own tokens do not move', ['primary', 'primary-dark', 'primary-darker', 'grad-rgb', 'on-primary', 'primary-mid', 'wash-1'].every((k) => light[k] === plain[k]));
ok('derive: still eleven tokens', Object.keys(light).length === 11);

// ------------------------------------------------------------------ declared, at parse time
const parse = await E(`window.__atParse`);
ok('boot: data-ins-primary and data-ins-accent are on the root before <body> exists', !parse.body && parse.primary === '#0F766E' && parse.accent === rgb('#2E7BF6'), JSON.stringify(parse));

// ------------------------------------------------------------------ brand() with an accent, through theme changes
await E(`Insiyab.theme('light'); Insiyab.brand('#9B2C5E', { accent: '#6D28D9' }); 0`);
ok('brand: the accent is stamped', (await rootVar('accent-rgb')) === rgb('#6D28D9') && (await rootVar('primary')) === '#9B2C5E');
ok('brand: brand() still reads back the primary', (await E(`Insiyab.brand()`)) === '#9B2C5E');
await E(`Insiyab.theme('dark'); 0`);
await b.sleep(300);
ok('theme: the accent survives a switch to dark', (await rootVar('accent-rgb')) === rgb('#6D28D9') && (await rootVar('primary-darker')) === (await E(`Insiyab.color.derive('#9B2C5E', 'dark')['primary-darker']`)));
await E(`Insiyab.theme('light'); 0`);
await b.sleep(300);
ok('theme: and the switch back', (await rootVar('accent-rgb')) === rgb('#6D28D9') && (await rootVar('wash-2')) === (await E(`Insiyab.color.shift('#6D28D9', 0.94)`)));
await E(`Insiyab.brand('#9B2C5E'); 0`);
ok('brand: a call with no accent goes back to the derived one', (await rootVar('accent-rgb')) === (await rootVar('grad-rgb')));
ok('brand: nothing is saved unless asked', (await E(`localStorage.getItem('ins-brand')`)) === null);

// ------------------------------------------------------------------ persisted, before first paint
await E(`Insiyab.brand('#B31F48', { accent: '#E07A1F', persist: true }); 0`);
ok('persist: saved', JSON.stringify(await E(`JSON.parse(localStorage.getItem('ins-brand'))`)) === JSON.stringify({ primary: '#B31F48', accent: '#E07A1F' }));
await E(`Insiyab.brand('#3A4A63', { accent: '#0EA5E9' }); 0`);
ok('persist: a later call follows it into storage', (await E(`JSON.parse(localStorage.getItem('ins-brand')).primary`)) === '#3A4A63');
await b.goto(URL);
const saved = await E(`window.__atParse`);
ok('persist: the boot script paints the saved brand before <body>, over the declared one', !saved.body && saved.primary === '#3A4A63' && saved.accent === rgb('#0EA5E9'), JSON.stringify(saved));
ok('persist: and the full script agrees once loaded', (await E(`Insiyab.brand()`)) === '#3A4A63' && (await rootVar('accent-rgb')) === rgb('#0EA5E9'));
await E(`Insiyab.brand(null); 0`);
ok('brand(null): the stylesheet\'s colours come back and the saved brand is forgotten', (await E(`document.documentElement.style.getPropertyValue('--ins-primary')`)) === '' &&
  (await E(`localStorage.getItem('ins-brand')`)) === null && (await rootVar('primary')).toLowerCase() === '#4c1d95');
await b.goto(URL);
ok('brand(null): the next load paints the declared brand again', (await E(`window.__atParse.primary`)) === '#0F766E');
await E(`Insiyab.brand('#B31F48', { persist: true }); Insiyab.brand('#B31F48', { persist: false }); 0`);
ok('persist: false forgets it', (await E(`localStorage.getItem('ins-brand')`)) === null);

// ------------------------------------------------------------------ a brand on one element
await E(`Insiyab.theme('light'); Insiyab.brand('#0F766E'); 0`);
const bg = (id) => E(`getComputedStyle(document.getElementById('${id}')).backgroundColor`);
const pageBefore = await bg('page-pill');
await E(`Insiyab.brand('#B31F48', { scope: '#preview', accent: '#E07A1F' }); 0`);
await b.sleep(100);
ok('scope: the element takes the class and the tokens', await E(`document.getElementById('preview').classList.contains('ins-brand-scope') && document.getElementById('preview').style.getPropertyValue('--ins-primary') === '#B31F48'`));
ok('scope: the page\'s own brand is left alone', (await rootVar('primary')) === '#0F766E' && (await E(`Insiyab.brand()`)) === '#0F766E');
ok('scope: brand(undefined, { scope }) reads the element\'s', (await E(`Insiyab.brand(undefined, { scope: '#preview' })`)) === '#B31F48');
ok('scope: a token built from the brand is built again inside (the pill\'s tint)', (await bg('scope-pill')) === 'rgba(179, 31, 72, 0.12)', await bg('scope-pill'));
ok('scope: the pill outside keeps the page\'s', (await bg('page-pill')) === pageBefore && pageBefore === 'rgba(15, 118, 110, 0.12)', pageBefore);
ok('scope: a primary button inside is filled with the scope\'s colour', (await E(`getComputedStyle(document.getElementById('scope-btn')).backgroundImage`)).includes('rgb(179, 31, 72)'));
await E(`Insiyab.theme('dark'); 0`);
await b.sleep(300);
ok('scope: derived again for dark', (await E(`document.getElementById('preview').style.getPropertyValue('--ins-primary-darker')`)) === (await E(`Insiyab.color.derive('#B31F48', 'dark')['primary-darker']`)) &&
  (await bg('scope-pill')) === 'rgba(179, 31, 72, 0.2)', await bg('scope-pill'));
await E(`Insiyab.theme('light'); Insiyab.brand(null, { scope: '#preview' }); 0`);
ok('scope: brand(null, { scope }) takes it all off', await E(`!document.getElementById('preview').classList.contains('ins-brand-scope') && !/--ins-/.test(document.getElementById('preview').style.cssText)`));
ok('scope: and the page\'s brand is still there', (await rootVar('primary')) === '#0F766E');

await E(`Insiyab.brand(null); Insiyab.theme('system'); localStorage.clear(); 0`);
ok('no console errors, warnings or exceptions', b.logs.length === 0, b.logs.join(' | '));
await b.close();
end();
