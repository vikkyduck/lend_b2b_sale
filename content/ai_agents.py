"""Страница агентов. Черновик открывается и без сервера, в том числе из загрузок."""
from base64 import b64encode
from html import escape as esc
import json
import mimetypes
from pathlib import Path
import re
from string import Template
from urllib.parse import quote

ROOT = Path(__file__).resolve().parents[1]
PARTS = ROOT / "content/products/ai-agenty"


def read(name):
    return (PARTS / name).read_text(encoding="utf-8")


def data(name):
    return json.loads(read(name + ".json"))


def icon(kind):
    return (f'<svg class="vui" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" '
            f'stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><use href="#i-{kind}"/></svg>')


def contact(spot, label, style="vbtn primary", topic="", code=""):
    subject = f'задачу "{topic}"' if topic else "разработку ИИ-агента"
    if spot == "price":
        subject = "стоимость разработки ИИ-агента"
    text = f"Виктория, добрый день! Хочу обсудить {subject}. "
    url = "https://t.me/Vikky_Duck?text=" + quote(text, safe="")
    return (f'<a class="{style}" href="{url}" data-place="{spot}" data-topic="{code}" '
            f'data-channel="telegram" target="_blank" rel="noopener noreferrer">{label}{icon("arrow")}</a>')


def render(d, url, site, email, counter, analytics):
    draft = d.get("draft")
    def asset(path):
        file = ROOT / "assets" / path
        if not file.is_file():
            raise FileNotFoundError(file)
        if not draft:
            return "/assets/" + path
        mime = "font/woff2" if path.endswith(".woff2") else mimetypes.guess_type(str(file))[0]
        return "data:" + mime + ";base64," + b64encode(file.read_bytes()).decode()

    groups = data("tasks")
    examples = data("examples")
    faq = data("faq")
    options, tasks, tabs, panels, cases, questions = [], [], [], [], [], []
    total = sum(len(items) for _, items in groups)
    for n, (group, entries) in enumerate(groups, 1):
        options.append(f'<option value="{n}">{esc(group)} ({len(entries)})</option>')
        rows = []
        for j, (name, body) in enumerate(entries, 1):
            link = contact("task", "Обсудить", "quick", name, f"t{n}-{j}").replace(
                'class="quick"', f'class="quick" aria-label="Обсудить в Telegram. {esc(name)}"')
            rows.append(f'<li><div><h4>{esc(name)}</h4><p>{esc(body)}</p></div>{link}</li>')
        tasks.append(f'<section class="task-group" data-group="{n}"><h3>{esc(group)}</h3><ul>{"".join(rows)}</ul></section>')

    for i, item in enumerate(examples):
        key = item["id"]
        e = {k:esc(v) for k,v in item.items()}
        src = asset("img/" + item["image"])
        path = f"{site}/cases/{key}.html"
        tabs.append(f'<button type="button" id="tab-{key}" aria-controls="panel-{key}">{e["short"]}</button>')
        description = "".join(f'<div><dt>{label}</dt><dd>{e[k]}</dd></div>'
                              for k,label in (("input","На входе"),("action","Работа агента"),("output","Результат и решение человека")))
        panels.append(f"""
        <article class="scene" id="panel-{key}" data-case="{key}">
          <div class="explain"><h3>{e['name']}</h3><dl>{description}</dl>
          {contact("demo","Обсудить похожую задачу","under",item["short"],key)}</div>
          <figure><button class="zoom" type="button" aria-label="Увеличить. {e['caption']}" aria-haspopup="dialog">
            <img src="{src}" loading="lazy" decoding="async" alt="{e['alt']}">
            <span>{icon("plus")} Увеличить</span>
          </button><figcaption>{e['caption']}</figcaption></figure>
        </article>""")
        cases.append(f"""
        <a class="case" data-read="{key}" href="{path}">
          <span class="stat">{e['stat']}</span>
          <div><small>{e['label']}</small><h3>{e['title']}</h3><p>{e['result']}</p></div>
          <span class="round">{icon("arrow")}</span>
        </a>""")

    for q,a in faq:
        questions.append(f'<details><summary><h3>{esc(q)}{icon("plus")}</h3></summary><div><p>{esc(a)}</p></div></details>')
    person = {"@type":"Person", "@id":site+"/#person", "name":"Виктория Уткина", "url":site+"/#about",
              "image":site+"/assets/img/vika-photo.jpg"}
    schema = {"@context":"https://schema.org", "@graph":[
        person,
        {"@type":"Service", "@id":url+"#service", "url":url, "name":d["h1"],
         "provider":{"@id":person["@id"]}, "description":d["desc"], "serviceType":d["h1"]},
        {"@type":"BreadcrumbList", "itemListElement":[
            {"@type":"ListItem","position":1,"name":"Главная","item":site+"/"},
            {"@type":"ListItem","position":2,"name":d["h1"],"item":url}]},
        {"@type":"FAQPage","mainEntity":[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}} for q,a in faq]}
    ]}
    style = read("brand.css") + "\n" + read("page.css")
    if draft:
        style = re.sub(r'url\("/assets/(fonts/[^"]+)"\)',lambda m:'url("'+asset(m[1])+'")',style)
    values = dict(title=esc(d["title"]), description=esc(d["desc"]), url=url, site=site, email=email,
        headline=esc(d["h1"]).replace("ИИ-агентов","<span>ИИ-агентов</span>"), lead=esc(d["lead"]),
        robots='<meta name="robots" content="noindex,nofollow">' if draft else "",
        schema=json.dumps(schema, ensure_ascii=False).replace("</","<\\/"), styles=style, art=read("art.svg"), wave=read("light.svg"),
        count=total, categories=len(groups), options="".join(options), tasks="".join(tasks), tabs="".join(tabs),
        panels="".join(panels), cases="".join(cases), questions="".join(questions),
        portrait=asset("img/vika-photo.jpg"), mail="mailto:"+email+"?subject="+quote(d["subject"]),
        nav_tg=contact("header","Написать","quick"), tg=contact("hero","Написать в Telegram"),
        tg_price=contact("price","Обсудить стоимость",code="cost"),
        tg_end=contact("footer","Написать Виктории"),
        scripts=read("page.js").replace("__METRIKA__",str(counter)), analytics="" if draft else analytics)
    for name in ("arrow","menu","x","moon","sun","down","plus","email"):
        values["i_"+name] = icon(name)
    return Template(read("page.html")).substitute(values)

