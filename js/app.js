(function () {
  'use strict';
  const TC = window.TorqueCalc;
  // 画面の文は tr('日本語の文', 値…) で訳す（js/i18n.js）。英語は桁区切りを入れない（DESIGN.md 6.4）
  const tr = I18N.t, EN = I18N.lang === 'en', LOC = EN ? 'en-US' : 'ja-JP';
  const cat = (...a) => a.filter(Boolean).join(EN ? ' ' : '');
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const fmt = (v, d = 0) => !Number.isFinite(v) ? '―' : (Math.abs(v) < 0.5 * 10 ** -d ? 0 : v).toLocaleString(LOC, { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: !EN });
  const sig = v => fmt(v, Math.abs(v) >= 100 ? 0 : Math.abs(v) >= 10 ? 1 : 2);
  const pct = v => fmt(v * 100, 1);
  function toast(m) { const t = $('toast'); t.textContent = m; t.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(() => { t.hidden = true; }, 2200); }
  const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
  const KEY = 'torque-calc-inputs';
  const UNITS = {
    Nm: { tq: 1 / 1000, f: 1 / 1000, uT: 'N·m', uF: 'kN' },
    kgfcm: { tq: 1 / 98.0665, f: 1 / 9.80665, uT: 'kgf·cm', uF: 'kgf' },
    kgfm: { tq: 1 / 9806.65, f: 1 / 9.80665, uT: 'kgf·m', uF: 'kgf' }
  };
  const U = () => UNITS[st.unit] || UNITS.Nm;
  const TQ = v => v * U().tq, FZ = v => v * U().f;
  const num = s => { const t = String(s ?? '').trim().replace(/[０-９．－]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)).replace(/,/g, ''); return t === '' ? NaN : Number(t); };

  const CALC_DEF = { thr: 'M10', d: '', P: '', gr: '8.8', Rp: '', head: 'hex', dw: '', hole: '1', dh: '', fr: 'std', mu0: '0.12', mu1: '0.12', nu: '90', sc: '5', mode: 'target' };
  const TAB_DEF = { kind: 'M', series: 'coarse', gr: '8.8', hole: '1', nu: '90' };
  let st = store.get(KEY);
  if (!st || !st.c || !st.t) st = { mode: 'calc', unit: 'Nm', c: { ...CALC_DEF }, t: { ...TAB_DEF } };
  if (!UNITS[st.unit]) st.unit = 'Nm';
  st.c = { ...CALC_DEF, ...st.c }; st.t = { ...TAB_DEF, ...st.t };
  const save = () => store.set(KEY, st);

  const opt = (v, t, sel) => `<option value="${esc(v)}"${sel ? ' selected' : ''}>${esc(t)}</option>`;
  const thrOpts = withCustom =>
    `<optgroup label="${esc(tr('並目'))}">${TC.THREADS.filter(t => t.coarse).map(t => opt(t.id, tr('{0}（P{1}）', t.id, t.P))).join('')}</optgroup>` +
    `<optgroup label="${esc(tr('細目'))}">${TC.THREADS.filter(t => !t.coarse).map(t => opt(t.id, t.id.replace('x', '×'))).join('')}</optgroup>` +
    (withCustom ? `<optgroup label="${esc(tr('その他'))}">${opt('custom', tr('呼び径とピッチを入れる'))}</optgroup>` : '');
  const grOpts = withCustom =>
    `<optgroup label="${esc(tr('鋼（ISO 898-1）'))}">${TC.GRADES.filter(g => g.mat === 'steel').map(g => opt(g.id, g.id)).join('')}</optgroup>` +
    `<optgroup label="${esc(tr('ステンレス（ISO 3506-1）'))}">${TC.GRADES.filter(g => g.mat === 'stainless').map(g => opt(g.id, g.id)).join('')}</optgroup>` +
    (withCustom ? `<optgroup label="${esc(tr('その他'))}">${opt('custom', tr('降伏点を入れる'))}</optgroup>` : '');
  $('cThr').innerHTML = thrOpts(true);
  $('cGr').innerHTML = grOpts(true);
  $('tGr').innerHTML = grOpts(false);
  const FR_STD = { id: 'std', lo: 0.12, hi: 0.12 };
  $('cFr').innerHTML = opt('std', tr('0.12（一般的なトルク表と同じ）')) + TC.FRICTION.map(f => opt(f.id, tr('VDI 2230の{0}', tr(f.ja)))).join('') + opt('custom', tr('直接入れる'));

  const CALC_IN = { cThr: 'thr', cD: 'd', cP: 'P', cGr: 'gr', cRp: 'Rp', cHead: 'head', cDw: 'dw', cHole: 'hole', cDh: 'dh', cFr: 'fr', cMu0: 'mu0', cMu1: 'mu1', cNu: 'nu', cSc: 'sc' };
  const TAB_IN = { tGr: 'gr', tHole: 'hole', tNu: 'nu' };
  const curD = () => { if (st.c.thr === 'custom') return num(st.c.d); const t = TC.findThread(st.c.thr); return t ? t.d : NaN; };
  function syncSeat() {
    const c = st.c, seat = TC.seatOf(curD(), c.hole === 'custom' ? 1 : +c.hole);
    if (c.head === 'hex') c.dw = seat ? String(seat.dw) : '';
    if (c.hole !== 'custom') c.dh = seat ? String(seat.dh) : '';
  }
  function syncFriction() {
    const f = st.c.fr === 'std' ? FR_STD : TC.FRICTION.find(x => x.id === st.c.fr);
    if (f) { st.c.mu0 = String(f.lo); st.c.mu1 = String(f.hi); }
  }
  function fillInputs() {
    Object.entries(CALC_IN).forEach(([id, k]) => { $(id).value = st.c[k] ?? ''; });
    Object.entries(TAB_IN).forEach(([id, k]) => { $(id).value = st.t[k] ?? ''; });
    $('cDf').hidden = $('cPf').hidden = st.c.thr !== 'custom';
    $('cRpf').hidden = st.c.gr !== 'custom';
  }
  Object.entries(CALC_IN).forEach(([id, k]) => $(id).addEventListener($(id).tagName === 'SELECT' ? 'change' : 'input', () => {
    st.c[k] = $(id).value;
    if (k === 'thr' || k === 'd' || k === 'head' || k === 'hole') syncSeat();
    if (k === 'dw') st.c.head = 'custom';
    if (k === 'dh') st.c.hole = 'custom';
    if (k === 'fr') syncFriction();
    if (k === 'mu0' || k === 'mu1') st.c.fr = 'custom';
    if ($(id).tagName === 'SELECT') fillInputs();
    else { $('cHead').value = st.c.head; $('cHole').value = st.c.hole; $('cFr').value = st.c.fr; if (k === 'd') { $('cDw').value = st.c.dw; $('cDh').value = st.c.dh; } }
    save(); render();
  }));
  Object.entries(TAB_IN).forEach(([id, k]) => $(id).addEventListener($(id).tagName === 'SELECT' ? 'change' : 'input', () => { st.t[k] = $(id).value; save(); render(); }));
  $('cReset').addEventListener('click', () => { st.c = { ...CALC_DEF }; syncSeat(); fillInputs(); save(); render(); });

  function segs(id, get, set) {
    document.querySelectorAll(`#${id} button`).forEach(b => b.addEventListener('click', () => { set(b.dataset.v); save(); render(); }));
    return () => document.querySelectorAll(`#${id} button`).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === get())));
  }
  const tabBtns = document.querySelectorAll('nav.tabs button');
  tabBtns.forEach(b => b.addEventListener('click', () => { st.mode = b.dataset.tab; save(); render(); window.scrollTo(0, 0); }));
  const tabUpd = () => tabBtns.forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === st.mode)));
  const segUpd = [
    tabUpd,
    segs('cMode', () => st.c.mode, v => { st.c.mode = v; }),
    segs('tKind', () => st.t.kind, v => { st.t.kind = v; }),
    segs('tSeries', () => st.t.series, v => { st.t.series = v; }),
    segs('cUnit', () => st.unit, v => { st.unit = v; }),
    segs('tUnit', () => st.unit, v => { st.unit = v; })
  ];

  const svgOpen = (W, H, label) => `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(label)}" font-family="${esc(css('--f-ui'))}">`;
  function niceTicks(lo, hi, nt = 5) {
    const span = hi - lo || 1, raw = span / nt, p = 10 ** Math.floor(Math.log10(raw));
    const m = [1, 2, 2.5, 5, 10].find(v => v * p >= raw) * p;
    const t = []; for (let v = Math.ceil(lo / m) * m; v <= hi + m * 1e-9; v += m) t.push(+v.toFixed(10));
    return { t, step: m };
  }
  const NUMF = () => esc(css('--f-num'));
  const tickD = step => (step >= 1 ? 0 : step >= 0.1 ? 1 : 2);

  let res = null; const cCopy = [];
  function readCalc() {
    const c = st.c, bad = new Set(), o = {};
    if (c.thr === 'custom') {
      o.d = num(c.d); o.P = num(c.P);
      if (!(o.d > 0)) bad.add('cD'); if (!(o.P > 0)) bad.add('cP');
    } else o.thread = c.thr;
    if (c.gr === 'custom') { o.Rp = num(c.Rp); if (!(o.Rp > 0)) bad.add('cRp'); } else o.grade = c.gr;
    o.dw = num(c.dw); o.dh = num(c.dh);
    if (!(o.dw > 0)) bad.add('cDw'); if (!(o.dh > 0)) bad.add('cDh');
    if (o.dw > 0 && o.dh > 0 && o.dh >= o.dw) { bad.add('cDw'); bad.add('cDh'); }
    const m0 = num(c.mu0), m1 = String(c.mu1).trim() === '' ? m0 : num(c.mu1);
    if (!(m0 > 0)) bad.add('cMu0'); if (!(m1 > 0) || m1 < m0) bad.add('cMu1');
    o.mu = [m0, m1];
    o.nu = String(c.nu).trim() === '' ? 0.9 : num(c.nu) / 100;
    if (!(o.nu > 0 && o.nu <= 1)) bad.add('cNu');
    o.scatter = String(c.sc).trim() === '' ? 0 : num(c.sc) / 100;
    if (!(o.scatter >= 0 && o.scatter < 0.5)) bad.add('cSc');
    o.mode = c.mode;
    Object.keys(CALC_IN).forEach(id => $(id).classList.toggle('bad', bad.has(id)));
    return { o, bad };
  }

  function renderCalc() {
    const { o, bad } = readCalc();
    const g = st.c.gr === 'custom' ? null : TC.findGrade(st.c.gr);
    const dNow = curD();
    $('cGrNote').textContent = g ? tr('{0}：{1}の最小{2} MPa{3}', g.id, tr(g.note), fmt(g.Rp(dNow > 0 ? dNow : 10), 0), g.mat === 'stainless' ? tr('（オーステナイト系）') : '') : '';
    const fr = TC.FRICTION.find(f => f.id === st.c.fr);
    const lowNote = tr('推奨トルクは摩擦係数の最小で決まるので、範囲の下限を下げるほど推奨トルクも下がります。');
    $('cFrNote').textContent = st.c.fr === 'std'
      ? cat(tr('メーカーのトルク表の多くは、μを1つ（0.12前後）に決めて計算しています。表面処理と潤滑で摩擦係数の範囲が分かっているときは、区分を選ぶか直接入れてください。'), lowNote)
      : fr ? cat(tr('例：{0}（目安）。実際の値は締付け試験（JIS B 1084）で確かめるのが確実です。', tr(fr.ex)), lowNote) : cat(tr('ねじ面と座面の摩擦係数を同じ値として入れてください。分かっているばらつきの範囲を最小〜最大に入れます。'), lowNote);
    cCopy.length = 0;
    const msgs = [];
    if (bad.size) {
      res = null;
      msgs.push(['err', tr('赤い欄の値を確かめてください。')]);
      if (o.dh >= o.dw) msgs.push(['err', tr('ボルト穴径が座面の径以上です。座面が当たらないので計算できません。')]);
      if (st.c.head === 'hex' && !TC.seatOf(curD())) msgs.push(['err', tr('この呼び径は六角ボルトの寸法を持っていません。「座面」で「径を入れる」を選び、座面の径を入れてください。')]);
      if (st.c.hole !== 'custom' && !TC.seatOf(curD())) msgs.push(['err', tr('この呼び径はボルト穴径の表にありません。「ボルト穴」で「径を入れる」を選び、穴径を入れてください。')]);
      showMsgs(msgs); $('cSum').innerHTML = ''; $('cKpi').innerHTML = ''; $('cFig').innerHTML = ''; $('cSplit').innerHTML = ''; $('cRes').innerHTML = '';
      return;
    }
    const r = TC.calc(o); res = r;
    if (r.errors.length) {
      r.errors.forEach(e => msgs.push(['err', e])); showMsgs(msgs); $('cSum').innerHTML = '';
      $('cKpi').innerHTML = ''; $('cFig').innerHTML = ''; $('cSplit').innerHTML = ''; $('cRes').innerHTML = '';
      return;
    }
    r.warns.forEach(w => msgs.push(['warn', w]));
    r.infos.forEach(w => msgs.push(['info', w]));
    if (g && g.id === '12.9') msgs.push(['warn', tr('12.9に電気めっきをすると、水素ぜい化で締めてから数時間〜数日後に破断することがあります。めっきの種類とベーキングの有無を確かめてください。')]);
    if (g && g.mat === 'stainless' && r.muMin < 0.15) msgs.push(['info', tr('ステンレスは潤滑しないとかじりやすく、摩擦係数が0.2〜0.35程度まで大きくなります。最小の摩擦係数が潤滑した状態の値か確かめてください。')]);
    if (r.ratioF > 1.8) msgs.push(['info', tr('軸力の最大と最小の比が{0}あります。必要な軸力（最小）が足りるかは、設計の条件（外力・すべり・座面の面圧）で確かめてください。', fmt(r.ratioF, 2))]);
    showMsgs(msgs);
    drawSummary(r);
    const tId = st.c.thr === 'custom' ? `M${fmt(r.g.d, r.g.d % 1 ? 1 : 0)}×${r.g.P}` : st.c.thr.replace('x', '×');
    const gId = g ? g.id : `Rp ${fmt(r.Rp, 0)} MPa`;
    $('cTitle').textContent = tr('推奨締付けトルク（{0}・{1}）', tId, gId);
    const range = (a, b, d) => r.scatter > 0 ? tr('{0}〜{1}', fmt(a, d), fmt(b, d)) : '';
    const u = U(), mD = TQ(r.Mnom) >= 100 ? 0 : TQ(r.Mnom) >= 10 ? 1 : 2;
    $('cKpi').innerHTML = [
      ['main', r.mode === 'upper' ? tr('指示するトルク（上限が推奨トルク）') : tr('推奨締付けトルク'), `${sig(TQ(r.Mnom))}<small> ${u.uT}</small>`, r.scatter > 0 ? tr('±{0}%：{1}', fmt(r.scatter * 100, 1), range(TQ(r.Mmin), TQ(r.Mmax), mD)) : tr('トルクのばらつきなし')],
      ['', tr('許容締付け軸力'), `${sig(FZ(r.FMzul))}<small> ${u.uF}</small>`, tr('μ {0}で降伏点の{1}%', r.muMin, fmt(r.nu * 100, 0))],
      ['', tr('軸力の範囲'), `${tr('{0}〜{1}', sig(FZ(r.Fmin)), sig(FZ(r.Fmax)))}<small> ${u.uF}</small>`, tr('最大 ÷ 最小 = {0}', fmt(r.ratioF, 2))],
      [r.useMax > 1 ? 'ng' : '', tr('降伏点の利用率'), `${tr('{0}〜{1}', pct(r.useMin), pct(r.useMax))}<small> %</small>`, tr('締付け時の相当応力 ÷ 降伏点')],
      ['', tr('トルク係数K'), tr('{0}〜{1}', fmt(r.Kmin, 3), fmt(r.Kmax, 3)), tr('JIS B 1083のT = K·F·d')],
      ['', tr('降伏する軸力'), `${sig(FZ(r.FyMin))}<small> ${u.uF}</small>`, tr('μ {0}のとき（μ {1}は{2}）', r.muMin, r.muMax, sig(FZ(r.FyMax)))]
    ].map(([cls, lab, val, sub]) => `<div class="${cls}"><span>${esc(lab)}</span><b>${val}</b><small>${esc(sub)}</small></div>`).join('');
    drawCurve(r); drawSplit(r); drawResTable(r, tId, gId);
  }

  function drawSummary(r) {
    const u = U(), d = TQ(r.Mnom) >= 100 ? 0 : TQ(r.Mnom) >= 10 ? 1 : 2;
    const force = tr('軸力{0} {1}', tr('{0}〜{1}', sig(FZ(r.Fmin)), sig(FZ(r.Fmax))), u.uF);
    const sub = r.scatter > 0 ? tr('{0}・{1}', tr('±{0}%：{1}', fmt(r.scatter * 100, 1), tr('{0}〜{1}', fmt(TQ(r.Mmin), d), fmt(TQ(r.Mmax), d))), force) : force;
    $('cSum').innerHTML = `<span class="lab">${esc(r.mode === 'upper' ? tr('指示するトルク') : tr('推奨締付けトルク'))}</span>` +
      `<b>${esc(sig(TQ(r.Mnom)))}<small> ${esc(u.uT)}</small></b>` +
      `<span class="sub">${esc(sub)}</span>` +
      `<a href="#cKpi" class="more">${esc(tr('詳しい結果へ'))}</a>`;
    const a = $('cSum').querySelector('.more');
    a.addEventListener('click', e => { e.preventDefault(); const y = $('cKpi').getBoundingClientRect().top + scrollY - document.querySelector('header.top').offsetHeight - 60; window.scrollTo({ top: y, behavior: 'smooth' }); });
  }

  function showMsgs(list) {
    $('cMsgs').innerHTML = list.map(([k, t]) => `<div class="msg ${k}">${k === 'err' ? '× ' : k === 'warn' ? '! ' : ''}${esc(t)}</div>`).join('');
  }

  function drawCurve(r) {
    const el = $('cFig'), narrow = el.clientWidth && el.clientWidth < 480;
    const W = narrow ? 420 : 600, H = narrow ? 300 : 320, L = 54, R = 16, T = 18, Bm = 38;
    const kN = FZ, Nm = TQ, toNmm = v => v / U().tq, u = U();
    const xmaxRaw = Nm(r.Mmax) * 1.35, yt0 = niceTicks(0, kN(r.FyMin) * 1.12, 5), xt0 = niceTicks(0, xmaxRaw, 5);
    const xmax = xt0.t[xt0.t.length - 1] < xmaxRaw ? xt0.t[xt0.t.length - 1] + xt0.step : xt0.t[xt0.t.length - 1];
    const ymaxRaw = kN(r.FyMin) * 1.12, ymax = yt0.t[yt0.t.length - 1] < ymaxRaw ? yt0.t[yt0.t.length - 1] + yt0.step : yt0.t[yt0.t.length - 1];
    const X = v => L + v / xmax * (W - L - R), Y = v => T + (ymax - v) / ymax * (H - T - Bm);
    const ink = css('--ink'), ink2 = css('--ink2'), mut = css('--muted'), gr = css('--grid'), nf = NUMF(), ng = css('--ng');
    let s = svgOpen(W, H, tr('トルクと軸力の関係の図'));
    s += `<rect x="${L}" y="${T}" width="${W - L - R}" height="${H - T - Bm}" fill="${css('--surface')}" stroke="${css('--line')}"/>`;
    if (r.scatter > 0) s += `<rect x="${X(Nm(r.Mmin))}" y="${T}" width="${Math.max(2, X(Nm(r.Mmax)) - X(Nm(r.Mmin)))}" height="${H - T - Bm}" fill="${css('--accent-weak')}"/>`;
    niceTicks(0, ymax, 5).t.forEach(v => { const y = Y(v); s += `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" stroke="${gr}"/><text x="${L - 6}" y="${y + 4}" font-size="11" fill="${ink2}" text-anchor="end" font-family="${nf}">${esc(fmt(v, tickD(yt0.step)))}</text>`; });
    niceTicks(0, xmax, 5).t.forEach(v => { const x = X(v); s += `<line x1="${x}" x2="${x}" y1="${T}" y2="${H - Bm}" stroke="${gr}" stroke-opacity=".7"/><text x="${x}" y="${H - Bm + 15}" font-size="11" fill="${ink2}" text-anchor="middle" font-family="${nf}">${esc(fmt(v, tickD(xt0.step)))}</text>`; });
    s += `<text x="${L - 6}" y="12" font-size="10.5" fill="${ink2}" text-anchor="end">${esc(u.uF)}</text>`;
    s += `<text x="${W - R}" y="${H - 4}" font-size="11" fill="${ink2}" text-anchor="end">${esc(tr('締付けトルク [{0}]', u.uT))}</text>`;
    s += `<text x="${L + 6}" y="${T + 14}" font-size="11" fill="${ink2}">${esc(tr('軸力'))}</text>`;
    [[r.FyMin, r.muMin], [r.FyMax, r.muMax]].forEach(([F, m], i) => {
      if (i === 1 && Math.abs(r.FyMax - r.FyMin) < 1) return;
      const y = Y(kN(F));
      s += `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" stroke="${ng}" stroke-dasharray="5 3" stroke-opacity="${i ? 0.6 : 1}"/>`;
      s += `<text x="${W - R - 4}" y="${y - 4}" font-size="10.5" fill="${ng}" text-anchor="end">${esc(tr('降伏（μ {0}）', m))}</text>`;
    });
    [[r.muMin, '--s1'], [r.muMax, '--s2']].forEach(([m, c]) => {
      const Fy = kN(r.Fy(m)), Mend = Math.min(xmax, Nm(r.M(r.Fy(m), m)));
      const Fend = kN(r.F(toNmm(Mend), m));
      s += `<line x1="${X(0)}" y1="${Y(0)}" x2="${X(Mend)}" y2="${Y(Fend)}" stroke="${css(c)}" stroke-width="2.4"/>`;
      if (Fend >= Fy - 1e-6) s += `<circle cx="${X(Mend)}" cy="${Y(Fend)}" r="4" fill="${ng}"/>`;
      const xl = Math.min(Mend, xmax * 0.92), yl = kN(r.F(toNmm(xl), m));
      s += `<text x="${X(xl) - 6}" y="${Y(yl) + (c === '--s1' ? -8 : 16)}" font-size="11" fill="${css(c)}" text-anchor="end" font-family="${nf}">μ ${m}</text>`;
    });
    const yA = Y(kN(r.Fmax)), yB = Y(kN(r.Fmin));
    s += `<rect x="${L + 2}" y="${yA}" width="6" height="${Math.max(2, yB - yA)}" fill="${css('--accent')}" rx="2"/>`;
    s += `<line x1="${L + 8}" x2="${X(Nm(r.Mmax))}" y1="${yA}" y2="${yA}" stroke="${css('--accent')}" stroke-dasharray="2 3"/>`;
    s += `<line x1="${L + 8}" x2="${X(Nm(r.Mmin))}" y1="${yB}" y2="${yB}" stroke="${css('--accent')}" stroke-dasharray="2 3"/>`;
    const xa = X(Nm(r.MA)), ya = Y(kN(r.FMzul));
    s += `<line x1="${xa}" x2="${xa}" y1="${ya}" y2="${H - Bm}" stroke="${mut}" stroke-dasharray="4 3"/>`;
    s += `<circle cx="${xa}" cy="${ya}" r="5" fill="${css('--surface')}" stroke="${css('--s1')}" stroke-width="2.4"/>`;
    const lab = tr('推奨{0} {1}・{2} {3}', sig(Nm(r.MA)), u.uT, sig(kN(r.FMzul)), u.uF);
    // 英語は文が長いので、幅を測って右に収まるときだけ右に置く
    let right = xa < W - 190;
    if (EN) { const cx = (drawCurve.cx = drawCurve.cx || document.createElement('canvas').getContext('2d')); cx.font = `700 11.5px ${css('--f-ui')}`; right = xa + 9 + cx.measureText(lab).width < W - R - 2; }
    s += `<text x="${xa + (right ? 9 : -9)}" y="${ya + 18}" font-size="11.5" font-weight="700" fill="${ink}" text-anchor="${right ? 'start' : 'end'}">${esc(lab)}</text>`;
    el.innerHTML = s + '</svg>';
  }

  function drawSplit(r) {
    const el = $('cSplit'), narrow = el.clientWidth && el.clientWidth < 480;
    const W = narrow ? 420 : 600, L = narrow ? 64 : 76, R = 12, bh = 24, gap = 16, T = 10, H = T + 2 * bh + gap + 12;
    const ink2 = css('--ink2'), nf = NUMF(), onC = '#ffffff';
    let s = svgOpen(W, H, tr('トルクの内訳の図'));
    [[r.splitMin, r.muMin], [r.splitMax, r.muMax]].forEach(([sp, m], i) => {
      const y = T + i * (bh + gap);
      s += `<text x="${L - 8}" y="${y + bh / 2 + 4}" font-size="11.5" fill="${ink2}" text-anchor="end" font-family="${nf}">μ ${m}</text>`;
      let x = L;
      [[sp.pitch, '--s3'], [sp.thread, '--s1'], [sp.head, '--s2']].forEach(([f, c]) => {
        const w = f * (W - L - R);
        s += `<rect x="${x}" y="${y}" width="${w}" height="${bh}" fill="${css(c)}"/>`;
        if (w > 38) s += `<text x="${x + w / 2}" y="${y + bh / 2 + 4}" font-size="11.5" font-weight="700" fill="${onC}" text-anchor="middle" font-family="${nf}">${fmt(f * 100, 0)}%</text>`;
        x += w;
      });
    });
    el.innerHTML = s + '</svg>';
  }

  function drawResTable(r, tId, gId) {
    const u = U(), t2 = v => fmt(TQ(v), st.unit === 'kgfm' ? 3 : 2), f2 = v => fmt(FZ(v), st.unit === 'Nm' ? 2 : 0);
    const rows = [
      [tr('ねじ'), `${tId}`, '', tr('ピッチ{0} mm', r.g.P)],
      [tr('強度区分'), gId, '', tr('降伏点{0} MPa', fmt(r.Rp, 0))],
      [tr('有効径d2'), fmt(r.g.d2, 3), 'mm', ''],
      [tr('応力断面積As'), fmt(r.g.AS, 1), 'mm²', 'ISO 898-1'],
      [tr('座面の摩擦の有効径DKm'), fmt(r.DKm, 2), 'mm', `(dw ${r.dw} + dh ${r.dh}) ÷ 2`],
      [tr('摩擦係数μ'), tr('{0}〜{1}', r.muMin, r.muMax), '', tr('ねじ面 = 座面')],
      [tr('降伏点の利用率ν'), fmt(r.nu * 100, 0), '%', ''],
      [tr('推奨締付けトルクMA'), t2(r.MA), u.uT, tr('μ {0}で許容締付け軸力になるトルク', r.muMin)],
      [tr('指示するトルク'), t2(r.Mnom), u.uT, r.mode === 'upper' ? tr('上限をMAにした狙い値') : tr('MAを狙い値')],
      [tr('トルクの範囲'), tr('{0}〜{1}', t2(r.Mmin), t2(r.Mmax)), u.uT, tr('±{0}%', fmt(r.scatter * 100, 1))],
      [tr('許容締付け軸力FMzul'), f2(r.FMzul), u.uF, ''],
      [tr('軸力の範囲'), tr('{0}〜{1}', f2(r.Fmin), f2(r.Fmax)), u.uF, tr('最大 ÷ 最小{0}', fmt(r.ratioF, 2))],
      [tr('降伏点の利用率'), tr('{0}〜{1}', pct(r.useMin), pct(r.useMax)), '%', ''],
      [tr('降伏する軸力'), tr('{0}〜{1}', f2(r.FyMin), f2(r.FyMax)), u.uF, tr('μ {0}〜{1}', r.muMin, r.muMax)],
      [tr('トルク係数K'), tr('{0}〜{1}', fmt(r.Kmin, 3), fmt(r.Kmax, 3)), '', 'JIS B 1083']
    ];
    $('cRes').innerHTML = `<table class="res"><tbody>${rows.map(([a, b, u, n]) => `<tr><th>${esc(a)}${n ? `<small>${esc(n)}</small>` : ''}</th><td>${esc(b)}${u ? `<span class="u">${esc(u)}</span>` : ''}</td></tr>`).join('')}</tbody></table>`;
    cCopy.push([tr('項目'), tr('値'), tr('単位'), tr('備考')]);
    rows.forEach(rw => cCopy.push(rw));
  }

  const MUS = [0.08, 0.10, 0.12, 0.14, 0.16, 0.20, 0.24, 0.30];
  const tCopy = [];
  function renderTable() {
    const t = st.t, nu = String(t.nu).trim() === '' ? 0.9 : num(t.nu) / 100;
    const nuBad = !(nu > 0 && nu <= 1);
    $('tNu').classList.toggle('bad', nuBad);
    const g = TC.findGrade(t.gr);
    const u = U();
    $('tTitle').textContent = t.kind === 'M' ? tr('トルク表（{0}・締付けトルク{1}）', g.id, u.uT) : tr('トルク表（{0}・締付け軸力{1}）', g.id, u.uF);
    tCopy.length = 0;
    if (nuBad) { $('tTable').innerHTML = `<div class="msg err">× ${esc(tr('降伏点の利用率は0を超え100以下で入れてください。'))}</div>`; return; }
    const list = TC.THREADS.filter(x => x.coarse === (t.series === 'coarse'));
    const head = [tr('ねじ'), ...MUS.map(m => `μ ${m.toFixed(2)}`)];
    tCopy.push([tr('{0}・{1}・ν {2}%・ボルト穴{3}', g.id, t.kind === 'M' ? tr('締付けトルク [{0}]', u.uT) : tr('締付け軸力 [{0}]', u.uF), fmt(nu * 100, 0), [tr('1級'), tr('2級'), tr('3級')][+t.hole])]);
    tCopy.push(head);
    const body = list.map(x => {
      const seat = TC.seatOf(x.d, +t.hole);
      const out = g.dMax && x.d > g.dMax;
      const vals = MUS.map(m => {
        const r = TC.calc({ thread: x.id, grade: g.id, mu: [m, m], nu, dw: seat.dw, dh: seat.dh });
        return r.errors.length ? NaN : (t.kind === 'M' ? TQ(r.MA) : FZ(r.FMzul));
      });
      tCopy.push([x.id, ...vals.map(v => sig(v).replace(/,/g, ''))]);
      const cur = st.c.thr === x.id ? ' class="cur"' : '';
      return `<tr data-thr="${esc(x.id)}"${cur}><th>${esc(x.id.replace('x', '×'))}${out ? `<small>${esc(tr('範囲外'))}</small>` : ''}</th>${vals.map(v => `<td${out ? ' class="na"' : ''}>${esc(sig(v))}</td>`).join('')}</tr>`;
    }).join('');
    $('tTable').innerHTML = `<table class="tq"><thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table>` +
      (g.dMax ? `<p class="hint">${esc(tr('「範囲外」は、{0}の規定（呼び径{1} mm以下）を超える径です。参考値として灰色で示しています。', g.id, g.dMax))}</p>` : '');
    $('tTable').querySelectorAll('tbody tr').forEach(tr => tr.addEventListener('click', () => {
      st.c.thr = tr.dataset.thr; st.c.gr = t.gr; st.c.hole = t.hole; st.c.head = 'hex'; st.c.nu = t.nu; syncSeat();
      st.mode = 'calc'; fillInputs(); save(); render(); window.scrollTo(0, 0);
    }));
  }

  function render() {
    segUpd.forEach(f => f());
    if (!['calc', 'table', 'explain'].includes(st.mode)) st.mode = 'calc';
    $('calcPanel').hidden = st.mode !== 'calc'; $('tablePanel').hidden = st.mode !== 'table'; $('explainPanel').hidden = st.mode !== 'explain';
    if (st.mode === 'calc') renderCalc(); else if (st.mode === 'table') renderTable();
  }

  function copyRows(rows) {
    if (!rows.length) { toast(tr('先に正しい値を入れてください')); return; }
    const text = rows.map(r => r.join('\t')).join('\n');
    const done = () => toast(tr('コピーしました。Excelに貼り付けられます'));
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
    function fallback() {
      const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (e) { }
      ta.remove(); toast(ok ? tr('コピーしました。Excelに貼り付けられます') : tr('コピーできませんでした。表を選んでコピーしてください'));
    }
  }
  $('cCopy').addEventListener('click', () => copyRows(cCopy));
  $('tCopy').addEventListener('click', () => copyRows(tCopy));

  const THEMES = ['auto', 'light', 'dark'], THEME_LABEL = { auto: tr('表示：自動'), light: tr('表示：ライト'), dark: tr('表示：ダーク') }, THEME_KEY = 'qc-workbench-theme';
  const readTheme = () => { try { const t = localStorage.getItem(THEME_KEY); return THEMES.includes(t) ? t : 'auto'; } catch (e) { return 'auto'; } };
  let theme = readTheme();
  function applyTheme(t) {
    if (t === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.dataset.theme = t;
    $('themeBtn').textContent = THEME_LABEL[t];
  }
  $('themeBtn').addEventListener('click', () => {
    theme = THEMES[(THEMES.indexOf(theme) + 1) % 3];
    try { localStorage.setItem(THEME_KEY, theme); } catch (e) { }
    applyTheme(theme);
  });
  window.addEventListener('storage', e => { if (e.key === THEME_KEY || e.key === null) { theme = readTheme(); applyTheme(theme); } });
  applyTheme(theme);
  new MutationObserver(() => render()).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => render());
  let rz = 0; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(render, 150); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => render());

  if (st.c.head === 'hex' || st.c.hole !== 'custom') syncSeat();
  fillInputs(); render();

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').then(reg => {
        reg.addEventListener('updatefound', () => {
          const w = reg.installing; if (!w) return;
          w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) toast(tr('新しい版を取り込みました。開き直すと反映されます')); });
        });
      }).catch(() => { });
    });
  }
})();
