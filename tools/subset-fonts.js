/* ==========================================================================
   Webフォントの軽量化（ページで使っている文字だけを、自分のサイトから配信する）

   使い方：リポジトリのフォルダで  node tools/subset-fonts.js
   ・文章を書き換えたら、必ずもう一度実行してください。
     実行しないと、新しく増えた文字だけ別のフォントで表示されます。
   ・やっていること
       1. 各ページを開き、「書体×太さ×斜体」の組み合わせごとに、実際に使われている文字を集める
       2. Google Fonts から、その文字だけを含むフォント（woff2）を取得し、
          public/assets/fonts/ に保存する（ファイル名に中身のハッシュを付けるので、長期キャッシュできる）
       3. 各HTMLの <!-- fonts:start --> 〜 <!-- fonts:end --> に @font-face（font-display: swap）を書き込む
     → 外部サーバー（Google）への接続と、表示を止める外部CSSがなくなり、最初の表示が速くなる
   ・すべての文字を読み込む通常の指定に戻したいときは、各HTMLの
     <!-- fonts:start --> と <!-- fonts:end --> の間を、次の1行に置き換えます（Google Fonts から配信）。
     <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;1,400&family=Zen+Kaku+Gothic+New:wght@400;500&family=Shippori+Mincho:wght@500&display=swap" rel="stylesheet">
   ・必要なもの：Node.js と Playwright（npm i playwright）
   ・フォントのライセンス：使用している3書体はすべて SIL Open Font License（自サイトからの配信・サブセット化が可能）
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..', 'public'); // 公開ファイルの置き場所
const FONT_DIR = 'assets/fonts';
const PAGES = ['index.html', 'privacy.html', 'case-study.html', '404.html'].filter((f) => fs.existsSync(path.join(ROOT, f)));
const ABSOLUTE_PATH_PAGES = ['404.html']; // どのURLでも表示されるページは、/ から始まるパスで読み込む
const SCRIPTS = ['assets/js/main.js']; // JSが画面に出す文言（エラー文など）も対象にする

// 読み込む書体と太さ（ここにない組み合わせの文字は、ブラウザが近い太さで代用する）
const VARIANTS = [
  { family: 'Zen Kaku Gothic New', slug: 'zen-kaku-gothic-new', css: 'Zen+Kaku+Gothic+New', weight: 400, style: 'normal', base: true },
  { family: 'Zen Kaku Gothic New', slug: 'zen-kaku-gothic-new', css: 'Zen+Kaku+Gothic+New', weight: 500, style: 'normal' },
  { family: 'Shippori Mincho', slug: 'shippori-mincho', css: 'Shippori+Mincho', weight: 500, style: 'normal' },
  { family: 'Cormorant Garamond', slug: 'cormorant-garamond', css: 'Cormorant+Garamond', weight: 400, style: 'normal' },
  { family: 'Cormorant Garamond', slug: 'cormorant-garamond', css: 'Cormorant+Garamond', weight: 500, style: 'normal' },
  { family: 'Cormorant Garamond', slug: 'cormorant-garamond', css: 'Cormorant+Garamond', weight: 400, style: 'italic' },
];
// 最初の画面の見出しに使う書体は先読みする（ファイルが小さいものだけ）
const PRELOAD = [{ family: 'Shippori Mincho', weight: 500, style: 'normal' }];
const PRELOAD_MAX_BYTES = 40 * 1024;
const CHUNK = 500; // 1回の問い合わせに含める文字数（多すぎると取得に失敗する）

// 英数字・記号はどのフォントにも必ず入れておく（日付・電話番号・入力例など）
const ASCII = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('');
// woff2 形式で受け取るため、新しいブラウザとして問い合わせる
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2' };

const key = (family, weight, style) => family + '|' + weight + '|' + style;

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext();
  // ページを http で配信する（/ から始まるパスも正しく読み込めるように）
  await context.route('http://site.local/**', (route) => {
    const file = path.join(ROOT, decodeURIComponent(new URL(route.request().url()).pathname));
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: '' });
    route.fulfill({ status: 200, body: fs.readFileSync(file), headers: { 'content-type': MIME[path.extname(file)] || 'application/octet-stream' } });
  });
  const page = await context.newPage();

  const sets = {};
  VARIANTS.forEach((v) => { sets[key(v.family, v.weight, v.style)] = new Set(ASCII); });
  const unmatched = {};

  for (const file of PAGES) {
    await page.goto('http://site.local/' + file);
    // 表示されていない要素（完了メッセージ等）も含め、文字ごとに書体・太さ・斜体を調べる
    const found = await page.evaluate(() => {
      const out = {};
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let node;
      while ((node = walker.nextNode())) {
        const el = node.parentElement;
        if (!el || el.closest('script, style')) continue;
        const cs = getComputedStyle(el);
        const family = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim();
        const k = family + '|' + cs.fontWeight + '|' + cs.fontStyle;
        out[k] = (out[k] || '') + node.textContent;
      }
      return out;
    });
    Object.keys(found).forEach((k) => {
      const chars = [...found[k]].filter((ch) => ch.trim());
      if (sets[k]) chars.forEach((ch) => sets[k].add(ch));
      else if (chars.length && VARIANTS.some((v) => k.startsWith(v.family + '|'))) unmatched[k] = (unmatched[k] || 0) + chars.length;
    });
  }

  // JSの文言は本文用フォント（ゴシック体の標準の太さ）で表示される
  const baseKey = VARIANTS.filter((v) => v.base).map((v) => key(v.family, v.weight, v.style))[0];
  SCRIPTS.forEach((file) => {
    const text = fs.readFileSync(path.join(ROOT, file), 'utf8');
    for (const ch of text) if (ch.charCodeAt(0) > 127) sets[baseKey].add(ch);
  });

  // フォントを取得して保存
  const outDir = path.join(ROOT, FONT_DIR);
  fs.mkdirSync(outDir, { recursive: true });
  const faces = [];
  for (const v of VARIANTS) {
    const all = [...sets[key(v.family, v.weight, v.style)]].sort();
    // Google Fonts は URL が長すぎると正しいフォントを返さないため、文字を分けて取得する
    const chunks = [];
    for (let i = 0; i < all.length; i += CHUNK) chunks.push(all.slice(i, i + CHUNK).join(''));
    const axis = v.style === 'italic' ? `:ital,wght@1,${v.weight}` : `:wght@${v.weight}`;
    for (let n = 0; n < chunks.length; n++) {
      const chars = chunks[n];
      const cssUrl = `https://fonts.googleapis.com/css2?family=${v.css}${axis}&display=swap&text=${encodeURIComponent(chars)}`;
      const cssRes = await context.request.get(cssUrl, { headers: { 'user-agent': UA } });
      if (!cssRes.ok()) throw new Error('フォント情報を取得できません：' + v.family + ' ' + cssRes.status());
      const cssText = await cssRes.text();
      const src = cssText.match(/url\((https:[^)]+)\)\s*format\('woff2'\)/);
      const range = cssText.match(/unicode-range:\s*([^;]+);/);
      if (!src) throw new Error('woff2 が見つかりません：' + v.family);
      const fontRes = await context.request.get(src[1], { headers: { 'user-agent': UA } });
      const buf = await fontRes.body();
      // 文字数に比べて極端に小さいファイルは、取得に失敗している
      if (buf.length < [...chars].length * 8) throw new Error(`フォントの取得に失敗した可能性があります：${v.family} ${v.weight}（${buf.length}バイト）`);
      const hash = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 10);
      const part = chunks.length > 1 ? `-${n + 1}` : '';
      const name = `${v.slug}-${v.weight}${v.style === 'italic' ? 'i' : ''}${part}.${hash}.woff2`;
      fs.writeFileSync(path.join(outDir, name), buf);
      faces.push({ ...v, name, bytes: buf.length, chars: [...chars].length, range: chunks.length > 1 && range ? range[1].trim() : '' });
    }
  }
  await browser.close();

  // 使わなくなった古いフォントファイルを削除
  const keep = new Set(faces.map((f) => f.name));
  fs.readdirSync(outDir).filter((f) => f.endsWith('.woff2') && !keep.has(f)).forEach((f) => fs.unlinkSync(path.join(outDir, f)));

  PAGES.forEach((file) => {
    const prefix = ABSOLUTE_PATH_PAGES.includes(file) ? '/' : '';
    const preload = faces
      .filter((f) => f.bytes <= PRELOAD_MAX_BYTES && PRELOAD.some((p) => p.family === f.family && p.weight === f.weight && p.style === f.style))
      .map((f) => `<link rel="preload" href="${prefix}${FONT_DIR}/${f.name}" as="font" type="font/woff2" crossorigin>`);
    const css = faces.map((f) =>
      `    @font-face { font-family: "${f.family}"; font-style: ${f.style}; font-weight: ${f.weight}; font-display: swap; src: url("${prefix}${FONT_DIR}/${f.name}") format("woff2");${f.range ? ` unicode-range: ${f.range};` : ''} }`
    );
    const block = '<!-- fonts:start（tools/subset-fonts.js が自動で書き換える範囲） -->\n  '
      + preload.concat(['<style>', ...css.map((l) => l.slice(2)), '</style>']).join('\n  ')
      + '\n  <!-- fonts:end -->';
    const p = path.join(ROOT, file);
    const html = fs.readFileSync(p, 'utf8');
    if (!html.includes('fonts:start')) { console.warn('目印が見つかりません：' + file); return; }
    fs.writeFileSync(p, html.replace(/<!-- fonts:start[\s\S]*?<!-- fonts:end -->/, block));
  });

  faces.forEach((f) => console.log(`${f.name}：${f.chars}文字 ${(f.bytes / 1024).toFixed(1)}KB`));
  console.log('合計：' + (faces.reduce((s, f) => s + f.bytes, 0) / 1024).toFixed(1) + 'KB');
  Object.keys(unmatched).forEach((k) => console.warn('読み込んでいない太さの文字があります（近い太さで表示）：' + k + ' ' + unmatched[k] + '文字'));
  console.log('更新したページ：' + PAGES.join(', '));
})();
