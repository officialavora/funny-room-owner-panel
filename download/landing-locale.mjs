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
  ["invite.inviter","Inviter","इनवाइटर","صاحب الدعوة"],
  ["invite.inviterPlaceholder","Enter inviter code","इनवाइटर कोड डालें","أدخل رمز صاحب الدعوة"],
  ["invite.useCode","Use invite code","इनवाइट कोड इस्तेमाल करें","استخدم رمز الدعوة"],
  ["invite.inviterNote","This selects the inviter code for download or sign-up. The account is linked only in Funny Room after eligibility checks.","यह डाउनलोड या साइन अप के लिए इनवाइटर कोड चुनता है। पात्रता जाँच के बाद ही Funny Room में खाता जुड़ता है।","يحدد هذا رمز صاحب الدعوة للتنزيل أو التسجيل. لا يربط الحساب إلا داخل Funny Room بعد التحقق من الأهلية."],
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
    "rewards.cashbackMenu",
    "Sender Cashback",
    "सेंडर कैशबैक",
    "استرداد المرسل"
  ],
  [
    "rewards.cashback",
    "Sender 10% Cashback",
    "सेंडर 10% कैशबैक",
    "استرداد المرسل 10%"
  ],
  [
    "rewards.recharge",
    "First Recharge Rewards",
    "पहले रिचार्ज के इनाम",
    "مكافآت الشحن الأول"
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
  ["rewards.ranking","Monthly Recharge Reward","मासिक रिचार्ज रिवॉर्ड","مكافأة الشحن الشهرية"],
  [
    "rewards.roomCopy",
    "Room Rewards recognize eligible room gift activity. Coin rewards follow completed milestones; weekly rank frames are a separate award.",
    "रूम रिवॉर्ड पात्र रूम गिफ्ट गतिविधि के लिए हैं। कॉइन रिवॉर्ड पूरे किए गए लक्ष्य पर मिलते हैं; साप्ताहिक रैंक फ़्रेम अलग इनाम है।",
    "تكافئ جوائز الغرفة نشاط الهدايا المؤهل داخل الغرفة. تتبع مكافآت العملات الأهداف المكتملة، وإطارات الترتيب الأسبوعية جائزة منفصلة."
  ],
  [
    "rewards.welcomeCopy",
    "Eligible new accounts can receive a one-time signup reward of 10,000 Coins.",
    "पात्र नए खातों को साइनअप पर एक बार 10,000 कॉइन मिल सकते हैं।",
    "يمكن للحسابات الجديدة المؤهلة الحصول على 10,000 عملة مرة واحدة عند التسجيل."
  ],
  [
    "rewards.checkInCopy",
    "Daily Check-In rewards follow the seven successful check-ins below.",
    "डेली चेक-इन के इनाम नीचे दिए सात सफल चेक-इन के क्रम में मिलते हैं।",
    "تُمنح مكافآت تسجيل الحضور اليومي وفق تسلسل عمليات تسجيل الحضور السبع الناجحة أدناه."
  ],
  [
    "rewards.tasksCopy",
    "To claim a task reward, complete 60 verified minutes on an unmuted mic in your own room on that Saudi calendar day. Task availability may vary in the app.",
    "टास्क का इनाम क्लेम करने के लिए सऊदी समय के उसी कैलेंडर दिन अपने रूम में अनम्यूट माइक पर 60 सत्यापित मिनट पूरे करें। ऐप में उपलब्ध टास्क अलग हो सकते हैं।",
    "للمطالبة بمكافأة مهمة، أكمل 60 دقيقة موثّقة بميكروفون غير مكتوم في غرفتك خلال اليوم التقويمي نفسه بتوقيت السعودية. قد يختلف توفر المهام في التطبيق."
  ],
  [
    "rewards.giftsCopy",
    "Gift rewards are separate from sending ordinary gifts. Only the gifts and actions listed in an active event count. Task Gift rewards are not currently active.",
    "गिफ्ट रिवॉर्ड सामान्य गिफ्ट भेजने से अलग हैं। केवल चालू इवेंट में बताए गए गिफ्ट और गतिविधियाँ गिनी जाती हैं। Task Gift रिवॉर्ड अभी चालू नहीं हैं।",
    "مكافآت الهدايا منفصلة عن إرسال الهدايا العادية. لا تُحتسب إلا الهدايا والإجراءات المحددة في فعالية نشطة. مكافآت هدايا المهام غير مفعّلة حاليًا."
  ],
  ["rewards.cashbackEligibility","Self-gifts, received gifts and reversed gifts do not qualify. Cashback is not cash.","खुद को भेजे गए, प्राप्त किए गए और वापस लिए गए गिफ्ट पात्र नहीं हैं। कैशबैक नकद नहीं है।","لا تُحتسب الهدايا المرسلة إلى نفسك أو المستلمة أو التي عُكست. الاسترداد ليس نقدًا."],
  ["rewards.cashbackChecking","Checking the current Sender Cashback policy.","मौजूदा Sender Cashback नियम जाँचा जा रहा है।","جارٍ التحقق من سياسة استرداد المرسل الحالية."],
  ["rewards.weeklyStar","Weekly Star","वीकली स्टार","نجمة الأسبوع"],
  ["rewards.weeklyStarCopy","Weekly Star is designed as a separate weekly receiving ranking for each designated gift, without combining scores across different gifts. The weekly reset is Monday 00:00, Riyadh time. No active Weekly Star gift list or reward amounts are currently published.","Weekly Star में हर चुने गए गिफ्ट की अलग साप्ताहिक Receiving रैंकिंग की व्यवस्था है। अलग-अलग गिफ्ट के स्कोर नहीं जोड़े जाते। रीसेट सोमवार 00:00 रियाद समय पर है। अभी सक्रिय गिफ्ट सूची या इनाम की रकम प्रकाशित नहीं है।","صُمم ترتيب نجمة الأسبوع ليكون ترتيب استلام أسبوعيًا مستقلاً لكل هدية محددة، دون جمع نقاط الهدايا المختلفة. إعادة الضبط الاثنين 00:00 بتوقيت الرياض. لا توجد حاليًا قائمة هدايا أو مبالغ مكافآت نشطة منشورة."],
  ["rewards.svip","SVIP Rewards","एसवीआईपी रिवॉर्ड","مكافآت SVIP"],
  ["rewards.svipSummary","SVIP is separate from VIP recharge progression. Only active, tier-specific benefits shown here are available. See the SVIP centre before purchase.","SVIP, VIP रिचार्ज प्रोग्रेशन से अलग है। सिर्फ़ यहाँ दिखे सक्रिय स्तर-विशेष लाभ उपलब्ध हैं। खरीद से पहले SVIP Centre देखें।","SVIP منفصل عن تقدّم VIP عبر الشحن. تتوفر فقط المزايا النشطة الخاصة بكل مستوى والمعروضة هنا. راجع مركز SVIP قبل الشراء."],
  ["rewards.svipChecking","Checking the current SVIP catalogue.","मौजूदा SVIP कैटलॉग जाँचा जा रहा है।","جارٍ التحقق من كتالوج SVIP الحالي."],
  ["rewards.svipCatalogue","SVIP tier catalogue","SVIP स्तर कैटलॉग","كتالوج مستويات SVIP"],
  ["rewards.luckyGift","Lucky Gift Policy","लकी गिफ्ट पॉलिसी","سياسة هدايا الحظ"],
  ["rewards.luckyGiftCopy","Lucky Gifts use server-controlled random outcomes for each gift unit. The default winning chance is 10%, with a 90% chance of no Coin return. A win returns Coins to the sender, not cash; the multiplier varies. No win or specific return is guaranteed. The current rules for a particular gift can change.","लकी गिफ्ट की प्रत्येक इकाई का परिणाम सर्वर द्वारा नियंत्रित यादृच्छिक संभावना पर निर्भर है। डिफ़ॉल्ट जीतने की संभावना 10% और कॉइन वापस न मिलने की संभावना 90% है। जीत पर भेजने वाले को कॉइन मिलते हैं, नकद नहीं; गुणक अलग हो सकता है। किसी जीत या निश्चित वापसी की गारंटी नहीं है। किसी विशेष गिफ्ट के मौजूदा नियम बदल सकते हैं।","تعتمد كل وحدة من هدايا الحظ على نتيجة عشوائية يتحكم بها الخادم. فرصة الفوز الافتراضية هي 10%، واحتمال عدم استرداد أي عملات هو 90%. يمنح الفوز المرسل عملات لا نقدًا، ويختلف المضاعف. لا يوجد ضمان للفوز أو لاسترداد مبلغ محدد. قد تتغير القواعد السارية لهدية بعينها."],
  ["rewards.luckyGiftCount","Under the verified current global salary rule, eligible Lucky Gift activity counts at 10% of original gift value, not 100%. Accepted Lucky Gifts do not award Diamonds. Lucky Gifts do not qualify for Sender Cashback. Other reward and ranking counts follow their own eligible activity rules.","सत्यापित मौजूदा ग्लोबल सैलरी नियम में पात्र लकी गिफ्ट गतिविधि की मूल कीमत का 10% गिना जाता है, 100% नहीं। सफलतापूर्वक भेजे गए लकी गिफ्ट से डायमंड नहीं मिलते। लकी गिफ्ट Sender Cashback के पात्र नहीं हैं। अन्य रिवॉर्ड और रैंकिंग में उनके अपने पात्र गतिविधि नियम लागू होते हैं।","وفق قاعدة الراتب العالمية الحالية التي تم التحقق منها، يُحتسب النشاط المؤهل لهدايا الحظ بنسبة 10% من القيمة الأصلية للهدية، لا بنسبة 100%. لا تمنح هدايا الحظ المقبولة ألماسًا. هدايا الحظ غير مؤهلة لاسترداد المرسل. تتبع المكافآت والتصنيفات الأخرى قواعد النشاط المؤهل الخاصة بها."],
  [
    "rewards.rechargeCopy",
    "First Recharge counts eligible verified paid recharge toward cumulative milestones. One lifetime claim uses the highest eligible tier; tiers do not stack. Revoked or invalid payments do not count.",
    "पहले रिचार्ज में पात्र, सत्यापित और भुगतान किए गए रिचार्ज कुल लक्ष्य में गिने जाते हैं। एक बार, खाते के पूरे जीवनकाल में, सबसे ऊँचे पात्र स्तर का इनाम क्लेम कर सकते हैं; स्तरों के इनाम जुड़ते नहीं हैं। रद्द या अमान्य भुगतान नहीं गिने जाते।",
    "يحتسب الشحن الأول عمليات الشحن المدفوعة المؤهلة والموثّقة ضمن الشرائح التراكمية. يُسمح بمطالبة واحدة طوال عمر الحساب حسب أعلى شريحة مؤهلة، ولا تُجمع الشرائح. لا تُحتسب المدفوعات الملغاة أو غير الصالحة."
  ],
  ["rewards.inviteCopy","Open Invite Friends in Funny Room to find your own invite code, Who Invited You and Invited by You. An eligible new account can link to its inviter once. Sharing a code alone does not grant Coins. When published, the invite-sharing task awards one noncash Football per day after review; a new direct member who links within 24 hours and verifies email within three days qualifies for two free Stars spins; a direct member linked within 24 hours who completes 15 continuous verified microphone minutes in a public unlocked room within three days qualifies for one free Stars spin. These are separate task rewards, available only when their task is active. No current invite Coin reward amount is listed here.","अपना इनवाइट कोड, आपको किसने इनवाइट किया और आपने किसे इनवाइट किया, यह देखने के लिए Funny Room में Invite Friends खोलें। पात्र नया खाता अपने इनवाइट भेजने वाले से एक बार जुड़ सकता है। सिर्फ़ कोड शेयर करने से कॉइन नहीं मिलते। टास्क प्रकाशित होने पर: दैनिक इनवाइट शेयर करने पर समीक्षा के बाद एक गैर-नकद फ़ुटबॉल; 24 घंटे के अंदर जुड़ने और तीन दिनों के अंदर ईमेल सत्यापित करने वाले सीधे नए सदस्य पर दो मुफ़्त Stars स्पिन; 24 घंटे के अंदर जुड़ने और तीन दिनों के अंदर सार्वजनिक, खुले रूम में 15 लगातार सत्यापित माइक्रोफ़ोन मिनट पूरे करने वाले सीधे सदस्य पर एक मुफ़्त Stars स्पिन। ये अलग टास्क इनाम हैं और संबंधित टास्क चालू होने पर ही उपलब्ध हैं। यहाँ वर्तमान इनवाइट कॉइन इनाम की कोई रकम सूचीबद्ध नहीं है।","افتح Invite Friends في Funny Room لمعرفة رمز دعوتك ومن دعاك ومن دعوتهم. يمكن ربط الحساب الجديد المؤهل بصاحب الدعوة مرة واحدة. مشاركة الرمز وحدها لا تمنح عملات. عند نشر المهام: كرة قدم واحدة غير نقدية يوميًا لمشاركة الدعوة بعد المراجعة؛ ودورتان مجانيتان بعجلة النجوم للعضو الجديد المدعو مباشرة الذي يرتبط خلال 24 ساعة ويوثّق بريده الإلكتروني خلال ثلاثة أيام؛ ودورة مجانية واحدة بعجلة النجوم للعضو المدعو مباشرة الذي يرتبط خلال 24 ساعة ويُكمل 15 دقيقة متواصلة موثّقة على الميكروفون في غرفة عامة مفتوحة خلال ثلاثة أيام. هذه مكافآت مهام منفصلة ولا تتوفر إلا عند تفعيل المهمة المعنية. لا يوجد مبلغ حالي لمكافأة الدعوة بالعملات مدرج هنا."],
  [
    "rewards.birthdayCopy",
    "Birthday rewards apply only when separately published. There is no standalone birthday reward currently shown. Purchasing a birthday banner is not a reward.",
    "जन्मदिन के इनाम तभी लागू होते हैं जब अलग से प्रकाशित किए जाएँ। फ़िलहाल कोई अलग जन्मदिन का इनाम नहीं दिखाया गया है। जन्मदिन का बैनर खरीदना इनाम नहीं है।",
    "تُطبق مكافآت عيد الميلاد فقط عند نشرها بصورة منفصلة. لا تُعرض حاليًا مكافأة مستقلة لعيد الميلاد. شراء لافتة عيد ميلاد ليس مكافأة."
  ],
  ["rewards.rankingCopy","This monthly reward is separate from First Recharge.","यह मासिक रिवॉर्ड First Recharge से अलग है।","هذه المكافأة الشهرية منفصلة عن مكافأة أول شحن."],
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
  ["catalogue.pack.usd","Package $ (USD)","पैकेज $ (USD)","الباقة $ (USD)"],
  ["catalogue.pack.base","Base Coins","बेस कॉइन","العملات الأساسية"],
  ["catalogue.pack.bonus","Bonus Coins (rate)","बोनस कॉइन (दर)","العملات الإضافية (النسبة)"],
  ["catalogue.pack.total","Total Coins","कुल कॉइन","إجمالي العملات"],
  ["catalogue.room.catalogue","Room Reward tiers","रूम रिवॉर्ड के स्तर","شرائح مكافآت الغرف"],
  ["catalogue.room.tier","Tier","स्तर","الشريحة"],
  ["catalogue.room.target","Gift Coins in reward period","रिवॉर्ड अवधि के गिफ्ट कॉइन","عملات الهدايا خلال فترة المكافآت"],
  ["catalogue.room.reward","Reward Coins","इनाम के कॉइन","عملات المكافأة"],
  ["catalogue.room.rules","When the program is enabled, only eligible, unreversed gifts in the current reward period count. The reward is 10% of the highest fully completed tier, not the sum of tiers. Targets reset at each reward period; settlement follows its close.","कार्यक्रम चालू होने पर मौजूदा रिवॉर्ड अवधि के पात्र गिफ्ट गिने जाते हैं, जो वापस नहीं लिए गए हों। इनाम सबसे ऊँचे पूरे किए गए स्तर का 10% है, सभी स्तरों का जोड़ नहीं। लक्ष्य हर रिवॉर्ड अवधि पर रीसेट होते हैं और अवधि बंद होने के बाद निपटान होता है।","عند تفعيل البرنامج تُحتسب الهدايا المؤهلة التي لم تُعكس خلال فترة المكافآت الحالية. المكافأة 10% من أعلى شريحة مكتملة بالكامل، وليست مجموع الشرائح. تُعاد الأهداف في كل فترة مكافآت وتتم التسوية بعد إغلاقها."],
  ["catalogue.room.extra","Beyond 500 million, each additional full 100 million counts. For example, 550 million earns 50 million; 600 million earns 60 million.","50 करोड़ के बाद हर अतिरिक्त पूरे 10 करोड़ गिने जाते हैं। उदाहरण: 55 करोड़ पर 5 करोड़ इनाम और 60 करोड़ पर 6 करोड़ इनाम।","بعد 500 مليون، تُحتسب كل 100 مليون إضافية مكتملة. مثلًا، 550 مليونًا تعطي 50 مليونًا؛ و600 مليون تعطي 60 مليونًا."],
  ["rewardDetail.checkCaption","Seven check-in rewards","सात चेक-इन के इनाम","مكافآت تسجيل الحضور السبع"],
  ["rewardDetail.checkStep","Successful check-in","सफल चेक-इन","تسجيل حضور ناجح"],
  ["rewardDetail.rechargeCaption","First Recharge milestones","पहले रिचार्ज के स्तर","شرائح الشحن الأول"],
  ["rewardDetail.rechargeCoins","Verified recharge (Coins)","सत्यापित रिचार्ज (कॉइन)","الشحن الموثّق (عملات)"],
  ["rewardDetail.task1","Newcomer (once): gain three followers for 10 Coins.","नए सदस्य (एक बार): तीन फ़ॉलोअर पाने पर 10 कॉइन।","للمنضمين الجدد (مرة واحدة): احصل على ثلاثة متابعين مقابل 10 عملات."],
  ["rewardDetail.task2","Newcomer (once): like Moments from three different members for one Chat Card.","नए सदस्य (एक बार): तीन अलग सदस्यों के Moments लाइक करने पर एक चैट कार्ड।","للمنضمين الجدد (مرة واحدة): أعجب بمنشورات اللحظات لثلاثة أعضاء مختلفين مقابل بطاقة دردشة واحدة."],
  ["rewardDetail.task3","Daily: publish a Moment for 100 Coins.","रोज़ाना: एक Moment पोस्ट करने पर 100 कॉइन।","يوميًا: انشر لحظة مقابل 100 عملة."],
  ["rewardDetail.task4","Daily: share a room for 100 Coins after review.","रोज़ाना: रूम शेयर करने पर समीक्षा के बाद 100 कॉइन।","يوميًا: شارك غرفة مقابل 100 عملة بعد المراجعة."],
  ["rewardDetail.task5","Daily: share the Funny Room invite for one Football after review.","रोज़ाना: Funny Room का इनवाइट शेयर करने पर समीक्षा के बाद एक फ़ुटबॉल।","يوميًا: شارك دعوة Funny Room مقابل كرة قدم واحدة بعد المراجعة."],
  ["rewardDetail.task6","Weekly: publish a share post and provide evidence for 2,000 Coins after review. One qualifying social channel per day, and one claim per channel per Riyadh calendar week.","साप्ताहिक: शेयर पोस्ट डालें और प्रमाण दें। समीक्षा के बाद 2,000 कॉइन। प्रति दिन एक पात्र सोशल चैनल और रियाद कैलेंडर के हर हफ़्ते में हर चैनल पर एक क्लेम।","أسبوعيًا: انشر منشور مشاركة وقدّم الدليل مقابل 2,000 عملة بعد المراجعة. قناة اجتماعية مؤهلة واحدة يوميًا ومطالبة واحدة لكل قناة في الأسبوع التقويمي بتوقيت الرياض."],
  ["rewards.spin","Daily Spin","डेली स्पिन","الدوران اليومي"],
  ["rewards.spinCopy","Where available, one free spin per Saudi calendar day awards Stars, not cash.","उपलब्ध होने पर सऊदी कैलेंडर के हर दिन एक मुफ़्त स्पिन मिलता है। इनाम स्टार्स हैं, नकद नहीं।","عند توفرها، تمنح دورة مجانية واحدة في كل يوم تقويمي بتوقيت السعودية نجومًا، لا نقدًا."],
  ["rewards.rocket","Rocket Rewards","रॉकेट रिवॉर्ड","مكافآت الصاروخ"],
  ["rewards.rocketCopy","Where enabled, Rocket automatically creates a Lucky Pocket. Each level divides the full Coin pool below into 60 random packets. The pool is not the amount paid to each person.","चालू होने पर Rocket अपने-आप एक Lucky Pocket बनाता है। हर स्तर में नीचे दी कुल कॉइन राशि 60 रैंडम पैकेट में बँटती है। यह राशि हर व्यक्ति को नहीं मिलती।","عند تفعيله، ينشئ الصاروخ جيب حظ تلقائيًا. يقسم كل مستوى إجمالي العملات الموضّح أدناه إلى 60 حصة عشوائية. الإجمالي ليس نصيب كل فرد."],
  ["rewards.family","Family Rewards","फ़ैमिली रिवॉर्ड","مكافآت العائلة"],
  ["rewards.familyCopy","When the Family ranking applies, a family needs at least 10,000,000 in eligible Coin contribution to qualify. A shared pool of 10% of the combined qualifying score of the top 10 families is allocated by rank to the leader and up to three contributors. Family Check-In and the Family Bag are separate features.","फ़ैमिली रैंकिंग लागू होने पर पात्रता के लिए कम से कम 10,000,000 कॉइन का पात्र योगदान चाहिए। शीर्ष 10 पात्र फ़ैमिली के कुल पात्र स्कोर का 10% साझा इनाम बनता है। यह रैंक के मुताबिक लीडर और अधिकतम तीन योगदानकर्ताओं में बाँटा जाता है। फ़ैमिली चेक-इन और फ़ैमिली बैग अलग फ़ीचर हैं।","عند تطبيق ترتيب العائلات، يلزم 10,000,000 عملة على الأقل من المساهمات المؤهلة. يُخصّص 10% من مجموع النقاط المؤهلة لأفضل عشر عائلات في رصيد مكافآت مشترك، ويُوزّع حسب الترتيب على القائد وما يصل إلى ثلاثة مساهمين. تسجيل حضور العائلة وحقيبة العائلة ميزتان منفصلتان."],
  ["rewards.cp","CP Rewards","CP रिवॉर्ड","مكافآت CP"],
  ["rewards.cpCopy","Checking current CP rewards…","मौजूदा CP रिवॉर्ड जाँचे जा रहे हैं…","جارٍ التحقق من مكافآت CP الحالية…"],
  ["rewardDetail.rocket0","Rocket Lucky Pocket levels","Rocket Lucky Pocket के स्तर","مستويات جيب حظ الصاروخ"],
  ["rewardDetail.rocket1","Rocket level","Rocket स्तर","مستوى الصاروخ"],
  ["rewardDetail.rocket2","Pool Coins","कुल कॉइन","إجمالي العملات"],
  ["rewardDetail.rocket3","Collection window (seconds)","लेने का समय (सेकंड)","مهلة الاستلام (ثانية)"],
  ["rewards.agency","Agency Rewards","एजेंसी रिवॉर्ड","مكافآت الوكالة"],
  ["rewards.agencyCopy","Agency Rewards are separate from regular agency commission. Agency ranking rewards apply only where an event publishes eligibility and prizes.","एजेंसी रिवॉर्ड नियमित एजेंसी कमीशन से अलग हैं। एजेंसी रैंकिंग का इनाम तभी लागू होता है जब इवेंट में पात्रता और इनाम प्रकाशित हों।","مكافآت الوكالة منفصلة عن العمولة العادية. تُطبّق مكافآت ترتيب الوكالات فقط عندما تنشر الفعالية شروط الأهلية والجوائز."],
  ["rewards.agencyLink","See Agency commission policy","एजेंसी कमीशन पॉलिसी देखें","عرض سياسة عمولة الوكالة"],
  ["rewards.bd","BD Rewards","BD रिवॉर्ड","مكافآت BD"],
  ["rewards.bdCopy","See BD Ranking in the app for any published rewards. BD commission follows its own policy.","प्रकाशित इनामों के लिए ऐप में BD Ranking देखें। BD कमीशन की अपनी पॉलिसी है।","راجع ترتيب BD في التطبيق لمعرفة أي مكافآت منشورة. تخضع عمولة BD لسياستها الخاصة."],
  ["rewards.bdLink","See BD commission policy","BD कमीशन पॉलिसी देखें","عرض سياسة عمولة BD"],
  ["rewards.pk","PK Rewards","PK रिवॉर्ड","مكافآت PK"],
  ["rewards.pkCopy","No separate PK reward is currently listed. Taking part in a Room PK challenge does not automatically earn a reward.","फ़िलहाल अलग PK रिवॉर्ड सूची में नहीं है। रूम PK चैलेंज में भाग लेने से अपने-आप इनाम नहीं मिलता।","لا تُعرض حاليًا مكافأة مستقلة لتحديات PK. المشاركة في تحدي PK داخل الغرفة لا تمنح مكافأة تلقائيًا."],
  ["rewards.agencyWeeklyRules","The published weekly Agency ranking requires at least 250,000,000 qualifying score. The listed rank rewards are not automatic payments.","प्रकाशित साप्ताहिक एजेंसी रैंकिंग के लिए कम से कम 25 करोड़ पात्र स्कोर चाहिए। नीचे दिए रैंक इनाम अपने-आप भुगतान नहीं हैं।","يتطلّب ترتيب الوكالات الأسبوعي المنشور 250,000,000 نقطة مؤهلة على الأقل. المكافآت المدرجة حسب الترتيب ليست مدفوعات تلقائية."],
  ["rewards.agencyWeeklyCaption","Weekly Agency ranking rewards","साप्ताहिक एजेंसी रैंकिंग इनाम","مكافآت ترتيب الوكالات الأسبوعي"],
  ["rewards.agencyWeeklyRank","Rank","रैंक","الترتيب"],
  ["rewards.follow","Follow Rewards","फ़ॉलो रिवॉर्ड","مكافآت المتابعة"],
  ["rewards.followCopy","Following someone does not itself earn a reward.","किसी को फ़ॉलो करने से अपने-आप इनाम नहीं मिलता।","متابعة شخص لا تمنح مكافأة بحد ذاتها."],
  ["rewards.followLink","See the followers task","फ़ॉलोअर वाला टास्क देखें","عرض مهمة المتابعين"],
  ["rewards.game","Game Rewards","गेम रिवॉर्ड","مكافآت الألعاب"],
  ["rewards.gameCopy","Open Games in Funny Room to find available practice modes. Practice modes do not award wallet prizes. A separate game reward is available only under a published reward programme that states the eligibility and amount. No separate game prize amount is currently listed here.","उपलब्ध प्रैक्टिस मोड देखने के लिए Funny Room में Games खोलें। प्रैक्टिस मोड में वॉलेट का इनाम नहीं मिलता। अलग गेम रिवॉर्ड केवल उस प्रकाशित रिवॉर्ड कार्यक्रम में उपलब्ध है जिसमें पात्रता और रकम बताई गई हो। यहाँ अभी किसी अलग गेम इनाम की रकम सूचीबद्ध नहीं है।","افتح Games في Funny Room لمعرفة أوضاع التدريب المتاحة. لا تمنح أوضاع التدريب جوائز للمحفظة. لا تتوفر مكافأة لعبة منفصلة إلا ضمن برنامج مكافآت منشور يحدد شروط الأهلية والمبلغ. لا يوجد حاليًا مبلغ لجائزة لعبة منفصلة مدرج هنا."],
  ["role.hostCounting1","Normal Gift Counting: 100%.","सामान्य गिफ्ट गणना: 100%।","احتساب الهدايا العادية: 100%."],
  ["role.hostCounting2","Lucky Gift Counting: 10%","लकी गिफ्ट गणना: 10%","احتساب هدايا الحظ: 10%"],
  ["role.hostCounting3","Diamond-to-Coin Exchange: 10%.","डायमंड-से-कॉइन एक्सचेंज: 10%।","تحويل الماس إلى عملات: 10%."],
  ["role.hostSalaryHeading","Host Policy","होस्ट पॉलिसी","سياسة المضيف"],
  ["role.bdPolicyHeading","BD Policy","BD पॉलिसी","سياسة BD"],
  ["role.bdmPolicyHeading","BDM Policy","BDM पॉलिसी","سياسة BDM"],
  ["rewardDetail.cp.caption","CP rank rewards per partner","CP रैंक इनाम प्रति पार्टनर","مكافآت ترتيب CP لكل شريك"],
  ["rewardDetail.cp.points","VIP points","VIP पॉइंट","نقاط VIP"],
  ["rewardDetail.cp.badge","Badge and frame","बैज और फ़्रेम","الشارة والإطار"],
  ["rewardDetail.cp.vehicle","Vehicle","वाहन","المركبة"],
  ["rewardDetail.cp.days","7 days","7 दिन","7 أيام"],
  ["rewardDetail.cp.none","None","नहीं","لا توجد"],
  ["rewardDetail.rechargeRanking0","Monthly Recharge Reward tiers","मासिक रिचार्ज रिवॉर्ड के स्तर","شرائح مكافأة الشحن الشهرية"],
  ["rewardDetail.rechargeRanking1","Eligible paid USD recharges are added together for each calendar month (Riyadh time). The claim amount is the Coin reward for the highest qualifying tier minus any Coins already granted under this reward that month. Tiers do not stack.","रियाद समय के हर कैलेंडर महीने में पात्र, भुगतान किए गए USD रिचार्ज जोड़े जाते हैं। क्लेम की रकम सबसे ऊँचे पात्र स्तर के कॉइन में से उसी महीने इस रिवॉर्ड में पहले मिले कॉइन घटाकर निकलती है। स्तरों के इनाम नहीं जुड़ते।","تُجمع عمليات الشحن المؤهلة المدفوعة بالدولار لكل شهر تقويمي بتوقيت الرياض. مبلغ المطالبة هو مكافأة أعلى شريحة مؤهلة بالعملات، بعد خصم ما مُنح مسبقًا من هذه المكافأة في الشهر نفسه. لا تُجمع مكافآت الشرائح."],
  ["rewardDetail.rechargeRanking2","Eligible monthly recharge ($ USD)","पात्र मासिक रिचार्ज ($ USD)","الشحن الشهري المؤهّل ($ USD)"],
  ["rewardDetail.rechargeRanking3","Reward (Coins)","इनाम (कॉइन)","المكافأة (عملات)"],
  ["rewards.rankingRelatedLabel","Related ranking rewards","संबंधित रैंकिंग रिवॉर्ड","مكافآت الترتيب ذات الصلة"],
  ["rewardCard.room-rewards","10% of highest completed tier","सबसे ऊँचे पूरे लक्ष्य का 10%","10% من أعلى شريحة مكتملة"],
  ["rewardCard.reward-welcome","10,000 Coins once","एक बार 10,000 कॉइन","10,000 عملة مرة واحدة"],
  ["rewardCard.reward-check-in","500–10,000 Coins","500–10,000 कॉइन","500–10,000 عملة"],
  ["rewardCard.reward-tasks","Followers: 10 Coins · Other tasks: 100–2,000 Coins, Chat Card or Football","फ़ॉलोअर: 10 कॉइन · अन्य टास्क: 100–2,000 कॉइन, चैट कार्ड या फ़ुटबॉल","المتابعون: 10 عملات · مهام أخرى: 100–2,000 عملة أو بطاقة دردشة أو كرة قدم"],
  ["rewardCard.reward-gifts","Active event rules · amount varies","चालू इवेंट के नियम · रकम अलग","قواعد الفعالية النشطة · يختلف المقدار"],
  ["rewardCard.reward-cashback","10% in Coins on eligible normal gifts","पात्र सामान्य गिफ्ट पर 10% कॉइन","10% عملات على الهدايا العادية المؤهلة"],
  ["rewardCard.reward-recharge","10,000–1,000,000 Coins","10,000–1,000,000 कॉइन","10,000–1,000,000 عملة"],
  ["rewardCard.reward-invite","Invite Friends · see eligibility and reward rules","Invite Friends · पात्रता और इनाम के नियम देखें","Invite Friends · راجع الأهلية وقواعد المكافآت"],
  ["rewardCard.reward-birthday","Published events only","केवल प्रकाशित इवेंट","الفعاليات المنشورة فقط"],
  ["rewardCard.reward-spin","Stars · one free spin per Saudi day where available","स्टार्स · उपलब्ध होने पर प्रतिदिन एक मुफ़्त स्पिन","نجوم · دورة مجانية يوميًا بتوقيت السعودية عند التوفر"],
  ["rewardCard.reward-rocket","100,000–500,000 Coins shared pool","100,000–500,000 कॉइन का साझा पूल","رصيد مشترك 100,000–500,000 عملة"],
  ["rewardCard.reward-family","10% shared pool · top 10 qualifying families","10% साझा पूल · शीर्ष 10 पात्र फ़ैमिली","10% رصيد مشترك · أفضل 10 عائلات مؤهلة"],
  ["rewardCard.reward-cp","10% split equally between partners","10% दोनों पार्टनर में बराबर","10% مقسمة بالتساوي بين الشريكين"],
  ["rewardCard.reward-agency","Rank 1–3: 10M / 5M / 2M Coins","रैंक 1–3: 10M / 5M / 2M कॉइन","المراكز 1–3: 10M / 5M / 2M عملة"],
  ["rewardCard.reward-bd","See published BD Ranking rewards in app","ऐप में प्रकाशित BD Ranking इनाम देखें","راجع مكافآت ترتيب BD المنشورة في التطبيق"],
  ["rewardCard.reward-pk","No separate reward currently listed","अलग इनाम अभी सूची में नहीं","لا تُعرض مكافأة مستقلة حاليًا"],
  ["rewardCard.reward-game","Games · practice and reward rules","Games · प्रैक्टिस और इनाम के नियम","Games · قواعد التدريب والمكافآت"]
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
 for(const element of doc.querySelectorAll('[aria-label],[alt],[placeholder],meta[content]')){
  for(const attr of (element.tagName==='META'?['content']:['aria-label','alt','placeholder'])){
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

