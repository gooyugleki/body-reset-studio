/* ==========================================================================
   Webフォントの軽量化（ページで使っている文字だけを読み込む）

   使い方：リポジトリのフォルダで  node tools/subset-fonts.js
   ・文章を書き換えたら、必ずもう一度実行してください。
     実行しないと、新しく増えた文字だけ別のフォントで表示されます。
   ・すべての文字を読み込む通常の指定に戻したいときは、各HTMLの
     <!-- fonts:start --> と <!-- fonts:end --> の間を、下の FULL_LINK に置き換えます。
   ・必要なもの：Node.js と Playwright（npm i playwright）
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..', 'public'); // 公開ファイルの置き場所
const PAGES = ['index.html', 'privacy.html', 'case-study.html', '404.html'].filter((f) => fs.existsSync(path.join(ROOT, f)));
const SCRIPTS = ['assets/js/main.js']; // JSが画面に出す文言（エラー文など）も対象にする

const FAMILIES = [
  { name: 'Zen Kaku Gothic New', query: 'Zen+Kaku+Gothic+New:wght@400;500' },
  { name: 'Shippori Mincho', query: 'Shippori+Mincho:wght@500' },
  { name: 'Cormorant Garamond', query: 'Cormorant+Garamond:ital,wght@0,400;0,500;1,400' },
];
const FULL_LINK = '<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;1,400&family=Zen+Kaku+Gothic+New:wght@400;500&family=Shippori+Mincho:wght@500&display=swap" rel="stylesheet">';

// 英数字・記号はどのフォントにも必ず入れておく（日付・電話番号・入力例など）
const ASCII = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const sets = {};
  FAMILIES.forEach((f) => { sets[f.name] = new Set(ASCII); });

  for (const file of PAGES) {
    await page.goto('file://' + path.join(ROOT, file));
    // 表示されていない要素（完了メッセージ等）も含め、文字ごとに使われているフォントを調べる
    const found = await page.evaluate(() => {
      const out = {};
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let node;
      while ((node = walker.nextNode())) {
        const el = node.parentElement;
        if (!el || el.closest('script, style')) continue;
        const family = getComputedStyle(el).fontFamily.split(',')[0].replace(/["']/g, '').trim();
        out[family] = (out[family] || '') + node.textContent;
      }
      return out;
    });
    Object.keys(found).forEach((family) => {
      if (sets[family]) for (const ch of found[family]) if (ch.trim()) sets[family].add(ch);
    });
  }
  await browser.close();

  // JSの文言は本文用フォントで表示されるため、ゴシック体に追加する
  SCRIPTS.forEach((file) => {
    const text = fs.readFileSync(path.join(ROOT, file), 'utf8');
    for (const ch of text) if (ch.charCodeAt(0) > 127) sets['Zen Kaku Gothic New'].add(ch);
  });

  const links = FAMILIES.map((f) => {
    const text = encodeURIComponent([...sets[f.name]].sort().join(''));
    return `<link href="https://fonts.googleapis.com/css2?family=${f.query}&display=swap&text=${text}" rel="stylesheet">`;
  });
  const block = '<!-- fonts:start（tools/subset-fonts.js が自動で書き換える範囲） -->\n  ' + links.join('\n  ') + '\n  <!-- fonts:end -->';

  PAGES.forEach((file) => {
    const p = path.join(ROOT, file);
    const html = fs.readFileSync(p, 'utf8');
    const next = html.replace(/<!-- fonts:start[\s\S]*?<!-- fonts:end -->/, block);
    if (next === html && !html.includes('fonts:start')) console.warn('目印が見つかりません：' + file);
    fs.writeFileSync(p, next);
  });
  FAMILIES.forEach((f) => console.log(f.name + '：' + sets[f.name].size + '文字'));
  console.log('更新したページ：' + PAGES.join(', '));
})();
