"""Buxoro Soliq Texnikumi — the existing aiogram bot adapted for BST Navigator.

User journey: /start → own Telegram contact → 6-digit OTP in Telegram → test link →
choose grade → 15-question assessment → results → application on the WEBSITE.

Run ONE Telegram polling process per bot token. Nothing secret belongs in this file.
"""
from __future__ import annotations

import asyncio
import logging
import os
from html import escape
from pathlib import Path

import aiohttp
from aiogram import Bot, Dispatcher, F
from aiogram.client.default import DefaultBotProperties
from aiogram.enums import ParseMode
from aiogram.filters import Command, CommandStart
from aiogram.fsm.context import FSMContext
from aiogram.fsm.state import State, StatesGroup
from aiogram.fsm.storage.memory import MemoryStorage
from aiogram.types import (
    CallbackQuery, InlineKeyboardButton, InlineKeyboardMarkup,
    KeyboardButton, Message, ReplyKeyboardMarkup, ReplyKeyboardRemove,
)
from dotenv import load_dotenv

from bot_helpers import ConfigurationError, make_test_url, normalize_uz_phone, require_site

BOT_DIR = Path(__file__).resolve().parent
load_dotenv(BOT_DIR / ".env")
# If the bot is kept inside the BST project, reuse the API's configuration.
load_dotenv(BOT_DIR.parent / "apps" / "api" / ".env", override=False)

BOT_TOKEN = os.getenv("BOT_TOKEN") or os.getenv("TELEGRAM_BOT_TOKEN")
BRIDGE_SECRET = (os.getenv("BST_BOT_BRIDGE_SECRET") or "").strip()
API_ROOT = (os.getenv("BST_BOT_API_URL") or "http://127.0.0.1:3000").rstrip("/")
SITE_URL = (os.getenv("BST_PUBLIC_WEB_URL") or "").strip()
LOCAL_TEST = (os.getenv("BST_LOCAL_TEST_MODE") or "").lower() == "true"

# The startup preflight prevents a bot that accepts contacts but cannot provide links.
def validate_configuration() -> None:
    if not BOT_TOKEN:
        raise ConfigurationError("Set BOT_TOKEN in telegram-python-bot/.env")
    if len(BRIDGE_SECRET) < 32 or "REPLACE_WITH_" in BRIDGE_SECRET:
        raise ConfigurationError("Set BST_BOT_BRIDGE_SECRET to the SAME key as apps/api/.env")
    require_site(SITE_URL, local_test=LOCAL_TEST)
    if not (API_ROOT.startswith("http://127.0.0.1:") or
            API_ROOT.startswith("http://localhost:") or API_ROOT.startswith("https://")):
        raise ConfigurationError("BST_BOT_API_URL must use localhost HTTP or HTTPS")


class ContactState(StatesGroup):
    waiting_for_language = State()
    waiting_for_phone = State()
    waiting_for_otp = State()


LANG_CHOICES = {
    "🇺🇿 O‘zbekcha": "uz", "🇷🇺 Русский": "ru", "🇬🇧 English": "en",
}

MENU = {
    "uz": ["🚀 Testni boshlash", "🎓 Yo‘nalishlar", "🏫 Texnikum haqida",
           "📝 Qabul shartlari", "📢 E’lonlar", "📚 O‘quv resurslari",
           "👨‍💼 Administrator bilan aloqa", "🌐 Tilni o‘zgartirish"],
    "ru": ["🚀 Начать тест", "🎓 Направления", "🏫 О техникуме",
           "📝 Условия поступления", "📢 Объявления", "📚 Учебные ресурсы",
           "👨‍💼 Связь с администратором", "🌐 Изменить язык"],
    "en": ["🚀 Start assessment", "🎓 Programs", "🏫 About the college",
           "📝 Admission requirements", "📢 Announcements", "📚 Study resources",
           "👨‍💼 Contact administrator", "🌐 Change language"],
}

UI = {
    "uz": {
        "welcome": "👋 <b>Buxoro Soliq Texnikumiga xush kelibsiz!</b>\n\n"
                   "BST Navigator orqali qiziqishlaringizga mos yo‘nalishni toping.\n\n"
                   "📱 Avval <b>o‘zingizning Telegram raqamingizni</b> quyidagi tugma orqali ulashing. "
                   "Telefon raqamingiz saytga kirish va arizangiz bilan bog‘lanish uchun saqlanadi.",
        "phone_button": "📱 Telefon raqamimni ulashish",
        "bad_phone": "⚠️ Faqat o‘zingizga tegishli Telegram kontaktini (+998...) tugma orqali ulashing.",
        "linked": "✅ Telefon raqamingiz tasdiqlandi. Endi testni boshlashingiz mumkin!",
        "menu": "🏠 Asosiy menyu. Kerakli bo‘limni tanlang.",
        "choose_language": "🌐 Tilni tanlang / Выберите язык / Choose language:",
        "test_hint": "📝 Sinfingizni saytda tanlaysiz, 15 ta savolga javob berasiz va mos yo‘nalish bo‘yicha ariza yuborishingiz mumkin.\n\n"
                     "🔐 Test havolasi 5 daqiqa amal qiladi va bir marta ishlatiladi.",
        "test_button": "🚀 Testni boshlash",
        "renew_button": "🔄 Yangi test havolasi",
        "contact_first": "📱 Testni ochish uchun avval o‘zingizning telefon raqamingizni ulashing.",
        "bridge_error": "⚠️ Hozircha tizimga ulanib bo‘lmadi. Birozdan so‘ng qayta urinib ko‘ring.",
        "press_button": "📱 Kontaktni yuborish uchun Telegram tugmasini bosing.",
        "programs": "🎓 <b>Buxoro Soliq Texnikumi — 8 ta yo‘nalish</b>\n\n",
        "grade_nine": "9-sinfdan keyin · Kunduzgi",
        "grade_eleven": "11-sinfdan keyin · Kunduzgi",
        "dual": " · Dual ta’lim",
        "about": "🏫 <b>Buxoro Soliq Texnikumi</b> — Buxoro shahridagi professional ta’lim muassasasi.\n\n"
                 "📍 Buxoro shahri, Piri Dastgir ko‘chasi, 20-uy.\n\n"
                 "Yo‘nalishlar, test va ariza uchun BST Navigator saytiga o‘ting.",
        "admission": "📝 <b>Qabul haqida</b>\n\nDastlab testdan o‘ting. Keyin tavsiya etilgan yo‘nalishni tanlab, "
                     "saytda F.I.Sh., tug‘ilgan sana, maktab va maktabni bitirgan/bitirmagan holatini ko‘rsatasiz. "
                     "Ariza yuborilishi qabul kafolati emas.",
        "news": "📢 E’lonlar tez orada joylashtiriladi.",
        "resources": "📚 O‘quv resurslari keyinchalik qo‘shiladi.",
        "admin": "👨‍💼 Texnikum ma’muriyati bilan bog‘lanish uchun rasmiy aloqa kanallaridan foydalaning.\n"
                 "Arizalar BST Navigator boshqaruv panelida ko‘rib chiqiladi.",
    },
    "ru": {
        "welcome": "👋 <b>Добро пожаловать в бот Бухарского налогового техникума!</b>\n\n"
                   "BST Navigator поможет выбрать направление обучения.\n\n"
                   "📱 Сначала поделитесь <b>своим номером Telegram</b> с помощью кнопки. "
                   "Номер используется для входа на сайт и связи по заявке.",
        "phone_button": "📱 Поделиться номером",
        "bad_phone": "⚠️ Отправьте именно свой контакт Telegram с номером +998 с помощью кнопки.",
        "linked": "✅ Номер подтверждён. Теперь можно пройти тест!",
        "menu": "🏠 Главное меню. Выберите раздел.",
        "choose_language": "🌐 Выберите язык / Tilni tanlang / Choose language:",
        "test_hint": "📝 На сайте выберите класс, ответьте на 15 вопросов и подайте заявку на рекомендованное направление.\n\n"
                     "🔐 Ссылка действует 5 минут и используется один раз.",
        "test_button": "🚀 Начать тест",
        "renew_button": "🔄 Новая ссылка для теста",
        "contact_first": "📱 Сначала подтвердите свой номер Telegram, чтобы открыть тест.",
        "bridge_error": "⚠️ Не удалось связаться с системой. Попробуйте немного позже.",
        "press_button": "📱 Для отправки контакта нажмите кнопку Telegram ниже.",
        "programs": "🎓 <b>Бухарский налоговый техникум — 8 направлений</b>\n\n",
        "grade_nine": "После 9-го класса · Дневное",
        "grade_eleven": "После 11-го класса · Дневное",
        "dual": " · Дуальное",
        "about": "🏫 <b>Бухарский налоговый техникум</b> — учреждение профессионального образования в Бухаре.\n\n"
                 "📍 Бухара, улица Пири Дастгир, 20.\n\n"
                 "Каталог и тест доступны на сайте BST Navigator.",
        "admission": "📝 <b>Поступление</b>\n\nПосле теста выберите рекомендованную программу. В заявке на сайте "
                     "укажите ФИО, дату рождения, школу и статус обучения. "
                     "Заявка не гарантирует зачисление.",
        "news": "📢 Объявления появятся здесь позже.",
        "resources": "📚 Учебные материалы будут опубликованы позже.",
        "admin": "👨‍💼 Для связи с администрацией используйте официальные каналы техникума.\n"
                 "Заявки рассматриваются в панели BST Navigator.",
    },
    "en": {
        "welcome": "👋 <b>Welcome to Bukhara Tax Technical College!</b>\n\n"
                   "BST Navigator helps you explore educational programs.\n\n"
                   "📱 First share <b>your own Telegram contact</b> using the button. "
                   "Your number is used for website login and application contact.",
        "phone_button": "📱 Share my phone number",
        "bad_phone": "⚠️ Please use the Telegram button to share your own +998 contact.",
        "linked": "✅ Phone verified! You can now take the assessment.",
        "menu": "🏠 Main menu. Choose an option.",
        "choose_language": "🌐 Choose a language / Tilni tanlang / Выберите язык:",
        "test_hint": "📝 Choose your grade on the website, answer 15 questions and apply for a recommended program.\n\n"
                     "🔐 The link expires in 5 minutes and works once.",
        "test_button": "🚀 Start assessment",
        "renew_button": "🔄 New assessment link",
        "contact_first": "📱 Verify your own Telegram contact before starting the assessment.",
        "bridge_error": "⚠️ Could not connect to the service. Please try again shortly.",
        "press_button": "📱 Tap the Telegram contact-sharing button below.",
        "programs": "🎓 <b>Bukhara Tax Technical College — 8 programs</b>\n\n",
        "grade_nine": "After grade 9 · Daytime",
        "grade_eleven": "After grade 11 · Daytime",
        "dual": " · Dual study",
        "about": "🏫 <b>Bukhara Tax Technical College</b> is a vocational college in Bukhara, Uzbekistan.\n\n"
                 "📍 20 Piri Dastgir Street, Bukhara.\n\n"
                 "Explore programs and take the BST Navigator assessment on the website.",
        "admission": "📝 <b>Admissions</b>\n\nTake the assessment first. Then choose a recommended program and "
                     "provide your full name, birth date, school and school status on the website. "
                     "Submitting an application does not guarantee admission.",
        "news": "📢 Announcements will be posted here.",
        "resources": "📚 Learning materials will be available soon.",
        "admin": "👨‍💼 Use the college's official channels to contact staff. "
                 "Applications are reviewed in BST Navigator's administration panel.",
    },
}

# Same eight BST specialties as the website, not the old ten-entry list.
# (emoji, admission_grade, is_dual, uz, ru, en)
PROGRAMS = [
    ("🏦", 9, False, "Bank nazoratchisi", "Банковский контролёр", "Bank control specialist"),
    ("🗂", 9, False, "Raqamli axborotlarni qayta ishlash ustasi", "Мастер обработки цифровой информации", "Digital information processing"),
    ("🖥", 9, False, "Kompyuter tarmoqlari va IT-servis", "Компьютерные сети и IT-сервис", "Computer networks and IT service"),
    ("🎨", 9, False, "Grafik va dizayn texnologiyasi", "Графика и технологии дизайна", "Graphic and design technology"),
    ("🧾", 11, False, "Soliq va soliqqa tortish", "Налоги и налогообложение", "Taxation"),
    ("🚚", 11, False, "Logistika", "Логистика", "Logistics"),
    ("🔐", 11, True, "Axborot xavfsizligi", "Информационная безопасность", "Information security"),
    ("📡", 11, True, "Telekommunikatsiya texnologiyalari", "Телекоммуникационные технологии", "Telecommunications technology"),
]


def get_language(user_id: int) -> str:
    return user_languages.get(user_id, "uz")


def get_main_menu(lang: str) -> ReplyKeyboardMarkup:
    keys = MENU[lang]
    return ReplyKeyboardMarkup(keyboard=[
        [KeyboardButton(text=keys[0]), KeyboardButton(text=keys[1])],
        [KeyboardButton(text=keys[2]), KeyboardButton(text=keys[3])],
        [KeyboardButton(text=keys[4]), KeyboardButton(text=keys[5])],
        [KeyboardButton(text=keys[6]), KeyboardButton(text=keys[7])],
    ], resize_keyboard=True)


def phone_keyboard(lang: str) -> ReplyKeyboardMarkup:
    return ReplyKeyboardMarkup(keyboard=[[
        KeyboardButton(text=UI[lang]["phone_button"], request_contact=True)
    ]], resize_keyboard=True, one_time_keyboard=True)


def language_keyboard() -> ReplyKeyboardMarkup:
    return ReplyKeyboardMarkup(keyboard=[
        [KeyboardButton(text=choice)] for choice in LANG_CHOICES
    ], resize_keyboard=True, one_time_keyboard=True)


def map_keyboard() -> InlineKeyboardMarkup:
    return InlineKeyboardMarkup(inline_keyboard=[[
        InlineKeyboardButton(text="📍 Map / Xarita / Карта",
            url="https://yandex.uz/maps/org/buxoro_soliq_texnikumi/120973612275/")
    ]])


def test_keyboard(ticket: str, lang: str) -> InlineKeyboardMarkup:
    return InlineKeyboardMarkup(inline_keyboard=[
        [InlineKeyboardButton(text=UI[lang]["test_button"], url=make_test_url(SITE_URL, ticket, lang, local_test=LOCAL_TEST))],
        [InlineKeyboardButton(text=UI[lang]["renew_button"], callback_data="bst_start_test")],
    ])


class BridgeError(RuntimeError):
    pass


async def bridge(endpoint: str, body: dict[str, object]) -> dict:
    if endpoint not in {"contact", "handoff", "otp/verify", "notifications/claim", "notifications/ack"}:
        raise ValueError("Unsupported bridge endpoint")
    timeout = aiohttp.ClientTimeout(total=12)
    try:
        async with aiohttp.ClientSession(timeout=timeout) as session:
            async with session.post(
                f"{API_ROOT}/api/telegram/bot/{endpoint}",
                json=body,
                headers={"x-bst-bot-secret": BRIDGE_SECRET},
                allow_redirects=False,
            ) as response:
                if response.status >= 300:
                    raise BridgeError(f"BST API returned HTTP {response.status}")
                payload = await response.json()
                if not isinstance(payload, dict):
                    raise BridgeError("Invalid BST API response")
                return payload
    except (aiohttp.ClientError, asyncio.TimeoutError) as exc:
        raise BridgeError("BST API is unreachable") from exc


def application_confirmation(notification: dict) -> str:
    """Localized, escaped student confirmation. Don't send birth dates or phone numbers."""
    lang = notification.get("language")
    lang = lang if lang in ("ru", "uz", "en") else "uz"
    program = (notification.get("programNameRu") if lang == "ru"
               else notification.get("programNameUz")) or "BST"
    program = escape(str(program))
    reference = escape(str(notification.get("applicationId", "")))
    if lang == "ru":
        return ("✅ <b>Заявка отправлена!</b>\n\n"
                f"🎓 Направление: <b>{program}</b>\n"
                f"🔖 Номер заявки: <code>{reference}</code>\n\n"
                "Сотрудники техникума рассмотрят заявку. Это не гарантирует зачисление.")
    if lang == "en":
        return ("✅ <b>Application submitted!</b>\n\n"
                f"🎓 Program: <b>{program}</b>\n"
                f"🔖 Application ID: <code>{reference}</code>\n\n"
                "College staff will review your application. This does not guarantee admission.")
    return ("✅ <b>Arizangiz yuborildi!</b>\n\n"
            f"🎓 Yo‘nalish: <b>{program}</b>\n"
            f"🔖 Ariza raqami: <code>{reference}</code>\n\n"
            "Texnikum xodimlari arizani ko‘rib chiqishadi. Bu avtomatik qabul degani emas.")


async def application_notification_worker(telegram_bot: Bot) -> None:
    """Poll the private SQLite-backed outbox through the secret-protected API."""
    while True:
        try:
            payload = await bridge("notifications/claim", {})
            notification = payload.get("notification")
            if isinstance(notification, dict):
                delivered = False
                try:
                    await telegram_bot.send_message(
                        chat_id=int(notification["telegramId"]),
                        text=application_confirmation(notification),
                    )
                    delivered = True
                except Exception as exc:
                    # Do not log full message or students' personal information.
                    logging.warning("Telegram application confirmation delivery failed: %s", type(exc).__name__)
                try:
                    await bridge("notifications/ack", {
                        "id": str(notification["id"]),
                        "claimToken": str(notification["claimToken"]),
                        "delivered": delivered,
                    })
                except BridgeError as exc:
                    logging.warning("Telegram confirmation ack failed: %s", exc)
                # When busy, fetch the next message without a 5-second pause.
                continue
        except asyncio.CancelledError:
            raise
        except (BridgeError, ValueError, TypeError, KeyError) as exc:
            logging.warning("Telegram application outbox unavailable: %s", type(exc).__name__)
        await asyncio.sleep(5)


async def show_test_link(message: Message, telegram_id: int, lang: str) -> bool:
    try:
        response = await bridge("handoff", {"telegramId": str(telegram_id)})
    except BridgeError as exc:
        logging.warning("Cannot generate website ticket: %s", exc)
        return False
    ticket = response.get("token")
    if not isinstance(ticket, str):
        logging.warning("BST API handoff did not include a one-time token")
        return False
    await message.answer(UI[lang]["test_hint"], reply_markup=test_keyboard(ticket, lang))
    return True


user_languages: dict[int, str] = {}
dp = Dispatcher(storage=MemoryStorage())
dp.message.filter(F.chat.type == "private")


@dp.message(CommandStart())
async def start_handler(message: Message, state: FSMContext) -> None:
    lang = get_language(message.from_user.id)
    await state.clear()
    await state.set_state(ContactState.waiting_for_language)
    await message.answer(UI[lang]["choose_language"], reply_markup=language_keyboard())


@dp.message(Command("language"))
@dp.message(F.text.in_([m[7] for m in MENU.values()]))
async def choose_language_handler(message: Message, state: FSMContext) -> None:
    await state.clear()
    await message.answer(UI[get_language(message.from_user.id)]["choose_language"],
                         reply_markup=language_keyboard())


@dp.message(F.text.in_(list(LANG_CHOICES)))
async def update_language_handler(message: Message, state: FSMContext) -> None:
    lang = LANG_CHOICES[message.text]
    user_languages[message.from_user.id] = lang
    first_start = await state.get_state() == ContactState.waiting_for_language.state
    await state.clear()
    if first_start:
        await state.set_state(ContactState.waiting_for_phone)
        await message.answer(UI[lang]["welcome"], reply_markup=phone_keyboard(lang))
    else:
        await message.answer(UI[lang]["menu"], reply_markup=get_main_menu(lang))


@dp.message(F.contact)
async def contact_handler(message: Message, state: FSMContext) -> None:
    lang = get_language(message.from_user.id)
    contact = message.contact
    # A forwarded or somebody else's contact must not verify an identity.
    if contact.user_id is None or contact.user_id != message.from_user.id:
        await message.answer(UI[lang]["bad_phone"], reply_markup=phone_keyboard(lang))
        return
    phone = normalize_uz_phone(contact.phone_number)
    if not phone:
        await message.answer(UI[lang]["bad_phone"], reply_markup=phone_keyboard(lang))
        return
    try:
        result = await bridge("contact", {"telegramId": str(message.from_user.id), "phone": phone})
        code = str(result["code"])
        if not (len(code) == 6 and code.isdigit()):
            raise BridgeError("Missing OTP response")
    except (BridgeError, KeyError) as exc:
        logging.warning("BST OTP creation failed: %s", type(exc).__name__)
        await message.answer(UI[lang]["bridge_error"], reply_markup=phone_keyboard(lang))
        return
    await state.set_state(ContactState.waiting_for_otp)
    await message.answer(
        {"uz": "🔐 Tasdiqlash kodingiz", "ru": "🔐 Ваш код подтверждения", "en": "🔐 Verification code"}[lang]
        + f": <code>{code}</code>\n"
        + {"uz": "Kodni shu chatga yuboring. 5 daqiqa amal qiladi.",
           "ru": "Отправьте этот код в чат. Действует 5 минут.",
           "en": "Send this code here. Valid for 5 minutes."}[lang],
        reply_markup=ReplyKeyboardRemove(),
    )


@dp.message(F.text.regexp(r"^\d{6}$"))
async def telegram_otp_handler(message: Message, state: FSMContext) -> None:
    lang = get_language(message.from_user.id)
    try:
        result = await bridge("otp/verify", {
            "telegramId": str(message.from_user.id), "code": message.text.strip(),
        })
        ticket = result.get("token")
        if not isinstance(ticket, str):
            raise BridgeError("Missing website ticket")
    except BridgeError:
        await message.answer({"uz": "❌ Kod noto‘g‘ri yoki eskirgan. Qayta urinib ko‘ring yoki /start ni bosing.",
                              "ru": "❌ Код неверный или истёк. Попробуйте снова или нажмите /start.",
                              "en": "❌ Invalid or expired code. Retry or use /start."}[lang])
        return
    await state.clear()
    await message.answer({"uz": "✅ Telegram tasdiqlandi! Endi sinfingizni tanlab testni boshlang.",
                          "ru": "✅ Telegram подтверждён! Выберите класс и начните тест.",
                          "en": "✅ Telegram verified! Choose your grade and start the test."}[lang],
                         reply_markup=test_keyboard(ticket, lang))


@dp.message(Command("test"))
@dp.message(F.text.in_([m[0] for m in MENU.values()]))
async def test_handler(message: Message, state: FSMContext) -> None:
    lang = get_language(message.from_user.id)
    await state.clear()
    if not await show_test_link(message, message.from_user.id, lang):
        await state.set_state(ContactState.waiting_for_phone)
        await message.answer(UI[lang]["contact_first"], reply_markup=phone_keyboard(lang))


@dp.callback_query(F.data == "bst_start_test")
async def fresh_link_handler(callback: CallbackQuery) -> None:
    lang = get_language(callback.from_user.id)
    try:
        result = await bridge("handoff", {"telegramId": str(callback.from_user.id)})
        ticket = result.get("token")
        if not isinstance(ticket, str):
            raise BridgeError("missing token")
        await callback.answer()
        await callback.message.answer(UI[lang]["test_hint"], reply_markup=test_keyboard(ticket, lang))
    except BridgeError as exc:
        logging.warning("Could not renew test ticket: %s", exc)
        await callback.answer(UI[lang]["contact_first"], show_alert=True)


@dp.message(F.text.in_([m[1] for m in MENU.values()]))
async def programs_handler(message: Message) -> None:
    lang = get_language(message.from_user.id)
    language_index = {"uz": 3, "ru": 4, "en": 5}[lang]
    items = []
    for number, entry in enumerate(PROGRAMS, 1):
        emoji, grade, dual, *_ = entry
        description = UI[lang]["grade_nine" if grade == 9 else "grade_eleven"]
        if dual:
            description += UI[lang]["dual"]
        items.append(f"{number}. {emoji} <b>{entry[language_index]}</b>\n{description}")
    await message.answer(UI[lang]["programs"] + "\n\n".join(items),
                         reply_markup=get_main_menu(lang))


@dp.message(F.text.in_([m[2] for m in MENU.values()]))
async def about_handler(message: Message) -> None:
    lang = get_language(message.from_user.id)
    await message.answer(UI[lang]["about"], reply_markup=map_keyboard())


@dp.message(F.text.in_([m[3] for m in MENU.values()]))
async def admission_handler(message: Message) -> None:
    lang = get_language(message.from_user.id)
    await message.answer(UI[lang]["admission"], reply_markup=get_main_menu(lang))


@dp.message(F.text.in_([m[4] for m in MENU.values()]))
async def news_handler(message: Message) -> None:
    lang = get_language(message.from_user.id)
    await message.answer(UI[lang]["news"], reply_markup=get_main_menu(lang))


@dp.message(F.text.in_([m[5] for m in MENU.values()]))
async def resources_handler(message: Message) -> None:
    lang = get_language(message.from_user.id)
    await message.answer(UI[lang]["resources"], reply_markup=get_main_menu(lang))


@dp.message(F.text.in_([m[6] for m in MENU.values()]))
async def admin_handler(message: Message) -> None:
    lang = get_language(message.from_user.id)
    await message.answer(UI[lang]["admin"], reply_markup=get_main_menu(lang))


@dp.message(ContactState.waiting_for_otp)
async def waiting_otp_handler(message: Message) -> None:
    lang = get_language(message.from_user.id)
    await message.answer({"uz": "🔐 Iltimos, 6 xonali kodni yuboring yoki /start ni bosing.",
                          "ru": "🔐 Отправьте шестизначный код или нажмите /start.",
                          "en": "🔐 Send the six-digit code or use /start."}[lang])


@dp.message(ContactState.waiting_for_phone)
async def waiting_contact_handler(message: Message) -> None:
    lang = get_language(message.from_user.id)
    await message.answer(UI[lang]["press_button"], reply_markup=phone_keyboard(lang))


@dp.message()
async def other_handler(message: Message) -> None:
    lang = get_language(message.from_user.id)
    await message.answer(UI[lang]["menu"], reply_markup=get_main_menu(lang))


async def main() -> None:
    validate_configuration()
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    telegram_bot = Bot(token=BOT_TOKEN, default=DefaultBotProperties(parse_mode=ParseMode.HTML))
    logging.info("BST Navigator aiogram bot starting (only one polling instance per token)")
    if LOCAL_TEST:
        logging.warning("LOCAL TEST MODE: handoff link opens only on this PC or the same private Wi-Fi. Disable BST_LOCAL_TEST_MODE for production.")
    try:
        webhook = await telegram_bot.get_webhook_info()
        if webhook.url:
            if (os.getenv("BST_CLEAR_WEBHOOK_ON_START") or "").lower() == "true":
                logging.warning("Explicit webhook removal requested. Ensure the old bot is stopped.")
                await telegram_bot.delete_webhook(drop_pending_updates=False)
            else:
                raise ConfigurationError(
                    "This bot still has a Telegram webhook. Stop the old bot, "
                    "then explicitly set BST_CLEAR_WEBHOOK_ON_START=true to switch to local polling."
                )
        notice_worker = asyncio.create_task(application_notification_worker(telegram_bot))
        try:
            await dp.start_polling(telegram_bot, allowed_updates=["message", "callback_query"])
        finally:
            notice_worker.cancel()
            try:
                await notice_worker
            except asyncio.CancelledError:
                pass
    finally:
        await telegram_bot.session.close()


if __name__ == "__main__":
    asyncio.run(main())
