"""
Webフォントのサブセット化（tools/subset-fonts.js から呼び出される。単独では使わない）

元のフォント（Google Fonts の配布元から取得した TTF）から、指定された文字だけを含む woff2 を作る。
  ・可変フォント（Cormorant Garamond）は、使う太さに固定してから切り出す
  ・合字やカーニングなどの標準的な組版機能だけを残し、使わない機能は省く
  ・元のフォントにない文字があれば知らせる（その文字だけ別のフォントで表示されるため）

必要なもの：pip install fonttools brotli
"""
import io
import json
import sys

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

# 残す組版機能：pyftsubset の標準（合字・カーニング・記号の組み合わせ等）
# ※ 字詰め（palt）は入れない。CSSでは palt を指定しているが、デザインを確定したとき（Google Fonts 配信）の
#   フォントには palt が含まれておらず、字詰めなしの見た目で仕上げているため。入れると見出しの字間と行数が変わる
LAYOUT_FEATURES = sorted(set(subset.Options().layout_features) - {"palt"})


def build(job):
    # recalcTimestamp=False：保存のたびに更新日時が変わらないようにする
    # （同じ文字なら毎回同じファイルになり、ファイル名のハッシュも変わらない＝キャッシュが無駄にならない）
    font = TTFont(job["src"], recalcTimestamp=False)
    if "fvar" in font:
        font = instancer.instantiateVariableFont(font, {"wght": job["weight"]})
        font.recalcTimestamp = False
    codepoints = {ord(ch) for ch in job["chars"]}
    missing = sorted(cp for cp in codepoints if cp not in font.getBestCmap())

    options = subset.Options()
    options.flavor = "woff2"
    options.layout_features = LAYOUT_FEATURES
    options.hinting = False          # ヒンティング情報（画面の細かい調整）は、現在のブラウザではほぼ不要
    options.desubroutinize = True    # woff2 の圧縮が効きやすくなる
    options.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]  # 著作権・ライセンス表記は残す
    options.notdef_outline = True
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=codepoints)
    subsetter.subset(font)

    out = io.BytesIO()
    font.flavor = "woff2"
    font.save(out)
    with open(job["out"], "wb") as f:
        f.write(out.getvalue())
    return {"out": job["out"], "bytes": len(out.getvalue()), "missing": "".join(chr(cp) for cp in missing if cp > 32)}


if __name__ == "__main__":
    jobs = json.load(open(sys.argv[1], encoding="utf-8"))
    json.dump([build(job) for job in jobs], sys.stdout, ensure_ascii=False)
