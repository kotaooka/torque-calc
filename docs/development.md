# 開発者向け情報（torque-calc）

利用者向けの説明は [README.md](../README.md) にあります。

## ファイル構成

```
index.html             画面（スタイルを含む）。日本語版。解説は docs/explanation.md から埋め込む
en/index.html          英語版の画面。tools/make-en.js が index.html・i18n/en.json・i18n/explanation.en.html から作る（手で直さない）
i18n/en.json           英語の訳（日本語の文 → 英語の文の辞書）
i18n/explanation.en.html 英語の解説。tools/build.py が docs/explanation.en.md から作る（手で直さない）
js/i18n.js             画面の文を <html lang> に合わせて訳す I18N.t()。{0} などに値を差し込む
js/i18n-en.js          英語の辞書（window.I18N_EN）。tools/make-en.js が作る（手で直さない）
js/torque.js           計算（ねじ・座面・ボルト穴の表、強度区分、摩擦係数の区分、VDI 2230 の許容締付け軸力と締付けトルク）。Node でも読み込み可
js/app.js              画面処理（トルクと軸力の図、トルクの内訳、結果とトルク表、テーマ、入力の保存、Service Worker の登録）
sw.js                  オフライン用のキャッシュ処理（Service Worker）
manifest.webmanifest   アプリとして追加するための設定
en/manifest.webmanifest 英語版をアプリとして追加するための設定。tools/make-en.js が manifest.webmanifest と i18n/en.json から作る（手で直さない）
og.png / og-en.png     SNS 共有用の画像（tools/make_og.py で作る。英語は --en）
README.en.md           英語の README
icons/                 アプリアイコン（tools/make_icons.py で作る）
docs/explanation.md    「解説」タブの原稿
docs/explanation.en.md 英語版の「Guide」タブの原稿（日本語の原稿と同じ構成）
docs/screenshots/      README 用のスクリーンショット（tools/screenshots.py で撮る）
tools/build.py         解説を index.html に埋め込み、英語の解説を i18n/explanation.en.html に書き出す
tools/make-en.js       英語版（en/index.html・en/manifest.webmanifest・js/i18n-en.js）を作る
tools/i18n-scan.js     JS の文字列を集める（英語版のテストが使う）
tools/check-en.js      日本語版と英語版の画面を Playwright で比べる
tests/test.js          検算テストと英語版のテスト
.github/workflows/     push 時の自動テスト
docs/development.md    この文書
```

## 更新して公開するとき

- 解説を直すときは `docs/explanation.md` と `docs/explanation.en.md` を編集し、`python tools/build.py`（`pip install markdown`）で index.html に埋め込み、`node tools/make-en.js` で英語版を作り直してください。埋め込み・作り直しの忘れは CI で検出します
- GitHub Pages は main ブランチのルートを公開しています

## 英語版

- 英語版は `en/`（`https://kotaooka.github.io/torque-calc/en/`）。ブラウザの言語では切り替えず、ヘッダーの `English` / `日本語` のリンクで行き来する。入力の保存（`torque-calc-inputs`）と表示切替の保存は日本語版と共通
- 画面の文を変えたら、`i18n/en.json` に訳を足して `node tools/make-en.js` を実行する。訳が無い文があると、一覧を出して終了コード 1 で止まる
- `js/` の画面の文は `tr('日本語の文')`（`js/torque.js` の注意・誤りは `t()`）で囲む。値は `tr('ピッチ{0} mm', P)` のように `{0}` で差し込む（テンプレート文字列に日本語を直接書かない）。Node で読んだ `js/torque.js` は日本語のまま値を差し込む
- 英語は数値と単位の間を空け（`24 mm`、`5 %`）、生成のときに改行しない空白（U+00A0）に置き換える。英語は数値に桁区切りを入れない（DESIGN.md 6.4）
- 解説は `docs/explanation.en.md` を `tools/build.py` が `i18n/explanation.en.html` に書き出し、`tools/make-en.js` が英語版に埋め込む。日本語の解説と見出し・表・箇条書きの数をそろえる（テストで確かめる）
- 規格の書き方は DESIGN.md 6.5・6.8（`JIS B 1051 (ISO 898-1)`、`JIS B 1054-1 (ISO 3506-1:2009)`、`JIS B 1084 (ISO 16047)`、`JIS B 1083`・`JIS B 1001`・`JIS B 1180` は JIS だけ）
- `node tests/test.js` が、訳の漏れ・使っていない訳・生成したファイルの食い違い・英語版に残った日本語・`{0}` の不一致・head（hreflang・og:locale・JSON-LD・title）を確かめる
- 画面の動作は `node tools/check-en.js`（Playwright。`NODE_PATH` に playwright のある node_modules を指定）で確かめる。日本語版と英語版に同じ入力を入れて数値が一致すること、全部のねじ・強度区分・摩擦係数の選択肢・決め方・単位・トルク表の切り替え・不正な入力・ボタンの後で英語版に日本語が残らないこと、言語のリンク、最初の表示（下の「最初の表示」）が既定の入力の結果と同じこと、JS を 400 ms 遅らせても開いた直後の CLS が 0.1 以下のこと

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
- **最初の表示**：公開中のページでは JS が約 0.5 秒遅れて届くので、後から中身が入ると画面がずれる（CLS）。`index.html` の `#cGrNote`・`#cFrNote`・`#cSum`・`#cTitle`・`#cKpi`・`#cMsgs`・`#cRes` には既定の入力（M10・8.8）の結果をそのまま書いておき、JS は同じ中身で置き換える。図（`#cFig`・`#cSplit`）は空のあいだ SVG の viewBox と同じ比の `aspect-ratio` で場所を取る（`drawCurve`・`drawSplit` が幅 480 px 未満で狭い図に切り替えるのに合わせ、`@media` で比を変える）。計算・既定の入力・結果の文を変えたら、この中身も書き直して `i18n/en.json` の訳をそろえる（`tools/check-en.js` が食い違いを見つける）
- **スマホ用の要約**：`#cSum`。760 px 以下だけ表示し、ねじと強度区分の直下に推奨トルクと軸力の範囲を出します
- **入力の保存**：localStorage のキー `torque-calc-inputs`。読み書きはすべて try/catch で囲み、保存できない環境でも動きます
- **テーマ**：QC Workbench の全ツールで共通のキー `qc-workbench-theme`

## ツールの使い方

### `tools/screenshots.py`

- README 用のスクリーンショットを撮り直す（docs/screenshots/ に保存。英語版の en-*.png も撮る）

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
python tools/make_og.py --en [TTF のフォルダ]   # og-en.png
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
