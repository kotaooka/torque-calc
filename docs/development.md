# 開発者向け情報（torque-calc）

利用者向けの説明は [README.md](../README.md) にあります。

## ファイル構成

```
index.html             画面（スタイルを含む）。解説は docs/explanation.md から埋め込む
js/torque.js           計算（ねじ・座面・ボルト穴の表、強度区分、摩擦係数の区分、VDI 2230 の許容締付け軸力と締付けトルク）。Node でも読み込み可
js/app.js              画面処理（トルクと軸力の図、トルクの内訳、結果とトルク表、テーマ、入力の保存、Service Worker の登録）
sw.js                  オフライン用のキャッシュ処理（Service Worker）
manifest.webmanifest   アプリとして追加するための設定
og.png                 SNS 共有用の画像（tools/make_og.py で作る）
icons/                 アプリアイコン（tools/make_icons.py で作る）
docs/explanation.md    「解説」タブの原稿
docs/screenshots/      README 用のスクリーンショット（tools/screenshots.py で撮る）
tools/build.py         解説を index.html に埋め込む
tests/test.js          検算テスト
.github/workflows/     push 時の自動テスト
docs/development.md    この文書
```

## 更新して公開するとき

- 解説を直すときは `docs/explanation.md` を編集し、`python tools/build.py`（`pip install markdown`）で index.html に埋め込んでください。埋め込み忘れは CI で検出します
- GitHub Pages は main ブランチのルートを公開しています

## テスト

```
node tests/test.js    # 不一致があれば終了コード 1
```

## 実装のメモ

- **単位**：内部は長さ mm、力 N、トルク N·mm、応力 MPa。画面では kN・N·m で表示します
- **ねじの寸法**：d2 = d − 0.649519 P、d3 = d − 1.226869 P（ISO 724）から計算し、応力断面積 As = π/4 ×（(d2 + d3) ÷ 2）²。表を持たないのは、ISO 898-1 の As がこの式の値を丸めたものだからです
- **座面の径**：六角ボルトは ISO 4014・4017 の dw の最小（M24 以下は部品等級 A、M27 以上は B）。細目も同じ呼び径の並目の頭部を使います（ISO 8765）。メーカーのトルク表（ISO 4014・ISO 4762 共通の表）はこの値で再現できます
- **ボルト穴**：ISO 273 の fine・medium・coarse を JIS B 1001 の 1〜3 級として持ちます。表との照合は 2 級（medium）です
- **推奨トルク**：摩擦係数の最小で FMzul と MA を出します（VDI 2230 の表と同じ）。μG = μK として扱います
- **トルクの範囲**：`target` は MA × (1 ± ばらつき)、`upper` は MA ÷ (1 + ばらつき) を狙い値にして上限を MA に合わせます。軸力の最大はトルクの上限・摩擦の最小、最小はトルクの下限・摩擦の最大
- **注意の出し方**：利用率が ν を超えて 100% 以下なら案内（`infos`）、100% を超えたら注意（`warns`）
- **強度区分の径の上限**：9.8 は 16 mm 以下、ステンレスの -70・-80 は 24 mm 以下、-50 は 39 mm 以下（`dMax`）。超えると注意を出し、トルク表では灰色にします
- **表示の単位**：`st.unit`（`Nm`・`kgfcm`・`kgfm`）。内部の値に `UNITS` の係数を掛けて表示するだけで、計算は SI のまま
- **スマホ用の要約**：`#cSum`。760 px 以下だけ表示し、ねじと強度区分の直下に推奨トルクと軸力の範囲を出します
- **入力の保存**：localStorage のキー `torque-calc-inputs`。読み書きはすべて try/catch で囲み、保存できない環境でも動きます
- **テーマ**：QC Workbench の全ツールで共通のキー `qc-workbench-theme`

## ツールの使い方

### `tools/screenshots.py`

- README 用のスクリーンショットを撮り直す（docs/screenshots/ に保存）

```
pip install playwright pillow && python -m playwright install chromium
npm pack @fontsource/biz-udpgothic @fontsource/ibm-plex-mono  → 展開したフォルダを FONT_DIR に置く
python tools/screenshots.py [FONT_DIR]
```

- Python は 3.11 以上
- スクリプトが一時的な HTTP サーバーを自分で立ててページを開く（`http.server` を別に起動しなくてよい）
- 画面と同じ字体（BIZ UDPGothic・IBM Plex Mono）で撮るため、Google Fonts への要求を FONT_DIR のフォントで返す
- og.png はこのスクリプトでは作らない（下の `tools/make_og.py`）

### `tools/make_og.py`

- SNS 共有用の og.png（1200×630、地の色 #1d5c96）をリポジトリのルートに作る。左にツール名・説明・規格や手法の札、右にツールの中身が分かる図を描く（画面のスクリーンショットは使わない）
- ツール名・説明・札を変えたら作り直す。変えるのはファイルの上の「ツールごとに変えるところ」だけ

```
python tools/make_og.py [TTF のフォルダ]
```

- 字体は BIZ UDPゴシックの TTF（`BIZUDPGothic-Regular.ttf`・`BIZUDPGothic-Bold.ttf`、Google Fonts の `ofl/bizudpgothic`）。置いたフォルダを引数で指定する。Windows に入っていれば指定は要らない

## コードの根拠（規格・資料）

コードの各所が依っている規格・表・資料です。`` の中は、その根拠を使っている宣言です。

### `js/app.js`

- `const FR_STD = { id: 'std', lo: 0.12, hi: 0.12 };`：摩擦係数の選択肢：0.12（メーカーのトルク表の多くと同じ）、VDI 2230 の区分、直接入力

### `js/torque.js`

- `(function (root) {`：ボルトの締付けトルクの計算（VDI 2230 Blatt 1:2015 の許容締付け軸力と締付けトルク）。Node でも読み込み可
- `const SIZES = {`：並目ねじ（ISO 261 / JIS B 0205）：呼び径、ピッチ
- `const SIZES = {`：dw：六角ボルト（ISO 4014 / ISO 4017）の座面の径の最小（M24 以下は部品等級 A、M27 以上は B）
- `const SIZES = {`：hole：ボルト穴径（ISO 273 / JIS B 1001）の 1 級（精）・2 級（中）・3 級（粗）
- `const FINE = [[8, 1], [10, 1.25], [10, 1], [12, 1.5], [12, 1.25], [14,`：細目ねじ（ISO 262 の選択）。座面とボルト穴は同じ呼び径の並目と同じ（ISO 8765 は ISO 4014 と同じ頭部）
- `function threadGeom(d, P) {`：ねじの基本寸法（ISO 724）と、VDI 2230 で使う応力断面積
- `const GRADES = [`：鋼：ISO 898-1:2013（JIS B 1051:2014）。ステンレス：ISO 3506-1:2020
- `const FRICTION = [`：VDI 2230 Blatt 1 表 A5 の摩擦係数の区分（ねじ面・座面）。例は目安
- `const torqueFactor = (g, mu, DKm) => 0.16 * g.P + 0.58 * g.d2 * mu + D`：トルクと軸力の関係（VDI 2230 式 (R11)、JIS B 1083 と同じ形）：M = F (0.16 P + 0.58 d2 μG + DKm/2 μK)
- `const stressFactor = (g, mu) => Math.sqrt(1 + 3 * Math.pow(1.5 * g.d2 `：締付け時の相当応力の係数（VDI 2230 式 (R7)、ねじり応力の係数 kτ = 0.5 込み）
- `const FMzul = preloadAt(g, Rp, nu, muMin);`：推奨トルクは、摩擦が最小のときに許容締付け軸力になるトルク（VDI 2230 の表と同じ考え方）
- `const K = m => torqueFactor(g, m, DKm) / g.d;`：JIS B 1083 のトルク係数 K = T / (F d)
