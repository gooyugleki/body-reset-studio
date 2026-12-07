# BODY RESET STUDIO — ホームページ組み込みガイド（SEO・AI対策）

体験予約LP（`index.html`）を、将来ホームページ（複数ページのサイト）に組み込むときの手順と決まりごとです。
制作会社やCMS（WordPress / Studio / Wix など）に引き継ぐ場合も、このファイルを渡してください。

---

## 1. 推奨サイト構成とURL

URLは一度公開したら変えないのが原則です（変えると評価がリセットされます）。最初に決めておきましょう。

| ページ | URL | 役割 | 主な構造化データ |
|---|---|---|---|
| トップ | `/` | 店舗の総合案内 | WebPage |
| 体験予約LP | `/trial/` | 体験予約の獲得（今回のLP） | WebPage, Service, FAQPage, BreadcrumbList |
| プログラム | `/program/` | 3プログラムの詳細 | Service, BreadcrumbList |
| 料金 | `/price/` | 料金表 | OfferCatalog, BreadcrumbList |
| トレーナー紹介 | `/trainer/` | 経歴・資格（信頼性） | ProfilePage + Person, BreadcrumbList |
| お客様の声 | `/voice/` | 体験談 | BreadcrumbList |
| よくある質問 | `/faq/` | Q&A の全体版 | FAQPage, BreadcrumbList |
| アクセス | `/access/` | 地図・行き方 | BreadcrumbList |
| コラム | `/column/〇〇/` | 悩み別の解説記事（AI対策の柱） | Article, BreadcrumbList |
| プライバシーポリシー | `/privacy/` | フォームを置くなら必須 | — |

### LPの置き場所（どちらかを選ぶ）
- **A. LPを `/trial/` に移す（推奨）**：トップは総合案内、LPは広告・予約用に分けます。LP内の `canonical`・`og:url`・`ld-page` の `url` と `@id` を `https://example.com/trial/` に変更し、BreadcrumbList（下記テンプレ）を追加します。
- **B. LPをそのままトップにする**：今のコードのまま使えます。下層ページを追加していくだけです。

> 同じ文章を複数のページにコピーしないこと。FAQをLPと `/faq/` の両方に置く場合は、LPは代表的な数問に絞り、`/faq/` を全問版にします。

---

## 2. 「共通」と「ページ固有」の区分

`index.html` 内のコメント `[共通]` / `[ページ固有]` がこの区分に対応しています。

| 区分 | 中身 | 組み込み時の扱い |
|---|---|---|
| [共通] | ヘッダー、フッター、ファビコン、robots メタ、解析タグ、`ld-common`（サイト・店舗・トレーナーの構造化データ）、`assets/css/style.css`、`assets/js/main.js` | CMSのテーマ／共通テンプレートに1回だけ書く |
| [ページ固有] | `title`、`description`、`canonical`、OGP、`ld-page`（ページ・サービス・FAQ）、本文 | ページごとに書く。他ページと重複させない |

### 構造化データの `@id`（サイト全体の名札）
次の `@id` は全ページで同じ値を使い、変更しないでください。ページ側からはこの名札で参照します。

| `@id` | 表すもの |
|---|---|
| `https://example.com/#website` | サイト |
| `https://example.com/#business` | 店舗（BODY RESET STUDIO） |
| `https://example.com/#trainer` | 代表トレーナー |

店舗が2店舗以上になったら、`#business` を運営会社（Organization）にし、各店舗を `https://example.com/shop/shibuya/#business` のように別々の LocalBusiness にして `parentOrganization` で会社とつなぎます。

---

### 現在の公開方法（GitHub → Netlify）
このリポジトリの `main` ブランチに変更を反映すると、Netlify が `public/` の中身を自動で公開します（設定は `netlify.toml`）。
以下の説明に出てくる `index.html` などのファイルは、リポジトリでは `public/` の中にあります。

### ファイル構成
```
index.html              … ページ本体
assets/css/style.css    … 見た目（全ページ共通）。色・フォント・余白は冒頭の変数（:root）で一括変更
assets/js/main.js       … 動き（ヘッダー・スマホメニュー・フェードイン・フォーム）
llms.txt / robots.txt / sitemap.xml … サイト直下に置く
case-study.html         … 制作解説ページ（ポートフォリオ用。実店舗で使うときは削除）
tools/subset-fonts.js   … Webフォントを「使っている文字だけ」に絞るスクリプト
```

### 文章を変えたら：フォントの再生成（重要）
Webフォントは、元のフォント（Google Fonts の配布元）から、ページで使っている文字だけを「書体×太さ」ごとに切り出し、`public/assets/fonts/` から配信しています。日本語の書体はページごとに作ります（トップページ：809KB → 156KB、外部サーバーへの接続なし）。必要なもの：Node.js と Playwright、Python 3 と fonttools（`pip install fonttools brotli`）。
**文章を書き換えたら、必ず `node tools/subset-fonts.js` を実行してください。** 実行しないと、新しく増えた文字だけ別のフォントで表示されます。
WordPress などの CMS に組み込み、文章を頻繁に更新する運用になる場合は、各HTMLの `<!-- fonts:start -->`〜`<!-- fonts:end -->` を、スクリプト冒頭のコメントにある通常の読み込み（Google Fonts・全文字）に戻してください。

### CSS・JS を変えたら：読み込みURLの日付を更新
CSS・JS はブラウザに1週間保存されます。変更したら、各HTMLの `style.css?v=20261207-3` / `main.js?v=20261207-3` の日付（同じ日に2回目なら -2 のように）を新しくしてください（再訪問した人にもすぐ反映されます）。

下層ページを作るときも `style.css` を読み込めば、同じボタン（`.btn`）・見出し（`.section-title`）・カード類がそのまま使えます。
WordPress の場合は `style.css` をテーマのCSSとして読み込み、ヘッダー／フッターを `header.php`／`footer.php` に分けます。

## 3. 下層ページ用テンプレート

### `<head>` のページ固有部分
```html
<title>トレーナー紹介｜BODY RESET STUDIO（渋谷のピラティス×整体）</title>
<meta name="description" content="（そのページの内容を80〜120文字で。全ページ別の文章に）">
<link rel="canonical" href="https://example.com/trainer/">
<meta property="og:type" content="article">
<meta property="og:title" content="トレーナー紹介｜BODY RESET STUDIO">
<meta property="og:url" content="https://example.com/trainer/">
<meta property="og:image" content="https://example.com/assets/images/ogp-trainer.jpg">
```

### パンくず（BreadcrumbList）— トップ以外の全ページに
画面にもパンくずリンク（ホーム ＞ トレーナー紹介）を表示し、内容を一致させます。
```html
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  "itemListElement": [
    { "@type": "ListItem", "position": 1, "name": "ホーム", "item": "https://example.com/" },
    { "@type": "ListItem", "position": 2, "name": "トレーナー紹介", "item": "https://example.com/trainer/" }
  ]
}
</script>
```

### コラム記事（Article）— AI検索に引用されやすい記事の型
```html
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Article",
  "headline": "デスクワークの肩こりが戻ってしまう3つの原因と、自宅でできるリセット法",
  "datePublished": "2027-01-10",
  "dateModified": "2027-01-10",
  "author": { "@id": "https://example.com/#trainer" },
  "publisher": { "@id": "https://example.com/#business" },
  "image": "https://example.com/assets/images/column/katakori.jpg",
  "mainEntityOfPage": "https://example.com/column/katakori-cause/"
}
</script>
```
記事の書き方：
- 冒頭2〜3文で質問に結論から答える（AIはここを引用します）
- 見出しは「〇〇とは？」「原因は？」「どうすればいい？」のように質問の形にする
- 筆者（トレーナー）の名前と資格を記事内に表示し、`/trainer/` にリンクする
- 記事の最後で体験予約LPへ自然に案内する
- 「治る」「必ず改善」など効果を断定する表現は避ける（整体は医療行為ではないため、広告表現の規制に注意）

---

## 4. 公開後に続けるAI・SEO対策

| 対策 | 理由 |
|---|---|
| Googleビジネスプロフィールの登録・口コミ返信 | 地域検索とAIの店舗推薦で最も影響が大きい |
| Google Search Console に `sitemap.xml` を送信 | Googleに全ページを知らせる |
| Bing Webmaster Tools にも登録 | ChatGPT などの一部AI検索は Bing の検索結果を参照する |
| 店舗名・住所・電話番号をすべての掲載先で統一 | ホットペッパー・Instagram・地図サイトの表記揺れはAIの誤認につながる |
| 料金・営業時間を変えたら即更新し、`dateModified` と「最終更新日」も更新 | 古い情報はAIに引用されない／誤って引用される |
| 月1〜2本のコラム追加 | 「肩こり ピラティス 渋谷」のような質問に答えるページを増やす |
| ページを増やしたら `sitemap.xml` と `llms.txt` に追記 | クローラーとAIに新しいページを知らせる |

---

## 5. 公開前チェックリスト

- [ ] `https://example.com` を本番ドメインに一括置換した
- [ ] 住所・電話番号・最寄り駅・緯度経度・SNSのURLを実際の値にした
- [ ] トレーナーの氏名・資格・経歴を事実に差し替えた（架空の実績を載せない）
- [ ] 画像を `/assets/images/` に置き、内容がわかるファイル名（例 `pilates-reformer-session.webp`）と `alt` を付けた
- [ ] OGP画像（1200×630）を用意した
- [ ] ファビコン一式と `site.webmanifest` をサイト直下に置いた
- [ ] `/privacy/`（プライバシーポリシー）を作成した
- [ ] フォームの送信先（`action`）を設定し、完了ページを用意した
- [ ] `assets/` フォルダごとサーバーにアップロードし、CSS・JSの読み込みパスを `/assets/css/style.css`・`/assets/js/main.js`（先頭に `/`）にした
- [ ] `robots.txt`・`sitemap.xml`・`llms.txt` をサイト直下に置いた
- [ ] [リッチリザルト テスト](https://search.google.com/test/rich-results) で構造化データにエラーがない
- [ ] [PageSpeed Insights](https://pagespeed.web.dev/) でスマホの表示速度を確認した
- [ ] 構造化データの料金・営業時間・FAQが、画面の表示と一致している
