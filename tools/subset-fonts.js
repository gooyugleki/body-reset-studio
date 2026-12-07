/* ==========================================================================
   Webフォントの軽量化（ページで使っている文字だけを、自分のサイトから配信する）

   使い方：リポジトリのフォルダで  node tools/subset-fonts.js
   ・文章（見出しを含む）を書き換えたら、必ずもう一度実行してください。
     実行しないと、新しく増えた文字だけ別のフォントで表示されます。
   ・必要なもの
       Node.js と Playwright      … npm i playwright
       Python 3 と fonttools      … pip install fonttools brotli
   ・やっていること
       1. 各ページと main.js の文言から、「書体×太さ×斜体」ごとに実際に使われている文字を集める
          （見出し用の Shippori Mincho には、見出しで使っている文字だけが入る）
       2. 元のフォント（Google Fonts の配布元 github.com/google/fonts の TTF）を tools/.font-src/ に取得し、
          tools/build-fonts.py（fonttools / pyftsubset と同じ処理）でその文字だけの woff2 を作る
       3. public/assets/fonts/ に保存し（ファイル名に中身のハッシュを付けるので、長期キャッシュできる）、
          各HTMLの <!-- fonts:start --> 〜 <!-- fonts:end --> に @font-face（font-display: swap）と先読みを書き込む
   ・すべての文字を読み込む通常の指定に戻したいときは、各HTMLの
     <!-- fonts:start --> と <!-- fonts:end --> の間を、次の1行に置き換えます（Google Fonts から配信）。
     <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;1,400&family=Zen+Kaku+Gothic+New:wght@400;500&family=Shippori+Mincho:wght@500&display=swap" rel="stylesheet">
   ・フォントのライセンス：使用している3書体はすべて SIL Open Font License（自サイトからの配信・サブセット化が可能）
   ========================================================================== */
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..', 'public'); // 公開ファイルの置き場所
const FONT_DIR = 'assets/fonts';
const SRC_DIR = path.join(__dirname, '.font-src'); // 元のフォントの保存場所（Gitには含めない）
const PAGES = ['index.html', 'privacy.html', 'case-study.html', '404.html'].filter((f) => fs.existsSync(path.join(ROOT, f)));
const ABSOLUTE_PATH_PAGES = ['404.html']; // どのURLでも表示されるページは、/ から始まるパスで読み込む
// JSが画面に出す文言（フォームのエラー文など）も対象にする：{ 文言のあるJS: そのJSが文言を出すページ }
const SCRIPTS = { 'assets/js/main.js': ['index.html'] };

// 元のフォント（github.com/google/fonts の ofl フォルダ内のパス）
const GF = 'https://raw.githubusercontent.com/google/fonts/main/ofl/';
// 読み込む書体と太さ（ここにない組み合わせの文字は、ブラウザが近い太さで代用する）
// perPage: true … 日本語の書体は、ページごとにそのページの文字だけで作る（最初に開いたページの読み込みが最も軽くなる）
//                 英字の書体は小さいので、全ページ共通の1ファイルにしてキャッシュを共有する
const VARIANTS = [
  { family: 'Zen Kaku Gothic New', slug: 'zen-kaku-gothic-new', src: 'zenkakugothicnew/ZenKakuGothicNew-Regular.ttf', weight: 400, style: 'normal', base: true, perPage: true },
  { family: 'Zen Kaku Gothic New', slug: 'zen-kaku-gothic-new', src: 'zenkakugothicnew/ZenKakuGothicNew-Medium.ttf', weight: 500, style: 'normal', perPage: true },
  { family: 'Shippori Mincho', slug: 'shippori-mincho', src: 'shipporimincho/ShipporiMincho-Medium.ttf', weight: 500, style: 'normal', perPage: true },
  { family: 'Cormorant Garamond', slug: 'cormorant-garamond', src: 'cormorantgaramond/CormorantGaramond[wght].ttf', weight: 400, style: 'normal' },
  { family: 'Cormorant Garamond', slug: 'cormorant-garamond', src: 'cormorantgaramond/CormorantGaramond[wght].ttf', weight: 500, style: 'normal' },
  { family: 'Cormorant Garamond', slug: 'cormorant-garamond', src: 'cormorantgaramond/CormorantGaramond-Italic[wght].ttf', weight: 400, style: 'italic' },
];
// 先読み（<link rel="preload">）するフォント。例：[{ family: 'Shippori Mincho', weight: 500, style: 'normal' }]
// 2026年12月の計測（Lighthouse モバイル）では、見出し用フォント（約40KB）を先読みすると
// メイン写真の読み込みと競合して最初の表示（FCP）が 1.0秒 → 1.3秒に遅れたため、空にしている。
// font-display: swap により、フォントが届くまでは端末の文字で先に表示される。
const PRELOAD = [];

// 英数字・記号はどのフォントにも必ず入れておく（日付・電話番号・入力例など）
const ASCII = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('');
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2' };

const key = (family, weight, style) => family + '|' + weight + '|' + style;

// JSの文字列（'…' "…" `…`）の中の文字だけを取り出す（コメントの文字は画面に出ないので入れない）
function scriptStrings(code) {
  const noComments = code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\])\/\/.*$/gm, '$1');
  const out = [];
  noComments.replace(/'((?:\\.|[^'\\\n])*)'|"((?:\\.|[^"\\\n])*)"|`((?:\\.|[^`\\])*)`/g, (_, a, b, c) => { out.push(a || b || c || ''); return ''; });
  return out.join('');
}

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

  const sets = {}; // sets[ページ][書体|太さ|斜体] = 文字の集合
  PAGES.forEach((file) => {
    sets[file] = {};
    VARIANTS.forEach((v) => { sets[file][key(v.family, v.weight, v.style)] = new Set(ASCII); });
  });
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
        // 読み上げ専用の文字（.visually-hidden）は画面に出ないので入れない
        if (!el || el.closest('script, style, .visually-hidden')) continue;
        const cs = getComputedStyle(el);
        const family = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim();
        const k = family + '|' + cs.fontWeight + '|' + cs.fontStyle;
        out[k] = (out[k] || '') + node.textContent;
      }
      // CSS の ::before / ::after で表示する文字（例：料金の箇条書きの「—」）
      document.querySelectorAll('body *').forEach((el) => {
        ['::before', '::after'].forEach((pseudo) => {
          const cs = getComputedStyle(el, pseudo);
          const m = /^"(.*)"$/.exec(cs.content);
          if (!m || !m[1].trim()) return;
          const k = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim() + '|' + cs.fontWeight + '|' + cs.fontStyle;
          out[k] = (out[k] || '') + m[1];
        });
      });
      return out;
    });
    Object.keys(found).forEach((k) => {
      // 改行やタブは除くが、全角スペース（U+3000）は文字として残す（trim() だと消えてしまう）
      const chars = [...found[k]].filter((ch) => ch.trim() || ch === '\u3000');
      if (sets[file][k]) chars.forEach((ch) => sets[file][k].add(ch));
      else if (chars.length && VARIANTS.some((v) => k.startsWith(v.family + '|'))) unmatched[k] = (unmatched[k] || 0) + chars.length;
    });
  }

  // JSの文言は本文用フォント（ゴシック体の標準の太さ）で表示される
  const baseKey = VARIANTS.filter((v) => v.base).map((v) => key(v.family, v.weight, v.style))[0];
  Object.entries(SCRIPTS).forEach(([file, pages]) => {
    const text = scriptStrings(fs.readFileSync(path.join(ROOT, file), 'utf8'));
    pages.filter((pg) => sets[pg]).forEach((pg) => { for (const ch of text) if (ch.charCodeAt(0) > 127) sets[pg][baseKey].add(ch); });
  });

  // 元のフォントを取得（初回のみ）
  fs.mkdirSync(SRC_DIR, { recursive: true });
  for (const src of [...new Set(VARIANTS.map((v) => v.src))]) {
    const local = path.join(SRC_DIR, path.basename(src));
    if (fs.existsSync(local)) continue;
    console.log('元のフォントを取得しています：' + path.basename(src));
    const res = await context.request.get(GF + src.split('/').map(encodeURIComponent).join('/'));
    if (!res.ok()) throw new Error('元のフォントを取得できません：' + src + ' ' + res.status());
    fs.writeFileSync(local, await res.body());
  }
  await browser.close();

  // サブセット化（Python / fonttools）
  const outDir = path.join(ROOT, FONT_DIR);
  fs.mkdirSync(outDir, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fonts-'));
  // 作るファイルの一覧：日本語の書体はページごと、英字の書体は全ページ共通
  const jobs = [];
  VARIANTS.forEach((v) => {
    const k = key(v.family, v.weight, v.style);
    const groups = v.perPage ? PAGES.map((pg) => [pg]) : [PAGES];
    groups.forEach((pages) => {
      const chars = new Set();
      pages.forEach((pg) => sets[pg][k].forEach((ch) => chars.add(ch)));
      jobs.push({ v, pages, src: path.join(SRC_DIR, path.basename(v.src)), weight: v.weight, chars: [...chars].sort().join(''), out: path.join(tmp, jobs.length + '.woff2') });
    });
  });
  fs.writeFileSync(path.join(tmp, 'jobs.json'), JSON.stringify(jobs.map(({ src, weight, chars, out }) => ({ src, weight, chars, out }))));
  const results = JSON.parse(execFileSync('python3', [path.join(__dirname, 'build-fonts.py'), path.join(tmp, 'jobs.json')], { encoding: 'utf8', maxBuffer: 1 << 26 }));

  const faces = jobs.map((job, i) => {
    const v = job.v;
    const buf = fs.readFileSync(results[i].out);
    const hash = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 10); // 中身が同じなら同じ名前（ページ間で共有される）
    const name = `${v.slug}-${v.weight}${v.style === 'italic' ? 'i' : ''}.${hash}.woff2`;
    fs.writeFileSync(path.join(outDir, name), buf);
    if (results[i].missing) console.warn(`元のフォントにない文字（別のフォントで表示されます）：${v.family} ${v.weight} … ${results[i].missing}`);
    return { ...v, pages: job.pages, name, bytes: buf.length, chars: [...job.chars].length };
  });
  fs.rmSync(tmp, { recursive: true, force: true });

  // 使わなくなった古いフォントファイルを削除
  const keep = new Set(faces.map((f) => f.name));
  fs.readdirSync(outDir).filter((f) => f.endsWith('.woff2') && !keep.has(f)).forEach((f) => fs.unlinkSync(path.join(outDir, f)));

  PAGES.forEach((file) => {
    const prefix = ABSOLUTE_PATH_PAGES.includes(file) ? '/' : '';
    const mine = faces.filter((f) => f.pages.includes(file));
    const preload = mine
      .filter((f) => PRELOAD.some((p) => p.family === f.family && p.weight === f.weight && p.style === f.style))
      .map((f) => `<link rel="preload" href="${prefix}${FONT_DIR}/${f.name}" as="font" type="font/woff2" crossorigin>`);
    const css = mine.map((f) =>
      `  @font-face { font-family: "${f.family}"; font-style: ${f.style}; font-weight: ${f.weight}; font-display: swap; src: url("${prefix}${FONT_DIR}/${f.name}") format("woff2"); }`
    );
    const block = '<!-- fonts:start（tools/subset-fonts.js が自動で書き換える範囲） -->\n  '
      + preload.concat(['<style>', ...css, '</style>']).join('\n  ')
      + '\n  <!-- fonts:end -->';
    const p = path.join(ROOT, file);
    const html = fs.readFileSync(p, 'utf8');
    if (!html.includes('fonts:start')) { console.warn('目印が見つかりません：' + file); return; }
    fs.writeFileSync(p, html.replace(/<!-- fonts:start[\s\S]*?<!-- fonts:end -->/, block));
    const total = mine.reduce((sum, f) => sum + f.bytes, 0);
    console.log(`${file}：${mine.map((f) => `${f.family} ${f.weight}${f.style === 'italic' ? 'i' : ''} ${f.chars}文字 ${(f.bytes / 1024).toFixed(1)}KB`).join(' / ')}  → 合計 ${(total / 1024).toFixed(1)}KB`);
  });
  Object.keys(unmatched).forEach((k) => console.warn('読み込んでいない太さの文字があります（近い太さで表示）：' + k + ' ' + unmatched[k] + '文字'));
  console.log('更新したページ：' + PAGES.join(', '));
})();
