// 日本語版と英語版の画面を Playwright で比べる
// 使い方：node tools/check-en.js（playwright が要る。NODE_PATH で node_modules を指定してもよい）
// - 同じ入力で日英の数値が一致すること（英語は桁区切りを入れないので、カンマを除いて比べる）
// - 全部のねじ・強度区分・摩擦係数・座面・ボルト穴の選択肢、決め方・単位、トルク表の切り替え、不正な入力、ボタンの後で、英語版に日本語が残らないこと
// - コピーする文に日本語が残らないこと、言語のリンク
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { JA } = require('./make-en');

const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const KEY = 'torque-calc-inputs';

function serve() {
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
    res.end(fs.readFileSync(f));
  });
  return new Promise(r => srv.listen(0, '127.0.0.1', () => r(srv)));
}

const C = (o) => ({ thr: 'M10', d: '', P: '', gr: '8.8', Rp: '', head: 'hex', dw: '', hole: '1', dh: '', fr: 'std', mu0: '0.12', mu1: '0.12', nu: '90', sc: '5', mode: 'target', ...o });
const T = (o) => ({ kind: 'M', series: 'coarse', gr: '8.8', hole: '1', nu: '90', ...o });
const CASES = [
  { mode: 'calc', unit: 'Nm', c: C(), t: T() },
  { mode: 'calc', unit: 'kgfcm', c: C({ thr: 'M16x1.5', gr: '10.9', fr: 'B', mu0: '0.08', mu1: '0.16', sc: '10', mode: 'upper' }), t: T() },
  { mode: 'calc', unit: 'kgfm', c: C({ thr: 'M30', gr: 'A4-80', fr: 'D', mu0: '0.2', mu1: '0.35', hole: '2', dh: '35' }), t: T() },
  { mode: 'calc', unit: 'Nm', c: C({ thr: 'custom', d: '10', P: '1.5', gr: 'custom', Rp: '640', head: 'custom', dw: '16', hole: 'custom', dh: '11', fr: 'custom', mu0: '0.1', mu1: '0.14', sc: '20' }), t: T() },
  { mode: 'calc', unit: 'Nm', c: C({ thr: 'M12', gr: '12.9', fr: 'A', mu0: '0.04', mu1: '0.1', sc: '0' }), t: T() },
  { mode: 'calc', unit: 'Nm', c: C({ thr: 'M8', gr: 'A2-70', mu0: '0.1', mu1: '0.12' }), t: T() },
  { mode: 'calc', unit: 'Nm', c: C({ mu0: '0.2', mu1: '0.1', nu: '0', sc: '60' }), t: T() },
  { mode: 'calc', unit: 'Nm', c: C({ head: 'custom', dw: '10', hole: 'custom', dh: '11' }), t: T() },
  { mode: 'calc', unit: 'Nm', c: C({ thr: 'custom', d: '50', P: '4' }), t: T() },
  { mode: 'calc', unit: 'Nm', c: C({ hole: 'custom', dh: '9' }), t: T() },
  { mode: 'table', unit: 'Nm', c: C(), t: T() },
  { mode: 'table', unit: 'kgfcm', c: C(), t: T({ kind: 'F', series: 'fine', gr: 'A4-70', hole: '2', nu: '80' }) },
  { mode: 'table', unit: 'kgfm', c: C(), t: T({ gr: '9.8', hole: '0' }) },
  { mode: 'table', unit: 'Nm', c: C(), t: T({ nu: '0' }) },
];

async function state(page) {
  return page.evaluate(() => {
    const nums = s => (s.replace(/,/g, '').match(/\d+(?:\.\d+)?/g) || []).join(' ');
    const q = sel => [...document.querySelectorAll(sel)].map(e => nums(e.textContent));
    return { kpi: q('#cKpi b'), res: q('#cRes td'), sum: q('#cSum b'), tab: q('#tTable td'), fig: q('#cFig text'), split: q('#cSplit text'), bad: [...document.querySelectorAll('.bad')].map(e => e.id), msgs: document.querySelectorAll('#cMsgs .msg, #tTable .msg').length };
  });
}

async function leftovers(page) {
  return page.evaluate(re => {
    const ja = new RegExp(re);
    const out = [];
    const text = document.body.innerText.replace('日本語', '');
    text.split('\n').forEach(l => { if (ja.test(l)) out.push(l); });
    document.querySelectorAll('[aria-label],[title],[placeholder],[alt],optgroup[label]').forEach(el => {
      for (const a of ['aria-label', 'title', 'placeholder', 'alt', 'label']) { const v = el.getAttribute(a); if (v && ja.test(v)) out.push(`${a}=${v}`); }
    });
    document.querySelectorAll('option').forEach(o => { if (ja.test(o.textContent)) out.push(o.textContent); });
    document.querySelectorAll('svg text').forEach(t => { if (ja.test(t.textContent)) out.push('svg: ' + t.textContent); });
    if (ja.test(document.title)) out.push(document.title);
    return out;
  }, JA.source);
}

(async () => {
  const srv = await serve();
  const base = `http://127.0.0.1:${srv.address().port}/`;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1200, height: 900 } });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: base });
  const errors = [];
  const problems = [];
  const open = async (url, st) => {
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(`${url}: ${e.message}`));
    page.on('console', m => { if (m.type() === 'error') errors.push(`${url}: ${m.text()}`); });
    await page.goto(base);
    await page.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [KEY, st]);
    await page.goto(base + url);
    await page.waitForTimeout(50);
    return page;
  };
  const check = async (page, what) => {
    const left = await leftovers(page);
    if (left.length) problems.push(`英語版に日本語が残る（${what}）: ${left.join(' | ')}`);
  };
  let compared = 0;
  for (const st of CASES) {
    const ja = await open('', st), en = await open('en/', st);
    const a = await state(ja), b = await state(en);
    if (JSON.stringify(a) !== JSON.stringify(b)) problems.push(`数値が違う ${JSON.stringify(st)}\n  ja ${JSON.stringify(a)}\n  en ${JSON.stringify(b)}`);
    if (!a.kpi.length && !a.tab.length && !a.msgs) problems.push(`結果も誤りも出ない ${JSON.stringify(st)}`);
    compared++;
    await check(en, JSON.stringify(st));
    await ja.close(); await en.close();
  }

  // 全部の選択肢
  const en = await open('en/', CASES[0]);
  let opts = 0;
  for (const sel of ['#cThr', '#cGr', '#cFr', '#cHead', '#cHole']) {
    const vals = await en.evaluate(s => [...document.querySelectorAll(s + ' option')].map(o => o.value), sel);
    for (const v of vals) { await en.selectOption(sel, v); opts++; await check(en, `${sel} = ${v}`); }
    await en.selectOption(sel, vals[0]);
  }
  for (const b of ['#cMode button[data-v="upper"]', '#cUnit button[data-v="kgfcm"]', '#cUnit button[data-v="kgfm"]', '#cMode button[data-v="target"]', '#cUnit button[data-v="Nm"]']) { await en.click(b); await check(en, b); }
  await en.fill('#cSc', '30'); await check(en, 'ばらつき 30 %');
  await en.fill('#cSc', 'x'); await check(en, 'ばらつき x');
  await en.click('#cReset'); await check(en, '入力を消す');
  await en.click('#cCopy'); await en.waitForTimeout(100); await check(en, '結果をコピー');
  const clip1 = await en.evaluate(() => navigator.clipboard.readText());
  if (JA.test(clip1) || !clip1.includes('Recommended tightening torque MA')) problems.push('結果のコピーに日本語が残るか、見出しが無い: ' + clip1.slice(0, 200));
  await en.click('nav.tabs button[data-tab="table"]');
  const gvals = await en.evaluate(() => [...document.querySelectorAll('#tGr option')].map(o => o.value));
  for (const v of gvals) { await en.selectOption('#tGr', v); opts++; await check(en, `#tGr = ${v}`); }
  for (const v of ['0', '1', '2']) { await en.selectOption('#tHole', v); await check(en, `#tHole = ${v}`); }
  for (const b of ['#tKind button[data-v="F"]', '#tSeries button[data-v="fine"]', '#tUnit button[data-v="kgfcm"]', '#tKind button[data-v="M"]', '#tSeries button[data-v="coarse"]', '#tUnit button[data-v="Nm"]']) { await en.click(b); await check(en, b); }
  await en.click('#tCopy'); await en.waitForTimeout(100); await check(en, '表をコピー');
  const clip2 = await en.evaluate(() => navigator.clipboard.readText());
  if (JA.test(clip2) || !clip2.startsWith('A4-80, Tightening torque')) problems.push('表のコピーに日本語が残るか、見出しが違う: ' + clip2.slice(0, 200));
  await en.fill('#tNu', '0'); await check(en, '表の利用率 0');
  await en.fill('#tNu', '90');
  await en.click('#tTable tbody tr:nth-child(3)'); await check(en, 'トルク表の行');
  if (!(await en.evaluate(() => !document.getElementById('calcPanel').hidden && document.getElementById('cThr').value === 'M5'))) problems.push('トルク表の行で計算タブが開かない');
  await en.click('nav.tabs button[data-tab="explain"]'); await check(en, 'Guide');
  for (let i = 0; i < 3; i++) { await en.click('#themeBtn'); await check(en, 'テーマ'); }
  const link = await en.evaluate(() => { const a = document.querySelector('a.lang'); return [a.getAttribute('href'), a.textContent, document.querySelector('a.home').getAttribute('href')]; });
  if (link[0] !== '../' || link[1] !== '日本語' || link[2] !== 'https://kotaooka.github.io/qc-workbench/en/') problems.push('言語のリンクが違う: ' + link);
  await en.close();
  const jaPage = await open('', CASES[0]);
  const jl = await jaPage.evaluate(() => { const a = document.querySelector('a.lang'); return [a.getAttribute('href'), a.textContent]; });
  if (jl[0] !== 'en/' || jl[1] !== 'English') problems.push('日本語版の言語のリンクが違う: ' + jl);
  await jaPage.close();

  // スマホ幅の要約
  const m = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 844 } });
  const mp = await m.newPage();
  mp.on('pageerror', e => errors.push(`mobile: ${e.message}`));
  await mp.goto(base + 'en/');
  await mp.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [KEY, CASES[1]]);
  await mp.reload();
  await check(mp, 'スマホ幅');
  await m.close();

  const PRE = ['cGrNote', 'cFrNote', 'cSum', 'cTitle', 'cKpi', 'cMsgs', 'cRes'];
  const grab = p => p.evaluate(ids => ids.map(i => document.getElementById(i).innerHTML.replace(/&nbsp;|\s/g, '')), PRE);
  for (const lang of ['', 'en/']) {
    const c0 = await browser.newContext({ javaScriptEnabled: false });
    const p0 = await c0.newPage(); await p0.goto(base + lang); const html = await grab(p0); await c0.close();
    const c1 = await browser.newContext({ serviceWorkers: 'block' });
    const p1 = await c1.newPage(); await p1.goto(base + lang); await p1.waitForTimeout(50); const js = await grab(p1); await c1.close();
    PRE.forEach((id, i) => { if (html[i] !== js[i]) problems.push(`最初の表示の #${id} が既定の入力の結果と違う（${lang || 'ja/'}）\n  HTML ${html[i].slice(0, 300)}\n  JS   ${js[i].slice(0, 300)}`); });
  }
  const clsLog = [];
  for (const lang of ['', 'en/']) for (const width of [390, 1280]) {
    const c = await browser.newContext({ serviceWorkers: 'block', viewport: { width, height: 800 } });
    const p = await c.newPage();
    await p.route(/\/js\/[^/]*\.js$/, async r => { await new Promise(z => setTimeout(z, 400)); await r.continue(); });
    await p.addInitScript(() => { window.__cls = 0; new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); });
    await p.goto(base + lang, { waitUntil: 'networkidle' }); await p.waitForTimeout(500);
    const cls = await p.evaluate(() => window.__cls);
    clsLog.push(`${lang || 'ja/'}${width}px ${cls.toFixed(3)}`);
    if (cls > 0.1) problems.push(`JS を 400 ms 遅らせると開いた直後に画面がずれる（${lang || 'ja/'} ${width}px、CLS ${cls.toFixed(3)}）`);
    await c.close();
  }
  console.log('JS を 400 ms 遅らせたときの CLS：' + clsLog.join('、'));

  await browser.close();
  srv.close();
  errors.forEach(e => problems.push('コンソールのエラー ' + e));
  console.log(`日英の数値の比較 ${compared} 組、選択肢 ${opts} 個の表示を確認`);
  if (problems.length) { problems.forEach(p => console.log('✕ ' + p)); process.exit(1); }
  console.log('問題なし');
})();
