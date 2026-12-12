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
    "fawakih": "b3f56453-53f3-5614-af72-5d626a975f0d",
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

EARTH = "صفة التيمم ضربة للوجه وضربة لليدين إلى المرفقين الصعيد"
ZAD_EARTH = "صفة التيمم أن ينوي ثم يسمي ويضرب التراب بيديه مفرجتي الأصابع يمسح وجهه بباطنها وكفيه براحتيه"
FAWAKIH = "التيمم مسح اليدين إلى الكوعين فرض وإلى المرفقين سنة والضربة الثانية سنة"
SPLINT = "المسح على الجبيرة والعصابة إذا كان لا يستطيع غسل العضو"
SPLINT2 = "إلقاء الجبيرة يمسح على الجبيرة ويغسل ما سواه ويتيمم هل يجب استيعابه بالمسح"
NUR_ILL = "صلاة المريض إذا تعذر عليه القيام صلى قاعدا بركوع وسجود وإن تعذر أومأ"
RIS_ILL = "والمريض إن لم يقدر على القيام صلى جالسا إن قدر على التربع وإلا فبقدر طاقته"
WASIT_ILL = "لو عجز عن القيام قعد ولا يتعين في القعود هيئة ولو عجز عن القعود صلى على جنبه الأيمن"
MAJMU_ILL = "عجز عن الإيماء بالرأس أومأ بطرفه فإن عجز أجرى أفعال الصلاة على قلبه"
ZAD_ILL = "صلاة المريض تلزم المريض الصلاة قائما فإن لم يستطع فقاعدا فإن عجز فعلى جنبه"
RIS_TRIP = "ومن سافر مسافة أربعة برد وهي ثمانية وأربعون ميلا فعليه أن يقصر الصلاة"
ZAD_TRIP = "من سافر سفرا مباحا أربعة برد سن له قصر رباعية ركعتين إذا فارق عامر قريته"
NUR_TRIP = "باب صلاة المسافر أقل سفر تتغير به الأحكام مسيرة ثلاثة أيام القصر نية الإقامة نصف شهر"
NUR_STAY = "يقصر حتى يدخل مصره أو ينوي إقامة نصف شهر ببلد أو قرية اقتداء المسافر بالمقيم"
STATUS = "اختلفوا في حكم القصر للمسافر فرض أو سنة أو رخصة"

# Ask: answers written in advance. Each step is the answer's id.
NUR_BREAK = "نواقض الوضوء ينقض الوضوء اثنا عشر شيئا خروج نجس منه ودم سال"
NUR_KEEP = "فصل فيما لا ينقض الوضوء عشرة أشياء لا تنقض الوضوء ظهور دم لم يسل عن محله"
HID_BREAK = "المعاني الناقضة للوضوء كل ما يخرج من السبيلين والدم والقيح إذا خرجا من البدن فتجاوزا"
RIS_BREAK = "باب ما يجب منه الوضوء والغسل الوضوء يجب لما يخرج من أحد المخرجين من بول أو غائط أو ريح"
RUSHD_BREAK = "لا ينقض الوضوء خروج الدم من غير المخرجين الحجامة والفصد والقيء مالك"
WASIT_FIRST = "السبب الأول خروج الخارج من السبيلين معتادا كان أو نادرا"
WASIT_SLEEP = "الأحداث أربعة خروج الخارج من السبيلين زوال العقل لمس المرأة مس الفرج ببطن الكف"
WASIT_TOUCH = "السبب الثالث اللمس التقاء بشرتي الرجل والمرأة ينقض الطهر"
WASIT_KIN = "ولو مس محرما له بنسب أو رضاع أو مصاهرة لم ينتقض في الأظهر"
MAJMU_BLOOD = "مذهبنا أنه لا ينتقض الوضوء بخروج شيء من غير السبيلين كدم الفصد والحجامة والقيء والرعاف قل ذلك أو كثر"
MAJMU_TOUCH = "ينتقض الوضوء بلمس الرجل المرأة الأجنبية بلا حائل بشهوة أو غيرها"
ZAD_BREAK = "نواقض الوضوء ثمانية الخارج من السبيلين وخارج من بقية البدن إن كان بولا أو غائطا أو كثيرا نجسا غيرهما"
KHIRAQI_BREAK = "ونقض الطهارة ما خرج من قبل أو دبر وخروج البول والغائط من غير مخرجهما والدم الفاحش والدود الفاحش يخرج من الجروح"
HID_PERIOD = "الحيض يسقط عن الحائض الصلاة ويحرم عليها الصوم وتقضي الصوم ولا تقضي الصلاة"
NUR_PERIOD = "يحرم بالحيض والنفاس ثمانية أشياء الصلاة والصوم وقراءة آية من القرآن"
FAW_PERIOD = "الحائض لا تصلي ولا تصوم فإذا طهرت قضت الصوم دون الصلاة"
THAMAR_PERIOD = "الحائض تقضي الصوم ولا تقضي الصلاة"
MAJMU_PERIOD = "يحرم بالحيض الصلاة والصوم ويجب قضاء الصوم دون الصلاة"
MUGHNI_PERIOD = "الحائض تقضي الصوم ولا تقضي الصلاة"
RAWD_PERIOD = "لا حيض قبل تسع سنين ولا بعد خمسين ويمنع الغسل له والوضوء ووجوب الصلاة وفعلها وفعل الصوم"
NUR_MISSED = "باب قضاء الفوائت الترتيب بين الفائتة والوقتية وبين الفوائت مستحق"
RIS_MISSED = "ومن ذكر صلاة صلاها متى ما ذكرها على نحو ما فاتته ثم أعاد ما كان في وقته مما صلى بعدها"
WASIT_MISSED = "من فاتته صلاة لزمه قضاؤها ويستحب أن يقضيها على الترتيب"
ZAD_MISSED = "ويجب فورا قضاء الفوائت مرتبا ويسقط الترتيب بنسيانه"
MUGHNI_MISSED = "الترتيب واجب في قضاء الفوائت نص عليه أحمد في مواضع"
CONVERT = "الكافر الأصلي إذا أسلم لا قضاء عليه للصلوات الفائتة في حال كفره"
KASANI_CONVERT = "الكافر إذا أسلم لا يلزمه قضاء الصلوات الفائتة في حال الكفر"
MUDAWWANAH_CONVERT = "وكل ما كان لله مما تركته قبل ارتدادها من صلاة تركتها أو صيام أفطرته"
RAWD_CONVERT = "كتاب الصلاة تجب الصلوات الخمس على كل مسلم مكلف فلا تجب على كافر ولا يقضيها إذا أسلم"
NUR_FAST_ILL = "فصل فيما يجوز فيه الفطر لمن خاف زيادة المرض أو بطء البرء وللمسافر"
RIS_FAST = "ومن أكل في رمضان ناسيا فلا شيء عليه غير القضاء"
FAW_FAST_ILL = "وللمريض إذا خاف زيادة المرض أن يفطر"
MAJMU_FAST_ILL = "المريض إذا لحقه بالصوم مشقة ظاهرة جاز له الفطر ولا يشترط أن ينتهي إلى حالة لا يمكنه فيها الصوم"
ZAD_FAST_ILL = "ويسن الفطر لمريض يضره ولمسافر يقصر وإن نوى حاضر صوم يوم ثم سافر في أثنائه"
HID_FORGOT = "ومن أكل أو شرب أو جامع ناسيا لم يفطر"
MAJMU_FORGOT = "مذهبنا أن الناسي للصوم إذا أكل أو شرب أو جامع لا يفطر"
MUGHNI_FORGOT = "ومن فعل شيئا من المفطرات ناسيا أو مكرها لم يفسد صومه"

# step, school, who, book, search, first words, last words
# Wiping over socks (khuffs).
SOCK_NUR = "باب المسح على الخفين صح المسح على الخفين في الحدث الأصغر للرجال والنساء ولو كانت مدة المسح يوما وليلة للمقيم وثلاثة أيام بلياليها للمسافر"
SOCK_ZAD = "باب مسح الخفين يجوز يوما وليلة ولمسافر ثلاثة بلياليها من حدث بعد لبس على طاهر مباح ساتر للمفروض يثبت بنفسه"
SOCK_RIS = "باب في المسح على الخفين وله أن يمسح على الخفين في الحضر والسفر ما لم ينزعهما"
SOCK_MUD = "المسح على الجوربين قال مالك لا يمسح على الجوربين إلا أن يكون أسفلهما وظاهرهما جلد مخروز"
SOCK_WASIT = "النظر الأول في شروط الخف أن يكون ساترا لمحل الفرض قويا يمكن متابعة المشي عليه"
SOCK_WASIT_HOW = "النظر الثاني في كيفية المسح أقل ما ينطلق عليه الاسم من أعلى الخف والأكمل مسح أعلاه وأسفله"
SOCK_WASIT_TIME = "المسح على الخفين مدته للمقيم يوم وليلة وللمسافر ثلاثة أيام ولياليهن من وقت الحدث بعد اللبس"
SOCK_RUSHD_TIME = "اختلفوا في توقيت المسح على الخفين فرأى مالك أن ذلك غير مؤقت وأن لابس الخفين يمسح عليهما ما لم ينزعهما"
SOCK_RUSHD_OFF = "اختلفوا فيمن نزع خفيه بعد المسح عليهما فقال قوم يغسل رجليه وقال قوم يستأنف الوضوء"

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
    ("nw-bandage", "hanafi", "", "nur-al-idah", SPLINT, "وجب المسح على أكثر", "فلا يتوقت بمدة"),
    ("nw-bandage", "maliki", "", "mudawwanah", "المسح على الجبيرة والجرح إن خيف غسل جرح مسح ثم جبيرته ثم عصابته", "وسألت ابن القاسم عن المسح على الجبائر", "يمسح عليها"),
    ("nw-bandage", "maliki", "", "fawakih", "المسح على الجبيرة إذا خاف من غسل الجرح", "الموضع المجروح", "فإنه يمسح عليه"),
    ("nw-bandage", "shafii", "", "majmu", "المسح على الجبيرة وهل يجب مع المسح التيمم استيعاب الجبيرة بالمسح", "وهل يجب استيعاب الجبيرة", "يجب الاستيعاب"),
    ("nw-bandage", "shafii", "tayammum as well", "wasit", SPLINT2, "ثم يتيمم مع الغسل", "أظهر الوجهين"),
    ("nw-bandage", "shafii", "each prayer", "wasit", SPLINT, "تجب إعادة التيمم عند كل صلاة", "مسح الجبيرة"),
    ("nw-bandage", "shafii", "put on without wudu", "majmu", "يجب وضع الجبيرة على طهر فإن وضعها على غير طهر وجب النزع وإعادة الصلاة", "ولا يضعها إلا على وضوء", "بل يصح مسحه"),
    ("nw-bandage", "hanbali", "", "zad", SPLINT, "وجبيرة لم تتجاوز قدر الحاجة", "بعد كمال الطهارة"),
    ("nw-bandage", "hanbali", "all of it", "zad", SPLINT, "وعلى جميع", "الجبيرة"),
    ("nw-strike", "hanafi", "", "nur-al-idah", EARTH, "أن يكون التيمم بطاهر من جنس الأرض", "والرمل"),
    ("nw-strike", "maliki", "", "risalah", EARTH, "والتيمم بالصعيد الطاهر", "نفضا خفيفا"),
    ("nw-strike", "shafii", "", "majmu", "لا يصح التيمم إلا بتراب طاهر له غبار يعلق بالوجه واليدين", "الا بتراب له غبار", "يعلق بالعضو"),
    ("nw-strike", "shafii", "fingers", "majmu", "هل يفرق أصابعه في الضربة الأولى في التيمم", "فقد صح التفريق في الأولى", "جمهور الأصحاب"),
    ("nw-strike", "hanbali", "", "zad", ZAD_EARTH, "ويجب التيمم بتراب طهور", "له غبار"),
    ("nw-strike", "hanbali", "fingers", "zad", ZAD_EARTH, "ويضرب التراب بيديه", "الأصابع"),
    ("nw-hands", "hanafi", "", "hidayah", "التيمم ضربتان يمسح بإحداهما وجهه وبالأخرى يديه إلى المرفقين", "والتيمم ضربتان", "إلى المرفقين"),
    ("nw-hands", "hanafi", "ring", "hidayah", "التيمم ضربتان يمسح بإحداهما وجهه وبالأخرى يديه إلى المرفقين", "يخلل الأصابع", "ليتم المسح"),
    ("nw-hands", "maliki", "", "fawakih", FAWAKIH, "والضربة الأولى", "ونزع الخاتم"),
    ("nw-hands", "maliki", "sunnah", "fawakih", FAWAKIH, "وسننه أربع", "ومسح اليدين للمرفقين"),
    ("nw-hands", "shafii", "", "wasit", "التيمم ضربتان ضربة للوجه وضربة لليدين إلى المرفقين يمسح", "مسح اليدين إلى المرفقين", "وهو قول قديم"),
    ("nw-hands", "shafii", "two strikes", "ibn-rushd", "واختلفوا في عدد الضربات على الصعيد للتيمم وحد الأيدي", "ضربة للوجه وضربة لليدين", "وأبا حنيفة"),
    ("nw-hands", "hanbali", "", "zad", ZAD_EARTH, "يمسح وجهه بباطنهما", "ويخلل أصابعه"),
    ("nw-hands", "hanbali", "one strike", "khiraqi", "التيمم ضربة واحدة للوجه والكفين", "والتيمم ضربة واحدة", "وجهه وكفيه"),
    ("nw-after", "hanafi", "", "hidayah", "ويصلي بتيممه ما شاء من الفرائض والنوافل", "بتيممه ما شاء", "والنوافل"),
    ("nw-after", "maliki", "", "fawakih", "لا يصلي صلاتين بتيمم واحد فرضين", "والمعتمد من المذهب أن كل فرض", "من تيمم"),
    ("nw-after", "shafii", "", "majmu", "لا يجمع بين فرضين بتيمم واحد", "أنه لا يجوز الجمع بين فريضتين", "قضاء أو أداء"),
    ("nw-after", "hanbali", "", "zad", ZAD_EARTH, "ويبطل التيمم بخروج الوقت", "وبوجود"),
    ("ill-sit", "hanafi", "", "nur-al-idah", NUR_ILL, "إذا تعذر على المريض كل القيام", "ويقعد كيف شاء في الأصح"),
    ("ill-sit", "maliki", "", "risalah", RIS_ILL, "وصلاة المريض إن لم يقدر على القيام", "فبقدر طاقته"),
    ("ill-sit", "maliki", "getting worse", "thamar", "من لا يقدر على القيام أو يخاف به مرضا أو زيادته يصلي جالسا", "من لا يقدر على القيام جملة", "كونه مريضا"),
    ("ill-sit", "shafii", "", "wasit", WASIT_ILL, "ولو عجز عن القيام قعد", "هيئة للصحة"),
    ("ill-sit", "shafii", "getting worse", "majmu", "العجز عن القيام لا يشترط أن لا يتأتى القيام بل خوف زيادة المرض أو المشقة الشديدة", "فإذا خاف مشقة شديدة", "صلى قاعدا"),
    ("ill-sit", "hanbali", "", "zad", ZAD_ILL, "وإن قدر على قيام", "بسجود قاعدا"),
    ("ill-sit", "hanbali", "getting worse", "khiraqi", "والمريض إذا كان القيام يزيد في مرضه صلى قاعدا", "والمريض إذا كان القيام", "صلى جالسا"),
    ("ill-prostrate", "hanafi", "", "nur-al-idah", NUR_ILL, "وإن تعذر الركوع والسجود صلى قاعدا بالإيماء", "شيء يسجد عليه"),
    ("ill-prostrate", "maliki", "", "risalah", RIS_ILL, "وإن لم يقدر على السجود", "أخفض من ركوعه"),
    ("ill-prostrate", "shafii", "", "majmu", MAJMU_ILL, "أومأ إليهما منحنيا برأسه", "أخفض من الركوع"),
    ("ill-prostrate", "hanbali", "", "zad", ZAD_ILL, "ويومئ راكعا وساجدا", "عن الركوع"),
    ("ill-lie", "hanafi", "", "nur-al-idah", NUR_ILL, "وإن تعسر القعود أومأ مستلقيا", "إلى القبلة لا السماء"),
    ("ill-lie", "hanafi", "knees", "nur-al-idah", NUR_ILL, "وينبغي نصب ركبتيه", "إلى القبلة"),
    ("ill-lie", "maliki", "", "risalah", RIS_ILL, "وإن لم يقدر صلى على جنبه الأيمن", "فعل ذلك"),
    ("ill-lie", "shafii", "", "wasit", WASIT_ILL, "أما إذا عجز عن القعود", "في اللحد"),
    ("ill-lie", "hanbali", "", "zad", ZAD_ILL, "فإن عجز فعلى جنبه", "إلى القبلة صح"),
    ("ill-least", "hanafi", "", "hidayah", "إذا عجز المريض عن القيام صلى قاعدا يركع ويسجد فإن لم يستطع القعود استلقى على ظهره", "فإن لم يستطع الإيماء برأسه", "ولا بحاجبيه"),
    ("ill-least", "maliki", "", "risalah", RIS_ILL, "ولا يؤخر الصلاة إذا كان في عقله", "بقدر ما يطيق"),
    ("ill-least", "shafii", "", "majmu", MAJMU_ILL, "فإن عجز عن الاشارة بالرأس", "أفعال الصلاة على قلبه"),
    ("ill-least", "hanbali", "", "zad", ZAD_ILL, "فإن عجز أومأ", "بعينه"),
    ("trip-leave", "hanafi", "", "nur-al-idah", NUR_TRIP, "أقل سفر تتغير به الأحكام", "مع الاستراحات"),
    ("trip-leave", "maliki", "", "risalah", RIS_TRIP, "ومن سافر مسافة أربعة برد", "وتصير خلفه"),
    ("trip-leave", "shafii", "", "wasit", "القصر جائز في سفر طويل ستة عشر فرسخا ثمانية وأربعون ميلا", "وحده مسيرة يومين", "ثمانية وأربعون ميلا"),
    ("trip-leave", "hanbali", "", "zad", ZAD_TRIP, "من سافر سفرا مباحا", "خيام قومه"),
    ("trip-four-two", "hanafi", "", "hidayah", "السفر الذي يتغير به الأحكام أن يقصد مسيرة ثلاثة أيام ولياليها فرض المسافر في الرباعية ركعتان", "وفرض المسافر في الرباعية", "لا يزيد عليهما"),
    ("trip-four-two", "maliki", "", "ibn-rushd", STATUS, "وبالثالث (أعني أنه سنة)", "أشهر الروايات عنه"),
    ("trip-four-two", "maliki", "Maghrib", "risalah", RIS_TRIP, "فيصليها ركعتين إلا المغرب", "فلا يقصرها"),
    ("trip-four-two", "shafii", "", "ibn-rushd", STATUS, "وبالرابع (أعني أنه رخصة)", "أشهر الروايات عنه"),
    ("trip-four-two", "hanbali", "", "zad", ZAD_TRIP, "سن له قصر", "رباعية ركعتين"),
    ("trip-behind", "hanafi", "", "nur-al-idah", "وإن اقتدى مسافر بمقيم في الوقت صح وأتمها أربعا", "وإن اقتدى مسافر بمقيم", "فإني مسافر"),
    ("trip-behind", "maliki", "", "thamar", "إذا اقتدى المسافر بمقيم لزمه الإتمام", "أن لا يقتدي بمقيم", "أدرك معه ركعة"),
    ("trip-behind", "shafii", "", "majmu", "إذا اقتدى المسافر بمقيم في جزء من صلاته لزمه الإتمام", "أن المسافر إذا اقتدى بمقيم", "أم دونها"),
    ("trip-behind", "hanbali", "", "zad", ZAD_TRIP, "أو ائتم بمقيم", "لزمه أن يتم"),
    ("trip-stay", "hanafi", "", "nur-al-idah", NUR_STAY, "ولا يزال يقصر حتى يدخل مصره", "وبقي سنين"),
    ("trip-stay", "maliki", "", "risalah", RIS_TRIP, "وإن نوى المسافر إقامة أربعة أيام", "أتم الصلاة"),
    ("trip-stay", "shafii", "", "wasit", "إذا نوى المسافر إقامة أربعة أيام سوى يوم الدخول والخروج انقطع سفره", "الإقامة في صورتها", "ويوم الخروج"),
    ("trip-stay", "hanbali", "", "zad", ZAD_TRIP, "أو نوى إقامة أكثر", "من أربعة أيام"),
    ("trip-stay", "hanbali", "", "khiraqi", "إذا نوى المسافر الإقامة في بلد أكثر من إحدى وعشرين صلاة أتم", "وإذا نوى المسافر الإقامة", "صلاة أتم"),
    ("trip-combine", "hanafi", "", "sarakhsi", "ولا يجمع بين صلاتين في وقت واحد في حضر ولا سفر", "ولا يجمع بين صلاتين", "في وقت العشاء"),
    ("trip-combine", "maliki", "", "risalah", "وإذا جد السير بالمسافر فله أن يجمع بين الصلاتين", "وإذا جد السير بالمسافر", "المغرب والعشاء"),
    ("trip-combine", "shafii", "", "wasit", "الجمع بين الظهر والعصر والمغرب والعشاء في السفر جائز في وقتيهما", "والجمع بين الظهر والعصر", "السفر والمطر"),
    ("trip-combine", "hanbali", "", "zad", "فصل يباح الجمع بين الظهرين وبين العشاءين في وقت إحداهما في سفر قصر ولمريض", "الجمع بين الظهرين", "بتركه مشقة"),
    ("ask-breaks-wudu", "hanafi", "", "nur-al-idah", NUR_BREAK, "ما خرج من السبيلين", "المقعدة من الأرض"),
    ("ask-breaks-wudu", "hanafi", "second", "hidayah", HID_BREAK, "كل ما يخرج من السبيلين", "ملء الفم"),
    ("ask-breaks-wudu", "hanafi", "touch", "majmu", MAJMU_TOUCH, "المذهب الثاني لا ينتقض الوضوء باللمس", "وبه قال أبو حنيفة"),
    ("ask-breaks-wudu", "maliki", "", "risalah", RIS_BREAK, "الوضوء يجب لما يخرج", "أو ريح"),
    ("ask-breaks-wudu", "maliki", "sleep and touch", "risalah", RIS_BREAK, "ويجب الوضوء من زوال العقل", "ومن مس الذكر"),
    ("ask-breaks-wudu", "maliki", "second", "ibn-rushd", RUSHD_BREAK, "كل ما خرج من السبيلين مما هو معتاد", "مالك وجل أصحابه"),
    ("ask-breaks-wudu", "shafii", "", "wasit", WASIT_FIRST, "خروج الخارج من أحد السبيلين", "لا ينقض الوضوء"),
    ("ask-breaks-wudu", "shafii", "sleep", "wasit", WASIT_SLEEP, "وإن حصل بالنوم انتقض", "مقعدته من الأرض"),
    ("ask-breaks-wudu", "shafii", "touch", "wasit", WASIT_TOUCH, "وحمله الشافعي", "باليد"),
    ("ask-breaks-wudu", "shafii", "close family", "wasit", WASIT_KIN, "الثالث في المحرم", "أنه لا ينتقض"),
    ("ask-breaks-wudu", "shafii", "private part", "wasit", "السبب الرابع مس فرج الآدمي ببطن الكف", "السبب الرابع مس الذكر", "فليتوضأ"),
    ("ask-breaks-wudu", "shafii", "second", "majmu", MAJMU_BLOOD, "ومذهبنا أنه لا ينتقض الوضوء", "أو كثر"),
    ("ask-breaks-wudu", "hanbali", "", "zad", ZAD_BREAK, "ينقض ما خرج من سبيل", "من قاعد وقائم"),
    ("ask-breaks-wudu", "hanbali", "touch", "zad", ZAD_BREAK, "ومسه امرأة بشهوة", "من الجزور"),
    ("ask-breaks-wudu", "hanbali", "second", "khiraqi", KHIRAQI_BREAK, "والذي ينقض الطهارة", "للمرأة لشهوة"),
    ("ask-bleeding", "hanafi", "", "nur-al-idah", NUR_BREAK, "ونجاسة سائلة من غيرهما", "كدم وقيح"),
    ("ask-bleeding", "hanafi", "a spot", "nur-al-idah", NUR_KEEP, "ظهور دم لم يسل", "عن محله"),
    ("ask-bleeding", "hanafi", "second", "hidayah", HID_BREAK, "والدم والقيح إذا خرجا", "حكم التطهير"),
    ("ask-bleeding", "maliki", "", "ibn-rushd", RUSHD_BREAK, "كل ما خرج من السبيلين مما هو معتاد", "مالك وجل أصحابه"),
    ("ask-bleeding", "maliki", "second", "majmu", MAJMU_BLOOD, "ومذهبنا أنه لا ينتقض الوضوء", "وربيعة ومالك"),
    ("ask-bleeding", "shafii", "", "majmu", MAJMU_BLOOD, "ومذهبنا أنه لا ينتقض الوضوء", "أو كثر"),
    ("ask-bleeding", "shafii", "second", "wasit", WASIT_FIRST, "والخارج من غير السبيلين", "لا ينقض الوضوء"),
    ("ask-bleeding", "hanbali", "", "zad", ZAD_BREAK, "وخارج من بقية البدن", "نجسا غيرهما"),
    ("ask-bleeding", "hanbali", "second", "khiraqi", KHIRAQI_BREAK, "والقيء الفاحش", "من الجروح"),
    ("ask-period", "hanafi", "", "hidayah", HID_PERIOD, "والحيض يسقط عن الحائض الصلاة", "ولا تقضي الصلاة"),
    ("ask-period", "hanafi", "second", "nur-al-idah", NUR_PERIOD, "بالحيض والنفاس ثمانية أشياء", "والصوم"),
    ("ask-period", "maliki", "", "fawakih", FAW_PERIOD, "أن الحيض يمنع الصلاة أداء وقضاء", "أداء لا قضاء"),
    ("ask-period", "maliki", "second", "thamar", THAMAR_PERIOD, "ألا ترى أن الحائض تقضي الصوم", "ولا تقضي الصلاة"),
    ("ask-period", "shafii", "", "majmu", MAJMU_PERIOD, "الاجماع انها لا تقتضي الصلاة", "وتقضي الصوم"),
    ("ask-period", "shafii", "second", "wasit", MAJMU_PERIOD, "إذ الشافعي", "بقضاء الصوم"),
    ("ask-period", "hanbali", "", "mughni", MUGHNI_PERIOD, "أنه يسقط وجوب الصلاة", "دون الصيام"),
    ("ask-period", "hanbali", "second", "rawd", RAWD_PERIOD, "كوجوب الصلاة", "فلا تقضيها"),
    ("ask-missed-prayer", "hanafi", "", "nur-al-idah", NUR_MISSED, "الترتيب بين الفائتة والوقتية", "مستحق"),
    ("ask-missed-prayer", "hanafi", "second", "hidayah", NUR_MISSED, "الترتيب بين الفوائت وفرض الوقت", "مستحب"),
    ("ask-missed-prayer", "maliki", "", "risalah", RIS_MISSED, "ومن ذكر صلاة صلاها", "مما صلى بعدها"),
    ("ask-missed-prayer", "maliki", "second", "thamar", RIS_MISSED, "أي يجب عليه قضاؤها", "في المتروكة عمدا"),
    ("ask-missed-prayer", "shafii", "", "majmu", WASIT_MISSED, "ومن وجب عليه الصلاة", "لزمه قضاؤها"),
    ("ask-missed-prayer", "shafii", "soon", "majmu", WASIT_MISSED, "والمستحب أن يقضيها", "على الفور"),
    ("ask-missed-prayer", "shafii", "order", "wasit", WASIT_MISSED, "من فاته صلوات فلا ترتيب", "في قضائها"),
    ("ask-missed-prayer", "hanbali", "", "zad", ZAD_MISSED, "ويجب فورا قضاء الفوائت", "بنسيانه"),
    ("ask-missed-prayer", "hanbali", "second", "mughni", MUGHNI_MISSED, "أن الترتيب واجب في قضاء الفوائت", "في مواضع"),
    ("ask-before-islam", "hanafi", "", "kasani", KASANI_CONVERT, "أن الكفار غير مخاطبين", "عبادات عندنا"),
    ("ask-before-islam", "hanafi", "second", "majmu", CONVERT, "وقال مالك وأبو حنيفة", "ما قد سلف"),
    ("ask-before-islam", "maliki", "", "mudawwanah", MUDAWWANAH_CONVERT, "فذلك كله عنها موضوع", "الكافر إذا أسلم"),
    ("ask-before-islam", "maliki", "second", "majmu", CONVERT, "وقال مالك وأبو حنيفة", "ما قد سلف"),
    ("ask-before-islam", "shafii", "", "majmu", CONVERT, "وأما الكافر الأصلي فاتفق أصحابنا", "من فروع الاسلام"),
    ("ask-before-islam", "hanbali", "", "rawd", RAWD_CONVERT, "ولا تجب عليه بمعنى", "إذا أسلم"),
    ("ask-before-islam", "hanbali", "second", "mughni", RAWD_CONVERT, "أن الصلاة لا تجب على صبي", "ولا حائض"),
    ("ask-fast-ill", "hanafi", "", "hidayah", "ومن كان مريضا في رمضان فخاف إن صام ازداد مرضه أفطر وقضى", "ومن كان مريضا في رمضان", "أفطر وقضى"),
    ("ask-fast-ill", "hanafi", "second", "nur-al-idah", NUR_FAST_ILL, "لمن خاف زيادة المرض", "أو بطء البرء"),
    ("ask-fast-ill", "maliki", "", "risalah", RIS_FAST, "فعليه القضاء فقط وكذلك", "من مرض"),
    ("ask-fast-ill", "maliki", "second", "fawakih", FAW_FAST_ILL, "يخشى بالصوم زيادته", "شديد أذى"),
    ("ask-fast-ill", "shafii", "", "majmu", MAJMU_FAST_ILL, "المريض العاجز عن الصوم لمرض يرجى زواله", "مشقة يشق احتمالها"),
    ("ask-fast-ill", "hanbali", "", "zad", ZAD_FAST_ILL, "وسن لمريض", "يضره"),
    ("ask-fast-ill", "hanbali", "second", "khiraqi", ZAD_FAST_ILL, "وللمريض أن يفطر", "في مرضه"),
    ("ask-fast-forgot", "hanafi", "", "hidayah", HID_FORGOT, "وإذا أكل الصائم", "ناسيا لم يفطر"),
    ("ask-fast-forgot", "hanafi", "second", "nur-al-idah", "ومن أكل أو شرب أو جامع ناسيا لم يفطر", "باب مالا يفسد الصوم", "أو جامع ناسيا"),
    ("ask-fast-forgot", "maliki", "", "risalah", RIS_FAST, "ومن أفطر في نهار رمضان ناسيا", "فعليه القضاء فقط"),
    ("ask-fast-forgot", "maliki", "second", "fawakih", RIS_FAST, "فعليه القضاء فقط", "كالشافعي"),
    ("ask-fast-forgot", "shafii", "", "majmu", MAJMU_FORGOT, "والمذهب أنه لا يفطر هنا", "وجها واحدا"),
    ("ask-fast-forgot", "shafii", "second", "fawakih", RIS_FAST, "خلافا لمن قال بعدم لزوم القضاء", "كالشافعي"),
    ("ask-fast-forgot", "hanbali", "", "khiraqi", MUGHNI_FORGOT, "وإن فعل ذلك ناسيا", "ولا قضاء عليه"),
    ("ask-fast-forgot", "hanbali", "second", "mughni", MUGHNI_FORGOT, "جميع ما ذكره الخرقي", "بفعله ناسيا"),
    ("ask-pray-ill", "hanafi", "", "nur-al-idah", NUR_ILL, "إذا تعذر على المريض كل القيام", "ويقعد كيف شاء في الأصح"),
    ("ask-pray-ill", "hanafi", "second", "hidayah", "إذا عجز المريض عن القيام صلى قاعدا يركع ويسجد فإن لم يستطع القعود استلقى على ظهره", "فإن لم يستطع الإيماء برأسه", "ولا بحاجبيه"),
    ("ask-pray-ill", "maliki", "", "risalah", RIS_ILL, "وصلاة المريض إن لم يقدر على القيام", "فبقدر طاقته"),
    ("ask-pray-ill", "maliki", "second", "thamar", "من لا يقدر على القيام أو يخاف به مرضا أو زيادته يصلي جالسا", "من لا يقدر على القيام جملة", "كونه مريضا"),
    ("ask-pray-ill", "shafii", "", "wasit", WASIT_ILL, "ولو عجز عن القيام قعد", "هيئة للصحة"),
    ("ask-pray-ill", "shafii", "second", "majmu", "العجز عن القيام لا يشترط أن لا يتأتى القيام بل خوف زيادة المرض أو المشقة الشديدة", "فإذا خاف مشقة شديدة", "صلى قاعدا"),
    ("ask-pray-ill", "hanbali", "", "zad", ZAD_ILL, "تلزم المريض الصلاة قائما", "فعلى جنبه"),
    ("ask-pray-ill", "hanbali", "second", "khiraqi", "والمريض إذا كان القيام يزيد في مرضه صلى قاعدا", "والمريض إذا كان القيام", "صلى جالسا"),
    ("sock-on", "hanafi", "", "nur-al-idah", SOCK_NUR, "لبسهما بعد غسل الرجلين", "قبل حصول ناقض للوضوء"),
    ("sock-on", "maliki", "", "risalah", SOCK_RIS, "وذلك إذا أدخل فيهما رجليه", "وضوء تحل به الصلاة"),
    ("sock-on", "shafii", "", "wasit", SOCK_WASIT, "أن يلبس الخف على طهارة تامة", "فلا يعتد بهذا اللبس"),
    ("sock-on", "hanbali", "", "zad", SOCK_ZAD, "إذا لبس ذلك", "كمال الطهارة"),
    ("sock-which", "hanafi", "", "nur-al-idah", SOCK_NUR, "صح المسح على الخفين", "غير الجلد"),
    ("sock-which", "hanafi", "", "nur-al-idah", SOCK_NUR, "والثاني: سترهما للكعبين", "من غير شد"),
    ("sock-which", "maliki", "", "mudawwanah", SOCK_MUD, "كان يقول مالك في الجوربين", "لا يمسح عليهما"),
    ("sock-which", "shafii", "", "wasit", SOCK_WASIT, "أن يقوى بحيث يتأتى التردد عليه", "ولا جورب الصوفية"),
    ("sock-which", "hanbali", "", "zad", SOCK_ZAD, "ساتر للمفروض يثبت بنفسه", "ونحوهما"),
    ("sock-wipe", "hanafi", "", "nur-al-idah", SOCK_NUR, "وفرض المسح قدر ثلاث أصابع", "إلى الساق"),
    ("sock-wipe", "maliki", "", "risalah", SOCK_RIS, "وصفة المسح أن يجعل يده اليمنى", "إلى حد الكعبين"),
    ("sock-wipe", "shafii", "", "wasit", SOCK_WASIT_HOW, "ما يطلق عليه", "فظاهر النص منعه"),
    ("sock-wipe", "hanbali", "", "zad", SOCK_ZAD, "وظاهر قدم الخف", "دون أسفله وعقبه"),
    ("sock-time", "hanafi", "", "nur-al-idah", SOCK_NUR, "ويمسح المقيم يوما وليلة", "بعد لبس الخفين"),
    ("sock-time", "maliki", "", "ibn-rushd", SOCK_RUSHD_TIME, "فرأى مالك أن ذلك غير مؤقت", "أو تصيبه جنابة"),
    ("sock-time", "shafii", "", "wasit", SOCK_WASIT_TIME, "مضي يوم وليلة من وقت الحدث", "في حق المسافر"),
    ("sock-time", "hanbali", "", "zad", SOCK_ZAD, "يجوز يوما وليلة", "حدث بعد لبس"),
    ("sock-off", "hanafi", "", "nur-al-idah", SOCK_NUR, "ونزع خف", "غسل رجليه فقط"),
    ("sock-off", "maliki", "", "ibn-rushd", SOCK_RUSHD_OFF, "إن نزعه وغسل قدميه", "استأنف الوضوء"),
    ("sock-off", "shafii", "", "ibn-rushd", SOCK_RUSHD_OFF, "إن نزعه وغسل قدميه", "استأنف الوضوء"),
    ("sock-off", "hanbali", "", "zad", SOCK_ZAD, "ومتى ظهر بعض محل الفرض", "استأنف الطهارة"),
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
