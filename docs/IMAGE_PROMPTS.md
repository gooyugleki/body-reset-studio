# BODY RESET STUDIO — LP用 画像生成プロンプト集

画像生成AI（ChatGPT の画像生成、Midjourney、Adobe Firefly など）にそのまま貼り付けて使えるプロンプトです。
英語のほうが意図どおりに生成されやすいため、プロンプトは英語、説明は日本語で書いています。

生成した画像は、下表の **ファイル名** で `assets/images/` に保存してください。
保存できたら、HTML側の画像パスを差し替えます（「差し替え方法」参照）。

---

## 共通スタイル（全プロンプトの末尾に付ける）

LP全体の雰囲気をそろえるための指定です。各プロンプトの最後にこの一文を付けてください。

```
Soft natural daylight, warm off-white and beige interior with subtle terracotta and deep green accents, clean minimal Japanese studio aesthetic, calm and elegant mood, shallow depth of field, editorial lifestyle photography, no text, no logos, no watermark.
```

人物を入れる画像には、さらにこれを付けると、手足の崩れや不自然な表情を減らせます。

```
Natural relaxed expression, anatomically correct hands and posture, modest fitted activewear in muted beige or sage tones.
```

---

## 画像一覧

| # | 使う場所 | ファイル名 | 比率（推奨サイズ） |
|---|---|---|---|
| 1 | ファーストビュー | `hero.jpg` | 5:6（1000×1200） |
| 2 | 選ばれる理由 01 | `reason-bodycare.jpg` | 4:3（900×680） |
| 3 | 選ばれる理由 02 | `reason-posture.jpg` | 4:3（900×680） |
| 4 | 選ばれる理由 03 | `reason-studio.jpg` | 4:3（900×680） |
| 5 | プログラム：整体＋ピラティス | `program-reset.jpg` | 3:2（700×470） |
| 6 | プログラム：パーソナルピラティス | `program-machine.jpg` | 3:2（700×470） |
| 7 | プログラム：骨盤・産後ケア | `program-pelvic.jpg` | 3:2（700×470） |
| 8 | 予約セクションの背景 | `reserve-bg.jpg` | 16:10（1600×1000） |
| 9 | SNS共有用（OGP） | `ogp.jpg` | 1.91:1（1200×630） |

> **生成AIを使わないほうがよい画像**
> - **トレーナー紹介の写真**：実在の人物として紹介するため、必ず本人の写真を使ってください。AIで作った顔を本人として載せると、利用者を誤解させます。信頼性の評価（E-E-A-T）にも逆効果です。
> - **お客様の声のアイコン**：AIで作った顔写真を「お客様」として載せると、作り物の口コミに見えてしまいます。イニシャルのアイコンか、ご本人の許可を得た写真にしてください。

---

## 1. ファーストビュー `hero.jpg`（5:6）

LPの第一印象を決める画像です。縦長で使い、上部はアーチ型に切り抜かれます。
```
A Japanese woman in her mid-30s practicing Pilates on a wooden reformer machine in a bright, airy private studio, elongated spine and graceful posture, sheer linen curtains diffusing morning sunlight, large window, a small green plant in the corner, vertical composition with the subject in the lower two-thirds and soft empty space above.
```

## 2. 選ばれる理由 01 `reason-bodycare.jpg`（4:3）

整体の施術シーンです。「やさしく整える」印象を出します。
```
A female therapist gently adjusting the shoulder and upper back of a woman lying on a treatment table, hands-on body care session, calm and reassuring atmosphere, beige linen towel, close-medium shot focusing on hands and shoulders, faces partly out of frame.
```

## 3. 選ばれる理由 02 `reason-posture.jpg`（4:3）

カウンセリングと姿勢分析のシーンです。専門性と丁寧さを伝えます。
```
A female trainer and a woman client sitting together at a small round table in a bright studio, reviewing a posture analysis on a tablet, the trainer pointing at a side-view posture photo, friendly consultation, notebook and a cup of herbal tea on the table.
```

## 4. 選ばれる理由 03 `reason-studio.jpg`（4:3）

人物なしの、完全個室の内観です。清潔感と落ち着きを伝えます。
```
Interior of a small private Pilates studio room with no people, one wooden reformer machine, light oak flooring, off-white plaster walls, a folded beige towel and a water bottle on a bench, sheer curtains and soft afternoon light, minimal and serene.
```

## 5. プログラム：整体＋ピラティス `program-reset.jpg`（3:2）
```
A woman doing a gentle Pilates spine stretch on a mat while a female instructor lightly guides her back with one hand, bright studio, side view, harmonious and supportive mood.
```

## 6. プログラム：パーソナルピラティス `program-machine.jpg`（3:2）
```
A woman performing a footwork exercise on a Pilates reformer machine, focused and controlled movement, legs extended, side view, clean bright studio, minimal background.
```

## 7. プログラム：骨盤・産後ケア `program-pelvic.jpg`（3:2）
```
A woman lying on her back on a treatment table while a female therapist gently places hands on her hips for pelvic alignment care, soft blanket, calm and caring atmosphere, top-down angled view, faces out of frame.
```

## 8. 予約セクションの背景 `reserve-bg.jpg`（16:10）

上に濃い色を重ねて文字を載せるので、細かすぎない写真がよいです。
```
Wide shot of a calm, empty Pilates studio at golden hour, warm sunlight streaming through tall windows casting long soft shadows on a wooden floor, a single reformer machine in a private room, plenty of negative space, slightly moody and tranquil.
```

## 9. SNS共有用 `ogp.jpg`（1.91:1）

SNSで共有されたときに表示される画像です。ロゴや文字は、生成後にCanvaなどで入れるのがおすすめです（画像生成AIは文字の描写が苦手なため）。
```
Horizontal banner composition: a woman in elegant posture on a Pilates reformer on the right side, bright off-white studio, large clean empty space on the left for adding text later.
```

---

## 差し替え方法

画像を `assets/images/` に保存したら、`index.html` 内の次のURLをファイルパスに置き換えます（この作業はこちらでも対応できます）。

| 現在のURL | 置き換え後 |
|---|---|
| `https://picsum.photos/seed/pilates-hero/1000/1200` | `assets/images/hero.jpg` |
| `https://picsum.photos/seed/bodycare-01/900/680` | `assets/images/reason-bodycare.jpg` |
| `https://picsum.photos/seed/posture-check/900/680` | `assets/images/reason-posture.jpg` |
| `https://picsum.photos/seed/private-studio/900/680` | `assets/images/reason-studio.jpg` |
| `https://picsum.photos/seed/program-reset/700/470` | `assets/images/program-reset.jpg` |
| `https://picsum.photos/seed/program-machine/700/470` | `assets/images/program-machine.jpg` |
| `https://picsum.photos/seed/program-pelvis/700/470` | `assets/images/program-pelvic.jpg` |
| `https://picsum.photos/seed/studio-calm/1600/1000` | `assets/images/reserve-bg.jpg` |
| `https://picsum.photos/seed/bodyreset-ogp/1200/630` | `https://example.com/assets/images/ogp.jpg`（OGPは絶対URL） |

構造化データ（`<head>` 内の JSON-LD）の `image` と `primaryImageOfPage` も、同じ画像の絶対URLに更新します。

### 公開前のひと手間
- **WebP形式に変換し、1枚200KB以下を目安にする**：表示が速くなり、SEOにも有利です。[Squoosh](https://squoosh.app/) などの無料ツールで変換できます。
- **ファイル名は内容がわかる英語にする**（上表のとおり）：画像検索での評価につながります。
- **生成AIの利用規約を確認する**：商用利用ができるか、サービスごとの規約を確認してください。
