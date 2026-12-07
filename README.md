# BODY RESET STUDIO — 体験予約LP（ポートフォリオ）

架空のピラティス×整体サロンの体験予約LPです。掲載している店舗情報・料金・お客様の声などはすべて架空です。

- 公開URL：https://warm-bunny-597429.netlify.app/
- 制作解説：https://warm-bunny-597429.netlify.app/case-study.html

## フォルダ構成
```
public/                 … 公開されるファイル（Netlify はこの中だけを公開する）
  index.html            … 体験予約LP
  case-study.html       … 制作解説ページ
  privacy.html          … プライバシーポリシー
  404.html              … ページが見つからないときの表示
  _headers              … Netlify のレスポンスヘッダー（検索除外・キャッシュ等）
  assets/               … CSS・JavaScript・画像
  llms.txt / robots.txt / sitemap.xml
tools/subset-fonts.js   … Webフォントを「使っている文字だけ」に絞るスクリプト
docs/                   … 組み込みガイド・画像生成プロンプト（公開されない）
netlify.toml            … Netlify の設定（公開フォルダ = public）
```

## 更新のしかた
`main` ブランチに変更を反映すると、Netlify が自動で公開します（数十秒〜1分程度）。

## 文章を変えたら（重要）
Webフォントはページで使っている文字だけを切り出して、サイト内（public/assets/fonts/）から配信しています。文章を書き換えたら、次を実行してから反映してください。CSS・JS を変えたときは、HTML内の `?v=日付` も更新します。

```
npm i playwright   # 初回のみ
node tools/subset-fonts.js
```
