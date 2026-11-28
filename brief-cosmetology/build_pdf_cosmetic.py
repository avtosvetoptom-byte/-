#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Генерирует клиентский PDF-бриф «Косметические услуги и косметология».

Отличается от brief-cosmetology: акцент на разграничении косметических
(бытовых) и медицинских услуг, лицензии, противопоказаниях и рекламных
ограничениях — это главный риск сайта в этой нише.

Запуск: python3 brief-cosmetology/build_pdf_cosmetic.py
Результат: brief-cosmetology/brief-cosmetic.pdf
"""

import os

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (BaseDocTemplate, Frame, KeepTogether, PageBreak,
                               PageTemplate, Paragraph, Spacer, Table, TableStyle)

FONT_DIR = "/usr/share/fonts/truetype/dejavu"
pdfmetrics.registerFont(TTFont("DejaVu", f"{FONT_DIR}/DejaVuSans.ttf"))
pdfmetrics.registerFont(TTFont("DejaVu-Bold", f"{FONT_DIR}/DejaVuSans-Bold.ttf"))

CONTACT_PHONE = os.environ.get("BRIEF_PHONE", "+7 900 000-00-00")
CONTACT_LINE = os.environ.get("BRIEF_CONTACT",
                              "телефон / WhatsApp: {phone} · Telegram: @ваш_ник").format(
                                  phone=CONTACT_PHONE)

INK = colors.HexColor("#2A3330")
MUTED = colors.HexColor("#6E7A74")
ACCENT = colors.HexColor("#3F6E5B")
SAGE = colors.HexColor("#E4EDE6")
CREAM = colors.HexColor("#F7F8F4")
LINE = colors.HexColor("#D5DFD6")
WARN_BG = colors.HexColor("#FBF3E6")
WARN_LINE = colors.HexColor("#D9A85B")

PAGE_W, PAGE_H = A4
MARGIN_X = 20 * mm
MARGIN_TOP = 18 * mm
MARGIN_BOTTOM = 16 * mm
TITLE = "Косметические услуги и косметология"


def st(name, **kw):
    base = dict(fontName="DejaVu", fontSize=9.5, leading=14.5,
                textColor=INK, alignment=TA_LEFT, spaceAfter=0)
    base.update(kw)
    return ParagraphStyle(name, **base)


S = {
    "h1": st("h1", fontName="DejaVu-Bold", fontSize=22, leading=27, spaceAfter=8),
    "h2": st("h2", fontName="DejaVu-Bold", fontSize=12.5, leading=17,
             spaceBefore=14, spaceAfter=7),
    "h3": st("h3", fontName="DejaVu-Bold", fontSize=9.5, leading=13,
             textColor=ACCENT, spaceBefore=9, spaceAfter=3),
    "lead": st("lead", fontSize=10.5, leading=16, textColor=MUTED),
    "q": st("q", fontName="DejaVu-Bold", fontSize=9.2, leading=13, spaceBefore=6),
    "a": st("a", fontSize=9.2, leading=14, textColor=colors.HexColor("#3E4A45")),
    "small": st("small", fontSize=8.2, leading=12, textColor=MUTED),
    "li": st("li", fontSize=9.2, leading=14, leftIndent=11, bulletIndent=2,
             spaceAfter=2),
    "note": st("note", fontSize=8, leading=11.5, textColor=colors.HexColor("#93A09A")),
}


# ---------------------------------------------------------------- блоки
def qa(question, answer):
    p = Paragraph(question, S["q"])
    box = Table([[Paragraph(answer, S["a"])]], colWidths=[PAGE_W - 2 * MARGIN_X])
    box.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), CREAM),
        ("LINEBEFORE", (0, 0), (0, -1), 2, SAGE),
        ("LEFTPADDING", (0, 0), (-1, -1), 9),
        ("RIGHTPADDING", (0, 0), (-1, -1), 9),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
    ]))
    return KeepTogether([p, box, Spacer(1, 5)])


def bullets(items):
    return [Paragraph(t, S["li"], bulletText="•") for t in items]


def panel(items, bg=SAGE, accent=ACCENT):
    inner = [Paragraph(t, S["li"], bulletText="•") for t in items]
    t = Table([[inner]], colWidths=[PAGE_W - 2 * MARGIN_X])
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), bg),
        ("LINEBEFORE", (0, 0), (0, -1), 3, accent),
        ("LEFTPADDING", (0, 0), (-1, -1), 12),
        ("RIGHTPADDING", (0, 0), (-1, -1), 12),
        ("TOPPADDING", (0, 0), (-1, -1), 10),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 10),
    ]))
    return t


def warn_block(title, items):
    inner = [Paragraph(title, st("wt", fontName="DejaVu-Bold", fontSize=9.2,
                                 leading=13, textColor=colors.HexColor("#8A5A18")))]
    for text in items:
        inner.append(Paragraph(text, S["a"], bulletText="•"))
    t = Table([[inner]], colWidths=[PAGE_W - 2 * MARGIN_X])
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), WARN_BG),
        ("LINEBEFORE", (0, 0), (0, -1), 3, WARN_LINE),
        ("LEFTPADDING", (0, 0), (-1, -1), 12),
        ("RIGHTPADDING", (0, 0), (-1, -1), 12),
        ("TOPPADDING", (0, 0), (-1, -1), 10),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 10),
    ]))
    return t


def numbered(items):
    num_style = st("num", fontName="DejaVu-Bold", fontSize=9.5, leading=13,
                   textColor=ACCENT, alignment=TA_CENTER)
    txt_style = st("step", fontSize=9.2, leading=13.5)
    rows = [[Paragraph(str(i + 1), num_style), Paragraph(t, txt_style)]
            for i, t in enumerate(items)]
    tbl = Table(rows, colWidths=[9 * mm, PAGE_W - 2 * MARGIN_X - 9 * mm])
    tbl.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (-1, -1), 4),
        ("TOPPADDING", (0, 0), (-1, -1), 3),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
    ]))
    return tbl


def blank_lines(n=2):
    rows = [[Paragraph("", S["small"])] for _ in range(n)]
    t = Table(rows, colWidths=[PAGE_W - 2 * MARGIN_X], rowHeights=[11 * mm] * n)
    t.setStyle(TableStyle([
        ("LINEBELOW", (0, 0), (-1, -1), 0.5, LINE),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (-1, -1), 0),
        ("TOPPADDING", (0, 0), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
    ]))
    return t


def checkboxes(items):
    out = []
    for text in items:
        box = Table([[Paragraph(text, S["a"])]],
                    colWidths=[PAGE_W - 2 * MARGIN_X - 6 * mm])
        box.setStyle(TableStyle([
            ("BOX", (0, 0), (-1, -1), 0.6, LINE),
            ("LEFTPADDING", (0, 0), (-1, -1), 7),
            ("RIGHTPADDING", (0, 0), (-1, -1), 7),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ]))
        out += [box, Spacer(1, 3.5)]
    return out


def rule(space_before=4, space_after=4):
    t = Table([[""]], colWidths=[PAGE_W - 2 * MARGIN_X], rowHeights=[0.6])
    t.setStyle(TableStyle([("LINEBELOW", (0, 0), (-1, -1), 0.6, LINE),
                           ("TOPPADDING", (0, 0), (-1, -1), 0),
                           ("BOTTOMPADDING", (0, 0), (-1, -1), 0)]))
    return [Spacer(1, space_before), t, Spacer(1, space_after)]


def cover_header():
    inner = [
        Paragraph("БРИФ ДЛЯ САЙТА", st("k2", fontName="DejaVu-Bold", fontSize=7.5,
                                      leading=10, textColor=ACCENT)),
        Spacer(1, 5),
        Paragraph(TITLE, st("t2", fontName="DejaVu-Bold", fontSize=24, leading=29)),
        Spacer(1, 9),
        Paragraph("Пример заполнения и анкета — чтобы сайт получился с первого раза "
                  "и без нарушений в рекламе услуг",
                  st("sub2", fontSize=10, leading=14, textColor=colors.HexColor("#5C6B64"))),
    ]
    block = Table([[inner]], colWidths=[PAGE_W - 2 * MARGIN_X])
    block.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#EDF2EE")),
        ("LINEBEFORE", (0, 0), (0, -1), 3, ACCENT),
        ("LEFTPADDING", (0, 0), (-1, -1), 16),
        ("RIGHTPADDING", (0, 0), (-1, -1), 16),
        ("TOPPADDING", (0, 0), (-1, -1), 18),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 18),
    ]))
    return block


class Doc(BaseDocTemplate):
    def __init__(self, path, **kw):
        super().__init__(path, **kw)
        frame = Frame(MARGIN_X, MARGIN_BOTTOM, PAGE_W - 2 * MARGIN_X,
                      PAGE_H - MARGIN_TOP - MARGIN_BOTTOM, id="body")
        self.addPageTemplates([PageTemplate(id="main", frames=[frame],
                                            onPage=self._decorate)])

    def _decorate(self, canv, doc):
        canv.saveState()
        canv.setFillColor(ACCENT)
        canv.rect(0, PAGE_H - 6 * mm, PAGE_W, 6 * mm, stroke=0, fill=1)
        canv.setFont("DejaVu", 7.5)
        canv.setFillColor(colors.HexColor("#9AA8A2"))
        canv.drawString(MARGIN_X, 10 * mm,
                        "Бриф для сайта · косметические услуги и косметология · пример заполнения")
        canv.drawRightString(PAGE_W - MARGIN_X, 10 * mm, f"стр. {doc.page}")
        canv.restoreState()


def build(path=None):
    if path is None:
        path = os.path.join(os.path.dirname(os.path.abspath(__file__)),
                            "brief-cosmetic.pdf")
    doc = Doc(path, pagesize=A4, title="Бриф для сайта: косметические услуги и косметология",
              author="Студия сайтов",
              subject="Бриф-анкета с примером заполнения для салона косметологии")
    F = []

    # ---------------- 1. Обложка ----------------
    F.append(cover_header())
    F.append(Spacer(1, 9))
    F.append(Paragraph(
        "Здравствуйте! Чтобы сайт продавал ваши услуги и при этом не создавал проблем "
        "с законом о рекламе и медицинскими требованиями, мне нужно понять 9 вещей. "
        "Обычно это 10–15 минут переписки или 3–4 голосовых сообщения.", S["lead"]))
    F.append(Spacer(1, 8))
    F.append(Paragraph(
        "Ниже — <b>заполненный пример</b> для вымышленной студии «Чистая линия» в Самаре. "
        "Писать с нуля не нужно: поправьте ответы под себя или напишите «здесь по-другому». "
        "Все цены, имена и адреса в примере — демонстрационные.", S["small"]))

    F += rule(10, 6)
    F.append(Paragraph("Самое важное в этой нише", S["h2"]))
    F.append(warn_block(
        "Косметика и медицина — это разные вещи, и на сайте их нельзя смешивать",
        [
            "Косметические (бытовые) услуги: уход за лицом, чистка, массаж лица, "
            "обёртывания, макияж, брови, ресницы, маникюр — не требуют медицинской лицензии.",
            "Медицинские услуги: инъекции (ботулин, филлеры, мезотерапия), пилинги "
            "среднего и глубокого воздействия, аппаратные методики, лазер, нитевой лифтинг — "
            "требуют медицинской лицензии, помещения по СанПиН и медработника с образованием.",
            "Если у вас есть лицензия — её данные (номер, кто выдал, дата) размещаются на сайте "
            "в открытом виде. Если нет — медицинских услуг в перечне быть не должно.",
            "Обещания результата («уберём морщины навсегда», «избавим от акне за 3 сеанса», "
            "«гарантируем результат») в рекламе недопустимы. Я такие формулировки не пишу.",
        ]))

    F += rule(8, 6)
    F.append(Paragraph("Как это работает", S["h2"]))
    F.append(numbered([
        "Вы отвечаете на вопросы — текстом, голосом или прямо на странице брифа.",
        "Я присылаю живой черновик сайта по ссылке за 1–2 рабочих дня.",
        "Вы присылаете правки одним списком — 2 раунда правок бесплатно.",
        "Оплата: 30% предоплата, остальное — после сдачи сайта.",
    ]))

    # ---------------- 2. О бизнесе и правовом статусе ----------------
    F.append(PageBreak())
    F.append(Paragraph("Пример заполнения: студия «Чистая линия», Самара", S["h1"]))
    F.append(Paragraph(
        "Вымышленный пример. Показывает, насколько подробно можно ответить и как "
        "выглядит заполненный бриф.", S["note"]))
    F.append(Spacer(1, 4))

    F.append(Paragraph("1. О бизнесе", S["h2"]))
    F += [
        qa("1.1. Чем занимаетесь?",
           "Косметологический кабинет и студия ухода: уход за лицом и телом, чистки, "
           "пилинги, массаж лица, брови и ресницы, маникюр и педикюр. Работаем с 2021 года, "
           "два косметолога и один мастер маникюра."),
        qa("1.2. Город, район, как добираются?",
           "Самара, Промышленный район, ул. Стара-Загора. Есть парковка, вход с улицы, "
           "рядом остановка. Клиентки приезжают из соседних районов."),
        qa("1.3. Название, логотип, фирменный стиль?",
           "«Чистая линия». Логотип есть, в векторе. Фирменные цвета: тёмно-зелёный, "
           "молочный и светло-бежевый. Хотим спокойно и по-взрослому, без «розовых блёсток»."),
        qa("1.4. Кто клиенты?",
           "В основном женщины 28–45 лет, работающие, жительницы района. Приходят с "
           "проблемной кожей, за уходом перед событием и «на себя» в выходной. "
           "Есть постоянные клиентки — около 40% визитов."),
        qa("1.5. Правовой статус: какие услуги медицинские?",
           "Медицинской лицензии нет. Инъекции и аппаратную косметологию НЕ делаем. "
           "Все услуги косметические: чистка, уход, массаж, пилинги поверхностного "
           "воздействия, брови, ресницы, маникюр. Если появится лицензия — сообщу отдельно."),
    ]

    F.append(Paragraph("2. Услуги, цены и предложения", S["h2"]))
    F += [
        qa("2.1. Перечень услуг с ценами?",
           "Уход за лицом — 3 000 ₽ (60 мин). Чистка лица — 3 800 ₽. Пилинг поверхностный — "
           "2 900 ₽. Массаж лица — 1 800 ₽. Уход за телом (обёртывание) — 3 200 ₽. "
           "Коррекция и окрашивание бровей — 1 200 ₽. Ламинирование ресниц — 2 500 ₽. "
           "Маникюр — 1 900 ₽. Педикюр — 2 400 ₽. Полный прайс пришлю файлом."),
        qa("2.2. Сколько длится каждый визит?",
           "Уход и чистка — около часа, массаж лица — 40 минут, маникюр — 1–1,5 часа. "
           "Хочу, чтобы это было видно на сайте: люди выбирают по времени тоже."),
        qa("2.3. Акции, абонементы, сертификаты?",
           "«Первое знакомство: диагностика кожи + уход — 2 500 ₽». Абонемент на 5 уходов — "
           "13 000 ₽. Подарочные сертификаты на любую сумму от 2 000 ₽. "
           "Действуют ли скидки одновременно — уточню отдельно."),
        qa("2.4. Что продвигаем в первую очередь?",
           "Уход за лицом и чистки — это основная выручка. Маникюр и брови — "
           "дополнительные услуги, чтобы клиентка оставалась в студии за одним визитом."),
        qa("2.5. Есть противопоказания, о которых предупреждаете?",
           "Да: беременность, обострения кожных заболеваний, свежие травмы кожи. "
           "В карточках услуг об этом есть смысл написать коротко — чтобы не приходили "
           "с противопоказаниями и не было споров."),
    ]

    # ---------------- 3. Страницы, дизайн, контент ----------------
    F.append(PageBreak())
    F.append(Paragraph("3. Структура сайта и дизайн", S["h2"]))
    F += [
        qa("3.1. Какие страницы нужны?",
           "Главная (лендинг), Услуги и цены, О студии, Мастера, Отзывы, Контакты. "
           "Блог не нужен. Отдельная страница «Подарочные сертификаты» — нужна, "
           "это сезонная история перед праздниками."),
        qa("3.2. Какие сайты нравятся и почему?",
           "Нравятся чистые сайты косметологии с крупными фото, много воздуха, "
           "спокойная типографика, без стоковых улыбок и без «-50% на всё». "
           "Чтобы сразу было видно: где вы, что делаете и как записаться. Ссылки пришлю."),
        qa("3.3. Цвета и стиль?",
           "Нравится: тёмно-зелёный, молочный, тёплый беж. Не нравится: кислотные оттенки, "
           "чёрный фон, «золото» и блёстки. Фото — естественные, светлые, без сильных фильтров."),
        qa("3.4. Фото: что есть?",
           "Есть 25–30 фото кабинета и работ с телефона. Профессиональных нет. "
           "Для макета можно взять концепции, но обязательно с подписью, что это образец, "
           "а не наши работы. Реальные фото пришлю после фотосессии."),
        qa("3.5. Отзывы?",
           "Есть 14 отзывов с Авито и ВК. Разрешение на публикацию с именем есть у 6 клиенток. "
           "Остальные можно показать без фамилии — имя и первая буква фамилии."),
        qa("3.6. Как показывать «до/после»?",
           "Хотим блок «до/после» по уходу за лицом, но только там, где клиентка дала "
           "письменное согласие. Без обещаний результата и без «гарантируем»."),
    ]

    F.append(Paragraph("4. Заявки, запись и контакты", S["h2"]))
    F += [
        qa("4.1. Куда приходят заявки?",
           "WhatsApp на +7 900 000-00-00, звонок на этот номер и сообщения ВКонтакте. "
           "Почта — только как резерв, чтобы ничего не терялось."),
        qa("4.2. Нужна онлайн-запись?",
           "Полноценная запись к мастеру — нет, боюсь путаницы с расписанием. "
           "Достаточно формы «оставьте номер — перезвоним и подберём время» "
           "и кнопки «Написать в WhatsApp»."),
        qa("4.3. Что обязательно показать на сайте?",
           "Адрес и карту, часы работы (пн–сб 9:00–20:00, вс — по записи), телефон, "
           "WhatsApp, ВК, парковку и вход. Обязательно — согласие на обработку "
           "персональных данных в форме и политика обработки данных."),
    ]

    # ---------------- 4. Рекламные ограничения ----------------
    F.append(KeepTogether([
        Paragraph("5. Что нельзя писать на сайте (важно для проверки)", S["h2"]),
        warn_block(
        "Если какой-то пункт не подтверждён — я его не добавляю",
        [
            "Слова «лечение», «терапия», «избавление от заболевания», «диагноз» — "
            "это медицинские термины, их нельзя использовать без лицензии.",
            "Гарантии результата, сроков и «эффекта навсегда» — запрещены в рекламе услуг.",
            "Отзывы и фото клиентов — только с письменного согласия, это персональные данные.",
            "Цены «от» допустимы, но должны соответствовать реальному прайсу.",
            "Если появится лицензия — на сайте нужны её реквизиты и корректные формулировки.",
        ])]))

    F.append(Paragraph("6. Сроки, бюджет, домен", S["h2"]))
    F += [
        qa("6.1. Когда нужен сайт?",
           "Хотелось бы к 15 декабря — к сезону подарочных сертификатов."),
        qa("6.2. Бюджет?",
           "Лендинг — до 12 000 ₽. Если понравится, позже добавим «Мастера» и «Наши работы»."),
        qa("6.3. Домен и хостинг?",
           "Домена нет. Хочу chistaya-liniya-samara.ru — проверьте свободность. "
           "Хостинг не оплачен, нужен недорогой вариант с HTTPS."),
        qa("6.4. Тексты и SEO?",
           "Тексты нужны ваши — описания услуг понятным языком. "
           "SEO: заголовки, описание, Яндекс.Карты и Вебмастер, базовые ключевые слова."),
    ]

    # ---------------- 5. Что на выходе ----------------
    F += rule(10, 6)
    F.append(Paragraph("Что получится на выходе", S["h2"]))
    F.append(Paragraph("Из этих ответов собирается лендинг такой структуры:", S["small"]))
    F.append(Spacer(1, 6))
    F.append(panel([
        "Первый экран: фото студии, название, «Косметический уход в Самаре», "
        "кнопка «Записаться в WhatsApp» и телефон.",
        "Услуги и цены — карточками: цена, длительность, короткое описание, "
        "противопоказания одной строкой.",
        "Блок «Первое знакомство» с акцией и абонементом.",
        "Мастера: фото, специализация, стаж, образование.",
        "«До/после» и отзывы — только с подтверждёнными разрешениями.",
        "Подарочные сертификаты: что даём, на какую сумму, как заказать.",
        "Карта, адрес, вход, парковка, часы работы.",
        "Форма заявки: имя, телефон, удобное время, согласие на обработку данных.",
    ]))

    # ---------------- 6. Анкета ----------------
    F.append(PageBreak())
    F.append(Paragraph("Анкета", S["h1"]))
    F.append(Paragraph(
        "Ответьте на 9 вопросов. Достаточно коротко, можно голосовыми — "
        "я сам перенесу в текст и покажу, как это будет выглядеть на сайте.", S["lead"]))
    F.append(Spacer(1, 6))
    F.append(warn_block(
        "Два вопроса, от которых зависит всё остальное",
        [
            "Делаете ли вы медицинские услуги (инъекции, аппаратная косметология, "
            "глубокие пилинги, лазер)? Есть ли медицинская лицензия?",
            "Какие услуги приносят основную выручку — их и ставим первыми.",
        ]))

    questions = [
        ("1. Название студии, город, район, сколько лет работаете?", 2),
        ("2. Перечень услуг и цены (можно прайс файлом или фото)", 3),
        ("3. Сколько длится каждый визит?", 2),
        ("4. Делаете ли медицинские услуги? Есть ли лицензия (номер, кем выдана)?", 2),
        ("5. Кто ваш клиент — возраст, зачем приходит, как часто?", 2),
    ]
    for text, lines in questions:
        F.append(KeepTogether([Paragraph(text, S["q"]), Spacer(1, 3),
                               blank_lines(lines), Spacer(1, 6)]))

    F.append(PageBreak())
    F.append(Paragraph("Анкета (продолжение)", S["h2"]))
    questions2 = [
        ("6. Акции, абонементы, сертификаты — что действует и на каких условиях?", 2),
        ("7. Куда присылать заявки: WhatsApp, телефон, почта, ВК?", 2),
        ("8. Какие цвета и стиль нравятся, а какие нет?", 2),
        ("9. Срок, бюджет и есть ли домен?", 2),
    ]
    for text, lines in questions2:
        F.append(KeepTogether([Paragraph(text, S["q"]), Spacer(1, 3),
                               blank_lines(lines), Spacer(1, 6)]))

    F.append(Spacer(1, 4))
    F.append(Paragraph("Приложите, если есть", S["h3"]))
    F += checkboxes([
        "Логотип в векторе или PNG",
        "Прайс-лист (файл или фото)",
        "Документы лицензии, если медицинские услуги есть",
        "Фото студии и работ (или напишите, что их нет)",
        "Отзывы с именами и разрешением на публикацию",
        "Ссылки на ВК / Авито / другие площадки",
    ])

    F.append(Spacer(1, 10))
    F.append(Paragraph(
        "Отправьте ответы в ответ на это сообщение — и я пришлю черновик сайта "
        "по ссылке в течение 1–2 рабочих дней.", S["small"]))
    F.append(Spacer(1, 4))
    F.append(Paragraph(
        "Связь: " + CONTACT_LINE +
        "<br/>Данные в примере вымышленные и приведены только как образец заполнения брифа. "
        "Этот документ не заменяет юридическую консультацию по рекламе медицинских услуг.",
        S["note"]))

    doc.build(F)
    print("OK ->", path)


if __name__ == "__main__":
    build()
