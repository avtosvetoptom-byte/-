#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Генерирует клиентский PDF-бриф для ниши косметологических услуг.

Запуск: python3 brief-cosmetology/build_pdf.py
Результат: brief-cosmetology/brief-cosmetology.pdf (рядом со скриптом)
"""

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (BaseDocTemplate, Frame, KeepTogether, PageBreak,
                               PageTemplate,
                               Paragraph, Spacer, Table, TableStyle)

FONT_DIR = "/usr/share/fonts/truetype/dejavu"
pdfmetrics.registerFont(TTFont("DejaVu", f"{FONT_DIR}/DejaVuSans.ttf"))
pdfmetrics.registerFont(TTFont("DejaVu-Bold", f"{FONT_DIR}/DejaVuSans-Bold.ttf"))

import os

# Заполните перед отправкой клиенту (или задайте переменными окружения).
CONTACT_PHONE = os.environ.get("BRIEF_PHONE", "+7 900 000-00-00")
CONTACT_LINE = os.environ.get("BRIEF_CONTACT",
                              "телефон / WhatsApp: {phone} · Telegram: @ваш_ник").format(
                                  phone=CONTACT_PHONE)

INK = colors.HexColor("#2E2320")
MUTED = colors.HexColor("#7A6A63")
ACCENT = colors.HexColor("#8C5C63")
ROSE = colors.HexColor("#F1E3E1")
CREAM = colors.HexColor("#FBF7F4")
LINE = colors.HexColor("#E2D3CE")

PAGE_W, PAGE_H = A4
MARGIN_X = 20 * mm
MARGIN_TOP = 18 * mm
MARGIN_BOTTOM = 16 * mm


def st(name, **kw):
    base = dict(fontName="DejaVu", fontSize=9.5, leading=14.5,
                textColor=INK, alignment=TA_LEFT, spaceAfter=0)
    base.update(kw)
    return ParagraphStyle(name, **base)


S = {
    "kicker": st("kicker", fontName="DejaVu-Bold", fontSize=7.5, leading=10,
                 textColor=ACCENT, spaceAfter=6),
    "h1": st("h1", fontName="DejaVu-Bold", fontSize=23, leading=28, spaceAfter=8),
    "lead": st("lead", fontSize=10.5, leading=16, textColor=MUTED),
    "h2": st("h2", fontName="DejaVu-Bold", fontSize=12.5, leading=17,
             spaceBefore=14, spaceAfter=7),
    "h3": st("h3", fontName="DejaVu-Bold", fontSize=9.5, leading=13,
             textColor=ACCENT, spaceBefore=9, spaceAfter=3),
    "q": st("q", fontName="DejaVu-Bold", fontSize=9.2, leading=13, spaceBefore=6),
    "a": st("a", fontSize=9.2, leading=14, textColor=colors.HexColor("#4A3B36")),
    "note": st("note", fontSize=8, leading=11.5, textColor=MUTED),
    "small": st("small", fontSize=8.2, leading=12, textColor=MUTED),
    "li": st("li", fontSize=9.2, leading=14, leftIndent=11, bulletIndent=2,
             spaceAfter=2),
    "cover_note": st("cover_note", fontSize=8, leading=11.5,
                     textColor=colors.HexColor("#9C8B84")),
}


def qa(question, answer):
    """Вопрос + ответ примера."""
    p = Paragraph(question, S["q"])
    box = Table(
        [[Paragraph(answer, S["a"])]],
        colWidths=[PAGE_W - 2 * MARGIN_X],
    )
    box.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), CREAM),
        ("LINEBEFORE", (0, 0), (0, -1), 2, ROSE),
        ("LEFTPADDING", (0, 0), (-1, -1), 9),
        ("RIGHTPADDING", (0, 0), (-1, -1), 9),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
    ]))
    return KeepTogether([p, box, Spacer(1, 5)])


def bullets(items, style="li"):
    return [Paragraph(t, S[style], bulletText="•") for t in items]


def blank_lines(n=2, width=PAGE_W - 2 * MARGIN_X):
    rows = [[Paragraph("", S["small"])] for _ in range(n)]
    t = Table(rows, colWidths=[width], rowHeights=[11 * mm] * n)
    t.setStyle(TableStyle([
        ("LINEBELOW", (0, 0), (-1, -1), 0.5, LINE),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (-1, -1), 0),
        ("TOPPADDING", (0, 0), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
    ]))
    return t


def checkbox_list(items):
    out = []
    for t in items:
        box = Table([[Paragraph(t, S["a"])]], colWidths=[PAGE_W - 2 * MARGIN_X - 6 * mm])
        box.setStyle(TableStyle([
            ("BOX", (0, 0), (-1, -1), 0.6, LINE),
            ("LEFTPADDING", (0, 0), (-1, -1), 7),
            ("RIGHTPADDING", (0, 0), (-1, -1), 7),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ]))
        out.append(box)
        out.append(Spacer(1, 3.5))
    return out


def rule(space_before=4, space_after=4):
    t = Table([[""]], colWidths=[PAGE_W - 2 * MARGIN_X], rowHeights=[0.6])
    t.setStyle(TableStyle([("LINEBELOW", (0, 0), (-1, -1), 0.6, LINE),
                           ("TOPPADDING", (0, 0), (-1, -1), 0),
                           ("BOTTOMPADDING", (0, 0), (-1, -1), 0)]))
    return [Spacer(1, space_before), t, Spacer(1, space_after)]


class Doc(BaseDocTemplate):
    def __init__(self, path, **kw):
        super().__init__(path, **kw)
        frame = Frame(MARGIN_X, MARGIN_BOTTOM, PAGE_W - 2 * MARGIN_X,
                      PAGE_H - MARGIN_TOP - MARGIN_BOTTOM, id="body")
        self.addPageTemplates([
            PageTemplate(id="main", frames=[frame], onPage=self._decorate),
        ])

    def _decorate(self, canv, doc):
        canv.saveState()
        canv.setFillColor(ACCENT)
        canv.rect(0, PAGE_H - 6 * mm, PAGE_W, 6 * mm, stroke=0, fill=1)
        canv.setFont("DejaVu", 7.5)
        canv.setFillColor(colors.HexColor("#A08E88"))
        canv.drawString(MARGIN_X, 10 * mm,
                        "Бриф для сайта косметологических услуг · пример заполнения")
        canv.drawRightString(PAGE_W - MARGIN_X, 10 * mm, f"стр. {doc.page}")
        canv.restoreState()


def cover_header():
    inner = [
        Paragraph("БРИФ ДЛЯ САЙТА", st("k2", fontName="DejaVu-Bold", fontSize=7.5,
                                      leading=10, textColor=ACCENT)),
        Spacer(1, 5),
        Paragraph("Косметологические услуги", st("t2", fontName="DejaVu-Bold",
                                                  fontSize=25, leading=30)),
        Spacer(1, 9),
        Paragraph("Пример заполнения и короткая анкета — чтобы сайт получился "
                  "с первого раза", st("sub2", fontSize=10, leading=14,
                                        textColor=colors.HexColor("#6E5C56"))),
    ]
    block = Table([[inner]], colWidths=[PAGE_W - 2 * MARGIN_X])
    block.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#F6EEEC")),
        ("LINEBEFORE", (0, 0), (0, -1), 3, ACCENT),
        ("LEFTPADDING", (0, 0), (-1, -1), 16),
        ("RIGHTPADDING", (0, 0), (-1, -1), 16),
        ("TOPPADDING", (0, 0), (-1, -1), 18),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 18),
    ]))
    return block


def build(path=None):
    if path is None:
        path = os.path.join(os.path.dirname(os.path.abspath(__file__)),
                            "brief-cosmetology.pdf")
    doc = Doc(path, pagesize=A4, title="Бриф для сайта косметологических услуг",
              author="Студия сайтов", subject="Бриф-анкета с примером заполнения")
    F = []

    # ---------- 1 стр. ----------
    F.append(cover_header())
    F.append(Spacer(1, 9))
    F.append(Paragraph(
        "Здравствуйте! Чтобы сайт сразу был про ваш салон и ваших клиентов, "
        "мне нужно понять 8 вещей: что вы делаете, для кого, по какой цене, "
        "как выглядит, куда приходят заявки и в какие сроки. "
        "Обычно это 10 минут переписки или 2–3 голосовых сообщения.", S["lead"]))
    F.append(Spacer(1, 8))
    F.append(Paragraph(
        "Ниже — <b>заполненный пример</b> для вымышленного салона красоты «Сияние» в Самаре. "
        "Вам не нужно писать с нуля: просто поправьте ответы под себя или напишите "
        "«здесь так, а здесь иначе». Любые цифры в примере — демонстрационные.", S["small"]))

    F += rule(10, 6)
    F.append(Paragraph("Как это работает", S["h2"]))
    steps = [
        ("1", "Вы отвечаете на вопросы — текстом, голосом или прямо в этом PDF."),
        ("2", "Я присылаю живой черновик сайта по ссылке в течение 1–2 рабочих дней."),
        ("3", "Вы присылаете правки одним списком — вношу 2 раунда правок бесплатно."),
        ("4", "Оплата: 30% предоплата, остальное после того, как сайт вас устроил."),
    ]
    num_style = st("num", fontName="DejaVu-Bold", fontSize=9.5, leading=13,
                   textColor=ACCENT, alignment=TA_CENTER)
    txt_style = st("step-txt", fontSize=9.2, leading=13.5)
    rows = [[Paragraph(n, num_style), Paragraph(t, txt_style)] for n, t in steps]
    tbl = Table(rows, colWidths=[9 * mm, PAGE_W - 2 * MARGIN_X - 9 * mm])
    tbl.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (-1, -1), 4),
        ("TOPPADDING", (0, 0), (-1, -1), 3),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
    ]))
    F.append(tbl)

    # ---------- Пример ----------
    F += rule(10, 6)
    F.append(Paragraph("Пример заполнения: салон красоты «Сияние», Самара", S["h1"]))
    F.append(Paragraph(
        "Все имена, цены и адреса ниже — вымышленные, приведены только как образец стиля ответов.",
        S["cover_note"]))
    F.append(Spacer(1, 6))

    F.append(Paragraph("1. О бизнесе", S["h2"]))
    F += [
        qa("1.1. Чем занимаетесь?",
           "Салон красоты и косметология для женщин: уход за лицом, чистки, пилинги, "
           "массаж лица, аппаратная косметология, лазерная эпиляция, маникюр и педикюр, "
           "стрижки и окрашивание. Работаем с 2019 года, команда — 6 мастеров."),
        qa("1.2. Город и район?",
           "Самара, Октябрьский район, ул. Ново-Садовая. Приезжают также из соседних районов, "
           "есть парковка у входа."),
        qa("1.3. Название, логотип, фирменный стиль?",
           "«Сияние». Логотип есть — пришлю файлом (PNG и вектор). Фирменные цвета: пудрово-розовый "
           "и тёплый беж, шрифт с засечками как в логотипе."),
        qa("1.4. Сайт, соцсети, Авито?",
           "Сайта нет. Есть группа ВКонтакте и профиль на Авито с отзывами. "
           "Ссылки пришлю отдельным сообщением."),
        qa("1.5. Кто ваши клиенты?",
           "Женщины 25–50 лет, жительницы района, чаще с доходом выше среднего. "
           "Приходят «на себя»: уход перед праздником, борьба с акне, возрастные изменения. "
           "Примерно треть — постоянные клиентки, которые ходят каждый месяц."),
    ]

    F.append(Paragraph("2. Услуги и цены", S["h2"]))
    F += [
        qa("2.1. Услуги списком?",
           "Уход за лицом (комбинированная и проблемная кожа), чистка лица, пилинги, "
           "массаж лица, аппаратная косметология, лазерная эпиляция, маникюр, педикюр, "
           "стрижка и окрашивание волос."),
        qa("2.2. Цены?",
           "Чистка лица — 3 500 ₽. Пилинг — от 2 800 ₽. Массаж лица — 1 900 ₽. "
           "Комплексный уход — 4 500 ₽. Лазерная эпиляция — от 1 200 ₽ за зону. "
           "Маникюр — 1 800 ₽. Полный прайс есть в файле, пришлю."),
        qa("2.3. Акции, пакеты, абонементы?",
           "«Первый визит: чистка + уход — 4 200 ₽ вместо 5 500 ₽». "
           "Абонемент на 5 чисток — 15 000 ₽. Подарочные сертификаты от 3 000 ₽."),
        qa("2.4. Что продвигаем в первую очередь?",
           "Косметологию лица: чистки и комплексный уход. Маникюр и стрижки — "
           "скорее как дополнение, чтобы клиент остался в салоне."),
    ]

    # ---------- 2 стр.: структура ----------
    F.append(Paragraph("3. Дизайн и структура", S["h2"]))
    F += [
        qa("3.1. Какие сайты нравятся? Что именно?",
           "Нравятся спокойные сайты косметологии: много воздуха, крупные фото, "
           "мягкие цвета, без «кричащих» акций и стоковых улыбок. Нравится, когда на первом "
           "экране сразу видно название, услуги и кнопку «Записаться». Ссылки пришлю."),
        qa("3.2. Цвета: что нравится, что нет?",
           "Нравится: пудрово-розовый, беж, тёмно-сливовый для текста и акцентов. "
           "Не нравится: чёрный фон, кислотные оттенки, «золотые» градиенты и обилие блёсток."),
        qa("3.3. Какие страницы нужны?",
           "Главная (лендинг), Услуги и цены, Мастера, Наши работы, Отзывы, Контакты. "
           "Блог не нужен. Хочу блок «Подарочные сертификаты» и карту с парковкой."),
        qa("3.4. Есть фото салона, мастеров, работ?",
           "Есть 30–40 фото интерьера и работ с телефона, качество разное. "
           "Профессиональных фото нет. Для примеров в макете можно использовать "
           "концепции, но подписать, что это образец, а не наша студия. Реальные фото пришлю позже."),
        qa("3.5. Отзывы клиентов?",
           "Есть 20 отзывов с Авито и ВК, имена пришлю. Разрешение на публикацию "
           "есть у 9 клиенток — остальные только без имени или с инициалами."),
    ]

    F.append(Paragraph("4. Заявки и контакты", S["h2"]))
    F += [
        qa("4.1. Куда приходят заявки?",
           "WhatsApp на +7 900 000-00-00 и звонок на этот номер. Telegram — не нужен. "
           "Хочу, чтобы заявки ещё падали на почту, чтобы не потерялись."),
        qa("4.2. Что показать на сайте?",
           "Телефон, WhatsApp, адрес (ул. Ново-Садовая, 00), часы: ежедневно 10:00–21:00, "
           "ВК и Авито, схему проезда и упоминание парковки."),
        qa("4.3. Нужна ли онлайн-запись или калькулятор?",
           "Онлайн-запись к конкретному мастеру — не нужна, боюсь путаницы в расписании. "
           "Хочу простую форму «оставьте номер — перезвоним и подберём время». "
           "Калькулятор не нужен, цены и так понятные. Важно: форма должна спрашивать "
           "согласие на обработку персональных данных."),
    ]

    # ---------- 3 стр.: техника, сроки, анкета ----------
    F.append(Paragraph("5. Технические вопросы", S["h2"]))
    F += [
        qa("5.1. Домен и хостинг?",
           "Домена нет, хочу sianie-samara.ru — проверьте, свободен ли. Хостинг не оплачен, "
           "подскажите недорогой вариант."),
        qa("5.2. Тексты: нужна помощь?",
           "Нужна. Про салон напишу сама, описания услуг и цены — нужна ваша помощь, "
           "чтобы было понятно клиенту без медицинских терминов."),
        qa("5.3. SEO и карты?",
           "Нужна базовая настройка: заголовки, описание, подключение к Яндекс.Картам и Вебмастеру."),
    ]

    F.append(Paragraph("6. Сроки и бюджет", S["h2"]))
    F += [
        qa("6.1. Когда нужен сайт?",
           "Хотелось бы к 20 декабря — перед новогодним сезоном, когда много подарочных сертификатов."),
        qa("6.2. Бюджет?",
           "Лендинг — до 10 000 ₽. Если понравится, позже добавим страницы «Мастера» и «Наши работы»."),
        qa("6.3. Предоплата 30%?",
           "Да, готова. Остальное — после сдачи. Нужен чек самозанятого."),
    ]

    F += rule(10, 6)
    F.append(Paragraph("Что получится на выходе", S["h2"]))
    F.append(Paragraph(
        "Из этих ответов собирается лендинг такой структуры:", S["small"]))
    F.append(Spacer(1, 6))

    structure = [
        "Первый экран: фото салона, название, «Косметология и уход в Самаре», "
        "кнопка «Записаться в WhatsApp».",
        "Услуги и цены — карточками, с ценой «от» и понятным описанием "
        "без медицинских терминов.",
        "Блок «Первый визит» с акцией и абонементом.",
        "Мастера: фото, специализация, стаж.",
        "Отзывы — только те, на которые есть разрешение.",
        "Карта, адрес, парковка, часы работы.",
        "Форма заявки: имя, телефон, согласие на обработку данных, "
        "кнопка в WhatsApp.",
    ]
    panel_items = [Paragraph(t, S["li"], bulletText="•") for t in structure]
    panel = Table([[panel_items]], colWidths=[PAGE_W - 2 * MARGIN_X])
    panel.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#F6EEEC")),
        ("LINEBEFORE", (0, 0), (0, -1), 3, ACCENT),
        ("LEFTPADDING", (0, 0), (-1, -1), 12),
        ("RIGHTPADDING", (0, 0), (-1, -1), 12),
        ("TOPPADDING", (0, 0), (-1, -1), 10),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 10),
    ]))
    F.append(panel)

    F.append(Paragraph("Что важно знать заранее", S["h3"]))
    F += bullets([
        "Если салон оказывает медицинские услуги (инъекции, лазерные процедуры, "
        "аппаратная косметология), на сайте нужны данные лицензии и корректные "
        "формулировки.",
        "Обещания результата вроде «убираем морщины навсегда» использовать нельзя — "
        "такие формулировки я не добавляю без подтверждения.",
        "Фото клиентов публикуются только с их письменного согласия — это касается "
        "и «до/после».",
        "Концепции в макете подписываются как образец, а не выдаются за работы салона.",
    ], style="li")

    F.append(Spacer(1, 6))
    F.append(Paragraph(
        "Пришлите ответы — и я соберу черновик по этой структуре, "
        "а вы посмотрите его на телефоне и скажете, что поправить.", S["small"]))

    # ---------- Анкета ----------
    F.append(PageBreak())
    F.append(Paragraph("Короткая анкета", S["h1"]))
    F.append(Paragraph(
        "Если пример выше подошёл по духу, ответьте на 8 вопросов. Достаточно коротких "
        "ответов, можно голосовыми — я сам всё перенесу в текст. Печатать в PDF не "
        "обязательно: проще написать в ответном сообщении.", S["lead"]))
    F.append(Spacer(1, 8))

    questions = [
        ("1. Как называется салон и чем занимается?", 2),
        ("2. В каком городе и районе работаете?", 2),
        ("3. Какие услуги продаём в первую очередь и по каким ценам?", 2),
        ("4. Есть ли акции, абонементы, сертификаты?", 2),
    ]
    for text, lines in questions:
        F.append(KeepTogether([Paragraph(text, S["q"]), Spacer(1, 3),
                               blank_lines(lines), Spacer(1, 6)]))

    F.append(Spacer(1, 2))
    F.append(Paragraph("Остальные 4 вопроса и список вложений — на следующей странице.",
                       S["cover_note"]))

    F.append(PageBreak())
    questions2 = [
        ("5. Кто ваш клиент — возраст, район, зачем приходит?", 3),
        ("6. Куда присылать заявки: номер WhatsApp, телефон, почта?", 3),
        ("7. Какие цвета и стиль нравятся, а какие нет?", 3),
        ("8. Когда нужен сайт и какой бюджет?", 2),
    ]
    for text, lines in questions2:
        F.append(KeepTogether([Paragraph(text, S["q"]), Spacer(1, 3),
                               blank_lines(lines), Spacer(1, 6)]))

    F.append(Spacer(1, 4))
    F.append(Paragraph("Приложите, если есть", S["h3"]))
    F += checkbox_list([
        "Логотип (файл PNG или вектор)",
        "Прайс-лист (файл или фото)",
        "Фото салона, мастеров, работ",
        "Отзывы с именами и разрешением на публикацию",
        "Ссылки на ВК / Авито / другие площадки",
    ])

    F.append(Spacer(1, 10))
    F.append(Paragraph(
        "Отправьте ответы в ответ на это сообщение — и я пришлю черновик сайта "
        "по ссылке в течение 1–2 рабочих дней.", S["small"]))
    F.append(Spacer(1, 4))
    F.append(Paragraph(
        "Связь: " + CONTACT_LINE
        + "<br/>Данные в примере вымышленные и приведены только как образец оформления брифа.",
        S["cover_note"]))

    doc.build(F)
    print("OK ->", path)


if __name__ == "__main__":
    build()
