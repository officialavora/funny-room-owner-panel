// Funny Room landing only. The signed-off English copy keys this isolated surface.
const definitions = [
  ["qr.card", "Funny Room QR", "Funny Room का क्यूआर कोड", "رمز Funny Room"],
  ["qr.help", "Scan or save to share", "स्कैन करें या साझा करने के लिए सहेजें", "امسح الرمز أو احفظه للمشاركة"],
  ["qr.download", "Download Funny Room QR code", "Funny Room का क्यूआर कोड डाउनलोड करें", "نزّل رمز Funny Room"],

  [
    "page.description",
    "Get Funny Room for Android on Google Play. See the current availability for iPhone and iPad, and contact Funny Room support.",
    "Android के लिए Funny Room Google Play से पाएँ। iPhone और iPad की उपलब्धता देखें और Funny Room सहायता से संपर्क करें।",
    "نزّل Funny Room لنظام Android من Google Play. تحقّق من توفره على iPhone وiPad وتواصل مع دعم Funny Room."
  ],
  [
    "page.socialTitle",
    "Funny Room · Download the app",
    "Funny Room · ऐप डाउनलोड करें",
    "Funny Room · تنزيل التطبيق"
  ],
  [
    "page.socialDescription",
    "Get the official Android app, and find policies, safety and support.",
    "आधिकारिक Android ऐप डाउनलोड करें और नीतियाँ, सुरक्षा जानकारी व सहायता पाएँ।",
    "نزّل تطبيق Android الرسمي، واطّلع على السياسات ومعلومات السلامة والدعم."
  ],
  [
    "brand.logo",
    "Funny Room app logo",
    "Funny Room ऐप का लोगो",
    "شعار تطبيق Funny Room"
  ],
  [
    "page.title",
    "Funny Room · Get the app",
    "Funny Room · ऐप पाएँ",
    "Funny Room · احصل على التطبيق"
  ],
  [
    "a11y.skip",
    "Skip to downloads",
    "सीधे डाउनलोड पर जाएँ",
    "انتقل إلى التنزيلات"
  ],
  [
    "brand.home",
    "Funny Room home",
    "Funny Room का मुख्य पेज",
    "الصفحة الرئيسية لـ Funny Room"
  ],
  [
    "support.telegram",
    "Support on Telegram",
    "Telegram पर सहायता",
    "الدعم عبر Telegram"
  ],
  [
    "support.link",
    "Support",
    "सहायता",
    "الدعم"
  ],
  [
    "policies.banner",
    "Funny Room Policies",
    "Funny Room की नीतियाँ",
    "سياسات Funny Room"
  ],
  [
    "policies.subtitle",
    "App rules, safety & role policies",
    "ऐप के नियम, सुरक्षा और भूमिकाओं की नीतियाँ",
    "قواعد التطبيق والسلامة وسياسات الأدوار"
  ],
  [
    "download.title",
    "Get Funny Room",
    "Funny Room पाएँ",
    "احصل على Funny Room"
  ],
  [
    "download.caption",
    "Download, invite & policies.",
    "डाउनलोड, आमंत्रण और नीतियाँ।",
    "التنزيل والدعوات والسياسات."
  ],
  [
    "android.where",
    "Available on Google Play",
    "Google Play पर उपलब्ध",
    "متاح على Google Play"
  ],
  [
    "android.available",
    "Available",
    "उपलब्ध",
    "متاح"
  ],
  [
    "android.badge",
    "Get it on Google Play",
    "Google Play से डाउनलोड करें",
    "نزّله من Google Play"
  ],
  [
    "android.note",
    "Download for Android from Google Play.",
    "Android के लिए Google Play से डाउनलोड करें।",
    "نزّل التطبيق لنظام Android من Google Play."
  ],
  [
    "apple.title",
    "iPhone & iPad",
    "iPhone और iPad",
    "iPhone وiPad"
  ],
  [
    "apple.availability",
    "iOS availability",
    "iOS की उपलब्धता",
    "التوفر على iOS"
  ],
  [
    "apple.notYet",
    "Not available yet",
    "अभी उपलब्ध नहीं",
    "غير متاح حاليًا"
  ],
  [
    "apple.notice",
    "iPhone version is not available yet.",
    "iPhone का संस्करण अभी उपलब्ध नहीं है।",
    "إصدار iPhone غير متاح حاليًا."
  ],
  [
    "apple.note",
    "Not yet available for iPhone or iPad.",
    "iPhone या iPad के लिए अभी उपलब्ध नहीं है।",
    "غير متاح حاليًا على iPhone أو iPad."
  ],
  [
    "invite.card",
    "Your Invite",
    "आपका आमंत्रण",
    "دعوتك"
  ],
  [
    "invite.friends",
    "Invite Friends",
    "दोस्तों को बुलाएँ",
    "ادعُ أصدقاءك"
  ],
  [
    "invite.view",
    "View your invitation",
    "अपना आमंत्रण देखें",
    "اعرض دعوتك"
  ],
  [
    "policies.card",
    "Policies",
    "नीतियाँ",
    "السياسات"
  ],
  [
    "policies.subtitleCard",
    "Rules & support",
    "नियम और सहायता",
    "القواعد والدعم"
  ],
  [
    "policies.browse",
    "Browse policies",
    "नीतियाँ देखें",
    "تصفّح السياسات"
  ],
  [
    "download.storeNote",
    "The Android button opens the Funny Room listing on Google Play.",
    "Android बटन Google Play पर Funny Room का पेज खोलता है।",
    "يفتح زر Android صفحة Funny Room على Google Play."
  ],
  [
    "invite.title",
    "Your invitation",
    "आपका आमंत्रण",
    "دعوتك"
  ],
  [
    "invite.close",
    "Close invite",
    "आमंत्रण बंद करें",
    "أغلق الدعوة"
  ],
  [
    "invite.generic",
    "Invited by a friend? Keep their invite code for sign-up.",
    "किसी दोस्त ने बुलाया है? साइन अप के लिए उसका आमंत्रण कोड रखें।",
    "هل دعاك أحد أصدقائك؟ احتفظ برمز دعوته لاستخدامه عند التسجيل."
  ],
  [
    "invite.code",
    "Invite code",
    "आमंत्रण कोड",
    "رمز الدعوة"
  ],
  [
    "invite.copy",
    "Copy code",
    "कोड कॉपी करें",
    "انسخ الرمز"
  ],
  [
    "invite.instruction",
    "Enter the code when you sign up, or link your inviter in Invite Friends in the app.",
    "साइन अप करते समय कोड डालें या ऐप में «दोस्तों को बुलाएँ» से आमंत्रित करने वाले का खाता जोड़ें।",
    "أدخل الرمز عند التسجيل، أو اربط حسابك بمن دعاك من قسم «ادعُ أصدقاءك» في التطبيق."
  ],
  [
    "invite.actions",
    "Invite actions",
    "आमंत्रण विकल्प",
    "خيارات الدعوة"
  ],
  [
    "invite.open",
    "Open Funny Room",
    "Funny Room खोलें",
    "افتح Funny Room"
  ],
  [
    "invite.getApp",
    "Get the app",
    "ऐप पाएँ",
    "احصل على التطبيق"
  ],
  [
    "invite.rewards",
    "Check any active invite reward and its conditions in Funny Room.",
    "Funny Room में देखें कि कोई आमंत्रण इनाम चालू है या नहीं और उसकी शर्तें क्या हैं।",
    "تحقّق في Funny Room من أي مكافأة دعوة نشطة وشروطها."
  ],
  [
    "policies.close",
    "Close policies",
    "नीतियाँ बंद करें",
    "أغلق السياسات"
  ],
  [
    "policies.choose",
    "Choose Policy",
    "नीति चुनें",
    "اختر سياسة"
  ],
  [
    "policies.language",
    "Page language",
    "पेज की भाषा",
    "لغة الصفحة"
  ],
  [
    "policies.directory",
    "Policy directory",
    "नीतियों की सूची",
    "دليل السياسات"
  ],
  [
    "rules.title",
    "App Rules",
    "ऐप के नियम",
    "قواعد التطبيق"
  ],
  [
    "policies.sections",
    "Policy sections",
    "नीति के सेक्शन",
    "أقسام السياسات"
  ],
  [
    "rewards.title",
    "Rewards",
    "इनाम",
    "المكافآت"
  ],
  [
    "role.host",
    "Host",
    "होस्ट",
    "المضيف"
  ],
  [
    "role.agencyNav",
    "Agency",
    "एजेंसी",
    "الوكالة"
  ],
  [
    "role.agency",
    "Agency Policy",
    "एजेंसी नीति",
    "سياسة الوكالات"
  ],
  [
    "role.admin",
    "Admin",
    "ऐडमिन",
    "المشرف"
  ],
  [
    "role.superAdmin",
    "Super Admin",
    "सुपर ऐडमिन",
    "المشرف العام"
  ],
  [
    "role.merchant",
    "Coin Seller / Merchant",
    "कॉइन विक्रेता / मर्चेंट",
    "بائع العملات / التاجر"
  ],
  [
    "role.tips",
    "Tips",
    "सुझाव",
    "نصائح"
  ],
  [
    "rules.body",
    "Treat people with respect. Abuse, hate, threats, scams, impersonation, unauthorized sharing of personal data, and child sexual abuse or exploitation are prohibited. Use Report if you see harmful conduct. Do not download, forward, or attach suspected abuse material.",
    "सभी के साथ सम्मान से पेश आएँ। दुर्व्यवहार, नफ़रत, धमकी, धोखाधड़ी, किसी और का रूप धरना, बिना अनुमति निजी जानकारी साझा करना और बच्चों का यौन शोषण या उत्पीड़न मना है। नुकसानदेह व्यवहार दिखे तो «रिपोर्ट» करें। संदिग्ध शोषण सामग्री को डाउनलोड, फ़ॉरवर्ड या रिपोर्ट के साथ अटैच न करें।",
    "عامل الآخرين باحترام. يُحظر الإساءة والكراهية والتهديد والاحتيال وانتحال الهوية ومشاركة البيانات الشخصية دون إذن، وكذلك الاعتداء الجنسي على الأطفال أو استغلالهم جنسيًا. استخدم «الإبلاغ» عند ملاحظة سلوك ضار. لا تنزّل مواد يُشتبه في أنها توثق اعتداءً ولا تعِد إرسالها أو ترفقها."
  ],
  [
    "policies.languageNote",
    "The selector changes the language of this page and linked policy documents.",
    "यह भाषा विकल्प इस पेज और जुड़े नीति दस्तावेज़ों, दोनों की भाषा बदलता है।",
    "يغيّر هذا الخيار لغة هذه الصفحة ووثائق السياسات المرتبطة بها."
  ],
  [
    "rules.documents",
    "App policies and support",
    "ऐप की नीतियाँ और सहायता",
    "سياسات التطبيق والدعم"
  ],
  [
    "legal.privacy",
    "Privacy Policy",
    "गोपनीयता नीति",
    "سياسة الخصوصية"
  ],
  [
    "legal.terms",
    "Terms & Conditions",
    "नियम और शर्तें",
    "الشروط والأحكام"
  ],
  [
    "legal.community",
    "Community Rules",
    "समुदाय के नियम",
    "قواعد المجتمع"
  ],
  [
    "legal.childSafety",
    "Child Safety",
    "बाल सुरक्षा",
    "سلامة الأطفال"
  ],
  [
    "legal.deletion",
    "Account & Data Deletion",
    "खाता और डेटा हटाना",
    "حذف الحساب والبيانات"
  ],
  [
    "legal.complaints",
    "Support & Complaints",
    "सहायता और शिकायतें",
    "الدعم والشكاوى"
  ],
  ["bdm.compHeading","BDM Commission","BDM कमीशन","عمولة مدير تطوير الأعمال"],
  ["bdm.compStatus","BDM payouts are not active.","BDM भुगतान अभी चालू नहीं है।","دفعات BDM غير مفعّلة."],
  ["bdm.plannedJoiningMonth","New joiner policy (planned): The minimum requirement is waived for the rest of your first approved calendar month. The normal minimum applies from the first of the next month (Saudi time).","नए सदस्यों की प्रस्तावित नीति: मंज़ूरी मिलने वाले कैलेंडर महीने के बाकी दिनों में न्यूनतम शर्त लागू नहीं होगी। सामान्य न्यूनतम शर्त अगले महीने की पहली तारीख़ से लागू होगी (सऊदी समय)।","سياسة المنضمين الجدد (مخطط لها): يُعفى المنضم من شرط الحد الأدنى لبقية الشهر الميلادي الذي يحصل فيه على الموافقة. ويُطبّق الحد الأدنى المعتاد من أول يوم في الشهر التالي (بتوقيت السعودية)."],
  ["bdm.compBase","BDM rate: 1.5% of eligible Host salary plus earned Agency commission in the assigned teams. Standard minimum combined team target: $5,000. BD, BDM and Manager commissions are not included.","BDM की दर: जुड़ी हुई टीमों की पात्र Host salary और अर्जित Agency कमीशन के जोड़ का 1.5%। सामान्य न्यूनतम संयुक्त टीम टारगेट: $5,000। BD, BDM और Manager का कमीशन इसमें नहीं जुड़ता।","نسبة BDM هي 1.5% من مجموع أجر المضيف المؤهل وعمولة الوكالة المكتسبة ضمن الفرق المعيّنة. الحد الأدنى المعتاد لهدف الفريق الإجمالي هو 5,000 دولار. لا تُحتسب عمولات BD أو BDM أو المدير."],
  ["bdm.compTarget","Team Target (USD)","टीम टारगेट (USD)","هدف الفريق (USD)"],
  [
    "role.adminCopy",
    "Apply the published community rules consistently and only within your assigned role. Protect user information, record the reason for moderation, and refer urgent or disputed cases to Support. Never request login or payment secrets or promise a refund or earnings.",
    "जारी किए गए समुदाय के नियम समान रूप से और अपनी सौंपी गई भूमिका की सीमा में लागू करें। यूज़र की जानकारी सुरक्षित रखें, कार्रवाई की वजह दर्ज करें और ज़रूरी या विवादित मामले सहायता टीम को भेजें। लॉगिन या भुगतान की गोपनीय जानकारी कभी न माँगें, और रिफंड या कमाई का वादा न करें।",
    "طبّق قواعد المجتمع المنشورة باتساق وضمن حدود دورك فقط. احمِ معلومات المستخدمين، وسجّل سبب الإجراء الإشرافي، وأحِل الحالات العاجلة أو المتنازع عليها إلى الدعم. لا تطلب معلومات دخول أو دفع سرية، ولا تعد برد أموال أو بتحقيق أرباح."
  ],
  [
    "role.superAdminCopy",
    "Review escalated moderation concerns within your assigned authority. Protect user information and record decisions for review. A title is not ownership or permission to change payments, accounts or roles through unofficial channels.",
    "आपको दिए गए अधिकार के भीतर आगे भेजे गए मॉडरेशन मामलों की समीक्षा करें। यूज़र की जानकारी सुरक्षित रखें और फैसले समीक्षा के लिए दर्ज करें। कोई पद, मालिकाना हक़ या अनधिकृत रास्तों से भुगतान, खाते या भूमिकाएँ बदलने की अनुमति नहीं देता।",
    "راجع مسائل الإشراف المُحالة إليك ضمن حدود صلاحياتك. احمِ معلومات المستخدمين وسجّل القرارات للمراجعة. المسمّى الوظيفي لا يعني الملكية ولا يمنح الإذن بتغيير المدفوعات أو الحسابات أو الأدوار عبر قنوات غير رسمية."
  ],
  [
    "role.merchantCopy",
    "Use only the purchase options shown in Funny Room. If the app lists a seller, confirm the name and permanent ID before paying. Keep your receipt and check wallet history; if a payment is unclear, ask Support before retrying. Coin recharge and merchant inventory distribution are separate from withdrawals; neither promises cash redemption.",
    "केवल Funny Room में दिखाए गए खरीद विकल्प इस्तेमाल करें। ऐप में कोई विक्रेता दिखे तो भुगतान से पहले नाम और स्थायी ID की पुष्टि करें। रसीद रखें और वॉलेट का रिकॉर्ड देखें। भुगतान की स्थिति साफ़ न हो तो दोबारा कोशिश करने से पहले सहायता लें। कॉइन रिचार्ज और मर्चेंट के स्टॉक का वितरण निकासी से अलग हैं। इनमें से कोई भी नकद में बदलने का वादा नहीं करता।",
    "استخدم خيارات الشراء الظاهرة في Funny Room فقط. إذا عرض التطبيق بائعًا، فتحقّق من اسمه ومعرّفه الدائم قبل الدفع. احتفظ بالإيصال وراجع سجل محفظتك. إذا لم تتضح حالة الدفع، فاسأل الدعم قبل المحاولة مجددًا. شحن العملات وتوزيع مخزون التاجر منفصلان عن السحب، ولا يضمن أيّ منهما الاستبدال بالنقد."
  ],
  [
    "role.tipsCopy",
    "Confirm names and permanent IDs before a transfer, and save the receipt. Use Report for harmful conduct and Block for unwanted contact. Share an issue, approximate time and relevant reference with Support, not passwords, verification codes, PINs or payment credentials.",
    "ट्रांसफ़र से पहले नाम और स्थायी ID जाँचें और रसीद रखें। नुकसानदेह व्यवहार के लिए «रिपोर्ट» और अनचाहे संपर्क के लिए «ब्लॉक» इस्तेमाल करें। सहायता टीम को समस्या, अनुमानित समय और ज़रूरी संदर्भ दें; पासवर्ड, सत्यापन कोड, PIN या भुगतान की गोपनीय जानकारी नहीं।",
    "تحقّق من الأسماء والمعرّفات الدائمة قبل التحويل واحتفظ بالإيصال. استخدم «الإبلاغ» للسلوك الضار و«الحظر» للتواصل غير المرغوب فيه. اذكر للدعم المشكلة والوقت التقريبي والمرجع المتعلق بها، ولا ترسل كلمات المرور أو رموز التحقق أو أرقام التعريف السرية أو بيانات اعتماد الدفع."
  ],
  [
    "role.tipsWithdrawalTerms",
    "When available: Merchant withdrawal requests open daily, with a $10 minimum and no fee. Official (Company) withdrawals are limited to one request per calendar month, with a $100 minimum and a 5% fee.",
    "विकल्प उपलब्ध होने पर: मर्चेंट से निकासी के अनुरोध रोज़ खुलते हैं। न्यूनतम $10 है और कोई शुल्क नहीं है। आधिकारिक (कंपनी) निकासी के लिए हर कैलेंडर महीने में सिर्फ़ एक अनुरोध किया जा सकता है। न्यूनतम $100 है और शुल्क 5% है।",
    "عند توفّر الخيار: تُفتح طلبات السحب عبر التاجر يوميًا، بحد أدنى 10 دولارات ومن دون رسوم. ويقتصر السحب الرسمي (عبر الشركة) على طلب واحد في كل شهر ميلادي، بحد أدنى 100 دولار ورسوم قدرها 5%."
  ],
  [
    "rewards.body",
    "This directory lists reward types, not active offers. Availability, eligibility and terms depend on the program shown in Funny Room.",
    "यह सूची इनाम के प्रकार बताती है, चालू ऑफ़र नहीं। उपलब्धता, पात्रता और शर्तें Funny Room में दिखाए गए कार्यक्रम पर निर्भर हैं।",
    "يسرد هذا الدليل أنواع المكافآت وليس العروض النشطة. يعتمد التوفر والأهلية والشروط على البرنامج المعروض في Funny Room."
  ],
  [
    "rewards.categories",
    "Reward categories",
    "इनाम की श्रेणियाँ",
    "فئات المكافآت"
  ],
  [
    "rewards.room",
    "Room Rewards",
    "रूम के इनाम",
    "مكافآت الغرف"
  ],
  [
    "rewards.welcome",
    "Welcome / Signup",
    "स्वागत / साइन अप",
    "الترحيب / التسجيل"
  ],
  [
    "rewards.checkIn",
    "Daily Check-In",
    "रोज़ का चेक-इन",
    "تسجيل الحضور اليومي"
  ],
  [
    "rewards.tasks",
    "Tasks & Missions",
    "टास्क और मिशन",
    "المهام والتحديات"
  ],
  [
    "rewards.gifts",
    "Gift Rewards",
    "गिफ़्ट के इनाम",
    "مكافآت الهدايا"
  ],
  [
    "rewards.cashback",
    "Cashback",
    "कैशबैक",
    "الاسترداد النقدي"
  ],
  [
    "rewards.recharge",
    "Recharge Rewards",
    "रिचार्ज के इनाम",
    "مكافآت الشحن"
  ],
  [
    "rewards.invite",
    "Invite Rewards",
    "आमंत्रण के इनाम",
    "مكافآت الدعوات"
  ],
  [
    "rewards.birthday",
    "Birthday",
    "जन्मदिन",
    "عيد الميلاد"
  ],
  [
    "rewards.ranking",
    "Ranking Rewards",
    "रैंकिंग के इनाम",
    "مكافآت التصنيف"
  ],
  [
    "rewards.festival",
    "Festival & Special Events",
    "त्योहार और खास इवेंट",
    "المهرجانات والفعاليات الخاصة"
  ],
  [
    "rewards.roomCopy",
    "Weekly Room Rewards recognize eligible room gift activity. Coin rewards follow completed milestones; rank frames are a separate award.",
    "साप्ताहिक रूम रिवॉर्ड पात्र रूम गिफ्ट गतिविधि के लिए हैं। कॉइन रिवॉर्ड पूरे किए गए लक्ष्य पर मिलते हैं; रैंक फ़्रेम अलग इनाम है।",
    "تكافئ جوائز الغرفة الأسبوعية نشاط الهدايا المؤهل داخل الغرفة. تتبع مكافآت العملات الأهداف المكتملة، وإطارات الترتيب جائزة منفصلة."
  ],
  [
    "rewards.welcomeCopy",
    "This category covers welcome programs that may apply when an eligible account signs up.",
    "इस श्रेणी में स्वागत कार्यक्रम हैं, जो पात्र खाते के साइन अप पर लागू हो सकते हैं।",
    "تشمل هذه الفئة برامج الترحيب التي قد تنطبق عند تسجيل حساب مؤهل."
  ],
  [
    "rewards.checkInCopy",
    "This category covers check-in programs and qualifying check-in activity.",
    "इस श्रेणी में चेक-इन कार्यक्रम और पात्र चेक-इन गतिविधि शामिल हैं।",
    "تشمل هذه الفئة برامج تسجيل الحضور وأنشطة تسجيل الحضور المؤهلة."
  ],
  [
    "rewards.tasksCopy",
    "This category covers in-app tasks and missions. Check the task's own conditions before participating.",
    "इस श्रेणी में ऐप के टास्क और मिशन शामिल हैं। भाग लेने से पहले उस टास्क की शर्तें देखें।",
    "تشمل هذه الفئة المهام والتحديات داخل التطبيق. راجع شروط المهمة قبل المشاركة."
  ],
  [
    "rewards.giftsCopy",
    "Gift rewards follow each program’s qualifying conditions.",
    "गिफ्ट रिवॉर्ड हर कार्यक्रम की पात्रता शर्तों पर निर्भर हैं।",
    "تخضع مكافآت الهدايا لشروط الأهلية الخاصة بكل برنامج."
  ],
  [
    "rewards.cashbackCopy",
    "Cashback is a separate program for eligible activity. Check the in-app terms and availability before taking part.",
    "कैशबैक पात्र गतिविधि के लिए एक अलग कार्यक्रम है। भाग लेने से पहले ऐप में शर्तें और उपलब्धता देखें।",
    "الاسترداد النقدي برنامج منفصل للأنشطة المؤهلة. تحقّق من الشروط والتوفر في التطبيق قبل المشاركة."
  ],
  [
    "rewards.rechargeCopy",
    "This category covers programs tied to an eligible recharge. It is separate from the purchase itself.",
    "इस श्रेणी में पात्र रिचार्ज से जुड़े कार्यक्रम हैं। ये खरीद से अलग हैं।",
    "تشمل هذه الفئة البرامج المرتبطة بعملية شحن مؤهلة، وهي منفصلة عن عملية الشراء نفسها."
  ],
  [
    "rewards.inviteCopy",
    "Invite rewards are based on eligible referrals and are separate from regular signup rewards.",
    "इनवाइट रिवॉर्ड पात्र रेफ़रल पर आधारित हैं और सामान्य साइनअप रिवॉर्ड से अलग हैं।",
    "تعتمد مكافآت الدعوات على الإحالات المؤهلة، وهي منفصلة عن مكافآت التسجيل العادية."
  ],
  [
    "rewards.birthdayCopy",
    "This category covers birthday event rewards, if offered.",
    "यदि जन्मदिन के इवेंट पर इनाम मिलते हैं, तो वे इस श्रेणी में आते हैं।",
    "تشمل هذه الفئة مكافآت فعاليات أعياد الميلاد، إن توفرت."
  ],
  [
    "rewards.rankingCopy",
    "Ranking rewards, such as Weekly Star or CP, follow each event’s eligibility rules.",
    "वीकली स्टार या CP जैसे रैंकिंग रिवॉर्ड हर इवेंट की पात्रता शर्तों के अनुसार मिलते हैं।",
    "تخضع مكافآت الترتيب، مثل نجم الأسبوع أو CP، لشروط الأهلية الخاصة بكل فعالية."
  ],
  [
    "rewards.festivalCopy",
    "This category covers time-limited events. Dates and conditions depend on the individual event.",
    "इस श्रेणी में सीमित समय के इवेंट हैं। तारीखें और शर्तें हर इवेंट के हिसाब से अलग हैं।",
    "تشمل هذه الفئة فعاليات محدودة المدة. تختلف التواريخ والشروط بحسب الفعالية."
  ],
  [
    "footer.tagline",
    "Room for a little more fun.",
    "थोड़ी और मस्ती की जगह।",
    "مساحة لمزيد من المرح."
  ],
  [
    "invite.dynamicCode",
    "Copy this code before downloading, or open Funny Room if it is already installed.",
    "डाउनलोड करने से पहले यह कोड कॉपी करें। अगर Funny Room पहले से इंस्टॉल है, तो उसे खोलें।",
    "انسخ هذا الرمز قبل التنزيل، أو افتح Funny Room إذا كان مثبّتًا بالفعل."
  ],
  [
    "invite.dynamicCopied",
    "Invite code copied.",
    "आमंत्रण कोड कॉपी हो गया।",
    "تم نسخ رمز الدعوة."
  ],
  [
    "invite.dynamicCopyFailure",
    "Copy is unavailable here. Select and copy the invite code manually.",
    "यहाँ अपने आप कॉपी नहीं हो सका। आमंत्रण कोड चुनकर खुद कॉपी करें।",
    "النسخ غير متاح هنا. حدّد رمز الدعوة وانسخه يدويًا."
  ],
  [
    "platform.noteAndroid",
    "On Android? Get Funny Room from Google Play.",
    "Android इस्तेमाल करते हैं? Google Play से Funny Room पाएँ।",
    "تستخدم Android؟ نزّل Funny Room من Google Play."
  ],
  [
    "platform.noteApple",
    "On iPhone or iPad? This version is not available yet.",
    "iPhone या iPad इस्तेमाल करते हैं? यह संस्करण अभी उपलब्ध नहीं है।",
    "تستخدم iPhone أو iPad؟ هذا الإصدار غير متاح حاليًا."
  ],
  [
    "platform.noteDesktop",
    "For Android phones and tablets · Google Play",
    "Android फ़ोन और टैबलेट के लिए · Google Play",
    "لهواتف وأجهزة Android اللوحية · Google Play"
  ],
  [
    "share.copied",
    "Download link copied.",
    "डाउनलोड लिंक कॉपी हो गया।",
    "تم نسخ رابط التنزيل."
  ],
  [
    "share.failed",
    "Could not share. Use your browser’s Share option.",
    "साझा नहीं हो सका। अपने ब्राउज़र का «साझा करें» विकल्प इस्तेमाल करें।",
    "تعذّرت المشاركة. استخدم خيار المشاركة في متصفحك."
  ],
  ["catalogue.seller.title","Normal Coin Seller packages","सामान्य कॉइन सेलर पैकेज","باقات بائع العملات العادي"],
  ["catalogue.merchant.title","Merchant packages","मर्चेंट पैकेज","باقات التاجر"],
  ["catalogue.seller.intro","For approved applicants aged 18 or over. Confirm availability before paying. Packages require verified payment and owner approval. Bonuses do not stack automatically. Package rate: $1 = 1,000,000 base coins.","18 साल या उससे अधिक उम्र के मंज़ूर आवेदकों के लिए। भुगतान से पहले उपलब्धता की पुष्टि करें। पैकेज के लिए भुगतान का सत्यापन और ओनर की मंज़ूरी ज़रूरी है। बोनस अपने-आप नहीं जुड़ते। पैकेज दर: $1 = 1,000,000 बेस कॉइन।","للمتقدمين المعتمدين من عمر 18 عامًا فأكثر. تحقّق من التوفّر قبل الدفع. تتطلب الباقات التحقق من الدفع وموافقة المالك. لا تُجمع المكافآت تلقائيًا. سعر الباقة: دولار واحد = 1,000,000 عملة أساسية."],
  ["catalogue.seller.deposit","Normal Coin Seller minimum: $500. No separate security deposit.","सामान्य कॉइन सेलर के लिए न्यूनतम $500 है। अलग सुरक्षा जमा नहीं है।","الحد الأدنى لبائع العملات العادي 500 دولار. ولا يوجد تأمين منفصل."],
  ["catalogue.merchant.term1","A $500 security deposit is separate from the package price. Paying the deposit does not credit Coins or bonuses.","$500 की सुरक्षा जमा पैकेज की कीमत से अलग है। जमा भरने पर कॉइन या बोनस नहीं मिलते।","مبلغ التأمين البالغ 500 دولار منفصل عن سعر الباقة. لا يضيف دفع التأمين عملات أو مكافآت."],
  ["catalogue.merchant.term2","When the Merchant account is closed, any eligible balance remaining after deductions for verified customer claims is returned in Coins, not cash.","मर्चेंट खाता बंद होने पर, ग्राहकों के सत्यापित दावों की कटौती के बाद बची पात्र रकम कॉइन में लौटाई जाती है, नकद में नहीं।","عند إغلاق حساب التاجر، يُعاد أي رصيد مؤهل متبقٍ بعد خصم مطالبات العملاء التي جرى التحقق منها على شكل عملات، لا نقدًا."],
  ["catalogue.merchant.term3","Confirm the total upfront cost and written terms before paying.","भुगतान से पहले कुल शुरुआती खर्च और लिखित शर्तों की पुष्टि करें।","تحقّق من إجمالي التكلفة الأولية والشروط المكتوبة قبل الدفع."],
  ["catalogue.pack.usd","Package $ (USD)","पैकेज $ (USD)","الباقة $ (USD)"],
  ["catalogue.pack.base","Base Coins","बेस कॉइन","العملات الأساسية"],
  ["catalogue.pack.bonus","Bonus Coins (rate)","बोनस कॉइन (दर)","العملات الإضافية (النسبة)"],
  ["catalogue.pack.total","Total Coins","कुल कॉइन","إجمالي العملات"],
  ["catalogue.room.catalogue","Weekly Room Reward tiers","साप्ताहिक रूम रिवॉर्ड के स्तर","شرائح مكافآت الغرف الأسبوعية"],
  ["catalogue.room.tier","Tier","स्तर","الشريحة"],
  ["catalogue.room.target","Weekly Gift Coins","साप्ताहिक गिफ्ट कॉइन","عملات الهدايا الأسبوعية"],
  ["catalogue.room.reward","Reward Coins","इनाम के कॉइन","عملات المكافأة"],
  ["catalogue.room.rules","When the program is enabled, only eligible, unreversed gifts in that week count. The reward is 10% of the highest fully completed tier, not the sum of tiers. Targets reset weekly; settlement follows the week's close.","कार्यक्रम चालू होने पर उसी हफ़्ते के पात्र गिफ्ट गिने जाते हैं, जो वापस नहीं लिए गए हों। इनाम सबसे ऊँचे पूरे किए गए स्तर का 10% है, सभी स्तरों का जोड़ नहीं। लक्ष्य हर हफ़्ते रीसेट होते हैं और हफ़्ता बंद होने के बाद निपटान होता है।","عند تفعيل البرنامج تُحتسب الهدايا المؤهلة التي لم تُعكس خلال الأسبوع نفسه. المكافأة 10% من أعلى شريحة مكتملة بالكامل، وليست مجموع الشرائح. تُعاد الأهداف أسبوعيًا وتتم التسوية بعد إغلاق الأسبوع."],
  ["catalogue.room.extra","Beyond 500 million, each additional full 100 million counts. For example, 550 million earns 50 million; 600 million earns 60 million.","50 करोड़ के बाद हर अतिरिक्त पूरे 10 करोड़ गिने जाते हैं। उदाहरण: 55 करोड़ पर 5 करोड़ इनाम और 60 करोड़ पर 6 करोड़ इनाम।","بعد 500 مليون، تُحتسب كل 100 مليون إضافية مكتملة. مثلًا، 550 مليونًا تعطي 50 مليونًا؛ و600 مليون تعطي 60 مليونًا."]
];
export const LANDING_COPY = Object.freeze(Object.fromEntries(definitions.map(([key,en,hi,ar])=>[key,Object.freeze({en,hi,ar})])));
const byEnglish = new Map(definitions.map(([key,en])=>[en,key]));
for(const [text,key] of Object.entries({"Document language":"policies.language","The selector changes the linked documents only. Directory summaries are in English.":"policies.languageNote"}))byEnglish.set(text,key);
export const invariantLandingText=Object.freeze(["FUNNY ROOM","↗","↘","Android","English","हिन्दी","العربية","BD","BDM","officialavora7@gmail.com"]);
export const normalizedLandingText=value=>String(value??'').trim().replace(/\s+/gu,' ');
export const landingLocaleKey=value=>byEnglish.get(normalizedLandingText(value));
export const landingLocale=value=>value==='hi'||value==='ar'?value:'en';
export const landingText=(key,language)=>LANDING_COPY[key]?.[landingLocale(language)]??null;
const stateKey='funny-room.public-policy-document-language.v1';
export function mountLandingLocale({doc,win,picker}){
 if(!doc.body||!doc.createTreeWalker||!picker)return null;
 const originals=[];
 const acceptedText=(value)=>landingLocaleKey(value);
 const walker=doc.createTreeWalker(doc.body,4); // Text nodes only; preserves SVGs, controls and safe native form values.
 for(let node=walker.nextNode();node;node=walker.nextNode()){
  if(node.parentElement?.closest('script,style,option,#copy-status,#code-note'))continue;
  const raw=node.nodeValue,key=acceptedText(raw); 
  if(!key)continue;
  const lead=raw.match(/^\s*/u)[0],trail=raw.match(/\s*$/u)[0];
  originals.push({key,set:value=>{node.nodeValue=lead+value+trail;}});
 }
 for(const element of doc.querySelectorAll('[aria-label],[alt],meta[content]')){
  for(const attr of (element.tagName==='META'?['content']:['aria-label','alt'])){
   const key=acceptedText(element.getAttribute(attr));
   if(key)originals.push({key,set:value=>element.setAttribute(attr,value)});
  }
 }
 const titleKey=acceptedText(doc.title);
 if(titleKey)originals.push({key:titleKey,set:value=>{doc.title=value;}});
 const note=doc.getElementById('code-note'),status=doc.getElementById('copy-status');
 const dynamicKeys=new WeakMap();
 const applyDynamic=(element,language)=>{
  if(!element)return;
  const raw=normalizedLandingText(element.textContent);
  if(!raw){dynamicKeys.delete(element);return;}
  const saved=dynamicKeys.get(element);
  const key=acceptedText(raw)??(saved?.text===raw?saved.key:null);
  if(!key)return;
  const next=landingText(key,language);
  dynamicKeys.set(element,{key,text:next});
  if(raw!==next)element.textContent=next;
 };
 const download=doc.getElementById('android-download');
 let badge=null;
 if(download){badge=doc.createElement('span');badge.className='store-label-localized';badge.hidden=true;download.appendChild(badge);}
 const apply=()=>{
  const language=landingLocale(picker.value);
  if(picker.value!==language)picker.value=language;
  doc.documentElement.lang=language;
  doc.documentElement.dir=language==='ar'?'rtl':'ltr';
  doc.body.dataset.landingLocale=language;
  for(const {key,set} of originals){const text=landingText(key,language);if(text)set(text);}
  for(const element of [note,status])applyDynamic(element,language);
  if(badge){
   const local=language!=='en';
   badge.hidden=!local;badge.textContent=local?(landingText('android.badge',language)??''):'';
   const image=download.querySelector('img');
   if(image){
    if(local)image.setAttribute('aria-hidden','true');
    else image.removeAttribute('aria-hidden');
   }
  }
  try{win.localStorage?.setItem(stateKey,language);}catch{}
  return language;
 };
 try{const saved=win.localStorage?.getItem(stateKey);if(saved)picker.value=landingLocale(saved);}catch{}
 apply();
 const MO=win.MutationObserver;
 if(typeof MO==='function'){
  const observer=new MO(()=>{
   const current=landingLocale(picker.value);
   for(const element of [note,status])applyDynamic(element,current);
  });
  for(const node of [note,status])if(node)observer.observe(node,{characterData:true,childList:true,subtree:true});
 }
 return {apply};
}
