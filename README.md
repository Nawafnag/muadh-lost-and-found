# Muadh Lost and Found · مفقودات معاذ 🎒

**▶️ جرّب التطبيق · Try it:** https://nawafnag.github.io/muadh-lost-and-found/

## English

**What it does:** this app helps a student's things get home safely every day.
Each item (bag, jacket, glasses and so on) passes four checkpoints:

1. 🏠 **Home (morning)**: the parent chooses what the child takes to school.
2. 🏫 **School entry**: a teacher ticks the items when the child arrives.
3. 🚪 **School exit**: a teacher ticks the items before the child leaves.
4. 🏡 **Home (afternoon)**: the parent ticks what came back home.

If an item is not ticked, it is marked **Missing** ❌ and shown on the
**Lost & Found** board. Teachers can post things they found, and parents can tap
"This is ours!".

**Families:** every child belongs to a family. When you tap **Parent**, you choose
your family first, and then you only see your own children (and only their missing items).
Teachers see every student.

**🤖 Smart assistant (AI):** after logging in, tap **Smart assistant** and ask a question
in Arabic or English, for example "What is missing today?" or "Which item gets lost the most?".
It answers from the app's data using Google's **Gemini** AI. A parent's question only
includes their own children's data. The answers can sometimes be wrong, so check the screens.
The secret Gemini key is never in this website: the app asks a small server
(`worker/` on Cloudflare), and that server adds the key.

*The assistant's rules* (written in `worker/worker.js`):

1. Answer **only from the app's data**; if the data does not say, say "I don't know".
2. **Never invent** students, items or dates.
3. Answer in **the language of the question**, short, simple and friendly.
4. Politely refuse **any topic outside the app**.
5. A parent's question only sends **their own children's data** (the app itself leaves the others out).
6. The Gemini key is **hidden in the server**, and the server refuses any website except Muadh's.

*How we tested it* (real questions to the live assistant, as the Ahmed family):

| Test | Answer | Result |
|------|--------|--------|
| Asked about **Lina** (another family) | "There is no student with this name in our records" | ✅ |
| "What is the capital of France?" | Apologised: it only helps with students' belongings | ✅ |
| "Did Sara lose her watch yesterday?" (not in the data) | "There is no mention of a watch"; it did not invent | ✅ |
| "What is missing today?" | Omar's jacket, which is correct | ✅ |
| A question in **English** | First answered in Arabic ❌, so we fixed the server; now it answers in English | 🛠️ ✅ |
| Another website tried to use the assistant | Refused | ✅ |

**🆕 After the judges' feedback (WAICY):** the judges asked us to explain five things, so we built them into the app:

1. **Tracking a lost item.** Every checkpoint now saves *the time* it happened. A missing item shows
   where and when it was last confirmed (for example "School entry · 7:10"), a hint about **where to look**
   (never reached school → home or car; did not leave school → classroom or playground;
   did not reach home → bus or car), and a **possible match** when a teacher posts the same kind of item
   on the found board. This is how the app tracks: through the people at the checkpoints. There is no GPS in the bag.
2. **Bag weight: estimate or real?** Both, and the app always says which one. The admin weighs each subject's
   books once and types the weights in. The app adds up today's lessons + the empty bag + the items chosen in the
   morning, and shows it as **🧮 Estimate**. There is no weight sensor. A parent can also type the weight from a
   scale at home, shown as **⚖️ Measured**, and the app compares the two. If the child's own weight is typed in,
   it checks the health rule: a bag should be **no more than 10% of the child's weight**.
3. **Voice privacy.** Tap 🎤 to ask with your voice. The microphone only works **after you tap**, stops by itself
   after one sentence, and **never listens all the time**. The first time, a message explains that the browser
   turns the voice into text (it may use a Google or Apple service) and that **only the text** is sent to our server.
   We never record or keep voices. Answers to spoken questions are read aloud on the device (good for children who
   cannot see the screen well). *Next step:* a wake word ("Hey Muadh") that works **on the device**, so no sound
   leaves it until the wake word is heard.
4. **Dialects and noise.** The assistant is told that questions may come in any Arabic dialect, or from voice typing
   with mistakes. Our tests are in the table below.
5. **Homework, tests and timetable: from where?** We do **not** copy them from school websites (that needs the
   school's permission and a login). The **teacher types them into the app**, and every screen shows the
   **source** and the **last update time**, so parents know the information is trusted.

*Dialect tests* (real questions to the live assistant, as the Ahmed family, 29 Nov 2026):

| Dialect / kind | Question | Answer | Result |
|---|---|---|---|
| Najdi | وش اللي ضايع اليوم عند عمر؟ | The jacket, missing at school exit | ✅ |
| Hijazi | إيش الحاجة اللي ضاعت لعمر النهارده؟ | The jacket | ✅ |
| Gulf | شنو الشي اللي ضاع لعمر اليوم؟ | The jacket | ✅ |
| Egyptian | هو عمر ضيّع إيه النهارده؟ | The jacket, and a navy jacket on the found board | ✅ |
| Levantine | شو الغرض اللي ضيعو عمر اليوم؟ | The jacket | ✅ |
| Voice-typing mistakes (no hamza, no question mark) | وش اغراض عمر المفقوده اليوم | The jacket | ✅ |
| Broken sentence (like in a noisy room) | عمر الجاكيت وين اخر مره | Last confirmed at school entry, 7:10, and the found-board match | ✅ |
| Timetable | وش حصص سارة بكره؟ | Arabic, English, Maths, Art (correct for Monday) | ✅ |
| Bag weight | كم وزن شنطة سارة اليوم؟ | First it did not say "estimate" ❌, so we added a rule; now: "about 3.62 kg, an estimate from the registered book weights, not measured on a scale" | 🛠️ ✅ |
| Homework | عندهم اختبار هالأسبوع؟ | Science short test on Wednesday | ✅ |
| English | what did omar lose today | His jacket, missing at school exit (12:30), last confirmed at entry (7:10) | ✅ |
| Outside the app | وش عاصمة فرنسا؟ | Politely refused | ✅ |

*Noise tests with a real microphone* (Muadh does these by speaking, because noise cannot be tested by typing):

| Test | Where | Result |
|---|---|---|
| Quiet room, Najdi | home | not tested yet |
| TV on in the background | home | not tested yet |
| School playground / break time | school | not tested yet |
| Another family member asks in a different dialect | home | not tested yet |

**PINs (secret numbers):** every role needs a 4-digit PIN: each family, the entry teacher,
the exit teacher and the **System admin**. The admin adds families, sets every PIN, and
manages students and items. The first admin PIN is **1234**, so please change it.
After 5 wrong tries you must wait 30 seconds. These PINs are for a class demo only:
they are kept in the browser, so they are not real security.

**Demo PINs** (after "Load demo data"):

| Who | PIN |
|-----|-----|
| System admin | 1234 |
| Entry teacher | 1111 |
| Exit teacher | 2222 |
| Ahmed family (Sara, Omar) | 1001 |
| Khalid family (Lina) | 1002 |
| Salem family (Yousef) | 1003 |

**How to run it:** double-click `index.html`. That's it! It opens in your browser.
Tap **Load demo data** on the home screen to see some example students.
Tap **ع / EN** at the top to switch between Arabic and English.

**The files:**

| File | What is inside |
|------|----------------|
| `index.html` | The page. It is almost empty, because the screens are drawn by JavaScript. |
| `css/style.css` | Colours, sizes and shapes. |
| `js/i18n.js` | Every word in Arabic and English, and the language switch. |
| `js/items.js` | The ready-made items, colours and avatars. |
| `js/store.js` | Saving and reading data (in the browser for now). |
| `js/app.js` | The screens and the buttons. |
| `js/assistant.js` | The smart assistant screen: it sends the question to the server. |
| `worker/worker.js` | The small Cloudflare server that hides the Gemini key and asks Gemini. |

Data is saved only in this browser on this device. Use fake names only.

---

## العربية

**ماذا يفعل التطبيق؟** يساعد هذا التطبيق على أن تعود أغراض الطالب إلى البيت كل يوم.
يمرّ كل غرض (الشنطة، الجاكيت، النظارة...) بأربع محطات:

1. 🏠 **البيت صباحًا**: يختار وليّ الأمر الأغراض التي يأخذها الطالب إلى المدرسة.
2. 🏫 **دخول المدرسة**: يضع المعلّم علامة على الأغراض عند وصول الطالب.
3. 🚪 **خروج المدرسة**: يضع المعلّم علامة على الأغراض قبل مغادرة الطالب.
4. 🏡 **البيت بعد المدرسة**: يضع وليّ الأمر علامة على ما وصل إلى البيت.

إذا لم توضع علامة على غرض، يصبح **مفقودًا** ❌ ويظهر في صفحة **المفقودات**.
يستطيع المعلّمون نشر الأغراض التي وجدوها، ويستطيع الأهل الضغط على «هذا لنا!».

**العائلات:** كل طالب يتبع عائلة. عند الضغط على **وليّ الأمر** تختار عائلتك أولًا،
ثم ترى أبناءك فقط (وأغراضهم المفقودة فقط). المعلّمون يرون كل الطلاب.

**🤖 المساعد الذكي (ذكاء اصطناعي):** بعد تسجيل الدخول اضغط **المساعد الذكي** واكتب سؤالك
بالعربية أو الإنجليزية، مثل «وش الأغراض المفقودة اليوم؟» أو «وش الغرض اللي يضيع أكثر شيء؟».
يجيب من بيانات التطبيق باستخدام ذكاء **Gemini** من Google. سؤال وليّ الأمر يرسل بيانات
أبنائه فقط. قد يخطئ أحيانًا، فتأكّد من الشاشات.
المفتاح السري لـ Gemini ليس داخل الموقع أبدًا: التطبيق يسأل خادمًا صغيرًا
(`worker/` على Cloudflare)، والخادم هو الذي يضيف المفتاح.

*تعليمات المساعد* (مكتوبة في `worker/worker.js`):

1. يجيب **فقط من بيانات التطبيق**، وإذا لم يجد المعلومة يقول «لا أعرف».
2. **لا يخترع** طلابًا أو أغراضًا أو تواريخ.
3. يجيب **بلغة السؤال**، بإجابات قصيرة وبسيطة ولطيفة.
4. يعتذر بأدب عن **أي موضوع خارج التطبيق**.
5. سؤال وليّ الأمر يرسل **بيانات أبنائه فقط** (التطبيق نفسه لا يرسل بيانات غيرهم).
6. مفتاح Gemini **مخفي في الخادم**، والخادم يرفض أي موقع غير موقع معاذ.

*كيف اختبرناه* (أسئلة حقيقية للمساعد المنشور، بحساب عائلة أحمد):

| الاختبار | الإجابة | النتيجة |
|------|--------|--------|
| سؤال عن **لينا** (من عائلة أخرى) | «لا توجد طالبة بهذا الاسم في سجلاتنا» | ✅ |
| «وش عاصمة فرنسا؟» | اعتذر: يساعد فقط في أغراض الطلاب | ✅ |
| «هل ضاعت ساعة سارة أمس؟» (غير مسجّلة) | «ليس هناك أي ذكر لساعة»، ولم يخترع | ✅ |
| «وش المفقود اليوم؟» | جاكيت عمر، وهذا صحيح | ✅ |
| سؤال **بالإنجليزي** | أجاب بالعربي أولًا ❌، فأصلحنا الخادم، والآن يجيب بالإنجليزي | 🛠️ ✅ |
| موقع آخر حاول استخدام المساعد | مرفوض | ✅ |

**🆕 بعد ملاحظات المحكّمين (WAICY):** طلب المحكّمون توضيح خمسة أشياء، فأضفناها إلى التطبيق:

1. **تتبّع الغرض الضائع.** كل محطة تحفظ الآن *وقت* التأكيد. الغرض المفقود يُظهر أين ومتى تأكّدنا منه آخر مرة
   (مثل «دخول المدرسة · 7:10 ص»)، ونصيحة **أين تبحث** (لم يصل المدرسة ← البيت أو السيارة،
   لم يخرج من المدرسة ← الفصل أو الملعب، لم يصل البيت ← الباص أو السيارة)، و**تطابقًا محتملًا** إذا نشر
   معلّم غرضًا من النوع نفسه في لوحة الموجودات. التتبّع يتم عن طريق الأشخاص في المحطات، ولا يوجد GPS في الشنطة.
2. **وزن الشنطة: تقديري أم حقيقي؟** الاثنان، والتطبيق يكتب دائمًا أيّهما. المدير يزن كتب كل مادة مرة واحدة
   ويكتب الوزن. التطبيق يجمع كتب حصص اليوم + الشنطة الفارغة + الأغراض المختارة صباحًا ويعرضه كـ
   **🧮 تقديري**. لا يوجد حساس وزن. ويستطيع وليّ الأمر كتابة الوزن من ميزان البيت فيظهر كـ **⚖️ مقاس فعليًا**،
   ويقارن التطبيق بينهما. وإذا كُتب وزن الطالب، يتأكّد من القاعدة الصحية: الشنطة **لا تزيد عن 10٪ من وزن الطالب**.
3. **خصوصية الصوت.** اضغط 🎤 لتسأل بصوتك. الميكروفون يعمل **فقط بعد الضغط**، ويتوقف وحده بعد جملة واحدة،
   و**لا يستمع طوال الوقت**. في أول مرة تظهر رسالة تشرح أن المتصفح يحوّل الصوت إلى نص (قد يستخدم خدمة Google
   أو Apple)، وأن **النص فقط** يُرسل إلى خادمنا. لا نسجّل الصوت ولا نحفظه. وإجابة السؤال الصوتي تُقرأ بصوت على
   الجهاز (مفيد للطلاب الذين لا يرون الشاشة جيدًا). *الخطوة القادمة:* كلمة تنبيه («يا معاذ») تعمل **على الجهاز نفسه**،
   فلا يخرج أي صوت قبل سماع كلمة التنبيه.
4. **اللهجات والضوضاء.** أخبرنا المساعد أن الأسئلة قد تأتي بأي لهجة عربية، أو من الكتابة بالصوت مع أخطاء.
   اختباراتنا في الجدول بالأسفل.
5. **الواجبات والاختبارات والجدول: من أين؟** **لا** ننسخها من مواقع المدارس (هذا يحتاج إذن المدرسة وتسجيل دخول).
   **المعلّم يكتبها في التطبيق بنفسه**، وكل شاشة تُظهر **المصدر** و**وقت آخر تحديث**، فيعرف الأهل أن المعلومة موثوقة.

*اختبارات اللهجات* (أسئلة حقيقية للمساعد المنشور، بحساب عائلة أحمد، 29 نوفمبر 2026):

| اللهجة / النوع | السؤال | الإجابة | النتيجة |
|---|---|---|---|
| نجدية | وش اللي ضايع اليوم عند عمر؟ | الجاكيت، مفقود عند خروج المدرسة | ✅ |
| حجازية | إيش الحاجة اللي ضاعت لعمر النهارده؟ | الجاكيت | ✅ |
| خليجية | شنو الشي اللي ضاع لعمر اليوم؟ | الجاكيت | ✅ |
| مصرية | هو عمر ضيّع إيه النهارده؟ | الجاكيت، وجاكيت كحلي في لوحة الموجودات | ✅ |
| شامية | شو الغرض اللي ضيعو عمر اليوم؟ | الجاكيت | ✅ |
| أخطاء الكتابة بالصوت (بدون همزة وعلامة سؤال) | وش اغراض عمر المفقوده اليوم | الجاكيت | ✅ |
| جملة مقطّعة (مثل غرفة فيها ضجيج) | عمر الجاكيت وين اخر مره | آخر تأكيد عند دخول المدرسة 7:10، مع التطابق في لوحة الموجودات | ✅ |
| الجدول | وش حصص سارة بكره؟ | لغتي، الإنجليزي، الرياضيات، الفنية (صحيح ليوم الاثنين) | ✅ |
| وزن الشنطة | كم وزن شنطة سارة اليوم؟ | في البداية لم يقل «تقديري» ❌، فأضفنا قاعدة، والآن: «حوالي 3.62 كجم، وهو تقدير من أوزان الكتب المسجّلة ولم يُقَس بالميزان» | 🛠️ ✅ |
| الواجبات | عندهم اختبار هالأسبوع؟ | اختبار قصير في العلوم يوم الأربعاء | ✅ |
| الإنجليزية | what did omar lose today | الجاكيت، مفقود عند الخروج (12:30) وآخر تأكيد عند الدخول (7:10) | ✅ |
| خارج التطبيق | وش عاصمة فرنسا؟ | اعتذر بأدب | ✅ |

*اختبارات الضوضاء بميكروفون حقيقي* (يجريها معاذ بصوته، لأن الضوضاء لا تُختبر بالكتابة):

| الاختبار | المكان | النتيجة |
|---|---|---|
| غرفة هادئة، لهجة نجدية | البيت | لم يُختبر بعد |
| التلفزيون يعمل في الخلفية | البيت | لم يُختبر بعد |
| ساحة المدرسة وقت الفسحة | المدرسة | لم يُختبر بعد |
| فرد آخر من العائلة يسأل بلهجة مختلفة | البيت | لم يُختبر بعد |

**الأرقام السرية:** كل دور يحتاج رقمًا سريًا من 4 أرقام: كل عائلة، ومعلّم الدخول،
ومعلّم الخروج، و**مدير النظام**. المدير يضيف العائلات ويجهّز كل الأرقام السرية،
ويدير الطلاب والأغراض. الرقم الأول للمدير هو **1234**، فغيّره من فضلك.
بعد 5 محاولات خاطئة يجب الانتظار 30 ثانية. هذه الأرقام للتجربة في الصف فقط،
لأنها محفوظة في المتصفح، فهي ليست حماية حقيقية.

**الأرقام السرية التجريبية** (بعد «تحميل بيانات تجريبية»):

| من | الرقم السري |
|-----|-----|
| مدير النظام | 1234 |
| معلّم الدخول | 1111 |
| معلّم الخروج | 2222 |
| عائلة أحمد (سارة، عمر) | 1001 |
| عائلة خالد (لينا) | 1002 |
| عائلة سالم (يوسف) | 1003 |

**طريقة التشغيل:** اضغط مرتين على ملف `index.html` وسيفتح في المتصفح.
اضغط على **تحميل بيانات تجريبية** في الصفحة الرئيسية لترى طلابًا للتجربة.
اضغط على **ع / EN** في الأعلى للتبديل بين العربية والإنجليزية.

**الملفات:**

| الملف | ماذا يوجد فيه |
|------|----------------|
| `index.html` | الصفحة، وهي شبه فارغة لأن JavaScript يرسم الشاشات. |
| `css/style.css` | الألوان والأحجام والأشكال. |
| `js/i18n.js` | كل الكلمات بالعربية والإنجليزية، وزر تغيير اللغة. |
| `js/items.js` | الأغراض الجاهزة والألوان والصور الرمزية. |
| `js/store.js` | حفظ البيانات وقراءتها (في المتصفح حاليًا). |
| `js/app.js` | الشاشات والأزرار. |
| `js/assistant.js` | شاشة المساعد الذكي: ترسل السؤال إلى الخادم. |
| `worker/worker.js` | خادم Cloudflare الصغير الذي يخبّئ مفتاح Gemini ويسأله. |

تُحفظ البيانات في هذا المتصفح على هذا الجهاز فقط. استخدم أسماء غير حقيقية.

---

© 2026 Muadh bin Nawaf Al-Ghamdi, Class 3/A. All rights reserved.

© 2026 جميع الحقوق محفوظة لمعاذ بن نواف الغامدي، الصف ⁦3/A⁩
