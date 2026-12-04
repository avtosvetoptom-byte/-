#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Telegram-бот «КлючРемонт» — Ремонт квартир в Самаре и Новокуйбышевске
Возможности:
- Встроенный интерактивный калькулятор бюджета ремонта за 3 шага (формат × площадь + дизайн-проект)
- Каталог пакетов (Косметический от 4 500 ₽/м², Капитальный от 9 000 ₽/м², Дизайнерский от 15 000 ₽/м²)
- Приём заявок на бесплатный замер и смету с мгновенной пересылкой мастеру/владельцу в Telegram

Запуск:
1. pip install pyTelegramBotAPI
2. Укажите BOT_TOKEN от @BotFather и свой ADMIN_CHAT_ID
3. python3 bot_klyuchremont.py
"""

import os
import telebot
from telebot import types

BOT_TOKEN = os.environ.get("BOT_TOKEN", "ВСТАВЬТЕ_ТОКЕН_ОТ_BOTFATHER")
ADMIN_CHAT_ID = os.environ.get("ADMIN_CHAT_ID", "")

SITE_URL = "https://avtosvetoptom-byte.github.io/-/klyuchremont/"
PHONE = "Онлайн-заявка"

bot = telebot.TeleBot(BOT_TOKEN, parse_mode="HTML")
calc_state = {}

RATES = {
    "cosmetic": ("Косметический ремонт", 4500),
    "capital": ("Капитальный ремонт", 9000),
    "designer": ("Дизайнерский ремонт", 15000),
}


def main_kb():
    kb = types.InlineKeyboardMarkup(row_width=1)
    kb.add(
        types.InlineKeyboardButton("🧮 Рассчитать стоимость ремонта (за 30 сек)", callback_data="calc_start"),
        types.InlineKeyboardButton("📦 Форматы и цены за м²", callback_data="packages"),
        types.InlineKeyboardButton("📋 Этапы работ и гарантии", callback_data="steps"),
        types.InlineKeyboardButton("📐 Записаться на бесплатный замер", callback_data="lead_start"),
        types.InlineKeyboardButton("🌐 Открыть сайт с калькулятором", url=SITE_URL),
    )
    return kb


@bot.message_handler(commands=["start", "help"])
def start_cmd(message):
    text = (
        "🛠 <b>КлючРемонт — Ремонт квартир в Самаре и Новокуйбышевске</b>\n\n"
        "Стоимость подтверждается фиксированной сметой до начала работ.\n"
        "• Косметический — <b>от 4 500 ₽/м²</b>\n"
        "• Капитальный — <b>от 9 000 ₽/м²</b>\n"
        "• Дизайнерский — <b>от 15 000 ₽/м²</b>\n\n"
        "Рассчитайте бюджет вашей квартиры прямо в боте или вызовите инженера-сметчика бесплатно:"
    )
    bot.send_message(message.chat.id, text, reply_markup=main_kb())


@bot.callback_query_handler(func=lambda c: True)
def callbacks(call):
    cid = call.message.chat.id
    d = call.data

    if d == "menu":
        bot.edit_message_text(
            "🛠 <b>КлючРемонт · Главное меню</b>\nВыберите действие:",
            cid,
            call.message.message_id,
            reply_markup=main_kb(),
        )

    elif d == "packages":
        text = (
            "📦 <b>Форматы ремонта и базовые ставки по работам:</b>\n\n"
            "1️⃣ <b>Косметический — от 4 500 ₽/м²</b>\n"
            "Шпаклёвка, обои/покраска, ламинат/линолеум, плинтусы, чистовая электрика и сантехника.\n\n"
            "2️⃣ <b>Капитальный — от 9 000 ₽/м²</b>\n"
            "Демонтаж, выравнивание стен по маякам, стяжка пола, полная разводка электрики и сантехники, санузел под ключ, чистовая отделка.\n\n"
            "3️⃣ <b>Дизайнерский — от 15 000 ₽/м²</b>\n"
            "Сложная геометрия, широкоформатный керамогранит, скрытые двери, теневой профиль, безвоздушная покраска, авторский надзор.\n\n"
            "➕ <b>Дизайн-проект (по желанию):</b> 1 500 ₽/м²"
        )
        kb = types.InlineKeyboardMarkup()
        kb.add(types.InlineKeyboardButton("🧮 Перейти к расчёту моей квартиры", callback_data="calc_start"))
        kb.add(types.InlineKeyboardButton("⬅️ Назад", callback_data="menu"))
        bot.edit_message_text(text, cid, call.message.message_id, reply_markup=kb)

    elif d == "steps":
        text = (
            "📋 <b>Как мы работаем (без предоплаты за работы):</b>\n\n"
            "1. Бесплатный выезд на замер в Самаре / Новокуйбышевске.\n"
            "2. Детальная смета по видам работ и графику этапов.\n"
            "3. Договор с фиксированной ценой и поэтапной приёмкой по актам.\n"
            "4. Фото- и видеоотчёты в Telegram каждую неделю."
        )
        kb = types.InlineKeyboardMarkup()
        kb.add(types.InlineKeyboardButton("📐 Вызвать замерщика бесплатно", callback_data="lead_start"))
        kb.add(types.InlineKeyboardButton("⬅️ Назад", callback_data="menu"))
        bot.edit_message_text(text, cid, call.message.message_id, reply_markup=kb)

    elif d == "calc_start":
        kb = types.InlineKeyboardMarkup(row_width=1)
        kb.add(
            types.InlineKeyboardButton("Косметический (от 4 500 ₽/м²)", callback_data="type_cosmetic"),
            types.InlineKeyboardButton("Капитальный (от 9 000 ₽/м²)", callback_data="type_capital"),
            types.InlineKeyboardButton("Дизайнерский (от 15 000 ₽/м²)", callback_data="type_designer"),
            types.InlineKeyboardButton("⬅️ Назад", callback_data="menu"),
        )
        bot.edit_message_text(
            "🧮 <b>Калькулятор ремонта · Шаг 1 из 3</b>\nВыберите формат ремонта:",
            cid,
            call.message.message_id,
            reply_markup=kb,
        )

    elif d.startswith("type_"):
        rtype = d.replace("type_", "")
        calc_state[cid] = {"rtype": rtype, "step": "area"}
        kb = types.InlineKeyboardMarkup(row_width=3)
        kb.add(
            types.InlineKeyboardButton("35 м² (1-комн)", callback_data="area_35"),
            types.InlineKeyboardButton("45 м²", callback_data="area_45"),
            types.InlineKeyboardButton("55 м² (2-комн)", callback_data="area_55"),
            types.InlineKeyboardButton("70 м² (3-комн)", callback_data="area_70"),
            types.InlineKeyboardButton("85 м²", callback_data="area_85"),
            types.InlineKeyboardButton("100 м²", callback_data="area_100"),
        )
        bot.edit_message_text(
            "🧮 <b>Калькулятор ремонта · Шаг 2 из 3</b>\nВыберите площадь квартиры (или напишите число м² в чат):",
            cid,
            call.message.message_id,
            reply_markup=kb,
        )

    elif d.startswith("area_"):
        area = int(d.replace("area_", ""))
        if cid not in calc_state:
            calc_state[cid] = {"rtype": "capital"}
        calc_state[cid]["area"] = area
        kb = types.InlineKeyboardMarkup(row_width=1)
        kb.add(
            types.InlineKeyboardButton("Да, нужен дизайн-проект (+1 500 ₽/м²)", callback_data="des_yes"),
            types.InlineKeyboardButton("Нет, без дизайн-проекта", callback_data="des_no"),
        )
        bot.edit_message_text(
            f"🧮 <b>Калькулятор ремонта · Шаг 3 из 3</b>\nПлощадь: <b>{area} м²</b>.\nНужен ли полный дизайн-проект?",
            cid,
            call.message.message_id,
            reply_markup=kb,
        )

    elif d in ("des_yes", "des_no"):
        st = calc_state.get(cid, {"rtype": "capital", "area": 50})
        title, rate = RATES.get(st.get("rtype", "capital"), RATES["capital"])
        area = st.get("area", 50)
        design_cost = area * 1500 if d == "des_yes" else 0
        works_cost = area * rate
        total = works_cost + design_cost
        st["total"] = total
        st["title"] = title
        st["design"] = "Да" if d == "des_yes" else "Нет"

        fmt = lambda n: f"{n:,}".replace(",", " ")
        text = (
            "✅ <b>Предварительный расчёт готов!</b>\n\n"
            f"• <b>Формат:</b> {title}\n"
            f"• <b>Площадь по полу:</b> {area} м²\n"
            f"• <b>Стоимость работ:</b> {fmt(works_cost)} ₽\n"
            f"• <b>Дизайн-проект:</b> {fmt(design_cost)} ₽\n"
            f"━━━━━━━━━━━━━━━━━━\n"
            f"💰 <b>ИТОГО ОРИЕНТИР: {fmt(total)} ₽</b>\n\n"
            "Хотите зафиксировать эту цену и получить точную смету после бесплатного замера?"
        )
        kb = types.InlineKeyboardMarkup(row_width=1)
        kb.add(
            types.InlineKeyboardButton("📐 Записаться на бесплатный замер", callback_data="lead_start"),
            types.InlineKeyboardButton("🔄 Пересчитать другую площадь", callback_data="calc_start"),
            types.InlineKeyboardButton("⬅️ В главное меню", callback_data="menu"),
        )
        bot.edit_message_text(text, cid, call.message.message_id, reply_markup=kb)

    elif d == "lead_start":
        st = calc_state.setdefault(cid, {})
        st["step"] = "wait_phone"
        bot.send_message(
            cid,
            "📐 <b>Заявка на бесплатный выезд и расчёт сметы</b>\n\n"
            "Напишите одним сообщением <b>ваше имя, телефон и район/ЖК</b> (например: <i>Иван, +7919..., Волгарь</i>):",
        )


@bot.message_handler(func=lambda m: calc_state.get(m.chat.id, {}).get("step") == "wait_phone")
def save_lead(message):
    cid = message.chat.id
    st = calc_state.pop(cid, {})
    contact = message.text
    summary = ""
    if "total" in st:
        summary = f"\nРасчёт: {st.get('title')}, {st.get('area')} м², итого ~{st.get('total'):,} ₽".replace(",", " ")

    bot.send_message(
        cid,
        "✅ <b>Заявка отправлена инженеру!</b>\n"
        f"Ваши данные: <b>{contact}</b>{summary}\n\n"
        f"Мы свяжемся с вами в ближайшее время. Телефон для срочной связи: <b>{PHONE}</b>",
        reply_markup=main_kb(),
    )

    if ADMIN_CHAT_ID:
        try:
            bot.send_message(
                ADMIN_CHAT_ID,
                f"🔥 <b>НОВАЯ ЗАЯВКА НА РЕМОНТ ИЗ БОТА «КЛЮЧРЕМОНТ»!</b>\n\n"
                f"👤 <b>Контакт:</b> {contact}{summary}\n"
                f"💬 Профиль: @{message.from_user.username or 'нет'} (ID: <code>{cid}</code>)",
            )
        except Exception as e:
            print("Ошибка отправки админу:", e)


if __name__ == "__main__":
    print("Бот «КлючРемонт» запущен...")
    bot.infinity_polling()
