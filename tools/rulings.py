#!/usr/bin/env python3
"""Find the printed page behind each rule in the wudu and prayer guides.

Each line names a step, a school, a book, what to search for, and the words that state the
rule. The words are cut from the book by this script, never typed into the result, so a
line whose words are not in the book fails. Writes tools/rulings.json for the review
document. Uses the same key and cache as qaf.py:

    python3 tools/rulings.py
"""
import json
import re
import sys

import qaf

EXTRA = {
    "maraqi": "8a4688ae-953b-56d5-bd1b-3b61c4c1efe2",
    "thamar": "743896f4-f68c-51b5-a0c4-c143dbf4daf7",
    "kasani": "0bf32e1a-10db-5be0-b2b8-c0428850b6da",
}
qaf.BOOKS.update(EXTRA)

ZAD = "صفة الصلاة رفع يديه حذو منكبيه ثم يقبض كوع يسراه تحت سرته"
ZAD2 = "ثم يجلس مفترشا ويداه على فخذيه يقبض خنصر اليمنى وبنصرها ويحلق إبهامها مع الوسطى ويشير بسبابتها في تشهده"
RIS = "والإحرام في الصلاة أن تقول الله أكبر وترفع يديك حذو منكبيك أو دون ذلك ثم تقرأ"
RIS2 = "ترفع رأسك بالتكبير فتجلس فتثني رجلك اليسرى في جلوسك بين السجدتين وتنصب اليمنى وبطون أصابعها إلى الأرض"
RAISE = "اختلف العلماء في رفع اليدين في الصلاة المواضع التي ترفع فيها"
NUR = "وضع ركبتيه ثم يديه ثم وجهه بين كفيه"
NUR2 = "افترش رجله اليسرى وجلس عليها ونصب اليمنى وأشار بالمسبحة عند الشهادة يرفعها عند النفي ويضعها عند الإثبات"
HEAD = "اتفق العلماء على أن مسح الرأس من فروض الوضوء واختلفوا في القدر المجزئ منه"
ORDER = "اختلفوا في وجوب ترتيب أفعال الوضوء على نسق الآية"
INTENT = "اختلف علماء الأمصار هل النية شرط في صحة الوضوء أم لا"
RINSE = "اختلفوا في المضمضة والاستنشاق في الوضوء على ثلاثة أقوال"
SUJUD = "يضع يديه منشورة الأصابع على موضعهما في رفع اليدين في السجود"

# step, school, who, book, search, first words, last words
RULES = [
    ("wudu-1-intention", "hanafi", "", "ibn-rushd", INTENT, "أنها ليست بشرط", "أبي حنيفة"),
    ("wudu-1-intention", "maliki", "", "ibn-rushd", INTENT, "أنها شرط", "وداود"),
    ("wudu-1-intention", "shafii", "", "ibn-rushd", INTENT, "أنها شرط", "وداود"),
    ("wudu-1-intention", "hanbali", "", "ibn-rushd", INTENT, "أنها شرط", "وداود"),
    ("wudu-mouth", "hanafi", "", "ibn-rushd", RINSE, "إنهما سنتان في الوضوء", "وأبي حنيفة"),
    ("wudu-mouth", "maliki", "", "ibn-rushd", RINSE, "إنهما سنتان في الوضوء", "وأبي حنيفة"),
    ("wudu-mouth", "shafii", "", "ibn-rushd", RINSE, "إنهما سنتان في الوضوء", "وأبي حنيفة"),
    ("wudu-mouth", "hanbali", "", "mughni", "المضمضة والاستنشاق واجبان في الطهارتين جميعا الغسل والوضوء", "المضمضة والاستنشاق واجبان", "والوضوء"),
    ("wudu-nose", "hanafi", "", "ibn-rushd", RINSE, "إنهما سنتان في الوضوء", "وأبي حنيفة"),
    ("wudu-nose", "maliki", "", "ibn-rushd", RINSE, "إنهما سنتان في الوضوء", "وأبي حنيفة"),
    ("wudu-nose", "shafii", "", "ibn-rushd", RINSE, "إنهما سنتان في الوضوء", "وأبي حنيفة"),
    ("wudu-nose", "hanbali", "", "mughni", "المضمضة والاستنشاق واجبان في الطهارتين جميعا الغسل والوضوء", "المضمضة والاستنشاق واجبان", "والوضوء"),
    ("wudu-head", "hanafi", "", "ibn-rushd", HEAD, "وأما أبو حنيفة فحده", "بالربع"),
    ("wudu-head", "maliki", "", "ibn-rushd", HEAD, "فذهب مالك إلى", "مسحه كله"),
    ("wudu-head", "shafii", "", "ibn-rushd", HEAD, "وأما الشافعي فلم يحد", "حدا"),
    ("wudu-head", "hanbali", "", "mughni", "مسح الرأس واختلف في قدر الواجب فروي عن أحمد وجوب مسح جميعه", "وجوب مسح جميعه", "كل أحد"),
    ("wudu-head", "hanbali", "women", "mughni", "مسح الرأس الظاهر عن أحمد في حق الرجل وجوب الاستيعاب وأن المرأة يجزئها مسح مقدم رأسها", "وجوب الاستيعاب", "مقدم رأسها"),
    ("wudu-ears", "hanafi", "", "ibn-rushd", "اختلفوا في مسح الأذنين هل هو سنة أو فريضة وهل يجدد لهما الماء", "يمسحان مع الرأس", "واحد"),
    ("wudu-ears", "shafii", "", "ibn-rushd", "اختلفوا في مسح الأذنين هل هو سنة أو فريضة وهل يجدد لهما الماء", "وقال الشافعي", "لهما الماء"),
    ("wudu-finish", "hanafi", "", "ibn-rushd", ORDER, "هو سنة", "أبو حنيفة"),
    ("wudu-finish", "maliki", "", "ibn-rushd", ORDER, "هو سنة", "أبو حنيفة"),
    ("wudu-finish", "shafii", "", "ibn-rushd", ORDER, "هو فريضة", "وأحمد"),
    ("wudu-finish", "hanbali", "", "ibn-rushd", ORDER, "هو فريضة", "وأحمد"),
    ("prayer-opening", "hanafi", "", "sarakhsi", "المسنون عندنا أن يرفع يديه حتى يحاذي إبهاماه شحمتي أذنيه", "يحاذي إبهاماه", "أذنيه"),
    ("prayer-opening", "hanafi", "women", "hidayah", "المرأة ترفع يديها حذاء منكبيها في تكبيرة الافتتاح", "والمرأة ترفع يديها", "الصحيح"),
    ("prayer-opening", "maliki", "", "risalah", RIS, "وترفع يديك", "دون ذلك"),
    ("prayer-opening", "shafii", "", "wasit", "أرى أن يرفع بحيث يحاذي أطراف أصابعه أذنيه وإبهامه شحمة أذنيه وكفيه منكبيه", "أرى أن يرفع", "منكبيه"),
    ("prayer-opening", "hanbali", "", "zad", ZAD, "رافعا يديه مضمومة", "منكبيه"),
    ("prayer-standing", "hanafi", "", "nur-al-idah", "المرأة تضع يديها على صدرها في الصلاة", "ووضع الرجل يده اليمنى", "الرسغ"),
    ("prayer-standing", "hanafi", "women", "nur-al-idah", "المرأة تضع يديها على صدرها في الصلاة", "ووضع المرأة يديها", "تحليق"),
    ("prayer-standing", "maliki", "", "mudawwanah", "وضع اليمنى على اليسرى في الصلاة قال مالك لا أعرف ذلك في الفريضة وكان يكرهه", "لا أعرف ذلك في الفريضة", "فلا بأس بذلك"),
    ("prayer-standing", "shafii", "", "wasit", "إذا أرسل يديه وضع إحداهما على الأخرى تحت صدره ويأخذ الكوع من اليسرى بيمناه", "وضع إحداهما على الأخرى", "بيمناه"),
    ("prayer-standing", "hanbali", "", "zad", ZAD, "يقبض كوع يسراه", "سرته"),
    ("prayer-bowing", "hanafi", "", "ibn-rushd", RAISE, "أنه لا يرفع المصلي يديه", "الإحرام فقط"),
    ("prayer-bowing", "maliki", "", "risalah", RIS, "وقل إن شئت", "في اللبث"),
    ("prayer-bowing", "shafii", "", "ibn-rushd", RAISE, "وذهب الشافعي وأحمد", "الرفع من الركوع"),
    ("prayer-bowing", "hanbali", "", "zad", ZAD, "ثم يركع مكبرا", "العظيم"),
    ("prayer-bowing", "hanbali", "women", "khiraqi", "والرجل والمرأة في ذلك سواء إلا أن المرأة تجمع نفسها في الركوع والسجود", "إلا أن المرأة تجمع", "يمينها"),
    ("prayer-bowing", "maliki", "women", "risalah", "والمرأة في هيئة الصلاة مثله غير أنها تنضم ولا تفرج فخذيها ولا عضديها", "غير أنها تنضم", "أمرها كله"),
    ("prayer-bowing", "shafii", "women", "wasit", SUJUD, "أما المرأة فتترك", "السجود"),
    ("prayer-rising", "hanafi", "", "nur-al-idah", NUR, "والمقتدي يكتفي", "بالتحميد"),
    ("prayer-rising", "maliki", "", "risalah", RIS, "ولا يقول المأموم", "ولك الحمد"),
    ("prayer-rising", "shafii", "", "wasit", "ويستحب أن يقول سمع الله لمن حمده عند الرفع ثم يقول ربنا لك الحمد يستوي فيه الإمام والمأموم والمنفرد", "سمع الله لمن حمده عند الرفع", "والمنفرد"),
    ("prayer-rising", "hanbali", "", "zad", ZAD, "ثم يرفع رأسه ويديه", "ولك الحمد فقط"),
    ("prayer-prostrating", "hanafi", "", "nur-al-idah", NUR, "وضع ركبتيه", "كفيه"),
    ("prayer-prostrating", "hanafi", "women", "nur-al-idah", NUR, "والمرأة تخفض", "بفخذيها"),
    ("prayer-prostrating", "maliki", "", "thamar", "في الهوي إلى السجود يقدم يديه قبل ركبتيه عند مالك", "والمستحب تقديم اليدين", "عند القيام"),
    ("prayer-prostrating", "shafii", "", "majmu", "ثم يضع ركبتيه ثم يديه ثم جبهته في السجود", "والمستحب أن يضع ركبتيه", "وأنفه"),
    ("prayer-prostrating", "hanbali", "", "zad", ZAD, "ثم يخر مكبرا", "أنفه"),
    ("prayer-between", "shafii", "", "wasit", SUJUD, "ويجلس مفترشا بين السجدتين", "واهدني"),
    ("prayer-between", "hanbali", "", "khiraqi", "فإذا جلس واعتدل يكون جلوسه على رجله اليسرى وينصب رجله اليمنى ويقول رب اغفر لي ثلاثا", "يكون جلوسه على رجله", "ثلاثا"),
    ("prayer-again", "hanafi", "", "sarakhsi", "وينهض على صدور قدميه حتى يستتم قائما في الركعة الثانية عندنا", "وينهض على صدور", "عندنا"),
    ("prayer-again", "maliki", "", "risalah", RIS2, "ثم تقوم من الأرض", "من جلوس"),
    ("prayer-again", "shafii", "", "ibn-rushd", "اختلفوا فيمن نهض من السجدة الثانية هل يجلس في وتر من صلاته حتى يستوي قاعدا", "فأخذ بالحديث الأول الشافعي", "مالك"),
    ("prayer-again", "hanbali", "", "zad", ZAD, "ثم يرفع مكبرا ناهضا", "إن سهل"),
    ("prayer-final", "hanafi", "", "nur-al-idah", NUR2, "افترش رجله اليسرى", "نحو القبلة"),
    ("prayer-final", "hanafi", "finger", "nur-al-idah", NUR2, "وأشار بالمسبحة", "الإثبات"),
    ("prayer-final", "hanafi", "women", "nur-al-idah", NUR2, "والمرأة", "تتورك"),
    ("prayer-final", "maliki", "", "risalah", RIS2, "فإذا جلست بعد السجدتين", "رجلك اليسرى"),
    ("prayer-final", "shafii", "", "wasit", "القعود في التشهد الأول فمسنون على هيئة الافتراش وفي الأخير على هيئة التورك", "وفي الأخير على هيئة", "التورك"),
    ("prayer-final", "shafii", "finger", "wasit", "ثم يرفع مسبحته عند قوله لا إله إلا الله مع الهمزة من قوله إلا الله", "ثم يرفع مسبحته", "من قوله إلا الله"),
    ("prayer-final", "hanbali", "", "zad", ZAD2, "ثم يجلس مفترشا", "في تشهده"),
    ("prayer-final", "hanbali", "women", "zad", ZAD2, "والمرأة مثله", "يمينها"),
    ("prayer-greeting", "hanafi", "", "sarakhsi", "ثم في التسليمة الأولى يحول وجهه على يمينه وفي الثانية على يساره", "يحول وجهه", "على يساره"),
    ("prayer-greeting", "maliki", "", "risalah", "تسلم تسليمة واحدة عن يمينك تقصد بها قبالة وجهك وتتيامن برأسك قليلا هكذا يفعل الإمام والرجل وحده", "تسليمة واحدة عن يمينك", "برأسك قليلا"),
    ("prayer-greeting", "shafii", "", "wasit", "السلام من الصلاة يلتفت في الأولى حتى يرى خده الأيمن وفي الثانية الأيسر تسليمتان", "وإن سلم تسليمتين", "خد واحد"),
    ("prayer-greeting", "hanbali", "", "zad", ZAD2, "ثم يسلم عن يمينه", "كذلك"),
]


def cut(text, first, last):
    """The words from `first` to `last`, as the book prints them, or None."""
    text = re.sub(r"\s+", " ", re.sub("[‎‏]", "", re.sub("⦗[٠-٩]+⦘", "", text)))
    at = [i for i, c in enumerate(text) if not re.match("[ؐ-ًؚ-ٰٟـ]", c)]
    bare = qaf.bare("".join(text[i] for i in at))
    start = bare.find(qaf.bare(first))
    end = bare.find(qaf.bare(last), start + 1) if start >= 0 else -1
    if start < 0 or end < 0:
        return None
    stop = at[end + len(qaf.bare(last)) - 1] + 1
    while stop < len(text) and re.match("[ً-ٰٟ]", text[stop]):
        stop += 1
    return text[at[start]:stop]


def main():
    found, missing = [], []
    for step, school, who, book, query, first, last in RULES:
        for hit in qaf.search(query, books=[book]):
            words = cut(hit["text"], first, last)
            if words and len(words) < 420:
                place = qaf.printed_pages({"arabic": words}, hit)
                url = re.sub(r"(print_page=\d+%2C)\d+$", rf"\g<1>{place['pages'][0]}", hit.get("turathUrl") or hit["url"])
                found.append({"step": step, "school": school, "who": who, "book": hit["book"]["titleArabic"],
                              "author": hit["author"]["nameArabic"], **place, "url": url, "arabic": words})
                break
        else:
            missing.append(f"{step} {school} {who} in {book}: {first} ... {last}")
    out = qaf.ROOT / "tools" / "rulings.json"
    if missing:
        sys.exit("Not in the book as written:\n" + "\n".join(missing))
    out.write_text(json.dumps(found, ensure_ascii=False, indent=2) + "\n")
    print(f"{len(found)} rules found in print -> {out.relative_to(qaf.ROOT)}")


if __name__ == "__main__":
    try:
        main()
    except qaf.QafError as error:
        sys.exit(str(error))
