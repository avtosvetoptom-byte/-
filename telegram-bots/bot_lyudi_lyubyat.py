#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Telegram-бот студии красоты «Люди любят» (г. Самара)
Возможности:
- Главное меню с инлайн-кнопками (Услуги и цены, Специалисты, Акции, Контакты и карта, Быстрая запись)
- Пошаговое оформление заявки с отправкой уведомления администратору в Telegram
- Прямая кнопка онлайн-записи в DIKIDI и открытия сайта / Mini App

Запуск:
1. pip install pyTelegramBotAPI
2. Получите токен у @BotFather и укажите его в BOT_TOKEN (или переменной окружения BOT_TOKEN)
3. Укажите свой Telegram ID в ADMIN_CHAT_ID (узнать можно у @userinfobot)
4. python3 bot_lyudi_lyubyat.py
"""

import os
import telebot
from telebot import types

BOT_TOKEN = os.environ.get("BOT_TOKEN", "ВСТАВЬТЕ_ТОКЕН_ОТ_BOTFATHER")
ADMIN_CHAT_ID = os.environ.get("ADMIN_CHAT_ID", "")  # ID администратора для приёма заявок

SITE_URL = "https://avtosvetoptom-byte.github.io/-/"
DIKIDI_URL = "https://dikidi.ru/ru/profile/lyudi_lyubyat_1328982"

bot = telebot.TeleBot(BOT_TOKEN, parse_mode="HTML")
user_state = {}


def main_menu_keyboard():
    kb = types.InlineKeyboardMarkup(row_width=2)
    kb.add(
        types.InlineKeyboardButton("💆‍♀️ Терапия и осанка", callback_data="cat_therapy"),
        types.InlineKeyboardButton("🌿 Классический массаж", callback_data="cat_classic"),
        types.InlineKeyboardButton("✨ Брови и ресницы", callback_data="cat_brows"),
        types.InlineKeyboardButton("🌸 Депиляция", callback_data="cat_wax"),
        types.InlineKeyboardButton("🎁 Акции и комбо", callback_data="offers"),
        types.InlineKeyboardButton("👩‍⚕️ Наши мастера", callback_data="masters"),
        types.InlineKeyboardButton("📍 Адрес и контакты", callback_data="contacts"),
        types.InlineKeyboardButton("📝 Оставить заявку в боте", callback_data="book_bot"),
    )
    kb.add(types.InlineKeyboardButton("🗓 Онлайн-запись в DIKIDI →", url=DIKIDI_URL))
    kb.add(types.InlineKeyboardButton("🌐 Открыть сайт студии", url=SITE_URL))
    return kb


def back_keyboard():
    kb = types.InlineKeyboardMarkup(row_width=1)
    kb.add(
        types.InlineKeyboardButton("📝 Записаться через бота", callback_data="book_bot"),
        types.InlineKeyboardButton("🗓 Записаться в DIKIDI", url=DIKIDI_URL),
        types.InlineKeyboardButton("⬅️ Назад в главное меню", callback_data="menu"),
    )
    return kb


@bot.message_handler(commands=["start", "help"])
def cmd_start(message):
    text = (
        "❤️ <b>Добро пожаловать в студию красоты «Люди любят» (Самара)!</b>\n\n"
        "Место, откуда уходят <b>прямыми, ровными и окрылёнными</b>.\n"
        "★ Рейтинг 5.0 на 2ГИС · «Хорошее место 2026» Яндекс Карты\n\n"
        "Выберите нужный раздел в меню ниже:"
    )
    bot.send_message(message.chat.id, text, reply_markup=main_menu_keyboard())


@bot.callback_query_handler(func=lambda call: True)
def on_callback(call):
    cid = call.message.chat.id
    data = call.data

    if data == "menu":
        bot.edit_message_text(
            "❤️ <b>Студия красоты «Люди любят» · Самара</b>\nВыберите раздел:",
            cid,
            call.message.message_id,
            reply_markup=main_menu_keyboard(),
        )

    elif data == "cat_therapy":
        text = (
            "💆‍♀️ <b>Коррекция осанки, терапия и нутрициология</b>\n"
            "<i>Ведущий специалист по оздоровлению и коррекции</i>\n\n"
            "• Консультация специалиста — <b>1 000 ₽</b>\n"
            "• Комплексная программа коррекции фигуры (анализы + питание + тело) — <b>от 25 000 ₽</b>\n"
            "• Детский и подростковый массаж (40 мин) — <b>от 2 100 ₽</b>\n"
            "• Миофасциальный массаж (от 60 мин) — <b>3 500 ₽</b>\n"
            "• Испанский массаж (от 60 мин) — <b>4 400 ₽</b>\n"
            "• Стоун-терапия (от 60 мин) — <b>2 500 ₽</b>\n"
            "• Антицеллюлитный массаж (от 60 мин) — <b>2 500–3 000 ₽</b>\n"
            "• Массаж лица / буккальный / головы / при бруксизме — <b>по запросу</b>"
        )
        bot.edit_message_text(text, cid, call.message.message_id, reply_markup=back_keyboard())

    elif data == "cat_classic":
        text = (
            "🌿 <b>Классический массаж</b>\n"
            "<i>Мастер классического массажа</i>\n\n"
            "• Классический общий массаж тела (от 60 мин)\n"
            "• Массаж спины\n"
            "• Массаж шейно-воротниковой зоны (ШВЗ)\n\n"
            "Расслабление, снятие усталости и восстановление по доступному прайсу.\n"
            "📞 Уточнить стоимость и окошки: <b>Онлайн-запись</b>"
        )
        bot.edit_message_text(text, cid, call.message.message_id, reply_markup=back_keyboard())

    elif data == "cat_brows":
        text = (
            "✨ <b>Брови и ресницы</b>\n"
            "<i>Мастер эстетики</i>\n\n"
            "• Ламинирование ресниц (60 мин) — <b>1 800 ₽</b>\n"
            "• Ламинирование бровей с окрашиванием и уходом (60 мин) — <b>1 700 ₽</b>\n"
            "• Коррекция и окрашивание бровей (60 мин) — <b>1 000 ₽</b>\n"
            "• Коррекция бровей женская — <b>500 ₽</b> | мужская — <b>450 ₽</b>\n"
            "• Окрашивание нижних ресниц (20 мин) — <b>150 ₽</b>\n"
            "• 🔥 <b>Комплекс «ресницы + брови»</b> — <b>2 800 / 3 400 ₽</b>"
        )
        bot.edit_message_text(text, cid, call.message.message_id, reply_markup=back_keyboard())

    elif data == "cat_wax":
        text = (
            "🌸 <b>Восковая депиляция</b>\n\n"
            "• Усики — <b>200 ₽</b>\n"
            "• Подмышечные впадины — <b>400 ₽</b>\n"
            "• Классическое бикини — <b>700 ₽</b>\n"
            "• Глубокое бикини (45–60 мин) — <b>1 300 ₽</b>\n"
            "• Руки до локтей — <b>700 ₽</b> | полностью — <b>1 300 ₽</b>\n"
            "• Голени / бёдра — <b>800 ₽</b>\n"
            "• Ноги полностью (45–60 мин) — <b>1 500 ₽</b>"
        )
        bot.edit_message_text(text, cid, call.message.message_id, reply_markup=back_keyboard())

    elif data == "offers":
        text = (
            "🎁 <b>Акции и выгодные предложения</b>\n\n"
            "1️⃣ <b>Скидка 10% на курс процедур</b> — тело любит регулярность!\n"
            "2️⃣ <b>«Ресничное комбо для подруг» — 3 000 ₽</b> (ламинирование ресниц для двоих)\n"
            "3️⃣ <b>Комплекс «Ламинирование ресниц + бровей» — 2 800 ₽ / 3 400 ₽</b>\n"
            "4️⃣ <b>Подарочные сертификаты</b> на любую сумму или услугу студии."
        )
        bot.edit_message_text(text, cid, call.message.message_id, reply_markup=back_keyboard())

    elif data == "masters":
        text = (
            "👩‍⚕️ <b>Команда студии «Люди любят»</b>\n\n"
            "🔹 <b>Ведущий специалист по оздоровлению и коррекции</b>\n"
            "Мануальная и телесно-ориентированная терапия, рефлексотерапия, нутрициология, осанка, зажимы, бруксизм.\n\n"
            "🔹 <b>Мастер классического массажа</b>\n"
            "Общий массаж тела, спины и ШВЗ для глубокого расслабления.\n\n"
            "🔹 <b>Мастер эстетики</b>\n"
            "Ламинирование и оформление бровей и ресниц, бережная депиляция."
        )
        bot.edit_message_text(text, cid, call.message.message_id, reply_markup=back_keyboard())

    elif data == "contacts":
        text = (
            "📍 <b>Контакты студии «Люди любят»</b>\n\n"
            "<b>Адрес:</b> г. Самара, ул. Чернореченская, 21, 4 этаж, левое крыло, офис 437В (есть лифт и пандус)\n"
            "<b>Режим работы:</b> ежедневно с 10:00 до 19:00 (по записи)\n"
            "<b>Телефон / WhatsApp / Telegram:</b> Онлайн-запись"
        )
        bot.edit_message_text(text, cid, call.message.message_id, reply_markup=back_keyboard())

    elif data == "book_bot":
        user_state[cid] = {"step": "service"}
        kb = types.InlineKeyboardMarkup(row_width=1)
        for s in [
            "Коррекция осанки / зажимы",
            "Бруксизм / головные боли",
            "Детский массаж",
            "Классический массаж",
            "Брови и ресницы",
            "Восковая депиляция",
            "Подарочный сертификат",
        ]:
            kb.add(types.InlineKeyboardButton(s, callback_data="srv_" + s))
        kb.add(types.InlineKeyboardButton("⬅️ Отмена", callback_data="menu"))
        bot.edit_message_text(
            "📝 <b>Быстрая запись</b>\nШаг 1 из 2: Выберите направление или услугу:",
            cid,
            call.message.message_id,
            reply_markup=kb,
        )

    elif data.startswith("srv_"):
        service_name = data.replace("srv_", "")
        user_state[cid] = {"step": "wait_contact", "service": service_name}
        bot.send_message(
            cid,
            f"✅ Выбрано: <b>{service_name}</b>\n\n"
            "Шаг 2 из 2: Напишите одним сообщением <b>ваше имя и номер телефона</b> (и желаемый день/время):",
        )


@bot.message_handler(func=lambda m: user_state.get(m.chat.id, {}).get("step") == "wait_contact")
def handle_contact(message):
    cid = message.chat.id
    info = user_state.pop(cid, {})
    service = info.get("service", "Консультация")
    client_text = message.text

    bot.send_message(
        cid,
        "❤️ <b>Спасибо! Ваша заявка принята!</b>\n"
        f"Направление: <b>{service}</b>\n"
        f"Контакт: <b>{client_text}</b>\n\n"
        "Администратор студии «Люди любят» свяжется с вами в ближайшее время для подтверждения окошка!",
        reply_markup=main_menu_keyboard(),
    )

    if ADMIN_CHAT_ID:
        username = f"@{message.from_user.username}" if message.from_user.username else "без username"
        admin_msg = (
            "🔔 <b>НОВАЯ ЗАЯВКА ИЗ TELEGRAM-БОТА «ЛЮДИ ЛЮБЯТ»!</b>\n\n"
            f"📌 <b>Услуга:</b> {service}\n"
            f"👤 <b>Клиент и телефон:</b> {client_text}\n"
            f"💬 <b>Профиль TG:</b> {username} (ID: <code>{cid}</code>)"
        )
        try:
            bot.send_message(ADMIN_CHAT_ID, admin_msg)
        except Exception as e:
            print("Ошибка отправки админу:", e)


if __name__ == "__main__":
    print("Бот «Люди любят» запущен...")
    bot.infinity_polling()
