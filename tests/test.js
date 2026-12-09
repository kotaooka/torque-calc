'use strict';
const T = require('../js/torque.js');
let fail = 0, n = 0;
function ok(name, cond, info = '') { n++; if (!cond) { fail++; console.log(`✕ ${name} ${info}`); } }
function eq(name, got, want, tol) { ok(name, Math.abs(got - want) <= tol, `: ${got} ≠ ${want}`); }

const AS = { 3: 5.03, 4: 8.78, 5: 14.2, 6: 20.1, 8: 36.6, 10: 58.0, 12: 84.3, 14: 115, 16: 157, 18: 192, 20: 245, 22: 303, 24: 353, 27: 459, 30: 561, 33: 694, 36: 817, 39: 976 };
for (const d of Object.keys(AS)) {
  const g = T.threadGeom(+d, T.SIZES[d].P), w = AS[d];
  eq(`M${d} 応力断面積`, g.AS, w, w < 100 ? 0.06 : 0.6);
}
{ const g = T.threadGeom(10, 1.25); eq('M10×1.25 応力断面積（ISO 898-1 は 61.2）', g.AS, 61.2, 0.06); }

const TABLE = [
  'M4,0.08,4.6,6.8,8.0,2.3,3.3,3.9',
  'M4,0.14,4.3,6.3,7.4,3.3,4.8,5.6',
  'M5,0.08,7.6,11.1,13.0,4.4,6.5,7.6',
  'M5,0.14,7.0,10.3,12.0,6.5,9.5,11.2',
  'M6,0.08,10.7,15.7,18.4,7.7,11.3,13.2',
  'M6,0.14,9.9,14.5,17.0,11.3,16.5,19.3',
  'M8,0.08,19.5,28.7,33.6,18.5,27.2,31.8',
  'M8,0.14,18.1,26.6,31.1,27.3,40.1,46.9',
  'M10,0.08,31.0,45.6,53.3,36,53,62',
  'M10,0.14,28.8,42.2,49.4,54,79,93',
  'M12,0.08,45.2,66.3,77.6,63,92,108',
  'M12,0.14,41.9,61.5,72.0,93,137,160',
  'M14,0.08,62.0,91.0,106.5,100,146,171',
  'M14,0.14,57.5,84.4,98.9,148,218,255',
  'M16,0.08,84.7,124.4,145.5,153,224,262',
  'M16,0.14,78.8,115.7,135.4,230,338,395',
  'M18,0.08,107,152,178,220,314,367',
  'M18,0.14,99,141,165,329,469,549',
  'M20,0.08,136,194,227,308,438,513',
  'M20,0.14,127,181,212,464,661,773',
  'M22,0.08,170,242,283,417,595,696',
  'M22,0.14,158,225,264,634,904,1057',
  'M24,0.08,196,280,327,529,754,882',
  'M24,0.14,183,260,305,798,1136,1329',
  'M27,0.08,257,367,429,772,1100,1287',
  'M27,0.14,240,342,400,1176,1674,1959',
  'M30,0.08,313,446,522,1053,1500,1755',
  'M30,0.14,292,416,487,1597,2274,2662',
  'M33,0.08,389,554,649,1415,2015,2358',
  'M33,0.14,363,517,605,2161,3078,3601',
  'M36,0.08,458,652,763,1825,2600,3042',
  'M36,0.14,427,608,711,2778,3957,4631',
  'M39,0.08,548,781,914,2348,3345,3914',
  'M39,0.14,512,729,853,3597,5123,5994',
  'M8x1,0.12,20.2,29.7,34.7,26.1,38.3,44.9',
  'M10x1.25,0.12,31.6,46.4,54.3,51,75,87',
  'M12x1.25,0.12,48.0,70.5,82.5,90,133,155',
  'M14x1.5,0.12,64.8,95.2,111.4,142,209,244',
  'M16x1.5,0.12,87.6,128.7,150.6,218,320,374',
  'M18x1.5,0.12,117,167,196,327,465,544',
  'M20x1.5,0.12,148,211,246,454,646,756',
  'M22x1.5,0.12,182,259,303,613,873,1022',
  'M24x2,0.12,209,297,348,769,1095,1282',
];
let worst = 0;
for (const row of TABLE) {
  const a = row.split(','), t = T.findThread(a[0]), s = T.seatOf(t.d, 1), mu = +a[1];
  ['8.8', '10.9', '12.9'].forEach((gr, i) => {
    const r = T.calc({ thread: a[0], grade: gr, mu: [mu, mu], dw: s.dw, dh: s.dh });
    [[r.FMzul / 1000, a[2 + i], 'F_M'], [r.MA / 1000, a[5 + i], 'M_A']].forEach(([v, str, lab]) => {
      const want = +str, unit = Math.pow(10, -((str.split('.')[1] || '').length));
      worst = Math.max(worst, Math.abs(v / want - 1));
      ok(`${a[0]} ${gr} μ${mu} ${lab}`, v >= want - unit * 0.5 - want * 0.003 && v <= want + unit + want * 0.003, `: 計算 ${v.toFixed(3)}、表 ${str}`);
    });
  });
}

{
  const s = T.seatOf(10, 1);
  const r = T.calc({ thread: 'M10', grade: '8.8', mu: [0.10, 0.16], dw: s.dw, dh: s.dh, scatter: 0.05 });
  ok('M10 8.8 誤りなし', r.errors.length === 0, JSON.stringify(r.errors));
  eq('推奨トルクは μ 最小で決まる', r.MA, T.calc({ thread: 'M10', grade: '8.8', mu: [0.10, 0.10], dw: s.dw, dh: s.dh }).MA, 1e-9);
  eq('狙い値のトルク上限 = 1.05 MA', r.Mmax, r.MA * 1.05, 1e-6);
  ok('上限 5% 超えで利用率が ν を超える案内が出る（注意ではない）', r.infos.length === 1 && r.warns.length === 0 && r.useMax > 0.9 && r.useMax < 1, JSON.stringify(r));
  ok('軸力の最小 < 最大', r.Fmin < r.Fmax);
  eq('μ 最小・トルク MA の軸力 = 許容締付け軸力', r.F(r.MA, 0.10), r.FMzul, 1e-6);
  const u = T.calc({ thread: 'M10', grade: '8.8', mu: [0.10, 0.16], dw: s.dw, dh: s.dh, scatter: 0.05, mode: 'upper' });
  eq('上限モードのトルク上限 = MA', u.Mmax, u.MA, 1e-6);
  eq('上限モードの利用率 = ν', u.useMax, 0.9, 1e-9);
  ok('上限モードでは注意・案内なし', u.warns.length === 0 && u.infos.length === 0);
  const y = T.calc({ thread: 'M10', grade: '8.8', mu: [0.10, 0.16], dw: s.dw, dh: s.dh, scatter: 0.2 });
  ok('ばらつき ±20% では降伏の注意が出る', y.warns.some(w => w.includes('降伏点を')));
  const sp = r.splitMin; eq('トルクの内訳の合計 = 1', sp.pitch + sp.thread + sp.head, 1, 1e-12);
  const k = T.calc({ thread: 'M10', grade: '8.8', mu: [0.12, 0.12], dw: s.dw, dh: s.dh });
  ok('トルク係数 K が 0.15〜0.19（並目・μ 0.12）', k.Kmin > 0.15 && k.Kmin < 0.19, `K = ${k.Kmin}`);
  eq('K = MA / (F d)', k.Kmin, k.MA / (k.FMzul * 10), 1e-12);
}
{
  const s = T.seatOf(8, 1);
  const a = T.calc({ thread: 'M8', grade: 'A2-70', mu: [0.2, 0.3], dw: s.dw, dh: s.dh });
  const b = T.calc({ thread: 'M8', grade: '8.8', mu: [0.2, 0.3], dw: s.dw, dh: s.dh });
  eq('A2-70 / 8.8 の軸力比 = 450 / 640', a.FMzul / b.FMzul, 450 / 640, 1e-12);
  const big = T.calc({ thread: 'M30', grade: 'A4-80', mu: [0.2, 0.3], dw: T.seatOf(30, 1).dw, dh: T.seatOf(30, 1).dh });
  ok('A4-80 の M30 は範囲外の注意', big.warns.some(w => w.includes('範囲外')));
  ok('8.8 は 16 mm を超えると 660 MPa', T.findGrade('8.8').Rp(20) === 660 && T.findGrade('8.8').Rp(16) === 640);
}
{
  ok('μ 最小 > 最大は誤り', T.calc({ thread: 'M10', grade: '8.8', mu: [0.2, 0.1], dw: 14.63, dh: 11 }).errors.length === 1);
  ok('穴径 ≧ 座面の径は誤り', T.calc({ thread: 'M10', grade: '8.8', mu: [0.1, 0.1], dw: 11, dh: 11 }).errors.length === 1);
  ok('利用率 0 は誤り', T.calc({ thread: 'M10', grade: '8.8', mu: [0.1, 0.1], dw: 14.63, dh: 11, nu: 0 }).errors.length === 1);
  ok('直接入力（d・P・Rp）でも計算できる', T.calc({ d: 10, P: 1.5, Rp: 640, mu: [0.12, 0.12], dw: 14.63, dh: 11 }).errors.length === 0);
}

// 英語版（tools/make-en.js・i18n/en.json・js/i18n.js）
{
  const fs = require('fs'), path = require('path'), assert = require('assert');
  const en = (name, fn) => { try { fn(); ok(`英語版：${name}`, true); } catch (e) { ok(`英語版：${name}`, false, ': ' + e.message.slice(0, 600)); } };
  const SITE = 'https://kotaooka.github.io/torque-calc/';
  const onDisk = f => { try { return fs.readFileSync(path.join(__dirname, '..', f), 'utf8').replace(/\r\n/g, '\n'); } catch (e) { return null; } };
  let EN = null, scan = null, DICT = {};
  en('make-en.js・i18n-scan.js・i18n/en.json がある', () => {
    EN = require('../tools/make-en.js'); scan = require('../tools/i18n-scan.js').scan;
    DICT = JSON.parse(onDisk('i18n/en.json'));
  });
  // data-v・data-tab は画面の状態の値（日英で共通）で、表示しない
  const visible = html => html.replace(/<!--[\s\S]*?-->|<style[\s\S]*?<\/style>|<script(?! type="application\/ld\+json")[\s\S]*?<\/script>| data-(v|tab)="[^"]*"/g, '');
  let built = null;
  if (EN) en('make-en.js で作れる', () => { built = EN.build(); });
  if (built) {
    en('index.html の文に全部訳がある', () => assert.deepStrictEqual(built.missing, []));
    en('en/index.html が作り直されている', () => assert.ok(onDisk('en/index.html') === built.html, 'node tools/make-en.js を実行してください'));
    en('js/i18n-en.js が作り直されている', () => assert.ok(onDisk('js/i18n-en.js') === built.js, 'node tools/make-en.js を実行してください'));
    en('en/manifest.webmanifest が作り直されていて、英語で英語版を開く', () => {
      assert.ok(onDisk('en/manifest.webmanifest') === built.manifest, 'node tools/make-en.js を実行してください');
      const m = JSON.parse(built.manifest);
      assert.strictEqual(m.lang, 'en');
      assert.ok(!EN.JA.test(m.name + m.short_name + m.description), m.name + m.short_name + m.description);
      assert.ok(built.html.includes('<link rel="manifest" href="manifest.webmanifest">'));
    });
    en('en/index.html に日本語が残っていない（言語のリンクを除く）', () => {
      const left = visible(built.html).replace('>日本語</a>', '></a>').split('\n').filter(l => EN.JA.test(l));
      assert.deepStrictEqual(left, []);
    });
    en('英語版の解説は日本語版と見出し・表・コード・箇条書きの数が同じ', () => {
      const part = h => (h.match(/<!--EXPLAIN-START-->([\s\S]*?)<!--EXPLAIN-END-->/) || [, ''])[1];
      const count = h => ['<h1', '<h2', '<h3', '<table', '<tr', '<pre', '<li', '<ol', '<ul'].map(t => `${t} ${part(h).split(t).length - 1}`).join(', ');
      assert.strictEqual(count(built.html), count(onDisk('index.html')));
    });
    en('head：hreflang・og:locale・JSON-LD・title', () => {
      const ja = onDisk('index.html'), e = built.html;
      for (const s of [`hreflang="ja" href="${SITE}"`, `hreflang="en" href="${SITE}en/"`, `hreflang="x-default" href="${SITE}"`])
        assert.ok(ja.includes(s) && e.includes(s), s);
      assert.ok(ja.includes('<meta property="og:locale:alternate" content="en_US">'));
      assert.ok(e.includes(`<link rel="canonical" href="${SITE}en/">`));
      assert.ok(e.includes('<meta property="og:locale" content="en_US">') && e.includes('<meta property="og:locale:alternate" content="ja_JP">'));
      assert.ok(e.includes(`content="${SITE}og-en.png"`));
      const t = e.match(/<title>(.*?)<\/title>/)[1], og = e.match(/<meta property="og:title" content="(.*?)">/)[1];
      assert.strictEqual(t, og);
      assert.ok(t.length <= 60, `title が ${t.length} 字`);
      const ld = JSON.parse(e.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
      assert.deepStrictEqual([ld['@type'], ld.url, ld.inLanguage, ld.name, ld.applicationCategory, ld.offers.price], ['WebApplication', SITE + 'en/', 'en', 'Bolt Tightening Torque Calculator', 'BusinessApplication', '0']);
      const ldJa = JSON.parse(ja.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
      assert.deepStrictEqual([ldJa['@type'], ldJa.url, ldJa.inLanguage], ['WebApplication', SITE, 'ja']);
      assert.ok(e.includes('<a class="btn lang" href="../" hreflang="ja" lang="ja">日本語</a>'));
      assert.ok(ja.includes('<a class="btn lang" href="en/" hreflang="en" lang="en">English</a>'));
    });
  }
  if (scan) {
    const lits = scan();
    en('JS のテンプレート文字列に日本語を直接書かない', () => assert.deepStrictEqual(lits.templates.map(t => `${t.file}: ${t.text.slice(0, 80)}`), []));
    en('JS の日本語の文に全部訳がある', () => {
      const miss = [...new Set(lits.strings.filter(s => EN.JA.test(s.text) && !(s.text in DICT)).map(s => s.text))];
      assert.deepStrictEqual(miss, []);
    });
    en('使っていない訳が無い', () => {
      const used = new Set([...(built ? built.used : []), ...lits.strings.map(s => s.text)]);
      assert.deepStrictEqual(Object.keys(DICT).filter(k => !used.has(k)), []);
    });
  }
  en('訳に日本語が混ざらず、{0} などの差し込みが原文と同じ', () => {
    assert.ok(Object.keys(DICT).length > 0, '訳が無い');
    for (const [k, v] of Object.entries(DICT)) {
      assert.ok(!/[℃　-ヿ一-鿿＀-￯]/.test(v), `日本語が残る：${v}`);
      const ph = s => [...new Set(s.match(/\{\d+\}/g) || [])].sort().join();
      assert.strictEqual(ph(v), ph(k), `差し込みが違う：${k}`);
    }
  });
  en('t() が訳と差し込みを返す', () => {
    global.I18N_EN = DICT;
    global.document = { documentElement: { lang: 'en' } };
    const load = () => { delete require.cache[require.resolve('../js/i18n.js')]; require('../js/i18n.js'); };
    try {
    load();
    const k = '強度区分{0}は呼び径{1} mm以下の規定です。規格の範囲外なので、参考値として見てください。';
    assert.strictEqual(global.I18N.t(k, 'A4-80', 24), 'Property class A4-80 is specified for nominal diameters up to 24 mm. This size is outside the standard, so treat the values as reference only.');
    assert.strictEqual(global.I18N.t('M10'), 'M10');
    global.document.documentElement.lang = 'ja';
    load();
    assert.strictEqual(global.I18N.t(k, 'A4-80', 24), '強度区分A4-80は呼び径24 mm以下の規定です。規格の範囲外なので、参考値として見てください。');
    } finally { delete global.document; delete global.I18N; delete global.I18N_EN; }
  });
  en('Node で読むと torque.js の注意は日本語のまま', () => {
    const s = T.seatOf(30, 1);
    const r = T.calc({ thread: 'M30', grade: 'A4-80', mu: [0.2, 0.3], dw: s.dw, dh: s.dh });
    assert.ok(r.warns.some(w => w.startsWith('強度区分A4-80は')), r.warns.join(' / '));
  });
}

console.log(`${n - fail}/${n} 件一致（公表表との最大の差 ${(worst * 100).toFixed(2)}%）`);
if (fail) process.exit(1);
