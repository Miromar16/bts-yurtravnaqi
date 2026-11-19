// Original category names, descriptions and three-language menus copied from
// telegram-python-bot/bot.py (the user's older working bot).
// This file has no runtime I/O and does not change OTP or authentication.
export const BST_BOT_MENU = {
  "uz": [
    "🚀 Testni boshlash",
    "🎓 Yo‘nalishlar",
    "🏫 Texnikum haqida",
    "📝 Qabul shartlari",
    "📢 E’lonlar",
    "📚 O‘quv resurslari",
    "👨‍💼 Administrator bilan aloqa",
    "🌐 Tilni o‘zgartirish"
  ],
  "ru": [
    "🚀 Начать тест",
    "🎓 Направления",
    "🏫 О техникуме",
    "📝 Условия поступления",
    "📢 Объявления",
    "📚 Учебные ресурсы",
    "👨‍💼 Связь с администратором",
    "🌐 Изменить язык"
  ],
  "en": [
    "🚀 Start assessment",
    "🎓 Programs",
    "🏫 About the college",
    "📝 Admission requirements",
    "📢 Announcements",
    "📚 Study resources",
    "👨‍💼 Contact administrator",
    "🌐 Change language"
  ]
} as const;

export const BST_BOT_UI = {
  "uz": {
    "welcome": "👋 <b>Buxoro Soliq Texnikumiga xush kelibsiz!</b>\n\nBST Navigator orqali qiziqishlaringizga mos yo‘nalishni toping.\n\n📱 Avval <b>o‘zingizning Telegram raqamingizni</b> quyidagi tugma orqali ulashing. Telefon raqamingiz saytga kirish va arizangiz bilan bog‘lanish uchun saqlanadi.",
    "phone_button": "📱 Telefon raqamimni ulashish",
    "bad_phone": "⚠️ Faqat o‘zingizga tegishli Telegram kontaktini (+998...) tugma orqali ulashing.",
    "linked": "✅ Telefon raqamingiz tasdiqlandi. Endi testni boshlashingiz mumkin!",
    "menu": "🏠 Asosiy menyu. Kerakli bo‘limni tanlang.",
    "choose_language": "🌐 Tilni tanlang / Выберите язык / Choose language:",
    "test_hint": "📝 Sinfingizni saytda tanlaysiz, 15 ta savolga javob berasiz va mos yo‘nalish bo‘yicha ariza yuborishingiz mumkin.\n\n🔐 Test havolasi 5 daqiqa amal qiladi va bir marta ishlatiladi.",
    "test_button": "🚀 Testni boshlash",
    "renew_button": "🔄 Yangi test havolasi",
    "contact_first": "📱 Testni ochish uchun avval o‘zingizning telefon raqamingizni ulashing.",
    "bridge_error": "⚠️ Hozircha tizimga ulanib bo‘lmadi. Birozdan so‘ng qayta urinib ko‘ring.",
    "press_button": "📱 Kontaktni yuborish uchun Telegram tugmasini bosing.",
    "programs": "🎓 <b>Buxoro Soliq Texnikumi — 8 ta yo‘nalish</b>\n\n",
    "grade_nine": "9-sinfdan keyin · Kunduzgi",
    "grade_eleven": "11-sinfdan keyin · Kunduzgi",
    "dual": " · Dual ta’lim",
    "about": "🏫 <b>Buxoro Soliq Texnikumi</b> — Buxoro shahridagi professional ta’lim muassasasi.\n\n📍 Buxoro shahri, Piri Dastgir ko‘chasi, 20-uy.\n\nYo‘nalishlar, test va ariza uchun BST Navigator saytiga o‘ting.",
    "admission": "📝 <b>Qabul haqida</b>\n\nDastlab testdan o‘ting. Keyin tavsiya etilgan yo‘nalishni tanlab, saytda F.I.Sh., tug‘ilgan sana, maktab va maktabni bitirgan/bitirmagan holatini ko‘rsatasiz. Ariza yuborilishi qabul kafolati emas.",
    "news": "📢 E’lonlar tez orada joylashtiriladi.",
    "resources": "📚 O‘quv resurslari keyinchalik qo‘shiladi.",
    "admin": "👨‍💼 Texnikum ma’muriyati bilan bog‘lanish uchun rasmiy aloqa kanallaridan foydalaning.\nArizalar BST Navigator boshqaruv panelida ko‘rib chiqiladi.",
    "privacy": "🔒 Agar 18 yoshga to‘lmagan bo‘lsangiz, ariza yuborishga ota-ona yoki qonuniy vakil roziligi kerak."
  },
  "ru": {
    "welcome": "👋 <b>Добро пожаловать в бот Бухарского налогового техникума!</b>\n\nBST Navigator поможет выбрать направление обучения.\n\n📱 Сначала поделитесь <b>своим номером Telegram</b> с помощью кнопки. Номер используется для входа на сайт и связи по заявке.",
    "phone_button": "📱 Поделиться номером",
    "bad_phone": "⚠️ Отправьте именно свой контакт Telegram с номером +998 с помощью кнопки.",
    "linked": "✅ Номер подтверждён. Теперь можно пройти тест!",
    "menu": "🏠 Главное меню. Выберите раздел.",
    "choose_language": "🌐 Выберите язык / Tilni tanlang / Choose language:",
    "test_hint": "📝 На сайте выберите класс, ответьте на 15 вопросов и подайте заявку на рекомендованное направление.\n\n🔐 Ссылка действует 5 минут и используется один раз.",
    "test_button": "🚀 Начать тест",
    "renew_button": "🔄 Новая ссылка для теста",
    "contact_first": "📱 Сначала подтвердите свой номер Telegram, чтобы открыть тест.",
    "bridge_error": "⚠️ Не удалось связаться с системой. Попробуйте немного позже.",
    "press_button": "📱 Для отправки контакта нажмите кнопку Telegram ниже.",
    "programs": "🎓 <b>Бухарский налоговый техникум — 8 направлений</b>\n\n",
    "grade_nine": "После 9-го класса · Дневное",
    "grade_eleven": "После 11-го класса · Дневное",
    "dual": " · Дуальное",
    "about": "🏫 <b>Бухарский налоговый техникум</b> — учреждение профессионального образования в Бухаре.\n\n📍 Бухара, улица Пири Дастгир, 20.\n\nКаталог и тест доступны на сайте BST Navigator.",
    "admission": "📝 <b>Поступление</b>\n\nПосле теста выберите рекомендованную программу. В заявке на сайте укажите ФИО, дату рождения, школу и статус обучения. Заявка не гарантирует зачисление.",
    "news": "📢 Объявления появятся здесь позже.",
    "resources": "📚 Учебные материалы будут опубликованы позже.",
    "admin": "👨‍💼 Для связи с администрацией используйте официальные каналы техникума.\nЗаявки рассматриваются в панели BST Navigator.",
    "privacy": "🔒 Для подачи заявки несовершеннолетнему требуется разрешение родителя или законного представителя."
  },
  "en": {
    "welcome": "👋 <b>Welcome to Bukhara Tax Technical College!</b>\n\nBST Navigator helps you explore educational programs.\n\n📱 First share <b>your own Telegram contact</b> using the button. Your number is used for website login and application contact.",
    "phone_button": "📱 Share my phone number",
    "bad_phone": "⚠️ Please use the Telegram button to share your own +998 contact.",
    "linked": "✅ Phone verified! You can now take the assessment.",
    "menu": "🏠 Main menu. Choose an option.",
    "choose_language": "🌐 Choose a language / Tilni tanlang / Выберите язык:",
    "test_hint": "📝 Choose your grade on the website, answer 15 questions and apply for a recommended program.\n\n🔐 The link expires in 5 minutes and works once.",
    "test_button": "🚀 Start assessment",
    "renew_button": "🔄 New assessment link",
    "contact_first": "📱 Verify your own Telegram contact before starting the assessment.",
    "bridge_error": "⚠️ Could not connect to the service. Please try again shortly.",
    "press_button": "📱 Tap the Telegram contact-sharing button below.",
    "programs": "🎓 <b>Bukhara Tax Technical College — 8 programs</b>\n\n",
    "grade_nine": "After grade 9 · Daytime",
    "grade_eleven": "After grade 11 · Daytime",
    "dual": " · Dual study",
    "about": "🏫 <b>Bukhara Tax Technical College</b> is a vocational college in Bukhara, Uzbekistan.\n\n📍 20 Piri Dastgir Street, Bukhara.\n\nExplore programs and take the BST Navigator assessment on the website.",
    "admission": "📝 <b>Admissions</b>\n\nTake the assessment first. Then choose a recommended program and provide your full name, birth date, school and school status on the website. Submitting an application does not guarantee admission.",
    "news": "📢 Announcements will be posted here.",
    "resources": "📚 Learning materials will be available soon.",
    "admin": "👨‍💼 Use the college's official channels to contact staff. Applications are reviewed in BST Navigator's administration panel.",
    "privacy": "🔒 Minors need permission from a parent or legal guardian to submit an application."
  }
} as const;

export const BST_BOT_PROGRAMS = [
  [
    "🏦",
    9,
    false,
    "Bank nazoratchisi",
    "Банковский контролёр",
    "Bank control specialist"
  ],
  [
    "🗂",
    9,
    false,
    "Raqamli axborotlarni qayta ishlash ustasi",
    "Мастер обработки цифровой информации",
    "Digital information processing"
  ],
  [
    "🖥",
    9,
    false,
    "Kompyuter tarmoqlari va IT-servis",
    "Компьютерные сети и IT-сервис",
    "Computer networks and IT service"
  ],
  [
    "🎨",
    9,
    false,
    "Grafik va dizayn texnologiyasi",
    "Графика и технологии дизайна",
    "Graphic and design technology"
  ],
  [
    "🧾",
    11,
    false,
    "Soliq va soliqqa tortish",
    "Налоги и налогообложение",
    "Taxation"
  ],
  [
    "🚚",
    11,
    false,
    "Logistika",
    "Логистика",
    "Logistics"
  ],
  [
    "🔐",
    11,
    true,
    "Axborot xavfsizligi",
    "Информационная безопасность",
    "Information security"
  ],
  [
    "📡",
    11,
    true,
    "Telekommunikatsiya texnologiyalari",
    "Телекоммуникационные технологии",
    "Telecommunications technology"
  ]
] as const;

export const BST_BOT_LANG_CHOICES = {
  "🇺🇿 O‘zbekcha": "uz",
  "🇷🇺 Русский": "ru",
  "🇬🇧 English": "en"
} as const;

