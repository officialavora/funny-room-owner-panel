// Funny Room landing only. The signed-off English copy keys this isolated surface.
const definitions = [
  ["qr.card", "Funny Room QR", "Funny Room का क्यूआर कोड", "رمز Funny Room","Funny Room کا QR کوڈ","Funny Room QR কোড","QR-код Funny Room","Kode QR Funny Room","Funny Room QR कोड","Funny Room QR kodu","Código QR de Funny Room"],
  ["qr.help", "Scan or save to share", "स्कैन करें या साझा करने के लिए सहेजें", "امسح الرمز أو احفظه للمشاركة","اسکین کریں یا شیئر کرنے کے لیے محفوظ کریں","স্ক্যান করুন অথবা শেয়ার করার জন্য সংরক্ষণ করুন","Отсканируйте или сохраните, чтобы поделиться","Pindai atau simpan untuk dibagikan","स्क्यान गर्नुहोस् वा साझेदारीका लागि सुरक्षित गर्नुहोस्","Taratın veya paylaşmak için kaydedin","Escanea o guarda para compartir"],
  ["qr.download", "Download Funny Room QR code", "Funny Room का क्यूआर कोड डाउनलोड करें", "نزّل رمز Funny Room","Funny Room کا QR کوڈ ڈاؤن لوڈ کریں","Funny Room QR কোড ডাউনলোড করুন","Скачать QR-код Funny Room","Unduh kode QR Funny Room","Funny Room QR कोड डाउनलोड गर्नुहोस्","Funny Room QR kodunu indirin","Descargar el código QR de Funny Room"],

  [
    "page.description",
    "Get Funny Room for Android on Google Play. See the current availability for iPhone and iPad, and contact Funny Room support.",
    "Android के लिए Funny Room Google Play से पाएँ। iPhone और iPad की उपलब्धता देखें और Funny Room सहायता से संपर्क करें।",
    "نزّل Funny Room لنظام Android من Google Play. تحقّق من توفره على iPhone وiPad وتواصل مع دعم Funny Room."
  ,"Android کے لیے Funny Room، Google Play سے حاصل کریں۔ iPhone اور iPad کی موجودہ دستیابی دیکھیں اور Funny Room سپورٹ سے رابطہ کریں۔","Google Play থেকে Android-এর জন্য Funny Room পান। iPhone ও iPad-এর বর্তমান উপলভ্যতা দেখুন এবং Funny Room সহায়তার সঙ্গে যোগাযোগ করুন।","Скачайте Funny Room для Android в Google Play. Узнайте о доступности для iPhone и iPad и свяжитесь со службой поддержки Funny Room.","Dapatkan Funny Room untuk Android di Google Play. Lihat ketersediaan saat ini untuk iPhone dan iPad serta hubungi dukungan Funny Room.","Android का लागि Funny Room Google Play बाट प्राप्त गर्नुहोस्। iPhone र iPad को हालको उपलब्धता हेर्नुहोस् र Funny Room सहायतासँग सम्पर्क गर्नुहोस्।","Android için Funny Room'u Google Play'den indirin. iPhone ve iPad için mevcut durumu kontrol edin ve Funny Room destek ekibiyle iletişime geçin.","Descarga Funny Room para Android desde Google Play. Consulta la disponibilidad actual para iPhone y iPad y ponte en contacto con el soporte de Funny Room."],
  [
    "page.socialTitle",
    "Funny Room · Download the app",
    "Funny Room · ऐप डाउनलोड करें",
    "Funny Room · تنزيل التطبيق"
  ,"Funny Room · ایپ ڈاؤن لوڈ کریں","Funny Room · অ্যাপ ডাউনলোড করুন","Funny Room · Скачать приложение","Funny Room · Unduh aplikasi","Funny Room · एप डाउनलोड गर्नुहोस्","Funny Room · Uygulamayı indirin","Funny Room · Descarga la aplicación"],
  [
    "page.socialDescription",
    "Get the official Android app, and find policies, safety and support.",
    "आधिकारिक Android ऐप डाउनलोड करें और नीतियाँ, सुरक्षा जानकारी व सहायता पाएँ।",
    "نزّل تطبيق Android الرسمي، واطّلع على السياسات ومعلومات السلامة والدعم."
  ,"سرکاری Android ایپ حاصل کریں اور پالیسیاں، تحفظ اور سپورٹ دیکھیں۔","অফিশিয়াল Android অ্যাপ পান, নীতিমালা, নিরাপত্তা ও সহায়তা দেখুন।","Скачайте официальное приложение Android и ознакомьтесь с правилами, безопасностью и поддержкой.","Dapatkan aplikasi Android resmi serta lihat kebijakan, keamanan, dan dukungan.","आधिकारिक Android एप प्राप्त गर्नुहोस् र नीतिहरू, सुरक्षा र सहायता हेर्नुहोस्।","Resmî Android uygulamasını indirin; kuralları, güvenliği ve desteği keşfedin.","Descarga la aplicación oficial de Android y consulta las políticas, la seguridad y el soporte."],
  [
    "brand.logo",
    "Funny Room app logo",
    "Funny Room ऐप का लोगो",
    "شعار تطبيق Funny Room"
  ,"Funny Room ایپ کا لوگو","Funny Room অ্যাপের লোগো","Логотип приложения Funny Room","Logo aplikasi Funny Room","Funny Room एपको लोगो","Funny Room uygulama logosu","Logotipo de la aplicación Funny Room"],
  [
    "page.title",
    "Funny Room · Get the app",
    "Funny Room · ऐप पाएँ",
    "Funny Room · احصل على التطبيق"
  ,"Funny Room · ایپ حاصل کریں","Funny Room · অ্যাপ পান","Funny Room · Скачать приложение","Funny Room · Dapatkan aplikasi","Funny Room · एप प्राप्त गर्नुहोस्","Funny Room · Uygulamayı indirin","Funny Room · Descarga la aplicación"],
  [
    "a11y.skip",
    "Skip to downloads",
    "सीधे डाउनलोड पर जाएँ",
    "انتقل إلى التنزيلات"
  ,"براہ راست ڈاؤن لوڈ پر جائیں","সরাসরি ডাউনলোডে যান","Перейти к загрузкам","Langsung ke unduhan","सीधै डाउनलोडमा जानुहोस्","İndirmelere geç","Ir a las descargas"],
  [
    "brand.home",
    "Funny Room home",
    "Funny Room का मुख्य पेज",
    "الصفحة الرئيسية لـ Funny Room"
  ,"Funny Room کا ہوم پیج","Funny Room হোমপেজ","Главная страница Funny Room","Beranda Funny Room","Funny Room गृहपृष्ठ","Funny Room ana sayfası","Inicio de Funny Room"],
  [
    "support.telegram",
    "Support on Telegram",
    "Telegram पर सहायता",
    "الدعم عبر Telegram"
  ,"Telegram پر سپورٹ","Telegram-এ সহায়তা","Поддержка в Telegram","Dukungan di Telegram","Telegram मा सहायता","Telegram'da destek","Soporte en Telegram"],
  [
    "support.link",
    "Support",
    "सहायता",
    "الدعم"
  ,"سپورٹ","সহায়তা","Поддержка","Dukungan","सहायता","Destek","Soporte"],
  [
    "policies.banner",
    "Funny Room Policies",
    "Funny Room की नीतियाँ",
    "سياسات Funny Room"
  ,"Funny Room کی پالیسیاں","Funny Room নীতিমালা","Правила Funny Room","Kebijakan Funny Room","Funny Room नीतिहरू","Funny Room Kuralları","Políticas de Funny Room"],
  [
    "policies.subtitle",
    "App rules, safety & role policies",
    "ऐप के नियम, सुरक्षा और भूमिकाओं की नीतियाँ",
    "قواعد التطبيق والسلامة وسياسات الأدوار"
  ,"ایپ کے قواعد، تحفظ اور کرداروں کی پالیسیاں","অ্যাপের নিয়ম, নিরাপত্তা ও ভূমিকার নীতিমালা","Правила приложения, безопасность и правила ролей","Aturan aplikasi, keamanan, dan kebijakan peran","एपका नियम, सुरक्षा र भूमिकाका नीतिहरू","Uygulama kuralları, güvenlik ve rol politikaları","Reglas de la aplicación, seguridad y políticas de roles"],
  [
    "download.title",
    "Get Funny Room",
    "Funny Room पाएँ",
    "احصل على Funny Room"
  ,"Funny Room حاصل کریں","Funny Room পান","Скачать Funny Room","Dapatkan Funny Room","Funny Room प्राप्त गर्नुहोस्","Funny Room'u indirin","Descarga Funny Room"],
  [
    "download.caption",
    "Download, invite & policies.",
    "डाउनलोड, आमंत्रण और नीतियाँ।",
    "التنزيل والدعوات والسياسات."
  ,"ڈاؤن لوڈ، دعوت اور پالیسیاں۔","ডাউনলোড, আমন্ত্রণ ও নীতিমালা।","Загрузка, приглашения и правила.","Unduhan, undangan, dan kebijakan.","डाउनलोड, निमन्त्रणा र नीतिहरू।","İndirme, davet ve politikalar.","Descargas, invitaciones y políticas."],
  [
    "android.where",
    "Available on Google Play",
    "Google Play पर उपलब्ध",
    "متاح على Google Play"
  ,"Google Play پر دستیاب","Google Play-এ উপলভ্য","Доступно в Google Play","Tersedia di Google Play","Google Play मा उपलब्ध","Google Play'de mevcut","Disponible en Google Play"],
  [
    "android.available",
    "Available",
    "उपलब्ध",
    "متاح"
  ,"دستیاب","উপলভ্য","Доступно","Tersedia","उपलब्ध","Mevcut","Disponible"],
  [
    "android.badge",
    "Get it on Google Play",
    "Google Play से डाउनलोड करें",
    "نزّله من Google Play"
  ,"Google Play سے حاصل کریں","Google Play থেকে পান","Скачать в Google Play","Dapatkan di Google Play","Google Play बाट प्राप्त गर्नुहोस्","Google Play'den indirin","Consíguelo en Google Play"],
  [
    "android.note",
    "Download for Android from Google Play.",
    "Android के लिए Google Play से डाउनलोड करें।",
    "نزّل التطبيق لنظام Android من Google Play."
  ,"Android کے لیے Google Play سے ڈاؤن لوڈ کریں۔","Google Play থেকে Android-এর জন্য ডাউনলোড করুন।","Скачайте версию для Android в Google Play.","Unduh untuk Android dari Google Play.","Android का लागि Google Play बाट डाउनलोड गर्नुहोस्।","Android için Google Play'den indirin.","Descárgalo para Android desde Google Play."],
  [
    "apple.title",
    "iPhone & iPad",
    "iPhone और iPad",
    "iPhone وiPad"
  ,"iPhone اور iPad","iPhone ও iPad","iPhone и iPad","iPhone dan iPad","iPhone र iPad","iPhone ve iPad","iPhone y iPad"],
  [
    "apple.availability",
    "iOS availability",
    "iOS की उपलब्धता",
    "التوفر على iOS"
  ,"iOS کی دستیابی","iOS-এর উপলভ্যতা","Доступность для iOS","Ketersediaan iOS","iOS को उपलब्धता","iOS kullanılabilirliği","Disponibilidad en iOS"],
  [
    "apple.notYet",
    "Not available yet",
    "अभी उपलब्ध नहीं",
    "غير متاح حاليًا"
  ,"ابھی دستیاب نہیں","এখনও উপলভ্য নয়","Пока недоступно","Belum tersedia","अझै उपलब्ध छैन","Henüz mevcut değil","Aún no disponible"],
  [
    "apple.notice",
    "iPhone version is not available yet.",
    "iPhone का संस्करण अभी उपलब्ध नहीं है।",
    "إصدار iPhone غير متاح حاليًا."
  ,"iPhone ورژن ابھی دستیاب نہیں۔","iPhone সংস্করণ এখনও উপলভ্য নয়।","Версия для iPhone пока недоступна.","Versi iPhone belum tersedia.","iPhone संस्करण अझै उपलब्ध छैन।","iPhone sürümü henüz mevcut değil.","La versión para iPhone aún no está disponible."],
  [
    "apple.note",
    "Not yet available for iPhone or iPad.",
    "iPhone या iPad के लिए अभी उपलब्ध नहीं है।",
    "غير متاح حاليًا على iPhone أو iPad."
  ,"iPhone یا iPad کے لیے ابھی دستیاب نہیں۔","iPhone বা iPad-এর জন্য এখনও উপলভ্য নয়।","Пока недоступно для iPhone и iPad.","Belum tersedia untuk iPhone atau iPad.","iPhone वा iPad का लागि अझै उपलब्ध छैन।","iPhone veya iPad için henüz mevcut değil.","Aún no disponible para iPhone ni iPad."],
  [
    "invite.card",
    "Your Invite",
    "आपका आमंत्रण",
    "دعوتك"
  ,"آپ کی دعوت","আপনার আমন্ত্রণ","Ваше приглашение","Undangan Anda","तपाईंको निमन्त्रणा","Davetiniz","Tu invitación"],
  [
    "invite.friends",
    "Invite Friends",
    "दोस्तों को बुलाएँ",
    "ادعُ أصدقاءك"
  ,"دوستوں کو دعوت دیں","বন্ধুদের আমন্ত্রণ জানান","Пригласить друзей","Undang teman","साथीहरूलाई निमन्त्रणा गर्नुहोस्","Arkadaşlarını davet et","Invitar amigos"],
  [
    "invite.view",
    "View your invitation",
    "अपना आमंत्रण देखें",
    "اعرض دعوتك"
  ,"اپنی دعوت دیکھیں","আপনার আমন্ত্রণ দেখুন","Посмотреть приглашение","Lihat undangan Anda","आफ्नो निमन्त्रणा हेर्नुहोस्","Davetinizi görüntüleyin","Ver tu invitación"],
  [
    "policies.card",
    "Policies",
    "नीतियाँ",
    "السياسات"
  ,"پالیسیاں","নীতিমালা","Правила","Kebijakan","नीतिहरू","Politikalar","Políticas"],
  [
    "policies.subtitleCard",
    "Rules & support",
    "नियम और सहायता",
    "القواعد والدعم"
  ,"قواعد اور سپورٹ","নিয়ম ও সহায়তা","Правила и поддержка","Aturan dan dukungan","नियम र सहायता","Kurallar ve destek","Reglas y soporte"],
  [
    "policies.browse",
    "Browse policies",
    "नीतियाँ देखें",
    "تصفّح السياسات"
  ,"پالیسیاں دیکھیں","নীতিমালা দেখুন","Посмотреть правила","Lihat kebijakan","नीतिहरू हेर्नुहोस्","Politikalara göz atın","Consultar las políticas"],
  [
    "download.storeNote",
    "The Android button opens the Funny Room listing on Google Play.",
    "Android बटन Google Play पर Funny Room का पेज खोलता है।",
    "يفتح زر Android صفحة Funny Room على Google Play."
  ,"Android کا بٹن Google Play پر Funny Room کی فہرست کھولتا ہے۔","Android বোতামটি Google Play-এ Funny Room-এর তালিকা খোলে।","Кнопка Android открывает страницу Funny Room в Google Play.","Tombol Android membuka halaman Funny Room di Google Play.","Android बटनले Google Play मा Funny Room को सूची खोल्छ।","Android düğmesi Google Play'deki Funny Room sayfasını açar.","El botón de Android abre la página de Funny Room en Google Play."],
  [
    "invite.title",
    "Your invitation",
    "आपका आमंत्रण",
    "دعوتك"
  ,"آپ کی دعوت","আপনার আমন্ত্রণ","Ваше приглашение","Undangan Anda","तपाईंको निमन्त्रणा","Davetiniz","Tu invitación"],
  [
    "invite.close",
    "Close invite",
    "आमंत्रण बंद करें",
    "أغلق الدعوة"
  ,"دعوت بند کریں","আমন্ত্রণ বন্ধ করুন","Закрыть приглашение","Tutup undangan","निमन्त्रणा बन्द गर्नुहोस्","Daveti kapat","Cerrar invitación"],
  [
    "invite.generic",
    "Invited by a friend? Keep their invite code for sign-up.",
    "किसी दोस्त ने बुलाया है? साइन अप के लिए उसका आमंत्रण कोड रखें।",
    "هل دعاك أحد أصدقائك؟ احتفظ برمز دعوته لاستخدامه عند التسجيل."
  ,"دوست نے دعوت دی؟ سائن اپ کے لیے ان کا دعوتی کوڈ محفوظ رکھیں۔","বন্ধু আমন্ত্রণ জানিয়েছেন? সাইন আপের জন্য তাঁর আমন্ত্রণ কোড রাখুন।","Вас пригласил друг? Сохраните его код для регистрации.","Diundang teman? Simpan kode undangannya untuk mendaftar.","साथीले निमन्त्रणा गर्नुभएको हो? साइन अपका लागि उहाँको निमन्त्रणा कोड सुरक्षित राख्नुहोस्।","Bir arkadaşınız mı davet etti? Kayıt için davet kodunu saklayın.","¿Te invitó un amigo? Guarda su código de invitación para registrarte."],
  ["invite.inviter","Inviter","इनवाइटर","صاحب الدعوة","دعوت دینے والا","আমন্ত্রণকারী","Пригласивший пользователь","Pengundang","निमन्त्रणा गर्ने व्यक्ति","Davet eden","Persona que invita"],
  ["invite.inviterPlaceholder","Enter inviter code","इनवाइटर कोड डालें","أدخل رمز صاحب الدعوة","دعوت دینے والے کا کوڈ درج کریں","আমন্ত্রণকারীর কোড লিখুন","Введите код пригласившего","Masukkan kode pengundang","निमन्त्रणा गर्ने व्यक्तिको कोड राख्नुहोस्","Davet edenin kodunu girin","Introduce el código de quien te invitó"],
  ["invite.useCode","Use invite code","इनवाइट कोड इस्तेमाल करें","استخدم رمز الدعوة","دعوتی کوڈ استعمال کریں","আমন্ত্রণ কোড ব্যবহার করুন","Использовать код приглашения","Gunakan kode undangan","निमन्त्रणा कोड प्रयोग गर्नुहोस्","Davet kodunu kullan","Usar código de invitación"],
  ["invite.inviterNote","This selects the inviter code for download or sign-up. The account is linked only in Funny Room after eligibility checks.","यह डाउनलोड या साइन अप के लिए इनवाइटर कोड चुनता है। पात्रता जाँच के बाद ही Funny Room में खाता जुड़ता है।","يحدد هذا رمز صاحب الدعوة للتنزيل أو التسجيل. لا يربط الحساب إلا داخل Funny Room بعد التحقق من الأهلية.","یہ ڈاؤن لوڈ یا سائن اپ کے لیے دعوت دینے والے کا کوڈ منتخب کرتا ہے۔ اہلیت کی جانچ کے بعد ہی Funny Room میں اکاؤنٹ منسلک ہوتا ہے۔","এটি ডাউনলোড বা সাইন আপের জন্য আমন্ত্রণকারীর কোড নির্বাচন করে। যোগ্যতা যাচাইয়ের পর শুধুমাত্র Funny Room-এ অ্যাকাউন্ট সংযুক্ত হয়।","Этот код выбирает пригласившего для загрузки или регистрации. Аккаунт связывается только в Funny Room после проверки условий.","Ini memilih kode pengundang untuk unduhan atau pendaftaran. Akun hanya ditautkan di Funny Room setelah pemeriksaan kelayakan.","यसले डाउनलोड वा साइन अपका लागि निमन्त्रणा गर्ने व्यक्तिको कोड छान्छ। पात्रता जाँचपछि मात्र Funny Room मा खाता जोडिन्छ।","Bu işlem indirme veya kayıt için davet edenin kodunu seçer. Hesap yalnızca Funny Room'da uygunluk kontrollerinden sonra bağlanır.","Esto selecciona el código de invitación para la descarga o el registro. La cuenta solo se vincula en Funny Room tras verificar la elegibilidad."],
  [
    "invite.code",
    "Invite code",
    "आमंत्रण कोड",
    "رمز الدعوة"
  ,"دعوتی کوڈ","আমন্ত্রণ কোড","Код приглашения","Kode undangan","निमन्त्रणा कोड","Davet kodu","Código de invitación"],
  [
    "invite.copy",
    "Copy code",
    "कोड कॉपी करें",
    "انسخ الرمز"
  ,"کوڈ کاپی کریں","কোড কপি করুন","Копировать код","Salin kode","कोड प्रतिलिपि गर्नुहोस्","Kodu kopyala","Copiar código"],
  [
    "invite.instruction",
    "Enter the code when you sign up, or link your inviter in Invite Friends in the app.",
    "साइन अप करते समय कोड डालें या ऐप में «दोस्तों को बुलाएँ» से आमंत्रित करने वाले का खाता जोड़ें।",
    "أدخل الرمز عند التسجيل، أو اربط حسابك بمن دعاك من قسم «ادعُ أصدقاءك» في التطبيق."
  ,"سائن اپ کرتے وقت کوڈ درج کریں یا ایپ میں Invite Friends کے ذریعے دعوت دینے والے کو منسلک کریں۔","সাইন আপ করার সময় কোডটি দিন, অথবা অ্যাপের Invite Friends-এ আমন্ত্রণকারীকে সংযুক্ত করুন।","Введите код при регистрации или укажите пригласившего в разделе «Пригласить друзей» в приложении.","Masukkan kode saat mendaftar atau tautkan pengundang di Invite Friends dalam aplikasi.","साइन अप गर्दा कोड राख्नुहोस्, वा एपमा Invite Friends बाट निमन्त्रणा गर्ने व्यक्ति जोड्नुहोस्।","Kayıt olurken kodu girin veya uygulamadaki Arkadaşlarını Davet Et bölümünden davet eden kişiyi bağlayın.","Introduce el código al registrarte o vincula a quien te invitó en la sección Invitar amigos de la aplicación."],
  [
    "invite.actions",
    "Invite actions",
    "आमंत्रण विकल्प",
    "خيارات الدعوة"
  ,"دعوت کے اختیارات","আমন্ত্রণের বিকল্প","Действия с приглашением","Tindakan undangan","निमन्त्रणाका विकल्प","Davet işlemleri","Acciones de invitación"],
  [
    "invite.open",
    "Open Funny Room",
    "Funny Room खोलें",
    "افتح Funny Room"
  ,"Funny Room کھولیں","Funny Room খুলুন","Открыть Funny Room","Buka Funny Room","Funny Room खोल्नुहोस्","Funny Room'u aç","Abrir Funny Room"],
  [
    "invite.getApp",
    "Get the app",
    "ऐप पाएँ",
    "احصل على التطبيق"
  ,"ایپ حاصل کریں","অ্যাপ পান","Скачать приложение","Dapatkan aplikasi","एप प्राप्त गर्नुहोस्","Uygulamayı indir","Descargar la aplicación"],
  [
    "invite.rewards",
    "Check any active invite reward and its conditions in Funny Room.",
    "Funny Room में देखें कि कोई आमंत्रण इनाम चालू है या नहीं और उसकी शर्तें क्या हैं।",
    "تحقّق في Funny Room من أي مكافأة دعوة نشطة وشروطها."
  ,"Funny Room میں فعال دعوتی انعام اور اس کی شرائط دیکھیں۔","Funny Room-এ সক্রিয় আমন্ত্রণ পুরস্কার ও শর্ত দেখুন।","Проверьте доступные награды за приглашения и их условия в Funny Room.","Periksa hadiah undangan aktif dan persyaratannya di Funny Room.","Funny Room मा सक्रिय निमन्त्रणा पुरस्कार र त्यसका सर्तहरू हेर्नुहोस्।","Funny Room'daki etkin davet ödüllerini ve koşullarını kontrol edin.","Consulta en Funny Room las recompensas de invitación activas y sus condiciones."],
  [
    "policies.close",
    "Close policies",
    "नीतियाँ बंद करें",
    "أغلق السياسات"
  ,"پالیسیاں بند کریں","নীতিমালা বন্ধ করুন","Закрыть правила","Tutup kebijakan","नीतिहरू बन्द गर्नुहोस्","Politikaları kapat","Cerrar políticas"],
  [
    "policies.choose",
    "Choose Policy",
    "नीति चुनें",
    "اختر سياسة"
  ,"پالیسی منتخب کریں","নীতি নির্বাচন করুন","Выбрать правила","Pilih kebijakan","नीति छान्नुहोस्","Politika seçin","Elegir política"],
  [
    "policies.language",
    "Page language",
    "पेज की भाषा",
    "لغة الصفحة"
  ,"صفحے کی زبان","পৃষ্ঠার ভাষা","Язык страницы","Bahasa halaman","पृष्ठको भाषा","Sayfa dili","Idioma de la página"],
  [
    "policies.directory",
    "Policy directory",
    "नीतियों की सूची",
    "دليل السياسات"
  ,"پالیسیوں کی فہرست","নীতিমালার তালিকা","Каталог правил","Direktori kebijakan","नीतिहरूको सूची","Politika dizini","Directorio de políticas"],
  [
    "rules.title",
    "App Rules",
    "ऐप के नियम",
    "قواعد التطبيق"
  ,"ایپ کے قواعد","অ্যাপের নিয়ম","Правила приложения","Aturan aplikasi","एपका नियमहरू","Uygulama Kuralları","Reglas de la aplicación"],
  [
    "policies.sections",
    "Policy sections",
    "नीति के सेक्शन",
    "أقسام السياسات"
  ,"پالیسی کے حصے","নীতিমালার বিভাগ","Разделы правил","Bagian kebijakan","नीतिका खण्डहरू","Politika bölümleri","Secciones de políticas"],
  [
    "rewards.title",
    "Rewards",
    "इनाम",
    "المكافآت"
  ,"انعامات","পুরস্কার","Награды","Hadiah","पुरस्कारहरू","Ödüller","Recompensas"],
  [
    "role.host",
    "Host",
    "होस्ट",
    "المضيف"
  ,"ہوسٹ","হোস্ট","Хост","Host","होस्ट","Host","Host"],
  [
    "role.agencyNav",
    "Agency",
    "एजेंसी",
    "الوكالة"
  ,"ایجنسی","এজেন্সি","Агентство","Agensi","एजेन्सी","Ajans","Agencia"],
  [
    "role.agency",
    "Agency Policy",
    "एजेंसी नीति",
    "سياسة الوكالات"
  ,"ایجنسی پالیسی","এজেন্সি নীতি","Правила агентства","Kebijakan agensi","एजेन्सी नीति","Ajans Politikası","Política de agencia"],
  [
    "role.admin",
    "Admin",
    "ऐडमिन",
    "المشرف"
  ,"ایڈمن","অ্যাডমিন","Администратор","Admin","एडमिन","Yönetici","Administrador"],
  [
    "role.superAdmin",
    "Super Admin",
    "सुपर ऐडमिन",
    "المشرف العام"
  ,"سپر ایڈمن","সুপার অ্যাডমিন","Суперадминистратор","Super Admin","सुपर एडमिन","Süper Yönetici","Superadministrador"],
  [
    "role.merchant",
    "Coin Seller / Merchant",
    "कॉइन विक्रेता / मर्चेंट",
    "بائع العملات / التاجر"
  ,"کوائن سیلر / مرچنٹ","কয়েন বিক্রেতা / মার্চেন্ট","Продавец монет / Мерчант","Penjual Koin / Merchant","कोइन विक्रेता / मर्चेन्ट","Jeton Satıcısı / Tüccar","Vendedor de monedas / Comerciante"],
  [
    "role.tips",
    "Tips",
    "सुझाव",
    "نصائح"
  ,"اہم مشورے","পরামর্শ","Советы","Tips","सुझावहरू","İpuçları","Consejos"],
  [
    "rules.body",
    "Treat people with respect. Abuse, hate, threats, scams, impersonation, unauthorized sharing of personal data, and child sexual abuse or exploitation are prohibited. Use Report if you see harmful conduct. Do not download, forward, or attach suspected abuse material.",
    "सभी के साथ सम्मान से पेश आएँ। दुर्व्यवहार, नफ़रत, धमकी, धोखाधड़ी, किसी और का रूप धरना, बिना अनुमति निजी जानकारी साझा करना और बच्चों का यौन शोषण या उत्पीड़न मना है। नुकसानदेह व्यवहार दिखे तो «रिपोर्ट» करें। संदिग्ध शोषण सामग्री को डाउनलोड, फ़ॉरवर्ड या रिपोर्ट के साथ अटैच न करें।",
    "عامل الآخرين باحترام. يُحظر الإساءة والكراهية والتهديد والاحتيال وانتحال الهوية ومشاركة البيانات الشخصية دون إذن، وكذلك الاعتداء الجنسي على الأطفال أو استغلالهم جنسيًا. استخدم «الإبلاغ» عند ملاحظة سلوك ضار. لا تنزّل مواد يُشتبه في أنها توثق اعتداءً ولا تعِد إرسالها أو ترفقها."
  ,"لوگوں سے احترام سے پیش آئیں۔ بدسلوکی، نفرت، دھمکی، دھوکہ دہی، جعلی شناخت، ذاتی معلومات کی غیر مجاز شیئرنگ اور بچوں کا جنسی استحصال ممنوع ہے۔ نقصان دہ رویے پر Report استعمال کریں۔ مشتبہ استحصالی مواد ڈاؤن لوڈ، فارورڈ یا منسلک نہ کریں۔","সবাইকে সম্মান করুন। অপব্যবহার, ঘৃণা, হুমকি, প্রতারণা, ছদ্মপরিচয়, অনুমতি ছাড়া ব্যক্তিগত তথ্য শেয়ার এবং শিশুর যৌন নির্যাতন বা শোষণ নিষিদ্ধ। ক্ষতিকর আচরণ দেখলে Report ব্যবহার করুন। সন্দেহজনক নির্যাতনের উপকরণ ডাউনলোড, ফরওয়ার্ড বা সংযুক্ত করবেন না।","Относитесь к людям с уважением. Запрещены оскорбления, ненависть, угрозы, мошенничество, выдача себя за другого, распространение персональных данных без разрешения, сексуальное насилие над детьми и их эксплуатация. Используйте функцию «Пожаловаться», если заметили вредоносное поведение. Не скачивайте, не пересылайте и не прикрепляйте материалы с предполагаемым насилием.","Hormati semua orang. Pelecehan, kebencian, ancaman, penipuan, penyamaran identitas, penyebaran data pribadi tanpa izin, serta kekerasan atau eksploitasi seksual anak dilarang. Gunakan Report jika melihat perilaku berbahaya. Jangan mengunduh, meneruskan, atau melampirkan materi dugaan kekerasan.","मानिसहरूलाई सम्मानपूर्वक व्यवहार गर्नुहोस्। दुर्व्यवहार, घृणा, धम्की, ठगी, झुटो पहिचान, व्यक्तिगत जानकारीको अनधिकृत साझेदारी र बाल यौन दुर्व्यवहार वा शोषण निषेध छ। हानिकारक व्यवहार देखेमा Report प्रयोग गर्नुहोस्। शङ्कास्पद दुर्व्यवहार सामग्री डाउनलोड, फर्वार्ड वा संलग्न नगर्नुहोस्।","İnsanlara saygılı davranın. Hakaret, nefret, tehdit, dolandırıcılık, başkasının kimliğine bürünme, kişisel verileri izinsiz paylaşma ve çocuklara yönelik cinsel istismar veya sömürü yasaktır. Zararlı davranış görürseniz Bildir seçeneğini kullanın. Şüpheli istismar içeriklerini indirmeyin, iletmeyin veya eklemeyin.","Trata a las personas con respeto. Se prohíben el abuso, el odio, las amenazas, las estafas, la suplantación de identidad, la divulgación no autorizada de datos personales y el abuso o la explotación sexual infantil. Usa Denunciar si observas conductas dañinas. No descargues, reenvíes ni adjuntes contenidos que puedan representar abusos."],
  [
    "policies.languageNote",
    "The selector changes the language of this page and linked policy documents.",
    "यह भाषा विकल्प इस पेज और जुड़े नीति दस्तावेज़ों, दोनों की भाषा बदलता है।",
    "يغيّر هذا الخيار لغة هذه الصفحة ووثائق السياسات المرتبطة بها."
  ,"زبان منتخب کرنے سے اس صفحے اور دستیاب ترجمہ شدہ پالیسی دستاویزات کی زبان تبدیل ہوتی ہے۔ منسلک قانونی دستاویزات کا اردو ترجمہ ابھی دستیاب نہیں، انگریزی ورژن کھلے گا۔","ভাষা নির্বাচনে এই পৃষ্ঠা ও উপলভ্য অনূদিত নীতিমালার ভাষা বদলায়। সংযুক্ত আইনি নথির বাংলা অনুবাদ এখনও নেই; ইংরেজি সংস্করণ খুলবে।","Переключатель меняет язык этой страницы и связанных документов с правилами.","Pemilih bahasa mengubah bahasa halaman dan dokumen kebijakan yang tersedia dalam terjemahan. Dokumen hukum tertaut belum diterjemahkan ke bahasa Indonesia; versi bahasa Inggris akan dibuka.","भाषा छान्दा यस पृष्ठ र उपलब्ध अनूदित नीति दस्तावेजहरूको भाषा बदलिन्छ। जोडिएका कानुनी दस्तावेजहरूको नेपाली अनुवाद अझै उपलब्ध छैन; अंग्रेजी संस्करण खुल्छ।","Dil seçici bu sayfanın ve bağlantılı politika belgelerinin dilini değiştirir.","El selector cambia el idioma de esta página y de los documentos de políticas vinculados."],
  [
    "rules.documents",
    "App policies and support",
    "ऐप की नीतियाँ और सहायता",
    "سياسات التطبيق والدعم"
  ,"ایپ کی پالیسیاں اور سپورٹ","অ্যাপের নীতিমালা ও সহায়তা","Правила приложения и поддержка","Kebijakan aplikasi dan dukungan","एपका नीतिहरू र सहायता","Uygulama politikaları ve destek","Políticas de la aplicación y soporte"],
  [
    "legal.privacy",
    "Privacy Policy",
    "गोपनीयता नीति",
    "سياسة الخصوصية"
  ,"رازداری کی پالیسی","গোপনীয়তা নীতি","Политика конфиденциальности","Kebijakan privasi","गोपनीयता नीति","Gizlilik Politikası","Política de privacidad"],
  [
    "legal.terms",
    "Terms & Conditions",
    "नियम और शर्तें",
    "الشروط والأحكام"
  ,"شرائط و ضوابط","শর্তাবলি","Условия использования","Syarat dan ketentuan","सर्तहरू","Şartlar ve Koşullar","Términos y condiciones"],
  [
    "legal.community",
    "Community Rules",
    "समुदाय के नियम",
    "قواعد المجتمع"
  ,"کمیونٹی کے قواعد","কমিউনিটির নিয়ম","Правила сообщества","Aturan komunitas","समुदायका नियमहरू","Topluluk Kuralları","Reglas de la comunidad"],
  [
    "legal.childSafety",
    "Child Safety",
    "बाल सुरक्षा",
    "سلامة الأطفال"
  ,"بچوں کا تحفظ","শিশু সুরক্ষা","Безопасность детей","Keselamatan anak","बाल सुरक्षा","Çocuk Güvenliği","Seguridad infantil"],
  [
    "legal.deletion",
    "Account & Data Deletion",
    "खाता और डेटा हटाना",
    "حذف الحساب والبيانات"
  ,"اکاؤنٹ اور ڈیٹا حذف کرنا","অ্যাকাউন্ট ও তথ্য মুছে ফেলা","Удаление аккаунта и данных","Penghapusan akun dan data","खाता र डाटा मेटाउने","Hesap ve Veri Silme","Eliminación de cuenta y datos"],
  [
    "legal.complaints",
    "Support & Complaints",
    "सहायता और शिकायतें",
    "الدعم والشكاوى"
  ,"سپورٹ اور شکایات","সহায়তা ও অভিযোগ","Поддержка и жалобы","Dukungan dan keluhan","सहायता र गुनासो","Destek ve Şikâyetler","Soporte y reclamaciones"],
  ["bdm.compHeading","BDM Commission","BDM कमीशन","عمولة مدير تطوير الأعمال","BDM کمیشن","BDM কমিশন","Комиссия BDM","Komisi BDM","BDM कमिसन","BDM Komisyonu","Comisión BDM"],
  ["bdm.compStatus","BDM payouts are not active.","BDM भुगतान अभी चालू नहीं है।","دفعات BDM غير مفعّلة.","BDM کی ادائیگیاں فعال نہیں ہیں۔","BDM-এর পেমেন্ট সক্রিয় নয়।","Выплаты BDM не активны.","Pembayaran BDM belum aktif.","BDM भुक्तानी सक्रिय छैन।","BDM ödemeleri etkin değil.","Los pagos BDM no están activos."],
  ["bdm.plannedJoiningMonth","New joiner policy (planned): The minimum requirement is waived for the rest of your first approved calendar month. The normal minimum applies from the first of the next month (Saudi time).","नए सदस्यों की प्रस्तावित नीति: मंज़ूरी मिलने वाले कैलेंडर महीने के बाकी दिनों में न्यूनतम शर्त लागू नहीं होगी। सामान्य न्यूनतम शर्त अगले महीने की पहली तारीख़ से लागू होगी (सऊदी समय)।","سياسة المنضمين الجدد (مخطط لها): يُعفى المنضم من شرط الحد الأدنى لبقية الشهر الميلادي الذي يحصل فيه على الموافقة. ويُطبّق الحد الأدنى المعتاد من أول يوم في الشهر التالي (بتوقيت السعودية).","نئے رکن کی مجوزہ پالیسی: پہلے منظور شدہ کیلنڈر مہینے کے باقی دنوں کے لیے کم از کم شرط معاف ہے۔ اگلے مہینے کی پہلی تاریخ سے معمول کی کم از کم شرط لاگو ہوگی (سعودی وقت)۔","নতুন সদস্যের প্রস্তাবিত নীতি: প্রথম অনুমোদিত ক্যালেন্ডার মাসের বাকি সময় ন্যূনতম শর্ত মওকুফ থাকবে। পরের মাসের প্রথম দিন থেকে স্বাভাবিক ন্যূনতম শর্ত প্রযোজ্য (সৌদি সময়)।","Планируемое правило для новых участников: минимальное требование не действует до конца первого календарного месяца после одобрения. Обычный минимум применяется с первого числа следующего месяца по саудовскому времени.","Kebijakan anggota baru (direncanakan): persyaratan minimum dibebaskan selama sisa bulan kalender pertama yang disetujui. Minimum normal berlaku mulai hari pertama bulan berikutnya (waktu Saudi).","नयाँ सदस्यको प्रस्तावित नीति: पहिलो स्वीकृत क्यालेन्डर महिनाको बाँकी अवधिमा न्यूनतम सर्त छुट हुन्छ। अर्को महिनाको पहिलो दिनदेखि सामान्य न्यूनतम सर्त लागू हुन्छ (साउदी समय)।","Yeni katılanlar için planlanan politika: ilk onaylanan takvim ayının geri kalanında asgari koşul uygulanmaz. Normal asgari koşul, Suudi Arabistan saatine göre sonraki ayın ilk gününden itibaren geçerlidir.","Política prevista para nuevos miembros: se exime el requisito mínimo durante el resto del primer mes natural aprobado. El mínimo normal se aplica desde el primer día del mes siguiente (hora de Arabia Saudita)."],
  ["bdm.compBase","BDM rate: 1.5% of eligible Host salary plus earned Agency commission in the assigned teams. Standard minimum combined team target: $5,000. BD, BDM and Manager commissions are not included.","BDM की दर: जुड़ी हुई टीमों की पात्र Host salary और अर्जित Agency कमीशन के जोड़ का 1.5%। सामान्य न्यूनतम संयुक्त टीम टारगेट: $5,000। BD, BDM और Manager का कमीशन इसमें नहीं जुड़ता।","نسبة BDM هي 1.5% من مجموع أجر المضيف المؤهل وعمولة الوكالة المكتسبة ضمن الفرق المعيّنة. الحد الأدنى المعتاد لهدف الفريق الإجمالي هو 5,000 دولار. لا تُحتسب عمولات BD أو BDM أو المدير.","BDM شرح: مقررہ ٹیموں کی اہل ہوسٹ تنخواہ اور حاصل شدہ ایجنسی کمیشن کا 1.5%۔ مشترکہ ٹیم کا معمول کا کم از کم ہدف $5,000 ہے۔ BD، BDM اور مینیجر کمیشن شامل نہیں۔","BDM হার: নির্ধারিত দলের যোগ্য হোস্ট বেতন ও অর্জিত এজেন্সি কমিশনের 1.5%। সম্মিলিত দলের স্বাভাবিক ন্যূনতম লক্ষ্য $5,000। BD, BDM ও ম্যানেজার কমিশন অন্তর্ভুক্ত নয়।","Ставка BDM: 1,5% от соответствующей условиям зарплаты хостов и заработанной комиссии агентств в закреплённых командах. Стандартный минимальный совокупный показатель команды: $5,000. Комиссии BD, BDM и менеджеров не включаются.","Tarif BDM: 1.5% dari gaji Host yang memenuhi syarat ditambah komisi Agensi yang diperoleh di tim yang ditugaskan. Target minimum gabungan tim standar: $5,000. Komisi BD, BDM dan Manajer tidak termasuk.","BDM दर: तोकिएका टोलीहरूको पात्र होस्ट तलब र आर्जित एजेन्सी कमिसनको 1.5%। संयुक्त टोलीको सामान्य न्यूनतम लक्ष्य $5,000। BD, BDM र म्यानेजर कमिसन समावेश छैनन्।","BDM oranı: atanmış ekiplerin uygun Host maaşı ile kazanılmış Ajans komisyonu toplamının %1,5'i. Standart asgari toplam ekip hedefi: $5,000. BD, BDM ve Yönetici komisyonları dahil değildir.","Tasa BDM: 1,5% del salario elegible de Host más la comisión ganada por la Agencia en los equipos asignados. Objetivo combinado estándar mínimo del equipo: $5,000. No se incluyen las comisiones BD, BDM ni de gerente."],
  ["bdm.compTarget","Team Target (USD)","टीम टारगेट (USD)","هدف الفريق (USD)","ٹیم ہدف (USD)","দলের লক্ষ্য (USD)","Цель команды (USD)","Target tim (USD)","टोलीको लक्ष्य (USD)","Ekip Hedefi (USD)","Objetivo del equipo (USD)"],
  [
    "role.adminCopy",
    "Apply the published community rules consistently and only within your assigned role. Protect user information, record the reason for moderation, and refer urgent or disputed cases to Support. Never request login or payment secrets or promise a refund or earnings.",
    "जारी किए गए समुदाय के नियम समान रूप से और अपनी सौंपी गई भूमिका की सीमा में लागू करें। यूज़र की जानकारी सुरक्षित रखें, कार्रवाई की वजह दर्ज करें और ज़रूरी या विवादित मामले सहायता टीम को भेजें। लॉगिन या भुगतान की गोपनीय जानकारी कभी न माँगें, और रिफंड या कमाई का वादा न करें।",
    "طبّق قواعد المجتمع المنشورة باتساق وضمن حدود دورك فقط. احمِ معلومات المستخدمين، وسجّل سبب الإجراء الإشرافي، وأحِل الحالات العاجلة أو المتنازع عليها إلى الدعم. لا تطلب معلومات دخول أو دفع سرية، ولا تعد برد أموال أو بتحقيق أرباح."
  ,"صرف اپنے مقررہ کردار کے اندر شائع شدہ کمیونٹی قواعد یکساں لاگو کریں۔ صارفین کی معلومات محفوظ رکھیں، کارروائی کی وجہ درج کریں اور فوری یا متنازع معاملات سپورٹ کو بھیجیں۔ لاگ ان یا ادائیگی کے راز کبھی نہ مانگیں اور رقم واپسی یا آمدنی کا وعدہ نہ کریں۔","প্রকাশিত কমিউনিটি নিয়ম ধারাবাহিকভাবে এবং শুধুমাত্র আপনার নির্ধারিত ভূমিকার মধ্যে প্রয়োগ করুন। ব্যবহারকারীদের তথ্য সুরক্ষিত রাখুন, মডারেশনের কারণ লিখুন এবং জরুরি বা বিতর্কিত বিষয় সহায়তায় পাঠান। লগইন বা পেমেন্টের গোপন তথ্য চাইবেন না, ফেরত বা আয়ের প্রতিশ্রুতি দেবেন না।","Применяйте опубликованные правила сообщества последовательно и только в рамках назначенной роли. Защищайте данные пользователей, фиксируйте причины модерации и передавайте срочные или спорные вопросы в поддержку. Никогда не запрашивайте данные входа или платёжные секреты и не обещайте возврат или заработок.","Terapkan aturan komunitas yang dipublikasikan secara konsisten dan hanya dalam peran yang ditugaskan. Lindungi informasi pengguna, catat alasan moderasi, serta rujuk kasus mendesak atau sengketa ke dukungan. Jangan meminta rahasia login atau pembayaran, atau menjanjikan pengembalian dana maupun penghasilan.","प्रकाशित समुदायका नियमहरू समान रूपमा र आफ्नो तोकिएको भूमिकाभित्र मात्र लागू गर्नुहोस्। प्रयोगकर्ताको जानकारी सुरक्षित राख्नुहोस्, मोडरेसनको कारण टिपोट गर्नुहोस्, र तत्काल वा विवादित विषय सहायता सेवामा पठाउनुहोस्। लगइन वा भुक्तानीका गोप्य जानकारी नमाग्नुहोस् र रकम फिर्ता वा कमाइको वाचा नगर्नुहोस्।","Yayımlanmış topluluk kurallarını tutarlı biçimde ve yalnızca atanmış rolünüz kapsamında uygulayın. Kullanıcı bilgilerini koruyun, moderasyon nedenini kaydedin ve acil veya ihtilaflı durumları Destek'e yönlendirin. Giriş veya ödeme sırlarını asla istemeyin; iade ya da kazanç sözü vermeyin.","Aplica las reglas publicadas de la comunidad de manera uniforme y solo dentro del rol asignado. Protege los datos de usuarios, registra los motivos de moderación y deriva los casos urgentes o disputados a Soporte. Nunca solicites secretos de acceso o pago ni prometas reembolsos o ganancias."],
  [
    "role.superAdminCopy",
    "Review escalated moderation concerns within your assigned authority. Protect user information and record decisions for review. A title is not ownership or permission to change payments, accounts or roles through unofficial channels.",
    "आपको दिए गए अधिकार के भीतर आगे भेजे गए मॉडरेशन मामलों की समीक्षा करें। यूज़र की जानकारी सुरक्षित रखें और फैसले समीक्षा के लिए दर्ज करें। कोई पद, मालिकाना हक़ या अनधिकृत रास्तों से भुगतान, खाते या भूमिकाएँ बदलने की अनुमति नहीं देता।",
    "راجع مسائل الإشراف المُحالة إليك ضمن حدود صلاحياتك. احمِ معلومات المستخدمين وسجّل القرارات للمراجعة. المسمّى الوظيفي لا يعني الملكية ولا يمنح الإذن بتغيير المدفوعات أو الحسابات أو الأدوار عبر قنوات غير رسمية."
  ,"مقررہ اختیار کے اندر اعلیٰ سطح تک پہنچنے والے نگرانی کے مسائل کا جائزہ لیں۔ صارفین کی معلومات محفوظ رکھیں اور فیصلے جائزے کے لیے درج کریں۔ عہدہ ملکیت یا غیر سرکاری طریقے سے ادائیگی، اکاؤنٹ یا کردار بدلنے کا اختیار نہیں ہے۔","আপনার নির্ধারিত কর্তৃত্বের মধ্যে ঊর্ধ্বতন পর্যায়ে পাঠানো মডারেশন বিষয় পর্যালোচনা করুন। ব্যবহারকারীর তথ্য সুরক্ষিত রাখুন ও সিদ্ধান্ত নথিভুক্ত করুন। পদবি মালিকানা বা অননুমোদিত পথে পেমেন্ট, অ্যাকাউন্ট বা ভূমিকা বদলানোর অনুমতি নয়।","Рассматривайте переданные вопросы модерации в рамках назначенных полномочий. Защищайте данные пользователей и фиксируйте решения для проверки. Должность не означает право собственности или разрешение менять платежи, аккаунты или роли неофициальными способами.","Tinjau masalah moderasi yang dieskalasi dalam batas kewenangan Anda. Lindungi informasi pengguna dan catat keputusan untuk ditinjau. Jabatan bukan kepemilikan atau izin mengubah pembayaran, akun, atau peran melalui saluran tidak resmi.","तोकिएको अधिकारभित्र उच्च तहमा पठाइएका मोडरेसनका विषय समीक्षा गर्नुहोस्। प्रयोगकर्ताको जानकारी सुरक्षित राख्नुहोस् र निर्णयहरू समीक्षाका लागि टिपोट गर्नुहोस्। पद भनेको स्वामित्व वा अनधिकृत तरिकाले भुक्तानी, खाता वा भूमिका परिवर्तन गर्ने अधिकार होइन।","Üst birime iletilen moderasyon sorunlarını atanmış yetkiniz kapsamında inceleyin. Kullanıcı bilgilerini koruyun, kararları inceleme için kaydedin. Unvan, mülkiyet veya ödemeleri, hesapları ya da rolleri gayriresmî yollardan değiştirme yetkisi değildir.","Revisa las cuestiones de moderación escaladas dentro de tu autoridad asignada. Protege los datos de los usuarios y registra las decisiones para su revisión. Un cargo no implica propiedad ni permiso para cambiar pagos, cuentas o roles por vías no oficiales."],
  [
    "role.merchantCopy",
    "Use only the purchase options shown in Funny Room. If the app lists a seller, confirm the name and permanent ID before paying. Keep your receipt and check wallet history; if a payment is unclear, ask Support before retrying. Coin recharge and merchant inventory distribution are separate from withdrawals; neither promises cash redemption.",
    "केवल Funny Room में दिखाए गए खरीद विकल्प इस्तेमाल करें। ऐप में कोई विक्रेता दिखे तो भुगतान से पहले नाम और स्थायी ID की पुष्टि करें। रसीद रखें और वॉलेट का रिकॉर्ड देखें। भुगतान की स्थिति साफ़ न हो तो दोबारा कोशिश करने से पहले सहायता लें। कॉइन रिचार्ज और मर्चेंट के स्टॉक का वितरण निकासी से अलग हैं। इनमें से कोई भी नकद में बदलने का वादा नहीं करता।",
    "استخدم خيارات الشراء الظاهرة في Funny Room فقط. إذا عرض التطبيق بائعًا، فتحقّق من اسمه ومعرّفه الدائم قبل الدفع. احتفظ بالإيصال وراجع سجل محفظتك. إذا لم تتضح حالة الدفع، فاسأل الدعم قبل المحاولة مجددًا. شحن العملات وتوزيع مخزون التاجر منفصلان عن السحب، ولا يضمن أيّ منهما الاستبدال بالنقد."
  ,"Funny Room میں دکھائے گئے خریداری کے اختیارات ہی استعمال کریں۔ اگر ایپ کسی سیلر کو دکھاتی ہے، ادائیگی سے پہلے نام اور مستقل ID کی تصدیق کریں۔ رسید رکھیں اور والیٹ کی ہسٹری دیکھیں؛ ادائیگی واضح نہ ہو تو دوبارہ کوشش سے پہلے سپورٹ سے پوچھیں۔ کوائن ری چارج اور مرچنٹ کا اسٹاک تقسیم کرنا رقم نکلوانے سے الگ ہیں؛ نقد رقم میں تبدیل کرنے کا وعدہ نہیں۔","Funny Room-এ দেখানো ক্রয়ের বিকল্প ব্যবহার করুন। বিক্রেতা তালিকাভুক্ত থাকলে পেমেন্টের আগে নাম ও স্থায়ী ID যাচাই করুন। রসিদ রাখুন এবং ওয়ালেটের ইতিহাস দেখুন; পেমেন্ট অস্পষ্ট হলে আবার চেষ্টা করার আগে সহায়তায় জিজ্ঞাসা করুন। কয়েন রিচার্জ ও মার্চেন্টের স্টক বিতরণ উত্তোলন থেকে আলাদা; নগদ ফেরতের প্রতিশ্রুতি নয়।","Используйте только доступные в Funny Room способы покупки. Если в приложении указан продавец, проверьте его имя и постоянный ID до оплаты. Сохраните чек и проверьте историю кошелька; при неясном платеже обратитесь в поддержку до повторной попытки. Пополнение монет и распределение запасов мерчанта отличаются от вывода средств; ни одно из них не обещает обмен на наличные.","Gunakan hanya opsi pembelian yang ditampilkan di Funny Room. Jika aplikasi mencantumkan penjual, verifikasi nama dan ID permanen sebelum membayar. Simpan bukti dan periksa riwayat dompet; jika pembayaran tidak jelas, tanyakan ke dukungan sebelum mencoba lagi. Isi ulang Koin dan distribusi stok Merchant terpisah dari penarikan; keduanya tidak menjanjikan penebusan tunai.","Funny Room मा देखाइएका खरिद विकल्प मात्र प्रयोग गर्नुहोस्। एपमा विक्रेता सूचीबद्ध छ भने भुक्तानीअघि नाम र स्थायी ID पुष्टि गर्नुहोस्। रसिद सुरक्षित राख्नुहोस् र वालेटको इतिहास हेर्नुहोस्; भुक्तानी अस्पष्ट भएमा फेरि प्रयास गर्नुअघि सहायतामा सम्पर्क गर्नुहोस्। कोइन रिचार्ज र मर्चेन्ट स्टक वितरण रकम निकाल्ने कामबाट अलग छन्; नगदमा फिर्ता गर्ने वाचा छैन।","Yalnızca Funny Room'da gösterilen satın alma seçeneklerini kullanın. Uygulamada satıcı listeleniyorsa ödeme öncesinde adını ve kalıcı kimliğini doğrulayın. Makbuzunuzu saklayın ve cüzdan geçmişini kontrol edin; ödeme belirsizse tekrar denemeden önce Destek'e danışın. Jeton yükleme ve tüccar envanteri dağıtımı para çekiminden ayrıdır; hiçbiri nakde çevirme sözü vermez.","Utiliza solo las opciones de compra que aparecen en Funny Room. Si la aplicación muestra un vendedor, confirma su nombre e ID permanente antes de pagar. Guarda el recibo y revisa el historial del monedero; si el pago no está claro, consulta a Soporte antes de intentar de nuevo. La recarga de monedas y la distribución de inventario de comerciantes son distintas de los retiros; ninguna promete canje en efectivo."],
  [
    "role.tipsCopy",
    "Confirm names and permanent IDs before a transfer, and save the receipt. Use Report for harmful conduct and Block for unwanted contact. Share an issue, approximate time and relevant reference with Support, not passwords, verification codes, PINs or payment credentials.",
    "ट्रांसफ़र से पहले नाम और स्थायी ID जाँचें और रसीद रखें। नुकसानदेह व्यवहार के लिए «रिपोर्ट» और अनचाहे संपर्क के लिए «ब्लॉक» इस्तेमाल करें। सहायता टीम को समस्या, अनुमानित समय और ज़रूरी संदर्भ दें; पासवर्ड, सत्यापन कोड, PIN या भुगतान की गोपनीय जानकारी नहीं।",
    "تحقّق من الأسماء والمعرّفات الدائمة قبل التحويل واحتفظ بالإيصال. استخدم «الإبلاغ» للسلوك الضار و«الحظر» للتواصل غير المرغوب فيه. اذكر للدعم المشكلة والوقت التقريبي والمرجع المتعلق بها، ولا ترسل كلمات المرور أو رموز التحقق أو أرقام التعريف السرية أو بيانات اعتماد الدفع."
  ,"ٹرانسفر سے پہلے نام اور مستقل ID کی تصدیق کریں اور رسید محفوظ رکھیں۔ نقصان دہ رویے کے لیے Report اور ناپسندیدہ رابطے کے لیے Block استعمال کریں۔ سپورٹ کو مسئلہ، اندازاً وقت اور متعلقہ حوالہ دیں، پاس ورڈ، تصدیقی کوڈ، PIN یا ادائیگی کی خفیہ معلومات نہیں۔","ট্রান্সফারের আগে নাম ও স্থায়ী ID যাচাই করুন এবং রসিদ রাখুন। ক্ষতিকর আচরণে Report ও অনাকাঙ্ক্ষিত যোগাযোগে Block ব্যবহার করুন। সহায়তায় সমস্যা, আনুমানিক সময় ও সংশ্লিষ্ট রেফারেন্স দিন; পাসওয়ার্ড, যাচাইকরণ কোড, PIN বা পেমেন্টের গোপন তথ্য নয়।","Проверяйте имена и постоянные ID перед переводом и сохраняйте чек. Используйте «Пожаловаться» для вредоносного поведения и «Заблокировать» для нежелательных контактов. Сообщайте поддержке о проблеме, примерном времени и нужной ссылке, но не пароли, коды проверки, PIN-коды или платёжные данные.","Verifikasi nama dan ID permanen sebelum transfer dan simpan bukti. Gunakan Report untuk perilaku berbahaya dan Block untuk kontak yang tidak diinginkan. Berikan masalah, perkiraan waktu dan rujukan terkait kepada dukungan, bukan kata sandi, kode verifikasi, PIN, atau kredensial pembayaran.","रकम पठाउनुअघि नाम र स्थायी ID पुष्टि गर्नुहोस् र रसिद सुरक्षित राख्नुहोस्। हानिकारक व्यवहारमा Report र नचाहेको सम्पर्कमा Block प्रयोग गर्नुहोस्। समस्या, अनुमानित समय र सम्बन्धित सन्दर्भ सहायतामा पठाउनुहोस्; पासवर्ड, प्रमाणीकरण कोड, PIN वा भुक्तानीको गोप्य जानकारी होइन।","Transfer öncesinde adları ve kalıcı kimlikleri doğrulayın, makbuzu saklayın. Zararlı davranışları Bildir, istenmeyen kişileri Engelle seçeneğiyle durdurun. Sorunu, yaklaşık zamanı ve ilgili referansı Destek ile paylaşın; parola, doğrulama kodu, PIN veya ödeme bilgilerini paylaşmayın.","Confirma nombres e ID permanentes antes de una transferencia y guarda el recibo. Usa Denunciar ante conductas dañinas y Bloquear ante contactos no deseados. Comparte con Soporte el problema, la hora aproximada y la referencia pertinente, no las contraseñas, los códigos de verificación, los PIN ni las credenciales de pago."],
  [
    "role.tipsWithdrawalTerms",
    "When available: Merchant withdrawal requests open daily, with a $10 minimum and no fee. Official (Company) withdrawals are limited to one request per calendar month, with a $100 minimum and a 5% fee.",
    "विकल्प उपलब्ध होने पर: मर्चेंट से निकासी के अनुरोध रोज़ खुलते हैं। न्यूनतम $10 है और कोई शुल्क नहीं है। आधिकारिक (कंपनी) निकासी के लिए हर कैलेंडर महीने में सिर्फ़ एक अनुरोध किया जा सकता है। न्यूनतम $100 है और शुल्क 5% है।",
    "عند توفّر الخيار: تُفتح طلبات السحب عبر التاجر يوميًا، بحد أدنى 10 دولارات ومن دون رسوم. ويقتصر السحب الرسمي (عبر الشركة) على طلب واحد في كل شهر ميلادي، بحد أدنى 100 دولار ورسوم قدرها 5%."
  ,"دستیاب ہونے پر: مرچنٹ سے رقم نکلوانے کی درخواستیں روزانہ کھلی ہیں، کم از کم $10 اور کوئی فیس نہیں۔ سرکاری (کمپنی) رقم نکلوانے کی درخواست ہر کیلنڈر مہینے میں ایک، کم از کم $100 اور 5% فیس ہے۔","উপলভ্য হলে: মার্চেন্ট উত্তোলনের অনুরোধ প্রতিদিন খোলা, ন্যূনতম $10 এবং ফি নেই। অফিশিয়াল (কোম্পানি) উত্তোলনে প্রতি ক্যালেন্ডার মাসে একটি অনুরোধ করা যায়, ন্যূনতম $100 এবং 5% ফি।","При наличии функции: заявки на вывод через мерчанта доступны ежедневно, минимум $10, без комиссии. Официальный вывод через компанию ограничен одной заявкой в календарный месяц, минимум $100 и комиссия 5%.","Jika tersedia: permintaan penarikan Merchant dibuka setiap hari, minimum $10 dan tanpa biaya. Penarikan resmi (perusahaan) terbatas satu permintaan per bulan kalender, minimum $100 dengan biaya 5%.","उपलब्ध हुँदा: मर्चेन्ट निकासी अनुरोध दैनिक खुला हुन्छ, न्यूनतम $10 र कुनै शुल्क छैन। आधिकारिक (कम्पनी) निकासीमा प्रति क्यालेन्डर महिना एक अनुरोध, न्यूनतम $100 र 5% शुल्क लाग्छ।","Kullanılabilir olduğunda: Tüccar para çekme talepleri günlük açıktır, minimum $10 ve ücret yoktur. Resmî (Şirket) para çekme işlemleri takvim ayı başına bir taleple sınırlıdır, minimum $100 ve %5 ücret uygulanır.","Cuando estén disponibles: las solicitudes de retiro por Comerciante abren a diario, con un mínimo de $10 y sin comisión. Los retiros oficiales (de la empresa) se limitan a una solicitud por mes natural, con un mínimo de $100 y una comisión del 5%."],
  [
    "rewards.body",
    "This directory lists reward types, not active offers. Availability, eligibility and terms depend on the program shown in Funny Room.",
    "यह सूची इनाम के प्रकार बताती है, चालू ऑफ़र नहीं। उपलब्धता, पात्रता और शर्तें Funny Room में दिखाए गए कार्यक्रम पर निर्भर हैं।",
    "يسرد هذا الدليل أنواع المكافآت وليس العروض النشطة. يعتمد التوفر والأهلية والشروط على البرنامج المعروض في Funny Room."
  ,"یہ فہرست انعامات کی اقسام بتاتی ہے، فعال پیشکشیں نہیں۔ دستیابی، اہلیت اور شرائط Funny Room میں دکھائے گئے پروگرام پر منحصر ہیں۔","এই তালিকায় পুরস্কারের ধরন রয়েছে, সক্রিয় অফার নয়। উপলভ্যতা, যোগ্যতা ও শর্ত Funny Room-এ দেখানো প্রোগ্রামের ওপর নির্ভর করে।","Этот каталог перечисляет виды наград, а не активные предложения. Доступность, условия участия и правила зависят от программы, указанной в Funny Room.","Direktori ini memuat jenis hadiah, bukan penawaran aktif. Ketersediaan, kelayakan, dan syarat bergantung pada program yang ditampilkan di Funny Room.","यो सूचीमा पुरस्कारका प्रकार छन्, सक्रिय प्रस्ताव होइनन्। उपलब्धता, पात्रता र सर्तहरू Funny Room मा देखाइएको कार्यक्रममा निर्भर हुन्छन्।","Bu dizin etkin teklifler değil, ödül türleri listeler. Kullanılabilirlik, uygunluk ve şartlar Funny Room'da gösterilen programa bağlıdır.","Este directorio enumera tipos de recompensas, no ofertas activas. La disponibilidad, elegibilidad y condiciones dependen del programa que se muestra en Funny Room."],
  [
    "rewards.categories",
    "Reward categories",
    "इनाम की श्रेणियाँ",
    "فئات المكافآت"
  ,"انعامات کی اقسام","পুরস্কারের বিভাগ","Категории наград","Kategori hadiah","पुरस्कारका प्रकारहरू","Ödül kategorileri","Categorías de recompensas"],
  [
    "rewards.room",
    "Room Rewards",
    "रूम के इनाम",
    "مكافآت الغرف"
  ,"روم انعامات","রুম পুরস্কার","Награды комнат","Hadiah Room","रुम पुरस्कारहरू","Oda Ödülleri","Recompensas de sala"],
  [
    "rewards.welcome",
    "Welcome / Signup",
    "स्वागत / साइन अप",
    "الترحيب / التسجيل"
  ,"خوش آمدید / سائن اپ","স্বাগতম / সাইন আপ","Приветствие / Регистрация","Selamat datang / Pendaftaran","स्वागत / साइन अप","Hoş Geldiniz / Kayıt","Bienvenida / Registro"],
  [
    "rewards.checkIn",
    "Daily Check-In",
    "रोज़ का चेक-इन",
    "تسجيل الحضور اليومي"
  ,"روزانہ چیک اِن","দৈনিক চেক-ইন","Ежедневная отметка","Check-in harian","दैनिक चेक-इन","Günlük Giriş","Registro diario"],
  [
    "rewards.tasks",
    "Tasks & Missions",
    "टास्क और मिशन",
    "المهام والتحديات"
  ,"ٹاسکس اور مشنز","টাস্ক ও মিশন","Задания и миссии","Tugas dan misi","टास्क र मिसनहरू","Görevler ve Misyonlar","Tareas y misiones"],
  [
    "rewards.gifts",
    "Gift Rewards",
    "गिफ़्ट के इनाम",
    "مكافآت الهدايا"
  ,"گفٹ انعامات","গিফট পুরস্কার","Награды за подарки","Hadiah Gift","गिफ्ट पुरस्कारहरू","Hediye Ödülleri","Recompensas de regalos"],
  [
    "rewards.cashbackMenu",
    "Sender Cashback",
    "सेंडर कैशबैक",
    "استرداد المرسل"
  ,"بھیجنے والے کا کیش بیک","প্রেরকের ক্যাশব্যাক","Возврат отправителю","Cashback pengirim","पठाउने व्यक्तिको क्यासब्याक","Gönderici İadesi","Reembolso al remitente"],
  [
    "rewards.cashback",
    "Sender 10% Cashback",
    "सेंडर 10% कैशबैक",
    "استرداد المرسل 10%"
  ,"بھیجنے والے کا 10% کیش بیک","প্রেরকের 10% ক্যাশব্যাক","Возврат отправителю 10%","Cashback pengirim 10%","पठाउने व्यक्तिको 10% क्यासब्याक","Gönderici %10 İadesi","Reembolso del 10% al remitente"],
  [
    "rewards.recharge",
    "First Recharge Rewards",
    "पहले रिचार्ज के इनाम",
    "مكافآت الشحن الأول"
  ,"پہلے ری چارج کے انعامات","প্রথম রিচার্জ পুরস্কার","Награды за первое пополнение","Hadiah isi ulang pertama","पहिलो रिचार्ज पुरस्कारहरू","İlk Yükleme Ödülleri","Recompensas de primera recarga"],
  [
    "rewards.invite",
    "Invite Rewards",
    "आमंत्रण के इनाम",
    "مكافآت الدعوات"
  ,"دعوتی انعامات","আমন্ত্রণ পুরস্কার","Награды за приглашения","Hadiah undangan","निमन्त्रणा पुरस्कारहरू","Davet Ödülleri","Recompensas por invitación"],
  [
    "rewards.birthday",
    "Birthday",
    "जन्मदिन",
    "عيد الميلاد"
  ,"سالگرہ","জন্মদিন","День рождения","Ulang tahun","जन्मदिन","Doğum Günü","Cumpleaños"],
  ["rewards.ranking","Monthly Recharge Reward","मासिक रिचार्ज रिवॉर्ड","مكافأة الشحن الشهرية","ماہانہ ری چارج انعام","মাসিক রিচার্জ পুরস্কার","Награда за месячное пополнение","Hadiah isi ulang bulanan","मासिक रिचार्ज पुरस्कार","Aylık Yükleme Ödülü","Recompensa mensual de recarga"],
  [
    "rewards.roomCopy",
    "Room Rewards recognize eligible room gift activity. Coin rewards follow completed milestones; weekly rank frames are a separate award.",
    "रूम रिवॉर्ड पात्र रूम गिफ्ट गतिविधि के लिए हैं। कॉइन रिवॉर्ड पूरे किए गए लक्ष्य पर मिलते हैं; साप्ताहिक रैंक फ़्रेम अलग इनाम है।",
    "تكافئ جوائز الغرفة نشاط الهدايا المؤهل داخل الغرفة. تتبع مكافآت العملات الأهداف المكتملة، وإطارات الترتيب الأسبوعية جائزة منفصلة."
  ,"روم انعامات اہل روم گفٹ سرگرمی کو تسلیم کرتے ہیں۔ کوائن انعامات مکمل اہداف کے مطابق ہیں؛ ہفتہ وار رینک فریم الگ انعام ہیں۔","রুম পুরস্কার যোগ্য রুম গিফট কার্যকলাপের ভিত্তিতে হয়। কয়েন পুরস্কার সম্পন্ন মাইলফলক অনুযায়ী; সাপ্তাহিক র‌্যাঙ্ক ফ্রেম আলাদা পুরস্কার।","Награды комнат учитывают соответствующую условиям активность с подарками. Монеты начисляются по полностью достигнутым целям; еженедельные рамки за рейтинг являются отдельной наградой.","Hadiah Room menghargai aktivitas Gift Room yang memenuhi syarat. Hadiah Koin mengikuti pencapaian yang selesai; bingkai peringkat mingguan adalah hadiah terpisah.","रुम पुरस्कार पात्र रुम गिफ्ट गतिविधिका आधारमा पाइन्छ। कोइन पुरस्कार पूरा भएका लक्ष्यअनुसार हुन्छन्; साप्ताहिक र्‍याङ्क फ्रेम अलग पुरस्कार हुन्।","Oda ödülleri uygun oda hediye etkinliğini dikkate alır. Jeton ödülleri tamamlanan hedeflere göre belirlenir; haftalık sıralama çerçeveleri ayrı bir ödüldür.","Las recompensas de sala reconocen la actividad elegible de regalos. Las monedas se conceden según objetivos completados; los marcos semanales de clasificación son otra recompensa."],
  [
    "rewards.welcomeCopy",
    "Eligible new accounts can receive a one-time signup reward of 10,000 Coins.",
    "पात्र नए खातों को साइनअप पर एक बार 10,000 कॉइन मिल सकते हैं।",
    "يمكن للحسابات الجديدة المؤهلة الحصول على 10,000 عملة مرة واحدة عند التسجيل."
  ,"اہل نئے اکاؤنٹس کو ایک بار 10,000 کوائن سائن اپ انعام مل سکتا ہے۔","যোগ্য নতুন অ্যাকাউন্ট একবার 10,000 কয়েন সাইন আপ পুরস্কার পেতে পারে।","Подходящие по условиям новые аккаунты могут один раз получить 10,000 монет за регистрацию.","Akun baru yang memenuhi syarat dapat menerima hadiah pendaftaran satu kali sebesar 10,000 Koin.","पात्र नयाँ खाताहरूले एकपटक 10,000 कोइन साइन अप पुरस्कार पाउन सक्छन्।","Uygun yeni hesaplar bir defaya mahsus 10,000 jeton kayıt ödülü alabilir.","Las cuentas nuevas elegibles pueden recibir 10,000 monedas una sola vez al registrarse."],
  [
    "rewards.checkInCopy",
    "Daily Check-In rewards follow the seven successful check-ins below.",
    "डेली चेक-इन के इनाम नीचे दिए सात सफल चेक-इन के क्रम में मिलते हैं।",
    "تُمنح مكافآت تسجيل الحضور اليومي وفق تسلسل عمليات تسجيل الحضور السبع الناجحة أدناه."
  ,"روزانہ چیک اِن انعامات نیچے دکھائے گئے سات کامیاب چیک اِن کے مطابق ہیں۔","দৈনিক চেক-ইন পুরস্কার নীচে দেখানো সাতটি সফল চেক-ইন অনুযায়ী।","Награды за ежедневную отметку начисляются по семи успешным отметкам ниже.","Hadiah check-in harian mengikuti tujuh check-in berhasil di bawah ini.","दैनिक चेक-इन पुरस्कार तल देखाइएका सात सफल चेक-इनअनुसार हुन्छन्।","Günlük giriş ödülleri aşağıdaki yedi başarılı girişe göre ilerler.","Las recompensas de registro diario siguen los siete registros exitosos de abajo."],
  [
    "rewards.tasksCopy",
    "To claim a task reward, complete 60 verified minutes on an unmuted mic in your own room on that Saudi calendar day. Task availability may vary in the app.",
    "टास्क का इनाम क्लेम करने के लिए सऊदी समय के उसी कैलेंडर दिन अपने रूम में अनम्यूट माइक पर 60 सत्यापित मिनट पूरे करें। ऐप में उपलब्ध टास्क अलग हो सकते हैं।",
    "للمطالبة بمكافأة مهمة، أكمل 60 دقيقة موثّقة بميكروفون غير مكتوم في غرفتك خلال اليوم التقويمي نفسه بتوقيت السعودية. قد يختلف توفر المهام في التطبيق."
  ,"ٹاسک انعام لینے کے لیے اسی سعودی کیلنڈر دن اپنے روم میں آن مائک 60 تصدیق شدہ منٹ مکمل کریں، مائک میوٹ نہ ہو۔ ایپ میں ٹاسک کی دستیابی مختلف ہو سکتی ہے۔","টাস্ক পুরস্কার দাবি করতে একই সৌদি ক্যালেন্ডার দিনে নিজের রুমে আনমিউট মাইকে 60 মিনিট যাচাইকৃত সময় সম্পন্ন করুন। অ্যাপে টাস্কের উপলভ্যতা ভিন্ন হতে পারে।","Для получения награды за задание проведите подтверждённые 60 минут с включённым микрофоном в своей комнате в течение соответствующего календарного дня в Саудовской Аравии. Доступность заданий может различаться в приложении.","Untuk mengklaim hadiah tugas, selesaikan 60 menit terverifikasi di mikrofon yang tidak dibisukan dalam Room sendiri pada hari kalender Saudi tersebut. Ketersediaan tugas dapat berbeda dalam aplikasi.","टास्क पुरस्कार दाबी गर्न त्यही साउदी क्यालेन्डर दिन आफ्नै रुममा अनम्युट माइकमा 60 प्रमाणित मिनेट पूरा गर्नुहोस्। एपमा टास्कको उपलब्धता फरक हुन सक्छ।","Görev ödülünü almak için ilgili Suudi Arabistan takvim gününde kendi odanızda mikrofon açık şekilde doğrulanmış 60 dakikayı tamamlayın. Görev kullanılabilirliği uygulamaya göre değişebilir.","Para reclamar una recompensa de tarea, completa 60 minutos verificados con el micrófono activo en tu propia sala durante ese día natural de Arabia Saudita. La disponibilidad de tareas puede variar en la aplicación."],
  [
    "rewards.giftsCopy",
    "Gift rewards are separate from sending ordinary gifts. Only the gifts and actions listed in an active event count. Task Gift rewards are not currently active.",
    "गिफ्ट रिवॉर्ड सामान्य गिफ्ट भेजने से अलग हैं। केवल चालू इवेंट में बताए गए गिफ्ट और गतिविधियाँ गिनी जाती हैं। Task Gift रिवॉर्ड अभी चालू नहीं हैं।",
    "مكافآت الهدايا منفصلة عن إرسال الهدايا العادية. لا تُحتسب إلا الهدايا والإجراءات المحددة في فعالية نشطة. مكافآت هدايا المهام غير مفعّلة حاليًا."
  ,"گفٹ انعامات عام گفٹ بھیجنے سے الگ ہیں۔ صرف فعال ایونٹ میں درج گفٹس اور سرگرمیاں گنی جاتی ہیں۔ ٹاسک گفٹ انعامات اس وقت فعال نہیں۔","গিফট পুরস্কার সাধারণ গিফট পাঠানো থেকে আলাদা। সক্রিয় ইভেন্টে তালিকাভুক্ত গিফট ও কার্যকলাপই গণনা হয়। টাস্ক গিফট পুরস্কার বর্তমানে সক্রিয় নয়।","Награды за подарки отличаются от отправки обычных подарков. Учитываются только подарки и действия, перечисленные в активном событии. Награды Task Gift сейчас не активны.","Hadiah Gift terpisah dari pengiriman Gift biasa. Hanya Gift dan tindakan yang tercantum pada acara aktif yang dihitung. Hadiah Gift tugas saat ini tidak aktif.","गिफ्ट पुरस्कार सामान्य गिफ्ट पठाउनेभन्दा अलग हुन्छन्। सक्रिय इभेन्टमा सूचीबद्ध गिफ्ट र गतिविधि मात्र गनिन्छन्। टास्क गिफ्ट पुरस्कार हाल सक्रिय छैनन्।","Hediye ödülleri normal hediye göndermekten ayrıdır. Yalnızca etkin bir etkinlikte belirtilen hediyeler ve işlemler sayılır. Task Gift ödülleri şu anda etkin değildir.","Las recompensas de regalos son independientes de enviar regalos normales. Solo cuentan los regalos y acciones incluidos en un evento activo. Las recompensas Task Gift no están activas actualmente."],
  ["rewards.cashbackEligibility","Self-gifts, received gifts and reversed gifts do not qualify. Cashback is not cash.","खुद को भेजे गए, प्राप्त किए गए और वापस लिए गए गिफ्ट पात्र नहीं हैं। कैशबैक नकद नहीं है।","لا تُحتسب الهدايا المرسلة إلى نفسك أو المستلمة أو التي عُكست. الاسترداد ليس نقدًا.","خود کو بھیجے، وصول کیے یا واپس کیے گئے گفٹس اہل نہیں۔ کیش بیک نقد رقم نہیں۔","নিজেকে পাঠানো, প্রাপ্ত ও ফেরত নেওয়া গিফট যোগ্য নয়। ক্যাশব্যাক নগদ নয়।","Подарки себе, полученные и отменённые подарки не учитываются. Возврат не является наличными.","Gift untuk diri sendiri, Gift yang diterima, dan Gift yang dibatalkan tidak memenuhi syarat. Cashback bukan uang tunai.","आफैंलाई पठाइएका, प्राप्त गरिएका र फिर्ता गरिएका गिफ्ट पात्र हुँदैनन्। क्यासब्याक नगद होइन।","Kendine gönderilen, alınan ve geri alınan hediyeler uygun değildir. İade nakit değildir.","Los regalos a uno mismo, recibidos o revertidos no son elegibles. El reembolso no es efectivo."],
  ["rewards.cashbackChecking","Checking the current Sender Cashback policy.","मौजूदा Sender Cashback नियम जाँचा जा रहा है।","جارٍ التحقق من سياسة استرداد المرسل الحالية.","بھیجنے والے کی موجودہ کیش بیک پالیسی کی جانچ ہو رہی ہے۔","প্রেরকের বর্তমান ক্যাশব্যাক নীতি যাচাই করা হচ্ছে।","Проверяем текущие правила возврата отправителю.","Memeriksa kebijakan cashback pengirim saat ini.","पठाउने व्यक्तिको हालको क्यासब्याक नीति जाँच हुँदैछ।","Mevcut Gönderici İade politikası kontrol ediliyor.","Se está comprobando la política actual de reembolso al remitente."],
  ["rewards.weeklyStar","Weekly Star","वीकली स्टार","نجمة الأسبوع","ویکلی اسٹار","উইকলি স্টার","Звезда недели","Bintang mingguan","विक्ली स्टार","Haftanın Yıldızı","Estrella semanal"],
  ["rewards.weeklyStarCopy","Weekly Star is designed as a separate weekly receiving ranking for each designated gift, without combining scores across different gifts. The score resets each new weekly period. No active Weekly Star gift list or reward amounts are currently published.","Weekly Star में हर चुने गए गिफ्ट की अलग साप्ताहिक Receiving रैंकिंग की व्यवस्था है। अलग-अलग गिफ्ट के स्कोर नहीं जोड़े जाते। हर नई साप्ताहिक अवधि में स्कोर रीसेट होता है। अभी सक्रिय गिफ्ट सूची या इनाम की रकम प्रकाशित नहीं है।","صُمم ترتيب نجمة الأسبوع ليكون ترتيب استلام أسبوعيًا مستقلاً لكل هدية محددة، دون جمع نقاط الهدايا المختلفة. تُعاد النقاط مع كل فترة أسبوعية جديدة. لا توجد حاليًا قائمة هدايا أو مبالغ مكافآت نشطة منشورة.","ویکلی اسٹار ہر مقررہ گفٹ کی الگ ہفتہ وار وصولی رینکنگ ہے؛ مختلف گفٹس کے اسکور جمع نہیں ہوتے۔ اسکور ہر نئی ہفتہ وار مدت میں ری سیٹ ہوتا ہے۔ اس وقت فعال ویکلی اسٹار گفٹس یا انعامی رقم شائع نہیں۔","উইকলি স্টারে প্রতিটি নির্বাচিত গিফটের জন্য আলাদা সাপ্তাহিক প্রাপ্তি র‌্যাঙ্কিং থাকে; বিভিন্ন গিফটের স্কোর যোগ হয় না। নতুন সাপ্তাহিক মেয়াদে স্কোর রিসেট হয়। বর্তমানে সক্রিয় উইকলি স্টার গিফট বা পুরস্কারের পরিমাণ প্রকাশিত নয়।","Звезда недели — отдельный еженедельный рейтинг получений для каждого выбранного подарка; баллы разных подарков не суммируются. Баллы сбрасываются с началом каждой новой недели. Активный список подарков и размеры наград пока не опубликованы.","Bintang mingguan dirancang sebagai peringkat penerimaan mingguan terpisah bagi setiap Gift yang ditentukan, tanpa menggabungkan skor antar-Gift. Skor diatur ulang setiap periode mingguan baru. Daftar Gift atau jumlah hadiah Bintang mingguan aktif saat ini belum dipublikasikan.","विक्ली स्टार प्रत्येक तोकिएको गिफ्टका लागि अलग साप्ताहिक प्राप्ति र्‍याङ्किङ हो; भिन्न गिफ्टको स्कोर जोडिँदैन। हरेक नयाँ साप्ताहिक अवधिमा स्कोर रिसेट हुन्छ। हाल सक्रिय विक्ली स्टार गिफ्ट वा पुरस्कार रकम प्रकाशित छैन।","Haftanın Yıldızı, farklı hediyelerin puanlarını birleştirmeden her belirlenen hediye için ayrı bir haftalık alma sıralaması olarak tasarlanmıştır. Puan her yeni haftalık dönemde sıfırlanır. Şu anda etkin hediye listesi veya ödül tutarı yayımlanmamıştır.","La Estrella semanal está diseñada como una clasificación semanal independiente de recepción por cada regalo designado, sin combinar los puntos de regalos distintos. La puntuación se reinicia en cada nuevo período semanal. No hay una lista activa de regalos ni importes de recompensas publicados actualmente."],
  ["rewards.svip","SVIP Rewards","एसवीआईपी रिवॉर्ड","مكافآت SVIP","SVIP انعامات","SVIP পুরস্কার","Награды SVIP","Hadiah SVIP","SVIP पुरस्कारहरू","SVIP Ödülleri","Recompensas SVIP"],
  ["rewards.svipSummary","SVIP is separate from VIP recharge progression. Only active, tier-specific benefits shown here are available. See the SVIP centre before purchase.","SVIP, VIP रिचार्ज प्रोग्रेशन से अलग है। सिर्फ़ यहाँ दिखे सक्रिय स्तर-विशेष लाभ उपलब्ध हैं। खरीद से पहले SVIP Centre देखें।","SVIP منفصل عن تقدّم VIP عبر الشحن. تتوفر فقط المزايا النشطة الخاصة بكل مستوى والمعروضة هنا. راجع مركز SVIP قبل الشراء.","SVIP، ری چارج کی VIP ترقی سے الگ ہے۔ صرف یہاں دکھائے گئے فعال، ہر درجے کے مخصوص فوائد دستیاب ہیں۔ خریدنے سے پہلے SVIP سینٹر دیکھیں۔","SVIP, রিচার্জের VIP অগ্রগতি থেকে আলাদা। শুধু এখানে দেখানো সক্রিয়, স্তর-নির্দিষ্ট সুবিধা উপলভ্য। কেনার আগে SVIP সেন্টার দেখুন।","SVIP отличается от прогресса VIP за пополнения. Доступны только показанные здесь активные преимущества соответствующего уровня. Перед покупкой проверьте центр SVIP.","SVIP terpisah dari perkembangan VIP melalui isi ulang. Hanya manfaat aktif khusus tingkat yang ditampilkan di sini yang tersedia. Lihat pusat SVIP sebelum membeli.","SVIP रिचार्जबाट हुने VIP प्रगतिभन्दा अलग छ। यहाँ देखाइएका सक्रिय र तहअनुसारका लाभ मात्र उपलब्ध छन्। खरिद गर्नुअघि SVIP सेन्टर हेर्नुहोस्।","SVIP, VIP yükleme ilerlemesinden ayrıdır. Yalnızca burada gösterilen etkin, seviyeye özgü avantajlar kullanılabilir. Satın almadan önce SVIP merkezini kontrol edin.","SVIP es independiente del progreso VIP por recargas. Solo están disponibles las ventajas activas específicas de nivel que se muestran aquí. Consulta el centro SVIP antes de comprar."],
  ["rewards.svipChecking","Checking the current SVIP catalogue.","मौजूदा SVIP कैटलॉग जाँचा जा रहा है।","جارٍ التحقق من كتالوج SVIP الحالي.","موجودہ SVIP کیٹلاگ کی جانچ ہو رہی ہے۔","বর্তমান SVIP ক্যাটালগ যাচাই করা হচ্ছে।","Проверяем текущий каталог SVIP.","Memeriksa katalog SVIP saat ini.","हालको SVIP सूची जाँच हुँदैछ।","Mevcut SVIP kataloğu kontrol ediliyor.","Se está comprobando el catálogo actual de SVIP."],
  ["rewards.svipCatalogue","SVIP tier catalogue","SVIP स्तर कैटलॉग","كتالوج مستويات SVIP","SVIP درجات کی فہرست","SVIP স্তরের তালিকা","Каталог уровней SVIP","Katalog tingkat SVIP","SVIP तहको सूची","SVIP seviye kataloğu","Catálogo de niveles SVIP"],
  ["rewards.luckyGift","Lucky Gift Policy","लकी गिफ्ट पॉलिसी","سياسة هدايا الحظ","لکی گفٹ پالیسی","লাকি গিফট নীতি","Правила Lucky Gift","Kebijakan Lucky Gift","लक्की गिफ्ट नीति","Lucky Gift Politikası","Política de Lucky Gift"],
  ["rewards.luckyGiftCopy","Lucky Gifts use server-controlled random outcomes for each gift unit. The default winning chance is 10%, with a 90% chance of no Coin return. A win returns Coins to the sender, not cash; the multiplier varies. No win or specific return is guaranteed. The current rules for a particular gift can change.","लकी गिफ्ट की प्रत्येक इकाई का परिणाम सर्वर द्वारा नियंत्रित यादृच्छिक संभावना पर निर्भर है। डिफ़ॉल्ट जीतने की संभावना 10% और कॉइन वापस न मिलने की संभावना 90% है। जीत पर भेजने वाले को कॉइन मिलते हैं, नकद नहीं; गुणक अलग हो सकता है। किसी जीत या निश्चित वापसी की गारंटी नहीं है। किसी विशेष गिफ्ट के मौजूदा नियम बदल सकते हैं।","تعتمد كل وحدة من هدايا الحظ على نتيجة عشوائية يتحكم بها الخادم. فرصة الفوز الافتراضية هي 10%، واحتمال عدم استرداد أي عملات هو 90%. يمنح الفوز المرسل عملات لا نقدًا، ويختلف المضاعف. لا يوجد ضمان للفوز أو لاسترداد مبلغ محدد. قد تتغير القواعد السارية لهدية بعينها.","لکی گفٹس میں ہر گفٹ یونٹ کے لیے سرور کے زیر اختیار اتفاقی نتیجہ ہوتا ہے۔ موجودہ بنیادی جیتنے کا امکان 10% اور کوائن واپس نہ ملنے کا امکان 90% ہے۔ جیتنے پر بھیجنے والے کو کوائن ملتے ہیں، نقد رقم نہیں؛ ملٹی پلائر مختلف ہوتا ہے۔ جیت یا کسی مخصوص واپسی کی ضمانت نہیں۔ مخصوص گفٹ کے موجودہ قواعد بدل سکتے ہیں۔","লাকি গিফটে প্রতিটি গিফট ইউনিটের জন্য সার্ভার-নিয়ন্ত্রিত দৈব ফলাফল হয়। ডিফল্ট জয়ের সম্ভাবনা 10%, কয়েন ফেরত না পাওয়ার সম্ভাবনা 90%। জিতলে প্রেরক কয়েন পান, নগদ নয়; গুণক পরিবর্তিত হয়। জয় বা নির্দিষ্ট ফেরতের নিশ্চয়তা নেই। নির্দিষ্ট গিফটের বর্তমান নিয়ম বদলাতে পারে।","Для каждого Lucky Gift сервер определяет случайный результат. По умолчанию шанс выигрыша составляет 10%, а вероятность отсутствия возврата монет — 90%. При выигрыше отправителю возвращаются монеты, а не наличные; множитель меняется. Выигрыш и конкретный возврат не гарантируются. Правила отдельного подарка могут измениться.","Lucky Gift menggunakan hasil acak yang dikendalikan server untuk setiap unit Gift. Peluang menang bawaan 10%, dengan peluang 90% tidak mendapat pengembalian Koin. Kemenangan mengembalikan Koin kepada pengirim, bukan uang tunai; pengali bervariasi. Tidak ada jaminan kemenangan atau pengembalian tertentu. Aturan saat ini untuk Gift tertentu dapat berubah.","लक्की गिफ्टमा हरेक गिफ्ट एकाइका लागि सर्भर-नियन्त्रित अनियमित नतिजा हुन्छ। पूर्वनिर्धारित जित्ने सम्भावना 10% र कोइन फिर्ता नपाउने सम्भावना 90% हो। जित्दा पठाउने व्यक्तिले कोइन पाउँछन्, नगद होइन; गुणक फरक हुन्छ। जित्ने वा निश्चित फिर्ताको ग्यारेन्टी छैन। कुनै विशेष गिफ्टको हालको नियम बदलिन सक्छ।","Lucky Gift'lerde her hediye birimi için sunucu tarafından yönetilen rastgele sonuçlar kullanılır. Varsayılan kazanma olasılığı %10, jeton iadesi olmama olasılığı %90'dır. Kazanıldığında göndericiye nakit değil jeton döner; çarpan değişir. Kazanç veya belirli bir iade garanti edilmez. Belirli bir hediyenin mevcut kuralları değişebilir.","Los Lucky Gift utilizan resultados aleatorios controlados por el servidor para cada unidad de regalo. La probabilidad predeterminada de ganar es del 10%, con un 90% de probabilidad de no recuperar monedas. Si se gana, se devuelven monedas al remitente, no efectivo; el multiplicador varía. No se garantiza ganar ni una devolución concreta. Las reglas actuales de cada regalo pueden cambiar."],
  ["rewards.luckyGiftCount","Under the verified current global salary rule, eligible Lucky Gift activity counts at 10% of original gift value, not 100%. Accepted Lucky Gifts do not award Diamonds. Lucky Gifts do not qualify for Sender Cashback. Other reward and ranking counts follow their own eligible activity rules.","सत्यापित मौजूदा ग्लोबल सैलरी नियम में पात्र लकी गिफ्ट गतिविधि की मूल कीमत का 10% गिना जाता है, 100% नहीं। सफलतापूर्वक भेजे गए लकी गिफ्ट से डायमंड नहीं मिलते। लकी गिफ्ट Sender Cashback के पात्र नहीं हैं। अन्य रिवॉर्ड और रैंकिंग में उनके अपने पात्र गतिविधि नियम लागू होते हैं।","وفق قاعدة الراتب العالمية الحالية التي تم التحقق منها، يُحتسب النشاط المؤهل لهدايا الحظ بنسبة 10% من القيمة الأصلية للهدية، لا بنسبة 100%. لا تمنح هدايا الحظ المقبولة ألماسًا. هدايا الحظ غير مؤهلة لاسترداد المرسل. تتبع المكافآت والتصنيفات الأخرى قواعد النشاط المؤهل الخاصة بها.","تصدیق شدہ موجودہ عالمی تنخواہ کے اصول کے تحت اہل لکی گفٹ کی سرگرمی اصل گفٹ مالیت کے 10% پر گنی جاتی ہے، 100% پر نہیں۔ قبول شدہ لکی گفٹس پر ڈائمنڈ نہیں ملتے۔ لکی گفٹس بھیجنے والے کے کیش بیک کے اہل نہیں۔ دوسرے انعامات اور رینکنگ کی گنتی ان کی اپنی اہل سرگرمی کے اصولوں کے مطابق ہوتی ہے۔","যাচাইকৃত বর্তমান বিশ্বব্যাপী বেতন নিয়মে যোগ্য লাকি গিফট কার্যকলাপ মূল গিফট মূল্যের 10% গণনা হয়, 100% নয়। গৃহীত লাকি গিফট ডায়মন্ড দেয় না। লাকি গিফট প্রেরকের ক্যাশব্যাকের যোগ্য নয়। অন্যান্য পুরস্কার ও র‌্যাঙ্কিং নিজের যোগ্য কার্যকলাপের নিয়ম অনুসরণ করে।","Согласно подтверждённому текущему глобальному правилу зарплаты, подходящие Lucky Gift учитываются по 10% исходной стоимости, а не по 100%. Принятые Lucky Gift не дают алмазов. Lucky Gift не участвуют в возврате отправителю. Другие награды и рейтинги следуют своим правилам соответствующей активности.","Berdasarkan aturan gaji global saat ini yang telah diverifikasi, aktivitas Lucky Gift yang memenuhi syarat dihitung sebesar 10% dari nilai Gift asli, bukan 100%. Lucky Gift yang diterima tidak memberikan Berlian. Lucky Gift tidak memenuhi syarat cashback pengirim. Penghitungan hadiah dan peringkat lain mengikuti aturan aktivitas yang memenuhi syarat masing-masing.","प्रमाणित हालको विश्वव्यापी तलब नियमअनुसार पात्र लक्की गिफ्ट गतिविधि मूल गिफ्टको मूल्यको 10% गनिन्छ, 100% होइन। स्वीकार गरिएका लक्की गिफ्टमा डायमन्ड पाइँदैन। लक्की गिफ्ट पठाउने व्यक्तिको क्यासब्याकका लागि पात्र हुँदैनन्। अरू पुरस्कार र र्‍याङ्किङले आफ्नै पात्र गतिविधिको नियम पालना गर्छन्।","Doğrulanmış mevcut genel maaş kuralına göre uygun Lucky Gift etkinliği, hediyenin ilk değerinin %100'ü değil %10'u üzerinden sayılır. Kabul edilen Lucky Gift'ler Elmas vermez. Lucky Gift'ler Gönderici İadesine dahil değildir. Diğer ödül ve sıralamalarda kendi uygun etkinlik kuralları geçerlidir.","Según la regla salarial global actual verificada, la actividad de Lucky Gift elegible cuenta al 10% de su valor original, no al 100%. Los Lucky Gift aceptados no conceden Diamantes. Los Lucky Gift no califican para el Reembolso al remitente. Otras recompensas y clasificaciones siguen sus propias reglas de actividad elegible."],
  [
    "rewards.rechargeCopy",
    "First Recharge counts eligible verified paid recharge toward cumulative milestones. One lifetime claim uses the highest eligible tier; tiers do not stack. Revoked or invalid payments do not count.",
    "पहले रिचार्ज में पात्र, सत्यापित और भुगतान किए गए रिचार्ज कुल लक्ष्य में गिने जाते हैं। एक बार, खाते के पूरे जीवनकाल में, सबसे ऊँचे पात्र स्तर का इनाम क्लेम कर सकते हैं; स्तरों के इनाम जुड़ते नहीं हैं। रद्द या अमान्य भुगतान नहीं गिने जाते।",
    "يحتسب الشحن الأول عمليات الشحن المدفوعة المؤهلة والموثّقة ضمن الشرائح التراكمية. يُسمح بمطالبة واحدة طوال عمر الحساب حسب أعلى شريحة مؤهلة، ولا تُجمع الشرائح. لا تُحتسب المدفوعات الملغاة أو غير الصالحة."
  ,"پہلا ری چارج اہل، تصدیق شدہ ادائیگی کو مجموعی اہداف کے لیے شمار کرتا ہے۔ اکاؤنٹ کی زندگی میں ایک بار سب سے بلند اہل درجے کا انعام لیا جا سکتا ہے؛ درجات جمع نہیں ہوتے۔ منسوخ یا غیر درست ادائیگیاں نہیں گنی جاتیں۔","প্রথম রিচার্জ যোগ্য যাচাইকৃত পরিশোধিত রিচার্জকে ক্রমবর্ধমান মাইলফলকে গণনা করে। অ্যাকাউন্টের জীবনে একবার সর্বোচ্চ যোগ্য স্তরের পুরস্কার দাবি করা যায়; স্তরগুলি যোগ হয় না। বাতিল বা অবৈধ পেমেন্ট গণনা হয় না।","Первое пополнение учитывает проверенные подходящие оплаченные пополнения по накопительным целям. Один запрос за весь срок действия аккаунта использует наивысшую подходящую ступень; ступени не суммируются. Отозванные или недействительные платежи не учитываются.","Isi ulang pertama menghitung pembayaran isi ulang terverifikasi yang memenuhi syarat menuju pencapaian kumulatif. Satu klaim seumur hidup akun menggunakan tingkat tertinggi yang memenuhi syarat; tingkat tidak dijumlahkan. Pembayaran yang dibatalkan atau tidak sah tidak dihitung.","पहिलो रिचार्जमा पात्र प्रमाणित भुक्तानी गरिएको रिचार्ज सञ्चित लक्ष्यमा गनिन्छ। खाताको सम्पूर्ण अवधिमा एकपटक सबैभन्दा माथिल्लो पात्र तहको पुरस्कार दाबी गर्न सकिन्छ; तहहरू जोडिँदैनन्। रद्द वा अमान्य भुक्तानी गनिँदैनन्।","İlk yükleme, uygun ve doğrulanmış ücretli yüklemeleri birikimli hedeflere sayar. Hesap ömrü boyunca bir talepte en yüksek uygun seviye kullanılır; seviyeler toplanmaz. İptal edilen veya geçersiz ödemeler sayılmaz.","La primera recarga suma las recargas pagadas, verificadas y elegibles para objetivos acumulados. Una solicitud por toda la vida de la cuenta usa el nivel elegible más alto; los niveles no se acumulan. No cuentan los pagos revocados o inválidos."],
  ["rewards.inviteCopy","Open Invite Friends in Funny Room to find your invite code, if available, Who Invited You and Invited by You. An eligible new account can link to an inviter once. Sharing an invite alone does not grant Coins. Only individual active tasks shown in the app can grant their stated rewards; no separate Invite Coin reward is currently published.","उपलब्ध होने पर अपना इनवाइट कोड, आपको किसने इनवाइट किया और आपने किसे इनवाइट किया, देखने के लिए Funny Room में Invite Friends खोलें। पात्र नया खाता इनवाइट भेजने वाले से एक बार जुड़ सकता है। सिर्फ़ इनवाइट शेयर करने पर कॉइन नहीं मिलते। ऐप में चालू अलग-अलग टास्क पर उनका बताया हुआ रिवॉर्ड मिल सकता है; फिलहाल अलग Invite Coin Reward प्रकाशित नहीं है।","افتح Invite Friends في Funny Room لمعرفة رمز دعوتك إن كان متاحًا ومن دعاك ومن دعوتهم. يمكن للحساب الجديد المؤهل الارتباط بصاحب الدعوة مرة واحدة. مشاركة الدعوة وحدها لا تمنح عملات. لا تُمنح مكافآت المهام إلا للمهام النشطة الموضحة في التطبيق، ولا توجد حاليًا مكافأة دعوة منفصلة بالعملات منشورة.","اپنا دستیاب دعوتی کوڈ، کس نے آپ کو دعوت دی اور آپ نے کس کو دعوت دی، دیکھنے کے لیے Funny Room میں Invite Friends کھولیں۔ اہل نیا اکاؤنٹ دعوت دینے والے سے ایک بار منسلک ہو سکتا ہے۔ صرف دعوت شیئر کرنے سے کوائن نہیں ملتے۔ ایپ میں فعال الگ ٹاسکس پر ہی ان کا بتایا ہوا انعام مل سکتا ہے؛ اس وقت الگ دعوتی کوائن انعام شائع نہیں۔","নিজের আমন্ত্রণ কোড উপলভ্য হলে, কে আপনাকে আমন্ত্রণ জানিয়েছেন এবং আপনি কাদের আমন্ত্রণ জানিয়েছেন, তা দেখতে Funny Room-এ Invite Friends খুলুন। যোগ্য নতুন অ্যাকাউন্ট একবার আমন্ত্রণকারীর সঙ্গে যুক্ত হতে পারে। শুধু আমন্ত্রণ শেয়ার করলে কয়েন পাওয়া যায় না। অ্যাপে দেখানো পৃথক সক্রিয় টাস্কেই উল্লেখিত পুরস্কার পাওয়া যায়; পৃথক আমন্ত্রণ কয়েন পুরস্কার বর্তমানে প্রকাশিত নয়।","Откройте «Пригласить друзей» в Funny Room, чтобы узнать свой код приглашения, если он доступен, кто пригласил вас и кого пригласили вы. Подходящий новый аккаунт может один раз связаться с пригласившим. Простая отправка приглашения не начисляет монеты. Только отдельные активные задания в приложении дают указанные награды; отдельная награда за приглашение в монетах пока не опубликована.","Buka Invite Friends di Funny Room untuk melihat kode undangan Anda jika tersedia, siapa yang mengundang Anda, dan siapa yang Anda undang. Akun baru yang memenuhi syarat dapat menautkan pengundang sekali. Membagikan undangan saja tidak memberikan Koin. Hanya tugas individual aktif yang tampil di aplikasi dapat memberikan hadiah yang disebutkan; hadiah Koin undangan terpisah saat ini tidak dipublikasikan.","आफ्नो उपलब्ध निमन्त्रणा कोड, तपाईंलाई निमन्त्रणा गर्ने र तपाईंले निमन्त्रणा गरेका व्यक्तिहरू हेर्न Funny Room मा Invite Friends खोल्नुहोस्। पात्र नयाँ खाता निमन्त्रणा गर्ने व्यक्तिसँग एकपटक जोडिन सक्छ। निमन्त्रणा साझा गर्दैमा कोइन पाइँदैन। एपमा देखाइएको छुट्टाछुट्टै सक्रिय टास्कबाट मात्र उल्लिखित पुरस्कार पाउन सकिन्छ; हाल छुट्टै निमन्त्रणा कोइन पुरस्कार प्रकाशित छैन।","Funny Room'da Arkadaşlarını Davet Et bölümünü açarak varsa davet kodunuzu, sizi kimin davet ettiğini ve sizin kimi davet ettiğinizi görün. Uygun yeni hesap bir kez davet edene bağlanabilir. Yalnızca daveti paylaşmak jeton kazandırmaz. Sadece uygulamadaki ayrı etkin görevler belirtilen ödülleri verebilir; ayrı bir davet jetonu ödülü şu anda yayımlanmamıştır.","Abre Invitar amigos en Funny Room para ver tu código de invitación, si está disponible, quién te invitó y a quién invitaste. Una cuenta nueva elegible puede vincularse una vez con quien la invitó. Compartir una invitación por sí solo no concede monedas. Solo las tareas individuales activas mostradas en la aplicación pueden conceder sus recompensas indicadas; no hay una recompensa de invitación en monedas independiente publicada actualmente."],
  [
    "rewards.birthdayCopy",
    "Birthday rewards apply only when separately published. There is no standalone birthday reward currently shown. Purchasing a birthday banner is not a reward.",
    "जन्मदिन के इनाम तभी लागू होते हैं जब अलग से प्रकाशित किए जाएँ। फ़िलहाल कोई अलग जन्मदिन का इनाम नहीं दिखाया गया है। जन्मदिन का बैनर खरीदना इनाम नहीं है।",
    "تُطبق مكافآت عيد الميلاد فقط عند نشرها بصورة منفصلة. لا تُعرض حاليًا مكافأة مستقلة لعيد الميلاد. شراء لافتة عيد ميلاد ليس مكافأة."
  ,"سالگرہ کے انعامات صرف الگ شائع ہونے پر لاگو ہوتے ہیں۔ اس وقت الگ سالگرہ کا انعام دکھائی نہیں دیتا۔ سالگرہ کا بینر خریدنا انعام نہیں۔","জন্মদিনের পুরস্কার আলাদাভাবে প্রকাশিত হলেই প্রযোজ্য। বর্তমানে পৃথক জন্মদিনের পুরস্কার দেখানো নেই। জন্মদিনের ব্যানার কেনা পুরস্কার নয়।","Награды за день рождения действуют только при отдельной публикации. Самостоятельная награда за день рождения сейчас не указана. Покупка баннера дня рождения не является наградой.","Hadiah ulang tahun hanya berlaku jika dipublikasikan secara terpisah. Saat ini tidak ada hadiah ulang tahun tersendiri yang ditampilkan. Membeli banner ulang tahun bukan hadiah.","जन्मदिन पुरस्कार छुट्टै प्रकाशित भएपछि मात्र लागू हुन्छन्। हाल छुट्टै जन्मदिन पुरस्कार देखाइएको छैन। जन्मदिन ब्यानर खरिद गर्नु पुरस्कार होइन।","Doğum günü ödülleri yalnızca ayrı olarak yayımlandığında geçerlidir. Şu anda bağımsız doğum günü ödülü gösterilmemiştir. Doğum günü bannerı satın almak ödül değildir.","Las recompensas de cumpleaños solo se aplican cuando se publican por separado. Actualmente no se muestra una recompensa de cumpleaños independiente. Comprar un banner de cumpleaños no es una recompensa."],
  ["rewards.rankingCopy","This monthly reward is separate from First Recharge.","यह मासिक रिवॉर्ड First Recharge से अलग है।","هذه المكافأة الشهرية منفصلة عن مكافأة أول شحن.","یہ ماہانہ انعام پہلے ری چارج سے الگ ہے۔","এই মাসিক পুরস্কার প্রথম রিচার্জ থেকে আলাদা।","Эта месячная награда отличается от награды за первое пополнение.","Hadiah bulanan ini terpisah dari isi ulang pertama.","यो मासिक पुरस्कार पहिलो रिचार्जबाट अलग छ।","Bu aylık ödül İlk Yükleme'den ayrıdır.","Esta recompensa mensual es independiente de la primera recarga."],
  [
    "footer.tagline",
    "Room for a little more fun.",
    "थोड़ी और मस्ती की जगह।",
    "مساحة لمزيد من المرح."
  ,"مزید تفریح کے لیے ایک روم۔","আরও একটু আনন্দের জন্য একটি রুম।","Место для ещё большего веселья.","Room untuk sedikit lebih banyak kesenangan.","अलिकति थप रमाइलोका लागि एउटा रुम।","Biraz daha eğlenceye yer var.","Un espacio para divertirse un poco más."],
  [
    "invite.dynamicCode",
    "Copy this code before downloading, or open Funny Room if it is already installed.",
    "डाउनलोड करने से पहले यह कोड कॉपी करें। अगर Funny Room पहले से इंस्टॉल है, तो उसे खोलें।",
    "انسخ هذا الرمز قبل التنزيل، أو افتح Funny Room إذا كان مثبّتًا بالفعل."
  ,"ڈاؤن لوڈ سے پہلے یہ کوڈ کاپی کریں، یا Funny Room پہلے سے انسٹال ہے تو کھولیں۔","ডাউনলোডের আগে এই কোড কপি করুন, অথবা Funny Room ইতিমধ্যেই ইনস্টল থাকলে খুলুন।","Скопируйте код до скачивания или откройте Funny Room, если приложение уже установлено.","Salin kode ini sebelum mengunduh, atau buka Funny Room jika sudah terpasang.","डाउनलोड गर्नुअघि यो कोड प्रतिलिपि गर्नुहोस्, वा Funny Room पहिले नै इन्स्टल छ भने खोल्नुहोस्।","İndirmeden önce bu kodu kopyalayın veya Funny Room zaten yüklüyse açın.","Copia este código antes de descargar o abre Funny Room si ya está instalada."],
  [
    "invite.dynamicCopied",
    "Invite code copied.",
    "आमंत्रण कोड कॉपी हो गया।",
    "تم نسخ رمز الدعوة."
  ,"دعوتی کوڈ کاپی ہوگیا۔","আমন্ত্রণ কোড কপি হয়েছে।","Код приглашения скопирован.","Kode undangan disalin.","निमन्त्रणा कोड प्रतिलिपि भयो।","Davet kodu kopyalandı.","Código de invitación copiado."],
  [
    "invite.dynamicCopyFailure",
    "Copy is unavailable here. Select and copy the invite code manually.",
    "यहाँ अपने आप कॉपी नहीं हो सका। आमंत्रण कोड चुनकर खुद कॉपी करें।",
    "النسخ غير متاح هنا. حدّد رمز الدعوة وانسخه يدويًا."
  ,"یہاں کاپی دستیاب نہیں۔ دعوتی کوڈ خود منتخب کرکے کاپی کریں۔","এখানে কপি করা যায় না। আমন্ত্রণ কোড নিজে নির্বাচন করে কপি করুন।","Копирование здесь недоступно. Выделите и скопируйте код приглашения вручную.","Penyalinan tidak tersedia di sini. Pilih dan salin kode undangan secara manual.","यहाँ प्रतिलिपि गर्ने सुविधा उपलब्ध छैन। निमन्त्रणा कोड आफैं छानेर प्रतिलिपि गर्नुहोस्।","Burada kopyalama kullanılamıyor. Davet kodunu seçip elle kopyalayın.","No se puede copiar aquí. Selecciona y copia el código de invitación manualmente."],
  [
    "platform.noteAndroid",
    "On Android? Get Funny Room from Google Play.",
    "Android इस्तेमाल करते हैं? Google Play से Funny Room पाएँ।",
    "تستخدم Android؟ نزّل Funny Room من Google Play."
  ,"Android پر ہیں؟ Google Play سے Funny Room حاصل کریں۔","Android ব্যবহার করছেন? Google Play থেকে Funny Room পান।","У вас Android? Скачайте Funny Room в Google Play.","Menggunakan Android? Dapatkan Funny Room di Google Play.","Android मा हुनुहुन्छ? Google Play बाट Funny Room प्राप्त गर्नुहोस्।","Android mi kullanıyorsunuz? Funny Room'u Google Play'den indirin.","¿Usas Android? Descarga Funny Room desde Google Play."],
  [
    "platform.noteApple",
    "On iPhone or iPad? This version is not available yet.",
    "iPhone या iPad इस्तेमाल करते हैं? यह संस्करण अभी उपलब्ध नहीं है।",
    "تستخدم iPhone أو iPad؟ هذا الإصدار غير متاح حاليًا."
  ,"iPhone یا iPad پر ہیں؟ یہ ورژن ابھی دستیاب نہیں۔","iPhone বা iPad ব্যবহার করছেন? এই সংস্করণ এখনও উপলভ্য নয়।","У вас iPhone или iPad? Эта версия пока недоступна.","Menggunakan iPhone atau iPad? Versi ini belum tersedia.","iPhone वा iPad मा हुनुहुन्छ? यो संस्करण अझै उपलब्ध छैन।","iPhone veya iPad mi kullanıyorsunuz? Bu sürüm henüz mevcut değil.","¿Usas iPhone o iPad? Esta versión aún no está disponible."],
  [
    "platform.noteDesktop",
    "For Android phones and tablets · Google Play",
    "Android फ़ोन और टैबलेट के लिए · Google Play",
    "لهواتف وأجهزة Android اللوحية · Google Play"
  ,"Android فون اور ٹیبلیٹس کے لیے · Google Play","Android ফোন ও ট্যাবলেটের জন্য · Google Play","Для телефонов и планшетов Android · Google Play","Untuk ponsel dan tablet Android · Google Play","Android फोन र ट्याब्लेटका लागि · Google Play","Android telefonlar ve tabletler için · Google Play","Para teléfonos y tabletas Android · Google Play"],
  [
    "share.copied",
    "Download link copied.",
    "डाउनलोड लिंक कॉपी हो गया।",
    "تم نسخ رابط التنزيل."
  ,"ڈاؤن لوڈ لنک کاپی ہوگیا۔","ডাউনলোড লিংক কপি হয়েছে।","Ссылка для скачивания скопирована.","Tautan unduhan disalin.","डाउनलोड लिंक प्रतिलिपि भयो।","İndirme bağlantısı kopyalandı.","Enlace de descarga copiado."],
  [
    "share.failed",
    "Could not share. Use your browser’s Share option.",
    "साझा नहीं हो सका। अपने ब्राउज़र का «साझा करें» विकल्प इस्तेमाल करें।",
    "تعذّرت المشاركة. استخدم خيار المشاركة في متصفحك."
  ,"شیئر نہیں ہو سکا۔ براؤزر کا Share اختیار استعمال کریں۔","শেয়ার করা যায়নি। ব্রাউজারের Share বিকল্প ব্যবহার করুন।","Не удалось поделиться. Используйте функцию «Поделиться» в браузере.","Tidak dapat membagikan. Gunakan opsi Share di browser.","साझा गर्न सकिएन। ब्राउजरको Share विकल्प प्रयोग गर्नुहोस्।","Paylaşılamadı. Tarayıcınızın Paylaş seçeneğini kullanın.","No se pudo compartir. Usa la opción Compartir de tu navegador."],
  ["catalogue.seller.title","Normal Coin Seller packages","सामान्य कॉइन सेलर पैकेज","باقات بائع العملات العادي","عام کوائن سیلر پیکیجز","সাধারণ কয়েন বিক্রেতার প্যাকেজ","Пакеты обычных продавцов монет","Paket penjual Koin normal","सामान्य कोइन विक्रेताका प्याकेजहरू","Normal Jeton Satıcısı paketleri","Paquetes del vendedor normal de monedas"],
  ["catalogue.merchant.title","Merchant packages","मर्चेंट पैकेज","باقات التاجر","مرچنٹ پیکیجز","মার্চেন্ট প্যাকেজ","Пакеты мерчантов","Paket Merchant","मर्चेन्ट प्याकेजहरू","Tüccar paketleri","Paquetes del Comerciante"],
  ["catalogue.pack.usd","Package $ (USD)","पैकेज $ (USD)","الباقة $ (USD)","پیکیج $ (USD)","প্যাকেজ $ (USD)","Пакет, $ (USD)","Paket $ (USD)","प्याकेज $ (USD)","Paket $ (USD)","Paquete $ (USD)"],
  ["catalogue.pack.base","Base Coins","बेस कॉइन","العملات الأساسية","بنیادی کوائن","মূল কয়েন","Основные монеты","Koin dasar","आधार कोइन","Temel Jeton","Monedas base"],
  ["catalogue.pack.bonus","Bonus Coins (rate)","बोनस कॉइन (दर)","العملات الإضافية (النسبة)","بونس کوائن (شرح)","বোনাস কয়েন (হার)","Бонусные монеты (ставка)","Koin bonus (tarif)","बोनस कोइन (दर)","Bonus Jeton (oran)","Monedas de bonificación (tasa)"],
  ["catalogue.pack.total","Total Coins","कुल कॉइन","إجمالي العملات","کل کوائن","মোট কয়েন","Всего монет","Total Koin","कुल कोइन","Toplam Jeton","Monedas totales"],
  ["catalogue.room.catalogue","Room Reward tiers","रूम रिवॉर्ड के स्तर","شرائح مكافآت الغرف","روم انعام کے درجات","রুম পুরস্কারের স্তর","Уровни наград комнат","Tingkat hadiah Room","रुम पुरस्कारका तहहरू","Oda Ödülü seviyeleri","Niveles de recompensas de sala"],
  ["catalogue.room.tier","Tier","स्तर","الشريحة","درجہ","স্তর","Уровень","Tingkat","तह","Seviye","Nivel"],
  ["catalogue.room.target","Gift Coins in reward period","रिवॉर्ड अवधि के गिफ्ट कॉइन","عملات الهدايا خلال فترة المكافآت","انعام کی مدت میں گفٹ کوائن","পুরস্কার মেয়াদের গিফট কয়েন","Монеты за подарки в период награды","Koin Gift dalam periode hadiah","पुरस्कार अवधिका गिफ्ट कोइन","Ödül dönemindeki Hediye Jetonu","Monedas de regalo durante el período de recompensa"],
  ["catalogue.room.reward","Reward Coins","इनाम के कॉइन","عملات المكافأة","انعام کے کوائن","পুরস্কারের কয়েন","Монеты награды","Koin hadiah","पुरस्कार कोइन","Ödül Jetonu","Monedas de recompensa"],
  ["catalogue.room.rules","When the program is enabled, only eligible, unreversed gifts in the current reward period count. The reward is 10% of the highest fully completed tier, not the sum of tiers. Targets reset at each reward period; settlement follows its close.","कार्यक्रम चालू होने पर मौजूदा रिवॉर्ड अवधि के पात्र गिफ्ट गिने जाते हैं, जो वापस नहीं लिए गए हों। इनाम सबसे ऊँचे पूरे किए गए स्तर का 10% है, सभी स्तरों का जोड़ नहीं। लक्ष्य हर रिवॉर्ड अवधि पर रीसेट होते हैं और अवधि बंद होने के बाद निपटान होता है।","عند تفعيل البرنامج تُحتسب الهدايا المؤهلة التي لم تُعكس خلال فترة المكافآت الحالية. المكافأة 10% من أعلى شريحة مكتملة بالكامل، وليست مجموع الشرائح. تُعاد الأهداف في كل فترة مكافآت وتتم التسوية بعد إغلاقها.","پروگرام فعال ہونے پر موجودہ انعامی مدت میں صرف اہل اور واپس نہ کیے گئے گفٹس گنے جاتے ہیں۔ انعام مکمل کیے گئے سب سے بلند درجے کا 10% ہے، تمام درجات کا مجموعہ نہیں۔ اہداف ہر انعامی مدت میں ری سیٹ ہوتے ہیں؛ حساب مدت کے اختتام کے بعد ہوتا ہے۔","প্রোগ্রাম সক্রিয় থাকলে বর্তমান পুরস্কার মেয়াদের যোগ্য, ফেরত না নেওয়া গিফটই গণনা হয়। পুরস্কার সর্বোচ্চ সম্পন্ন স্তরের 10%, স্তরগুলির যোগফল নয়। প্রতি মেয়াদে লক্ষ্য রিসেট হয়; মেয়াদ শেষ হলে নিষ্পত্তি হয়।","При активной программе учитываются только подходящие неотменённые подарки в текущем периоде. Награда составляет 10% наивысшей полностью достигнутой ступени, а не сумму ступеней. Цели сбрасываются в каждом новом периоде награды; расчёт выполняется после его завершения.","Saat program aktif, hanya Gift yang memenuhi syarat dan tidak dibatalkan selama periode hadiah saat ini yang dihitung. Hadiah adalah 10% dari tingkat tertinggi yang sepenuhnya tercapai, bukan jumlah semua tingkat. Target diatur ulang tiap periode hadiah; penyelesaian mengikuti penutupan periode.","कार्यक्रम सक्रिय हुँदा हालको पुरस्कार अवधिका पात्र र फिर्ता नगरिएका गिफ्ट मात्र गनिन्छन्। पुरस्कार पूरा भएको सबैभन्दा माथिल्लो तहको 10% हो, सबै तहहरूको योग होइन। हरेक पुरस्कार अवधिमा लक्ष्य रिसेट हुन्छ; अवधि सकिएपछि हिसाब हुन्छ।","Program açıkken yalnızca mevcut ödül dönemindeki uygun ve geri alınmamış hediyeler sayılır. Ödül, seviyelerin toplamı değil tamamen tamamlanan en yüksek seviyenin %10'udur. Hedefler her ödül döneminde sıfırlanır; dönem kapandıktan sonra hesaplaşma yapılır.","Con el programa activo, solo cuentan los regalos elegibles no revertidos del período de recompensa actual. La recompensa es el 10% del nivel más alto totalmente completado, no la suma de niveles. Los objetivos se reinician en cada período; la liquidación se realiza al cerrarse."],
  ["catalogue.room.extra","Beyond 500 million, each additional full 100 million counts. For example, 550 million earns 50 million; 600 million earns 60 million.","50 करोड़ के बाद हर अतिरिक्त पूरे 10 करोड़ गिने जाते हैं। उदाहरण: 55 करोड़ पर 5 करोड़ इनाम और 60 करोड़ पर 6 करोड़ इनाम।","بعد 500 مليون، تُحتسب كل 100 مليون إضافية مكتملة. مثلًا، 550 مليونًا تعطي 50 مليونًا؛ و600 مليون تعطي 60 مليونًا.","500 ملین کے بعد ہر مزید پورے 100 ملین گنے جاتے ہیں۔ مثلاً 550 ملین پر 50 ملین، 600 ملین پر 60 ملین انعام۔","500 মিলিয়নের পর প্রতি অতিরিক্ত পূর্ণ 100 মিলিয়ন গণনা হয়। যেমন 550 মিলিয়নে 50 মিলিয়ন, 600 মিলিয়নে 60 মিলিয়ন পুরস্কার।","После 500 миллионов учитывается каждая дополнительная полная сотня миллионов. Например, за 550 миллионов — 50 миллионов, за 600 миллионов — 60 миллионов.","Di atas 500 juta, setiap tambahan penuh 100 juta dihitung. Contoh: 550 juta menghasilkan 50 juta; 600 juta menghasilkan 60 juta.","500 मिलियनपछि हरेक थप पूरा 100 मिलियन गनिन्छ। उदाहरणका लागि 550 मिलियनमा 50 मिलियन; 600 मिलियनमा 60 मिलियन पुरस्कार।","500 milyondan sonra her ek tam 100 milyon sayılır. Örneğin 550 milyon 50 milyon, 600 milyon 60 milyon kazandırır.","Más allá de 500 millones, cada 100 millones completos adicionales cuentan. Por ejemplo, 550 millones generan 50 millones; 600 millones generan 60 millones."],
  ["rewardDetail.checkCaption","Seven check-in rewards","सात चेक-इन के इनाम","مكافآت تسجيل الحضور السبع","سات چیک اِن انعامات","সাতটি চেক-ইন পুরস্কার","Семь наград за отметки","Tujuh hadiah check-in","सात चेक-इन पुरस्कारहरू","Yedi giriş ödülü","Siete recompensas de registro diario"],
  ["rewardDetail.checkStep","Successful check-in","सफल चेक-इन","تسجيل حضور ناجح","کامیاب چیک اِن","সফল চেক-ইন","Успешная отметка","Check-in berhasil","सफल चेक-इन","Başarılı giriş","Registro exitoso"],
  ["rewardDetail.rechargeCaption","First Recharge milestones","पहले रिचार्ज के स्तर","شرائح الشحن الأول","پہلے ری چارج کے اہداف","প্রথম রিচার্জের মাইলফলক","Ступени первого пополнения","Pencapaian isi ulang pertama","पहिलो रिचार्जका लक्ष्यहरू","İlk Yükleme hedefleri","Objetivos de primera recarga"],
  ["rewardDetail.rechargeCoins","Verified recharge (Coins)","सत्यापित रिचार्ज (कॉइन)","الشحن الموثّق (عملات)","تصدیق شدہ ری چارج (کوائن)","যাচাইকৃত রিচার্জ (কয়েন)","Проверенное пополнение (монеты)","Isi ulang terverifikasi (Koin)","प्रमाणित रिचार्ज (कोइन)","Doğrulanmış yükleme (Jeton)","Recarga verificada (monedas)"],
  ["rewardDetail.task1","Newcomer (once): gain three followers for 10 Coins.","नए सदस्य (एक बार): तीन फ़ॉलोअर पाने पर 10 कॉइन।","للمنضمين الجدد (مرة واحدة): احصل على ثلاثة متابعين مقابل 10 عملات.","نیا رکن (ایک بار): تین فالوورز حاصل کرنے پر 10 کوائن۔","নতুন সদস্য (একবার): 10 কয়েনের জন্য তিনজন ফলোয়ার অর্জন করুন।","Новичок (один раз): получите трёх подписчиков за 10 монет.","Pendatang baru (sekali): dapatkan tiga pengikut untuk 10 Koin.","नयाँ सदस्य (एकपटक): 10 कोइनका लागि तीन फलोअर प्राप्त गर्नुहोस्।","Yeni gelen (bir kez): 10 jeton için üç takipçi kazanın.","Nuevo usuario (una vez): consigue tres seguidores por 10 monedas."],
  ["rewardDetail.task2","Newcomer (once): like Moments from three different members for one Chat Card.","नए सदस्य (एक बार): तीन अलग सदस्यों के Moments लाइक करने पर एक चैट कार्ड।","للمنضمين الجدد (مرة واحدة): أعجب بمنشورات اللحظات لثلاثة أعضاء مختلفين مقابل بطاقة دردشة واحدة.","نیا رکن (ایک بار): تین مختلف ارکان کے Moments کو لائک کرنے پر ایک چیٹ کارڈ۔","নতুন সদস্য (একবার): একটি চ্যাট কার্ডের জন্য তিনজন ভিন্ন সদস্যের Moments-এ লাইক দিন।","Новичок (один раз): поставьте отметку «Нравится» в Moments трёх разных участников за одну карту чата.","Pendatang baru (sekali): sukai Moments dari tiga anggota berbeda untuk satu Chat Card.","नयाँ सदस्य (एकपटक): एउटा च्याट कार्डका लागि तीन फरक सदस्यका Moments मन पराउनुहोस्।","Yeni gelen (bir kez): bir Sohbet Kartı için üç farklı üyenin Moments gönderisini beğenin.","Nuevo usuario (una vez): da Me gusta a Moments de tres miembros distintos por una Tarjeta de chat."],
  ["rewardDetail.task3","Daily: publish a Moment for 100 Coins.","रोज़ाना: एक Moment पोस्ट करने पर 100 कॉइन।","يوميًا: انشر لحظة مقابل 100 عملة.","روزانہ: ایک Moment شائع کرنے پر 100 کوائن۔","দৈনিক: 100 কয়েনের জন্য একটি Moment প্রকাশ করুন।","Ежедневно: опубликуйте Moment за 100 монет.","Harian: terbitkan Moment untuk 100 Koin.","दैनिक: 100 कोइनका लागि एउटा Moment प्रकाशित गर्नुहोस्।","Günlük: 100 jeton için bir Moment yayımlayın.","Diaria: publica un Moment por 100 monedas."],
  ["rewardDetail.task4","Daily: share a room for 100 Coins after review.","रोज़ाना: रूम शेयर करने पर समीक्षा के बाद 100 कॉइन।","يوميًا: شارك غرفة مقابل 100 عملة بعد المراجعة.","روزانہ: روم شیئر کرنے پر جائزے کے بعد 100 کوائن۔","দৈনিক: রুম শেয়ার করুন, পর্যালোচনার পর 100 কয়েন।","Ежедневно: поделитесь комнатой за 100 монет после проверки.","Harian: bagikan Room untuk 100 Koin setelah peninjauan.","दैनिक: रुम साझा गर्नुहोस्, समीक्षापछि 100 कोइन।","Günlük: incelemeden sonra 100 jeton için bir oda paylaşın.","Diaria: comparte una sala por 100 monedas después de revisión."],
  ["rewardDetail.task5","Daily: share the Funny Room invite for one Football after review.","रोज़ाना: Funny Room का इनवाइट शेयर करने पर समीक्षा के बाद एक फ़ुटबॉल।","يوميًا: شارك دعوة Funny Room مقابل كرة قدم واحدة بعد المراجعة.","روزانہ: Funny Room کی دعوت شیئر کرنے پر جائزے کے بعد ایک فٹ بال۔","দৈনিক: Funny Room-এর আমন্ত্রণ শেয়ার করুন, পর্যালোচনার পর একটি ফুটবল।","Ежедневно: поделитесь приглашением Funny Room за один футбольный мяч после проверки.","Harian: bagikan undangan Funny Room untuk satu Football setelah peninjauan.","दैनिक: Funny Room निमन्त्रणा साझा गर्नुहोस्, समीक्षापछि एउटा फुटबल।","Günlük: incelemeden sonra bir Futbol Topu için Funny Room davetini paylaşın.","Diaria: comparte la invitación de Funny Room por un balón de fútbol después de revisión."],
  ["rewardDetail.task6","Weekly: publish a share post and provide evidence for 2,000 Coins after review. One qualifying social channel per day, and one claim per channel per Riyadh calendar week.","साप्ताहिक: शेयर पोस्ट डालें और प्रमाण दें। समीक्षा के बाद 2,000 कॉइन। प्रति दिन एक पात्र सोशल चैनल और रियाद कैलेंडर के हर हफ़्ते में हर चैनल पर एक क्लेम।","أسبوعيًا: انشر منشور مشاركة وقدّم الدليل مقابل 2,000 عملة بعد المراجعة. قناة اجتماعية مؤهلة واحدة يوميًا ومطالبة واحدة لكل قناة في الأسبوع التقويمي بتوقيت الرياض.","ہفتہ وار: شیئر پوسٹ شائع کریں اور ثبوت دیں، جائزے کے بعد 2,000 کوائن۔ روزانہ ایک اہل سوشل چینل اور ریاض کیلنڈر ہفتے میں ہر چینل پر ایک کلیم۔","সাপ্তাহিক: শেয়ার পোস্ট প্রকাশ ও প্রমাণ দিন, পর্যালোচনার পর 2,000 কয়েন। দিনে একটি যোগ্য সামাজিক চ্যানেল এবং রিয়াদ ক্যালেন্ডার সপ্তাহে প্রতি চ্যানেলে একটি দাবি।","Еженедельно: опубликуйте запись с приглашением и предоставьте подтверждение за 2,000 монет после проверки. Один подходящий социальный канал в день и один запрос на канал в календарную неделю по времени Эр-Рияда.","Mingguan: terbitkan unggahan berbagi dan berikan bukti untuk 2,000 Koin setelah peninjauan. Satu saluran sosial yang memenuhi syarat per hari dan satu klaim per saluran per minggu kalender Riyadh.","साप्ताहिक: साझा पोस्ट प्रकाशित गरी प्रमाण दिनुहोस्, समीक्षापछि 2,000 कोइन। प्रतिदिन एउटा पात्र सामाजिक च्यानल र प्रति रियाद क्यालेन्डर हप्ता प्रत्येक च्यानलमा एक दाबी।","Haftalık: incelemeden sonra 2,000 jeton için bir paylaşım gönderisi yayımlayın ve kanıt sunun. Günde bir uygun sosyal kanal ve Riyad takvim haftası başına kanal başına bir talep.","Semanal: publica una publicación compartida y aporta pruebas por 2,000 monedas después de revisión. Un canal social elegible por día y una solicitud por canal en cada semana natural de Riad."],
  ["rewards.spin","Daily Spin","डेली स्पिन","الدوران اليومي","روزانہ اسپن","দৈনিক স্পিন","Ежедневное вращение","Putaran harian","दैनिक स्पिन","Günlük Çark","Giro diario"],
  ["rewards.spinCopy","Where available, one free spin per Saudi calendar day awards Stars, not cash.","उपलब्ध होने पर सऊदी कैलेंडर के हर दिन एक मुफ़्त स्पिन मिलता है। इनाम स्टार्स हैं, नकद नहीं।","عند توفرها، تمنح دورة مجانية واحدة في كل يوم تقويمي بتوقيت السعودية نجومًا، لا نقدًا.","دستیاب ہونے پر ہر سعودی کیلنڈر دن ایک مفت اسپن پر Stars ملتے ہیں، نقد رقم نہیں۔","উপলভ্য হলে প্রতি সৌদি ক্যালেন্ডার দিনে একটি বিনামূল্যের স্পিনে Stars পাওয়া যায়, নগদ নয়।","При наличии функции одно бесплатное вращение за саудовский календарный день даёт звёзды, а не наличные.","Jika tersedia, satu putaran gratis per hari kalender Saudi memberikan Stars, bukan uang tunai.","उपलब्ध हुँदा हरेक साउदी क्यालेन्डर दिन एउटा निःशुल्क स्पिनबाट Stars पाइन्छ, नगद होइन।","Kullanılabilir olduğunda her Suudi Arabistan takvim günü bir ücretsiz çevirme nakit değil Stars verir.","Cuando esté disponible, un giro gratis por día natural de Arabia Saudita concede Stars, no efectivo."],
  ["rewards.rocket","Rocket Rewards","रॉकेट रिवॉर्ड","مكافآت الصاروخ","راکٹ انعامات","রকেট পুরস্কার","Награды Rocket","Hadiah Rocket","रकेट पुरस्कारहरू","Rocket Ödülleri","Recompensas Rocket"],
  ["rewards.rocketCopy","Where enabled, Rocket automatically creates a Lucky Pocket. Each level divides the full Coin pool below into 60 random packets. The pool is not the amount paid to each person.","चालू होने पर Rocket अपने-आप एक Lucky Pocket बनाता है। हर स्तर में नीचे दी कुल कॉइन राशि 60 रैंडम पैकेट में बँटती है। यह राशि हर व्यक्ति को नहीं मिलती।","عند تفعيله، ينشئ الصاروخ جيب حظ تلقائيًا. يقسم كل مستوى إجمالي العملات الموضّح أدناه إلى 60 حصة عشوائية. الإجمالي ليس نصيب كل فرد.","فعال ہونے پر راکٹ خودکار طور پر لکی پاکٹ بناتا ہے۔ ہر لیول نیچے دیے گئے مکمل کوائن پول کو 60 اتفاقی پیکٹس میں تقسیم کرتا ہے۔ یہ پول ہر شخص کو ملنے والی رقم نہیں۔","সক্রিয় থাকলে রকেট স্বয়ংক্রিয়ভাবে লাকি পকেট তৈরি করে। প্রতিটি স্তর নীচের সম্পূর্ণ কয়েন পুলকে 60টি দৈব প্যাকেটে ভাগ করে। পুলটি প্রত্যেকের প্রাপ্ত পরিমাণ নয়।","При активной функции Rocket автоматически создаёт Lucky Pocket. На каждом уровне весь указанный ниже пул монет делится на 60 случайных пакетов. Пул не является суммой выплаты одному участнику.","Jika diaktifkan, Rocket otomatis membuat Lucky Pocket. Setiap tingkat membagi seluruh kumpulan Koin di bawah menjadi 60 paket acak. Kumpulan bukan jumlah yang dibayarkan kepada setiap orang.","सक्रिय हुँदा रकेटले स्वतः लक्की पकेट सिर्जना गर्छ। हरेक तहले तलको पूरै कोइन पूललाई 60 अनियमित प्याकेटमा बाँड्छ। यो पूल प्रत्येक व्यक्तिलाई भुक्तानी हुने रकम होइन।","Etkin olduğunda Rocket otomatik olarak Lucky Pocket oluşturur. Her seviye aşağıda belirtilen tam jeton havuzunu 60 rastgele pakete böler. Havuz her kişiye ödenen tutar değildir.","Con la función activa, Rocket crea automáticamente un Lucky Pocket. Cada nivel divide el fondo total de monedas indicado abajo en 60 paquetes aleatorios. El fondo no es la cantidad pagada a cada persona."],
  ["rewards.family","Family Rewards","फ़ैमिली रिवॉर्ड","مكافآت العائلة","فیملی انعامات","ফ্যামিলি পুরস্কার","Награды семей","Hadiah Family","फ्यामिली पुरस्कारहरू","Aile Ödülleri","Recompensas familiares"],
  ["rewards.familyCopy","When the Family ranking applies, a family needs at least 10,000,000 in eligible Coin contribution to qualify. A shared pool of 10% of the combined qualifying score of the top 10 families is allocated by rank to the leader and up to three contributors. Family Check-In and the Family Bag are separate features.","फ़ैमिली रैंकिंग लागू होने पर पात्रता के लिए कम से कम 10,000,000 कॉइन का पात्र योगदान चाहिए। शीर्ष 10 पात्र फ़ैमिली के कुल पात्र स्कोर का 10% साझा इनाम बनता है। यह रैंक के मुताबिक लीडर और अधिकतम तीन योगदानकर्ताओं में बाँटा जाता है। फ़ैमिली चेक-इन और फ़ैमिली बैग अलग फ़ीचर हैं।","عند تطبيق ترتيب العائلات، يلزم 10,000,000 عملة على الأقل من المساهمات المؤهلة. يُخصّص 10% من مجموع النقاط المؤهلة لأفضل عشر عائلات في رصيد مكافآت مشترك، ويُوزّع حسب الترتيب على القائد وما يصل إلى ثلاثة مساهمين. تسجيل حضور العائلة وحقيبة العائلة ميزتان منفصلتان.","جب فیملی رینکنگ لاگو ہو، اہل ہونے کے لیے فیملی کو کم از کم 10,000,000 اہل کوائن کا حصہ چاہیے۔ ٹاپ 10 فیملیز کے مجموعی اہل اسکور کا 10% مشترکہ پول رینک کے مطابق لیڈر اور زیادہ سے زیادہ تین حصہ لینے والوں کو تقسیم ہوتا ہے۔ فیملی چیک اِن اور فیملی بیگ الگ خصوصیات ہیں۔","ফ্যামিলি র‌্যাঙ্কিং প্রযোজ্য হলে যোগ্যতার জন্য ফ্যামিলির অন্তত 10,000,000 যোগ্য কয়েন অবদান দরকার। শীর্ষ 10 ফ্যামিলির সম্মিলিত যোগ্য স্কোরের 10% ভাগ করা পুল র‌্যাঙ্ক অনুযায়ী লিডার ও সর্বাধিক তিনজন অবদানকারীকে দেওয়া হয়। ফ্যামিলি চেক-ইন ও ফ্যামিলি ব্যাগ আলাদা ফিচার।","Когда действует семейный рейтинг, семья должна набрать не менее 10,000,000 соответствующих условиям монет. Общий пул 10% совокупного подходящего результата 10 лучших семей распределяется по рангу между лидером и максимум тремя участниками с наибольшим вкладом. Семейная отметка и семейная сумка — отдельные функции.","Saat peringkat Family berlaku, Family memerlukan setidaknya 10,000,000 kontribusi Koin yang memenuhi syarat. Kumpulan bersama sebesar 10% dari skor gabungan 10 Family teratas yang memenuhi syarat dialokasikan menurut peringkat kepada pemimpin dan hingga tiga kontributor. Check-in Family dan Family Bag adalah fitur terpisah.","फ्यामिली र्‍याङ्किङ लागू हुँदा पात्र हुन फ्यामिलीले कम्तीमा 10,000,000 पात्र कोइन योगदान गर्नुपर्छ। शीर्ष 10 फ्यामिलीको संयुक्त पात्र स्कोरको 10% साझा पूल र्‍याङ्कअनुसार लिडर र बढीमा तीन योगदानकर्तालाई बाँडिन्छ। फ्यामिली चेक-इन र फ्यामिली ब्याग अलग सुविधा हुन्।","Aile sıralaması geçerli olduğunda bir ailenin uygun katkıdan en az 10,000,000 jeton alması gerekir. İlk 10 ailenin toplam uygun puanının %10'undan oluşan ortak havuz sıralamaya göre lider ve en fazla üç katkı sağlayıcıya dağıtılır. Aile Girişi ve Aile Çantası ayrı özelliklerdir.","Cuando se aplica la clasificación familiar, una familia debe reunir al menos 10,000,000 monedas de contribución elegible. Un fondo común del 10% de los puntos elegibles combinados de las 10 mejores familias se distribuye por posición al líder y hasta tres contribuyentes. El registro familiar y la bolsa familiar son funciones separadas."],
  ["rewards.cp","CP Rewards","CP रिवॉर्ड","مكافآت CP","CP انعامات","CP পুরস্কার","Награды CP","Hadiah CP","CP पुरस्कारहरू","CP Ödülleri","Recompensas CP"],
  ["rewards.cpCopy","Checking current CP rewards…","मौजूदा CP रिवॉर्ड जाँचे जा रहे हैं…","جارٍ التحقق من مكافآت CP الحالية…","موجودہ CP انعامات کی جانچ ہو رہی ہے…","বর্তমান CP পুরস্কার যাচাই করা হচ্ছে…","Проверяем текущие награды CP…","Memeriksa hadiah CP saat ini…","हालका CP पुरस्कार जाँच हुँदैछन्…","Mevcut CP ödülleri kontrol ediliyor…","Se están comprobando las recompensas CP actuales…"],
  ["rewardDetail.rocket0","Rocket Lucky Pocket levels","Rocket Lucky Pocket के स्तर","مستويات جيب حظ الصاروخ","راکٹ لکی پاکٹ لیولز","রকেট লাকি পকেট স্তর","Уровни Rocket Lucky Pocket","Tingkat Rocket Lucky Pocket","रकेट लक्की पकेटका तहहरू","Rocket Lucky Pocket seviyeleri","Niveles de Rocket Lucky Pocket"],
  ["rewardDetail.rocket1","Rocket level","Rocket स्तर","مستوى الصاروخ","راکٹ لیول","রকেট স্তর","Уровень Rocket","Tingkat Rocket","रकेट तह","Rocket seviyesi","Nivel Rocket"],
  ["rewardDetail.rocket2","Pool Coins","कुल कॉइन","إجمالي العملات","پول کوائن","পুল কয়েন","Монеты пула","Koin kumpulan","पूल कोइन","Havuz Jetonu","Monedas del fondo"],
  ["rewardDetail.rocket3","Collection window (seconds)","लेने का समय (सेकंड)","مهلة الاستلام (ثانية)","وصولی کی مدت (سیکنڈ)","সংগ্রহের সময় (সেকেন্ড)","Время сбора (секунды)","Jendela pengumpulan (detik)","सङ्कलन अवधि (सेकेन्ड)","Toplama süresi (saniye)","Tiempo de recogida (segundos)"],
  ["rewards.agency","Agency Rewards","एजेंसी रिवॉर्ड","مكافآت الوكالة","ایجنسی انعامات","এজেন্সি পুরস্কার","Награды агентств","Hadiah agensi","एजेन्सी पुरस्कारहरू","Ajans Ödülleri","Recompensas de agencia"],
  ["rewards.agencyCopy","Agency Rewards are separate from regular agency commission. Agency ranking rewards apply only where an event publishes eligibility and prizes.","एजेंसी रिवॉर्ड नियमित एजेंसी कमीशन से अलग हैं। एजेंसी रैंकिंग का इनाम तभी लागू होता है जब इवेंट में पात्रता और इनाम प्रकाशित हों।","مكافآت الوكالة منفصلة عن العمولة العادية. تُطبّق مكافآت ترتيب الوكالات فقط عندما تنشر الفعالية شروط الأهلية والجوائز.","ایجنسی انعامات معمول کے ایجنسی کمیشن سے الگ ہیں۔ ایجنسی رینکنگ انعام صرف اس ایونٹ میں ملتا ہے جس کی اہلیت اور انعامات شائع ہوں۔","এজেন্সি পুরস্কার নিয়মিত এজেন্সি কমিশন থেকে আলাদা। কোনো ইভেন্ট যোগ্যতা ও পুরস্কার প্রকাশ করলেই এজেন্সি র‌্যাঙ্কিং পুরস্কার প্রযোজ্য।","Награды агентств отличаются от обычной комиссии агентства. Рейтинговые награды агентств действуют только при публикации условий и призов события.","Hadiah Agensi terpisah dari komisi agensi reguler. Hadiah peringkat agensi hanya berlaku jika acara memublikasikan kelayakan dan hadiah.","एजेन्सी पुरस्कार नियमित एजेन्सी कमिसनबाट अलग हुन्। इभेन्टले पात्रता र पुरस्कार प्रकाशित गरेको अवस्थामा मात्र एजेन्सी र्‍याङ्किङ पुरस्कार लागू हुन्छ।","Ajans ödülleri normal ajans komisyonundan ayrıdır. Ajans sıralama ödülleri yalnızca bir etkinlik uygunluk ve ödülleri yayımladığında geçerlidir.","Las recompensas de agencia son independientes de la comisión ordinaria de agencia. Las recompensas de clasificación de agencias solo se aplican cuando un evento publica la elegibilidad y los premios."],
  ["rewards.agencyLink","See Agency commission policy","एजेंसी कमीशन पॉलिसी देखें","عرض سياسة عمولة الوكالة","ایجنسی کمیشن پالیسی دیکھیں","এজেন্সি কমিশন নীতি দেখুন","Посмотреть правила комиссии агентства","Lihat kebijakan komisi agensi","एजेन्सी कमिसन नीति हेर्नुहोस्","Ajans komisyon politikasına bakın","Consultar la política de comisión de agencia"],
  ["rewards.bd","BD Rewards","BD रिवॉर्ड","مكافآت BD","BD انعامات","BD পুরস্কার","Награды BD","Hadiah BD","BD पुरस्कारहरू","BD Ödülleri","Recompensas BD"],
  ["rewards.bdCopy","See BD Ranking in the app for any published rewards. BD commission follows its own policy.","प्रकाशित इनामों के लिए ऐप में BD Ranking देखें। BD कमीशन की अपनी पॉलिसी है।","راجع ترتيب BD في التطبيق لمعرفة أي مكافآت منشورة. تخضع عمولة BD لسياستها الخاصة.","شائع شدہ انعامات کے لیے ایپ میں BD رینکنگ دیکھیں۔ BD کمیشن کی اپنی الگ پالیسی ہے۔","প্রকাশিত পুরস্কারের জন্য অ্যাপে BD র‌্যাঙ্কিং দেখুন। BD কমিশনের নিজস্ব নীতি রয়েছে।","Проверьте опубликованные награды в рейтинге BD в приложении. Комиссия BD регулируется отдельными правилами.","Lihat peringkat BD dalam aplikasi untuk hadiah yang dipublikasikan. Komisi BD mengikuti kebijakannya sendiri.","प्रकाशित पुरस्कारका लागि एपमा BD र्‍याङ्किङ हेर्नुहोस्। BD कमिसनले आफ्नै नीति पालना गर्छ।","Yayımlanmış ödüller için uygulamadaki BD Sıralamasına bakın. BD komisyonu kendi politikasına tabidir.","Consulta las recompensas publicadas en la clasificación BD de la aplicación. La comisión BD sigue su propia política."],
  ["rewards.bdLink","See BD commission policy","BD कमीशन पॉलिसी देखें","عرض سياسة عمولة BD","BD کمیشن پالیسی دیکھیں","BD কমিশন নীতি দেখুন","Посмотреть правила комиссии BD","Lihat kebijakan komisi BD","BD कमिसन नीति हेर्नुहोस्","BD komisyon politikasına bakın","Consultar la política de comisión BD"],
  ["rewards.pk","PK Rewards","PK रिवॉर्ड","مكافآت PK","PK انعامات","PK পুরস্কার","Награды PK","Hadiah PK","PK पुरस्कारहरू","PK Ödülleri","Recompensas PK"],
  ["rewards.pkCopy","No separate PK reward is currently listed. Taking part in a Room PK challenge does not automatically earn a reward.","फ़िलहाल अलग PK रिवॉर्ड सूची में नहीं है। रूम PK चैलेंज में भाग लेने से अपने-आप इनाम नहीं मिलता।","لا تُعرض حاليًا مكافأة مستقلة لتحديات PK. المشاركة في تحدي PK داخل الغرفة لا تمنح مكافأة تلقائيًا.","اس وقت الگ PK انعام درج نہیں۔ روم PK چیلنج میں شرکت سے خودکار طور پر انعام نہیں ملتا۔","বর্তমানে আলাদা PK পুরস্কার তালিকাভুক্ত নেই। রুম PK চ্যালেঞ্জে অংশ নিলেই স্বয়ংক্রিয় পুরস্কার হয় না।","Отдельная награда PK сейчас не указана. Участие в испытании Room PK не означает автоматическое получение награды.","Saat ini tidak ada hadiah PK terpisah yang tercantum. Mengikuti tantangan Room PK tidak otomatis menghasilkan hadiah.","हाल छुट्टै PK पुरस्कार सूचीबद्ध छैन। रुम PK चुनौतीमा सहभागी हुँदैमा स्वतः पुरस्कार पाइँदैन।","Şu anda ayrı bir PK ödülü listelenmiyor. Oda PK mücadelesine katılmak otomatik olarak ödül kazandırmaz.","No hay una recompensa PK independiente indicada actualmente. Participar en un desafío PK de sala no genera automáticamente una recompensa."],

  ["rewards.agencyWeeklyCaption","Weekly Agency ranking rewards","साप्ताहिक एजेंसी रैंकिंग इनाम","مكافآت ترتيب الوكالات الأسبوعي","ہفتہ وار ایجنسی رینکنگ انعامات","সাপ্তাহিক এজেন্সি র‌্যাঙ্কিং পুরস্কার","Еженедельные рейтинговые награды агентств","Hadiah peringkat agensi mingguan","साप्ताहिक एजेन्सी र्‍याङ्किङ पुरस्कारहरू","Haftalık Ajans sıralama ödülleri","Recompensas semanales de clasificación de agencias"],
  ["rewards.agencyWeeklyRank","Rank","रैंक","الترتيب","رینک","র‌্যাঙ্ক","Ранг","Peringkat","र्‍याङ्क","Sıra","Posición"],
  ["rewards.follow","Follow Rewards","फ़ॉलो रिवॉर्ड","مكافآت المتابعة","فالو انعامات","ফলো পুরস্কার","Награды за подписку","Hadiah mengikuti","फलो पुरस्कारहरू","Takip Ödülleri","Recompensas por seguir"],
  ["rewards.followCopy","Following someone does not itself earn a reward.","किसी को फ़ॉलो करने से अपने-आप इनाम नहीं मिलता।","متابعة شخص لا تمنح مكافأة بحد ذاتها.","کسی کو فالو کرنے سے خود بخود انعام نہیں ملتا۔","কাউকে ফলো করলেই নিজে পুরস্কার পাওয়া যায় না।","Сама по себе подписка на пользователя не приносит награду.","Mengikuti seseorang tidak dengan sendirinya menghasilkan hadiah.","कसैलाई फलो गर्दैमा आफैंले पुरस्कार पाउनुहुन्न।","Birini takip etmek tek başına ödül kazandırmaz.","Seguir a alguien no concede una recompensa por sí solo."],
  ["rewards.followLink","See the followers task","फ़ॉलोअर वाला टास्क देखें","عرض مهمة المتابعين","فالوورز ٹاسک دیکھیں","ফলোয়ার টাস্ক দেখুন","Посмотреть задание на подписчиков","Lihat tugas pengikut","फलोअर टास्क हेर्नुहोस्","Takipçi görevine bakın","Consultar la tarea de seguidores"],
  ["rewards.game","Game Rewards","गेम रिवॉर्ड","مكافآت الألعاب","گیم انعامات","গেম পুরস্কার","Игровые награды","Hadiah game","गेम पुरस्कारहरू","Oyun Ödülleri","Recompensas de juegos"],
  ["rewards.gameCopy","Open Games in Funny Room to find available free practice modes. Practice points are not wallet Coins and cannot be transferred or withdrawn. No separate Game Reward is currently published.","उपलब्ध मुफ़्त प्रैक्टिस मोड देखने के लिए Funny Room में Games खोलें। प्रैक्टिस पॉइंट वॉलेट कॉइन नहीं हैं; उन्हें ट्रांसफ़र या विड्रॉ नहीं कर सकते। फिलहाल अलग Game Reward प्रकाशित नहीं है।","افتح Games في Funny Room لمعرفة أوضاع التدريب المجانية المتاحة. نقاط التدريب ليست عملات محفظة ولا يمكن تحويلها أو سحبها. لا توجد حاليًا مكافأة ألعاب منفصلة منشورة.","دستیاب مفت پریکٹس موڈز کے لیے Funny Room میں Games کھولیں۔ پریکٹس پوائنٹس والیٹ کوائن نہیں اور انہیں ٹرانسفر یا نکالا نہیں جا سکتا۔ اس وقت الگ گیم انعام شائع نہیں۔","উপলভ্য বিনামূল্যের অনুশীলন মোডের জন্য Funny Room-এ Games খুলুন। অনুশীলন পয়েন্ট ওয়ালেট কয়েন নয়, ট্রান্সফার বা উত্তোলন করা যায় না। বর্তমানে আলাদা গেম পুরস্কার প্রকাশিত নয়।","Откройте «Игры» в Funny Room, чтобы найти доступные бесплатные тренировочные режимы. Тренировочные баллы не являются монетами кошелька, их нельзя переводить или выводить. Отдельная игровая награда пока не опубликована.","Buka Games di Funny Room untuk melihat mode latihan gratis yang tersedia. Poin latihan bukan Koin dompet dan tidak dapat ditransfer atau ditarik. Saat ini tidak ada hadiah Game terpisah yang dipublikasikan.","उपलब्ध निःशुल्क अभ्यास मोड हेर्न Funny Room मा Games खोल्नुहोस्। अभ्यास पोइन्ट वालेट कोइन होइनन् र पठाउन वा निकाल्न सकिँदैन। हाल छुट्टै गेम पुरस्कार प्रकाशित छैन।","Mevcut ücretsiz alıştırma modlarını görmek için Funny Room'da Oyunlar'ı açın. Alıştırma puanları cüzdan jetonu değildir; aktarılamaz veya çekilemez. Şu anda ayrı bir Oyun Ödülü yayımlanmamıştır.","Abre Juegos en Funny Room para ver los modos de práctica gratuitos disponibles. Los puntos de práctica no son monedas del monedero y no se pueden transferir ni retirar. No hay una recompensa de juego independiente publicada actualmente."],
  ["role.hostCounting1","Normal Gift Counting: 100%.","सामान्य गिफ्ट गणना: 100%।","احتساب الهدايا العادية: 100%.","عام گفٹ گنتی: 100%۔","সাধারণ গিফট গণনা: 100%।","Учёт обычных подарков: 100%.","Penghitungan Gift normal: 100%.","सामान्य गिफ्ट गणना: 100%।","Normal Hediye Sayımı: %100.","Cómputo de regalos normales: 100%."],
  ["role.hostCounting2","Lucky Gift Counting: 10%","लकी गिफ्ट गणना: 10%","احتساب هدايا الحظ: 10%","لکی گفٹ گنتی: 10%","লাকি গিফট গণনা: 10%","Учёт Lucky Gift: 10%","Penghitungan Lucky Gift: 10%","लक्की गिफ्ट गणना: 10%","Lucky Gift Sayımı: %10","Cómputo de Lucky Gift: 10%"],
  ["role.hostCounting3","Diamond-to-Coin Exchange: 10%.","डायमंड-से-कॉइन एक्सचेंज: 10%।","تحويل الماس إلى عملات: 10%.","ڈائمنڈ سے کوائن ایکسچینج: 10%۔","ডায়মন্ড থেকে কয়েন বিনিময়: 10%।","Обмен алмазов на монеты: 10%.","Penukaran Berlian ke Koin: 10%.","डायमन्डबाट कोइन विनिमय: 10%।","Elmas-Jeton Takası: %10.","Cambio de Diamantes a Monedas: 10%."],
  ["role.hostSalaryHeading","Host Policy","होस्ट पॉलिसी","سياسة المضيف","ہوسٹ پالیسی","হোস্ট নীতি","Правила хоста","Kebijakan Host","होस्ट नीति","Host Politikası","Política de Host"],
  ["role.bdPolicyHeading","BD Policy","BD पॉलिसी","سياسة BD","BD پالیسی","BD নীতি","Правила BD","Kebijakan BD","BD नीति","BD Politikası","Política BD"],
  ["role.bdmPolicyHeading","BDM Policy","BDM पॉलिसी","سياسة BDM","BDM پالیسی","BDM নীতি","Правила BDM","Kebijakan BDM","BDM नीति","BDM Politikası","Política BDM"],
  ["rewardDetail.cp.caption","CP rank rewards per partner","CP रैंक इनाम प्रति पार्टनर","مكافآت ترتيب CP لكل شريك","ہر پارٹنر کے لیے CP رینک انعام","প্রতি পার্টনারের CP র‌্যাঙ্ক পুরস্কার","Рейтинговые награды CP для каждого партнёра","Hadiah peringkat CP untuk setiap anggota pasangan","प्रति पार्टनर CP र्‍याङ्क पुरस्कारहरू","Partner başına CP sıralama ödülleri","Recompensas de clasificación CP por integrante"],
  ["rewardDetail.cp.points","VIP points","VIP पॉइंट","نقاط VIP","VIP پوائنٹس","VIP পয়েন্ট","Баллы VIP","Poin VIP","VIP पोइन्ट","VIP puanları","Puntos VIP"],
  ["rewardDetail.cp.badge","Badge and frame","बैज और फ़्रेम","الشارة والإطار","بیج اور فریم","ব্যাজ ও ফ্রেম","Значок и рамка","Lencana dan bingkai","ब्याज र फ्रेम","Rozet ve çerçeve","Insignia y marco"],
  ["rewardDetail.cp.vehicle","Vehicle","वाहन","المركبة","گاڑی","যানবাহন","Транспорт","Kendaraan","सवारीसाधन","Araç","Vehículo"],
  ["rewardDetail.cp.days","7 days","7 दिन","7 أيام","7 دن","7 দিন","7 дней","7 hari","7 दिन","7 gün","7 días"],
  ["rewardDetail.cp.none","None","नहीं","لا توجد","کوئی نہیں","নেই","Нет","Tidak ada","छैन","Yok","Ninguno"],
  ["rewardDetail.rechargeRanking0","Monthly Recharge Reward tiers","मासिक रिचार्ज रिवॉर्ड के स्तर","شرائح مكافأة الشحن الشهرية","ماہانہ ری چارج انعام کے درجات","মাসিক রিচার্জ পুরস্কারের স্তর","Ступени награды за месячное пополнение","Tingkat hadiah isi ulang bulanan","मासिक रिचार्ज पुरस्कारका तहहरू","Aylık Yükleme Ödülü seviyeleri","Niveles de Recompensa mensual de recarga"],
  ["rewardDetail.rechargeRanking1","Eligible paid USD recharges are added together for each calendar month (Riyadh time). The claim amount is the Coin reward for the highest qualifying tier minus any Coins already granted under this reward that month. Tiers do not stack.","रियाद समय के हर कैलेंडर महीने में पात्र, भुगतान किए गए USD रिचार्ज जोड़े जाते हैं। क्लेम की रकम सबसे ऊँचे पात्र स्तर के कॉइन में से उसी महीने इस रिवॉर्ड में पहले मिले कॉइन घटाकर निकलती है। स्तरों के इनाम नहीं जुड़ते।","تُجمع عمليات الشحن المؤهلة المدفوعة بالدولار لكل شهر تقويمي بتوقيت الرياض. مبلغ المطالبة هو مكافأة أعلى شريحة مؤهلة بالعملات، بعد خصم ما مُنح مسبقًا من هذه المكافأة في الشهر نفسه. لا تُجمع مكافآت الشرائح.","ہر ریاض کیلنڈر مہینے میں اہل، ادا شدہ USD ری چارج جمع کیے جاتے ہیں۔ کلیم رقم سب سے بلند اہل درجے کے انعامی کوائن سے اسی مہینے اس انعام میں پہلے دیے گئے کوائن کم کرکے بنتی ہے۔ درجوں کے انعامات جمع نہیں ہوتے۔","প্রতি রিয়াদ ক্যালেন্ডার মাসে যোগ্য পরিশোধিত USD রিচার্জ যোগ করা হয়। দাবি করা পরিমাণ সর্বোচ্চ যোগ্য স্তরের কয়েন পুরস্কার থেকে ওই মাসে একই পুরস্কারে আগেই দেওয়া কয়েন বাদ দিয়ে নির্ধারিত হয়। স্তরগুলির পুরস্কার যোগ হয় না।","Подходящие оплаченные пополнения в USD суммируются за каждый календарный месяц по времени Эр-Рияда. Награда к получению равна количеству монет наивысшей подходящей ступени за вычетом уже выданных в этом месяце монет по этой программе. Ступени не суммируются.","Isi ulang USD berbayar yang memenuhi syarat dijumlahkan untuk setiap bulan kalender (waktu Riyadh). Jumlah klaim adalah hadiah Koin tingkat tertinggi yang memenuhi syarat dikurangi Koin yang sudah diberikan melalui hadiah ini pada bulan yang sama. Tingkat tidak dijumlahkan.","प्रत्येक रियाद क्यालेन्डर महिनाका पात्र भुक्तानी गरिएका USD रिचार्ज जोडिन्छन्। दाबी रकम सबैभन्दा माथिल्लो पात्र तहको कोइन पुरस्कारबाट सोही महिना यस पुरस्कारमा पहिले दिइएका कोइन घटाएर निकालिन्छ। तहहरू जोडिँदैनन्।","Uygun ücretli USD yüklemeleri her takvim ayı için (Riyad saati) birleştirilir. Talep edilebilecek miktar, en yüksek uygun seviyenin jeton ödülünden aynı ayda bu ödül kapsamında verilen jetonların çıkarılmasıdır. Seviyeler toplanmaz.","Las recargas pagadas en USD elegibles se suman durante cada mes natural (hora de Riad). El importe reclamable es la recompensa en monedas del nivel elegible más alto menos las monedas concedidas ese mes por esta recompensa. Los niveles no se acumulan."],
  ["rewardDetail.rechargeRanking2","Eligible monthly recharge ($ USD)","पात्र मासिक रिचार्ज ($ USD)","الشحن الشهري المؤهّل ($ USD)","اہل ماہانہ ری چارج ($ USD)","যোগ্য মাসিক রিচার্জ ($ USD)","Подходящее месячное пополнение ($ USD)","Isi ulang bulanan yang memenuhi syarat ($ USD)","पात्र मासिक रिचार्ज ($ USD)","Uygun aylık yükleme ($ USD)","Recarga mensual elegible ($ USD)"],
  ["rewardDetail.rechargeRanking3","Reward (Coins)","इनाम (कॉइन)","المكافأة (عملات)","انعام (کوائن)","পুরস্কার (কয়েন)","Награда (монеты)","Hadiah (Koin)","पुरस्कार (कोइन)","Ödül (Jeton)","Recompensa (monedas)"],
  ["rewards.rankingRelatedLabel","Related ranking rewards","संबंधित रैंकिंग रिवॉर्ड","مكافآت الترتيب ذات الصلة","متعلقہ رینکنگ انعامات","সংশ্লিষ্ট র‌্যাঙ্কিং পুরস্কার","Связанные рейтинговые награды","Hadiah peringkat terkait","सम्बन्धित र्‍याङ्किङ पुरस्कारहरू","İlgili sıralama ödülleri","Recompensas de clasificación relacionadas"],
  ["rewardCard.room-rewards","View current Room Reward tiers","मौजूदा रूम रिवॉर्ड लक्ष्य देखें","عرض شرائح مكافآت الغرف الحالية","موجودہ روم انعام کے درجات دیکھیں","বর্তমান রুম পুরস্কারের স্তর দেখুন","Посмотреть текущие ступени наград комнат","Lihat tingkat hadiah Room saat ini","हालका रुम पुरस्कार तहहरू हेर्नुहोस्","Mevcut Oda Ödülü seviyelerini görün","Ver los niveles actuales de recompensa de sala"],
  ["rewardCard.reward-welcome","10,000 Coins once","एक बार 10,000 कॉइन","10,000 عملة مرة واحدة","ایک بار 10,000 کوائن","একবার 10,000 কয়েন","10,000 монет один раз","10,000 Koin sekali","एकपटक 10,000 कोइन","Bir kez 10,000 jeton","10,000 monedas una vez"],
  ["rewardCard.reward-check-in","500–10,000 Coins","500–10,000 कॉइन","500–10,000 عملة","500–10,000 کوائن","500–10,000 কয়েন","500–10,000 монет","500–10,000 Koin","500–10,000 कोइन","500–10,000 jeton","500–10,000 monedas"],
  ["rewardCard.reward-tasks","Followers: 10 Coins · Other tasks: 100–2,000 Coins, Chat Card or Football","फ़ॉलोअर: 10 कॉइन · अन्य टास्क: 100–2,000 कॉइन, चैट कार्ड या फ़ुटबॉल","المتابعون: 10 عملات · مهام أخرى: 100–2,000 عملة أو بطاقة دردشة أو كرة قدم","فالوورز: 10 کوائن · دوسرے ٹاسکس: 100–2,000 کوائن، چیٹ کارڈ یا فٹ بال","ফলোয়ার: 10 কয়েন · অন্যান্য টাস্ক: 100–2,000 কয়েন, চ্যাট কার্ড বা ফুটবল","Подписчики: 10 монет · Другие задания: 100–2,000 монет, карта чата или футбольный мяч","Pengikut: 10 Koin · Tugas lain: 100–2,000 Koin, Chat Card atau Football","फलोअर: 10 कोइन · अन्य टास्क: 100–2,000 कोइन, च्याट कार्ड वा फुटबल","Takipçiler: 10 jeton · Diğer görevler: 100–2,000 jeton, Sohbet Kartı veya Futbol Topu","Seguidores: 10 monedas · Otras tareas: 100–2,000 monedas, Tarjeta de chat o balón de fútbol"],
  ["rewardCard.reward-gifts","Active event rules · amount varies","चालू इवेंट के नियम · रकम अलग","قواعد الفعالية النشطة · يختلف المقدار","فعال ایونٹ قواعد · رقم مختلف","সক্রিয় ইভেন্টের নিয়ম · পরিমাণ ভিন্ন","Правила активных событий · сумма меняется","Aturan acara aktif · jumlah bervariasi","सक्रिय इभेन्टका नियम · रकम फरक हुन्छ","Etkin etkinlik kuralları · miktar değişir","Reglas de eventos activos · importe variable"],
  ["rewardCard.reward-cashback","10% in Coins on eligible normal gifts","पात्र सामान्य गिफ्ट पर 10% कॉइन","10% عملات على الهدايا العادية المؤهلة","اہل عام گفٹس پر 10% کوائن","যোগ্য সাধারণ গিফটে 10% কয়েন","10% в монетах за подходящие обычные подарки","10% dalam Koin untuk Gift normal yang memenuhi syarat","पात्र सामान्य गिफ्टमा 10% कोइन","Uygun normal hediyelerde jeton olarak %10","10% en monedas sobre regalos normales elegibles"],
  ["rewardCard.reward-recharge","10,000–1,000,000 Coins","10,000–1,000,000 कॉइन","10,000–1,000,000 عملة","10,000–1,000,000 کوائن","10,000–1,000,000 কয়েন","10,000–1,000,000 монет","10,000–1,000,000 Koin","10,000–1,000,000 कोइन","10,000–1,000,000 jeton","10,000–1,000,000 monedas"],
  ["rewardCard.reward-invite","Invite Friends · see eligibility and reward rules","Invite Friends · पात्रता और इनाम के नियम देखें","Invite Friends · راجع الأهلية وقواعد المكافآت","Invite Friends · اہلیت اور انعام کے قواعد دیکھیں","Invite Friends · যোগ্যতা ও পুরস্কারের নিয়ম দেখুন","Пригласить друзей · условия и награды","Invite Friends · lihat kelayakan dan aturan hadiah","Invite Friends · पात्रता र पुरस्कारका नियम हेर्नुहोस्","Arkadaşlarını Davet Et · uygunluk ve ödül kurallarına bakın","Invitar amigos · consultar condiciones y recompensas"],
  ["rewardCard.reward-birthday","Published events only","केवल प्रकाशित इवेंट","الفعاليات المنشورة فقط","صرف شائع شدہ ایونٹس","শুধু প্রকাশিত ইভেন্ট","Только опубликованные события","Hanya acara yang dipublikasikan","प्रकाशित इभेन्टहरू मात्र","Yalnızca yayımlanmış etkinlikler","Solo eventos publicados"],
  ["rewardCard.reward-spin","Stars · one free spin per Saudi day where available","स्टार्स · उपलब्ध होने पर प्रतिदिन एक मुफ़्त स्पिन","نجوم · دورة مجانية يوميًا بتوقيت السعودية عند التوفر","Stars · دستیاب ہونے پر ہر سعودی دن ایک مفت اسپن","Stars · উপলভ্য হলে প্রতি সৌদি দিনে একটি বিনামূল্যের স্পিন","Звёзды · одно бесплатное вращение за саудовский день при наличии","Stars · satu putaran gratis per hari Saudi jika tersedia","Stars · उपलब्ध हुँदा प्रति साउदी दिन एउटा निःशुल्क स्पिन","Stars · kullanılabilir olduğunda Suudi Arabistan günü başına bir ücretsiz çevirme","Stars · un giro gratuito por día saudita cuando esté disponible"],
  ["rewardCard.reward-rocket","100,000–500,000 Coins shared pool","100,000–500,000 कॉइन का साझा पूल","رصيد مشترك 100,000–500,000 عملة","100,000–500,000 کوائن کا مشترکہ پول","100,000–500,000 কয়েনের ভাগ করা পুল","Общий пул 100,000–500,000 монет","Kumpulan bersama 100,000–500,000 Koin","100,000–500,000 कोइन साझा पूल","100,000–500,000 jeton ortak havuz","Fondo común de 100,000–500,000 monedas"],
  ["rewardCard.reward-family","View current Family reward rules","मौजूदा फ़ैमिली रिवॉर्ड नियम देखें","عرض قواعد مكافآت العائلات الحالية","موجودہ فیملی انعام کے قواعد دیکھیں","বর্তমান ফ্যামিলি পুরস্কারের নিয়ম দেখুন","Посмотреть текущие правила семейных наград","Lihat aturan hadiah Family saat ini","हालका फ्यामिली पुरस्कार नियम हेर्नुहोस्","Mevcut Aile ödülü kurallarını görün","Ver las reglas actuales de recompensa familiar"],
  ["rewardCard.reward-cp","10% split equally between partners","10% दोनों पार्टनर में बराबर","10% مقسمة بالتساوي بين الشريكين","دونوں پارٹنرز میں 10% برابر تقسیم","দুই পার্টনারে 10% সমান ভাগ","10% делятся поровну между партнёрами","10% dibagi rata antara kedua pasangan","दुवै पार्टनरबीच 10% बराबर बाँडिन्छ","%10 iki partner arasında eşit bölünür","10% dividido por igual entre los miembros de la pareja"],

  ["rewardCard.reward-agency","View current Agency ranking rewards","मौजूदा एजेंसी रैंकिंग रिवॉर्ड देखें","عرض مكافآت ترتيب الوكالات الحالية","موجودہ ایجنسی رینکنگ انعامات دیکھیں","বর্তমান এজেন্সি র‌্যাঙ্কিং পুরস্কার দেখুন","Посмотреть текущие рейтинговые награды агентств","Lihat hadiah peringkat agensi saat ini","हालका एजेन्सी र्‍याङ्किङ पुरस्कार हेर्नुहोस्","Mevcut Ajans sıralama ödüllerini görün","Ver las recompensas actuales de clasificación de agencia"],
  ["rewardCard.reward-bd","See published BD Ranking rewards in app","ऐप में प्रकाशित BD Ranking इनाम देखें","راجع مكافآت ترتيب BD المنشورة في التطبيق","ایپ میں شائع شدہ BD رینکنگ انعامات دیکھیں","অ্যাপে প্রকাশিত BD র‌্যাঙ্কিং পুরস্কার দেখুন","Посмотреть опубликованные награды рейтинга BD в приложении","Lihat hadiah peringkat BD yang dipublikasikan dalam aplikasi","एपमा प्रकाशित BD र्‍याङ्किङ पुरस्कार हेर्नुहोस्","Uygulamadaki yayımlanmış BD Sıralama ödüllerini görün","Ver las recompensas publicadas de la clasificación BD en la aplicación"],
  ["rewardCard.reward-pk","No separate reward currently listed","अलग इनाम अभी सूची में नहीं","لا تُعرض مكافأة مستقلة حاليًا","ابھی کوئی الگ انعام درج نہیں","আলাদা পুরস্কার বর্তমানে তালিকাভুক্ত নেই","Отдельная награда сейчас не указана","Saat ini tidak ada hadiah terpisah yang tercantum","हाल छुट्टै पुरस्कार सूचीबद्ध छैन","Şu anda ayrı ödül listelenmiyor","No hay una recompensa independiente indicada"],
  ["rewardCard.reward-game","Games · practice and reward rules","Games · प्रैक्टिस और इनाम के नियम","Games · قواعد التدريب والمكافآت","Games · پریکٹس اور انعام کے قواعد","Games · অনুশীলন ও পুরস্কারের নিয়ম","Игры · правила тренировок и наград","Games · aturan latihan dan hadiah","Games · अभ्यास र पुरस्कारका नियम","Oyunlar · alıştırma ve ödül kuralları","Juegos · reglas de práctica y recompensas"],
  ["policy.all","All Policy & Rewards","सभी पॉलिसी और रिवॉर्ड","جميع السياسات والمكافآت","تمام پالیسیاں اور انعامات","সমস্ত নীতিমালা ও পুরস্কার","Все правила и награды","Semua Kebijakan dan Hadiah","सबै नीतिहरू र पुरस्कारहरू","Tüm Politikalar ve Ödüller","Todas las políticas y recompensas"],
  ["policy.allIntro","All current public policies and rewards are shown below. Personal earnings and role records remain in Work Center.","सभी मौजूदा सार्वजनिक पॉलिसी और रिवॉर्ड नीचे दिए गए हैं। व्यक्तिगत कमाई और भूमिका के रिकॉर्ड Work Center में ही रहते हैं।","تُعرض أدناه جميع السياسات والمكافآت العامة الحالية. تبقى الأرباح الشخصية وسجلات الأدوار في مركز العمل.","تمام موجودہ عوامی پالیسیاں اور انعامات نیچے دکھائے گئے ہیں۔ ذاتی آمدنی اور کردار کے ریکارڈ Work Center میں ہی رہیں گے۔","সমস্ত বর্তমান পাবলিক নীতিমালা ও পুরস্কার নীচে দেখানো হয়েছে। ব্যক্তিগত আয় ও ভূমিকার রেকর্ড Work Center-এই থাকে।","Все текущие общедоступные правила и награды приведены ниже. Личные доходы и записи ролей остаются в рабочем центре.","Semua kebijakan dan hadiah publik saat ini ditampilkan di bawah. Penghasilan pribadi dan catatan peran tetap berada di Work Center.","तल सबै हालका सार्वजनिक नीतिहरू र पुरस्कारहरू देखाइएका छन्। व्यक्तिगत कमाइ र भूमिकाका अभिलेख Work Center मै रहन्छन्।","Mevcut tüm genel politikalar ve ödüller aşağıda gösterilir. Kişisel kazançlar ve rol kayıtları Work Center'da kalır.","A continuación se muestran las políticas y recompensas públicas actuales. Los ingresos personales y los registros de roles permanecen en el Centro de trabajo."]
];
export const LANDING_COPY = Object.freeze(Object.fromEntries(definitions.map(([key,en,hi,ar,ur,bn,ru,id,ne,tr,es])=>[key,Object.freeze({en,hi,ar,ur,bn,ru,id,ne,tr,es})])));
const byEnglish = new Map(definitions.map(([key,en])=>[en,key]));
for(const [text,key] of Object.entries({"Document language":"policies.language","The selector changes the linked documents only. Directory summaries are in English.":"policies.languageNote"}))byEnglish.set(text,key);
export const invariantLandingText=Object.freeze(["FUNNY ROOM","↗","↘","Android","English","हिन्दी","العربية","اردو","বাংলা","Русский","Bahasa Indonesia","नेपाली","Türkçe","Español","BD","BDM","officialavora7@gmail.com"]);
export const normalizedLandingText=value=>String(value??'').trim().replace(/\s+/gu,' ');
export const landingLocaleKey=value=>byEnglish.get(normalizedLandingText(value));
export const landingLocale=value=>['hi','ar','ur','bn','ru','id','ne','tr','es'].includes(value)?value:'en';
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
  doc.documentElement.dir=(language==='ar'||language==='ur')?'rtl':'ltr';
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



