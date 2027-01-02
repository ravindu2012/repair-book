"""The accident repair book, the part that needs no ERP: what a job holds, which Items a part of the bike can be, what
goes on the final bill, and what the reader of the handwriting is told. The words of the parts and that text come from
the page's own file (public/js/repair_book/words.js) through words.json, so both sides speak of the same part."""
from __future__ import annotations

import json
import re
from functools import cache
from pathlib import Path

from repair_book.core.textsearch import has_word, like_patterns, search_words

UID = re.compile(r"[a-z0-9]{6,24}")
_NAME = re.compile(r"[\w.-]{1,80}")
_CODE = re.compile(r"[A-Za-z0-9 /&+-]{1,12}")
MOST_BYTES = 600_000        # one job with its handwriting; photos are kept apart
MOST_LINES = 200
STATUS = {"draft": "Quotation", "sent": "Waiting for the answer", "repair": "In repair", "ready": "Ready",
          "done": "Handed over"}
WORK = {"new": "New part", "fix": "Repair", "paint": "Paint", "labour": "Labour"}
SIDE = {"L": "LH", "R": "RH"}


@cache
def words() -> dict:
    """{"parts": {name: {find, side, c, work, was}}, "prompt": {"scooter": text, "bike": text}, "brands": {make: [model]}}"""
    return json.loads(Path(__file__).with_name("words.json").read_text(encoding="utf-8"))


def part(name) -> dict:
    """What the page knows about this part; nothing for a name that staff typed themselves."""
    return words()["parts"].get(str(name or "").strip().lower()) or {}


# ---------------------------------------------------------------- the job

def clean(data) -> dict:
    """The job as the page sent it, refused when it is not one."""
    if isinstance(data, str):
        data = json.loads(data)
    if not isinstance(data, dict) or not isinstance(data.get("lines"), list):
        raise ValueError("This is not a repair job.")
    if len(json.dumps(data)) > MOST_BYTES or len(data["lines"]) > MOST_LINES:
        raise ValueError("This job is too large to save.")
    if any(not isinstance(line, dict) or not line.get("id") for line in data["lines"]):
        raise ValueError("A line of this job is not whole.")
    data = {k: v for k, v in data.items() if k not in ("id", "bill", "rev")}
    if data.get("status") not in STATUS:
        data["status"] = "draft"
    data["type"] = "bike" if data.get("type") == "bike" else "scooter"
    data["photos"] = [p for p in data["photos"] if isinstance(p, dict) and _NAME.fullmatch(str(p.get("id")))] if isinstance(
        data.get("photos"), list) else []
    for line in data["lines"]:   # what the page and the desk take as given
        line["work"] = line["work"] if line.get("work") in WORK else "new"
        line["side"] = line["side"] if line.get("side") in SIDE else ""
        if line.get("code") and not _CODE.fullmatch(str(line["code"])):
            line["code"] = ""
    for part_of in ("customer", "ins", "dates", "paid"):
        if not isinstance(data.get(part_of), dict):
            data[part_of] = {}
    return data


def number(value) -> float:
    try:
        return float(str(value).replace(",", "").strip() or 0)
    except ValueError:
        return 0.0


def amount(line: dict) -> float:
    return number(line.get("price")) * number(line.get("qty"))


def approved(line: dict) -> float:
    """What the assessor passed for a line: the quoted amount unless another one was written."""
    if line.get("ok") is not True:
        return 0.0
    return amount(line) if line.get("okAmt") in (None, "") else number(line["okAmt"])


def is_work(line: dict) -> bool:
    return line.get("work", "new") != "new"


def line_name(line: dict, colour: str = "") -> str:
    """The name on the paper: the part, its side, its colour when it comes painted, and what is done to it."""
    known = part(line.get("name"))
    name = str(line.get("name") or line.get("said") or "Item").strip()
    if line.get("side") in SIDE:
        name += f" - {SIDE[line['side']]}"
    if colour and known.get("c") and not is_work(line):
        name += f" - {colour}"
    if line.get("work") == "fix":
        name += ", repair"
    elif line.get("work") == "paint" and not known.get("work"):
        name += ", paint"
    return name


def billed(data: dict) -> list[dict]:
    """The lines of the final bill, as the page counts them: what is finished."""
    return [line for line in data["lines"] if line.get("done")]


def bill_total(data: dict) -> float:
    total = sum(map(amount, billed(data)))   # at the shop's price, also when the assessor passed less
    return round(max(0.0, total - min(number(data.get("discount")), total)), 2)


def fields(data: dict) -> dict:
    """What the desk shows of a job, without opening its data."""
    first = [line for line in data["lines"] if not line.get("extra")]
    quoted = sum(map(amount, first))
    dates, ins, customer = data["dates"], data["ins"], data["customer"]
    shown = "\n".join(f"{line_name(line, data.get('color') or '')} x {number(line.get('qty')):g}  {amount(line):,.2f}"
                      + (f"  {line['code']}" if line.get("code") else "") for line in data["lines"])
    day = lambda key: str(dates.get(key) or "")[:10] or None   # noqa: E731
    return {
        "status": STATUS[data["status"]], "insured": 1 if data.get("insured") else 0,
        "plate": text(data.get("plate")), "chassis": text(data.get("chassis")),
        "bike": text(" ".join(str(data.get(k) or "") for k in ("brand", "model", "color")).strip()),
        "customer_name": text(customer.get("name")), "phone": text(customer.get("phone")),
        "insurer": text(ins.get("company")) if data.get("insured") else None,
        "claim_no": text(ins.get("claim")) if data.get("insured") else None,
        "assessor": text(ins.get("assessor")) if data.get("insured") else None,
        "quoted": round(max(0.0, quoted - min(number(data.get("discount")), quoted)), 2),
        "approved": round(sum(map(approved, first)), 2), "billed": bill_total(data),
        "quoted_on": day("quote"), "checked_on": day("checked"), "ready_on": day("ready"), "done_on": day("done"),
        "items": shown[:8000],
    }


def text(value, most: int = 140) -> str | None:
    return " ".join(str(value or "").split())[:most] or None


# ---------------------------------------------------------------- which Items a part can be

MODELS = ("DIO", "ACTIVA", "GRAZIA", "SCOOPY", "HORNET", "SHINE", "UNICORN", "TWISTER", "CD110", "CB", "PCX", "NAVI",
          "PLEASURE", "MAESTRO", "DREAM", "SPLENDOR", "GLAMOUR", "PASSION", "PULSAR", "DISCOVER", "PLATINA", "CT100",
          "NTORQ", "JUPITER", "WEGO", "SCOOTY", "PEP", "APACHE", "FZ", "FASCINO", "RAY", "GIXXER", "ACCESS", "BURGMAN",
          "AVENIS", "GN", "VESPA", "APRILIA")
_MAKES = ("YADEA", "TVS", "BAJAJ", "YAMAHA", "SUZUKI", "APRILIA", "VESPA", "KTM", "HERO", "HONDA")
_VERSION = {"3": r"BS[\s-]*(?:3|III)\b", "4": r"BS[\s-]*(?:4|IV)\b", "6": r"BS[\s-]*(?:6|VI)\b"}
_LEFT = re.compile(r"(?<![A-Z0-9.])(?:L|LH|L/H|LEFT)(?![A-Z0-9./])")
_RIGHT = re.compile(r"(?<![A-Z0-9.])(?:R|RH|R/H|RIGHT)(?![A-Z0-9./])")
_COLOURS = {"red": r"RED|MAROON", "black": r"BLACK", "blue": r"BLUE", "grey": r"GR[AE]Y|SILVER", "yellow": r"YELL?OW|YELOOW|GOLD",
            "green": r"GRE+N|GRREN", "orange": r"ORANGE", "white": r"WHITE", "brown": r"BROWN"}
_ANY_COLOUR = re.compile("|".join(_COLOURS.values()))
_MATT = re.compile(r"\bMATT?E?\b")


def ways(find: str) -> list[tuple[list[str], list[str]]]:
    """'head light cowling -nut, cover set fr' -> [(words that must be in the Item's name, words that must not)]"""
    out = []
    for way in str(find or "").split(","):
        said = way.split()
        must = search_words(" ".join(w for w in said if not w.startswith("-")))
        if must:
            out.append((must, [w[1:].upper() for w in said if w.startswith("-")]))
    return out


def ways_for(name, typed: str = "") -> list[tuple[list[str], list[str]]]:
    """How the ERP's Items call this part; what the staff typed goes before what the page knows."""
    return ways(typed.replace(",", " ")) if typed.strip() else ways(part(name).get("find") or str(name or "").replace(",", " "))


def fits(item_name: str, wanted: list) -> int:
    """Which way of calling the part this Item name follows: 1 for the first; 0 when none."""
    for n, (must, not_these) in enumerate(wanted, 1):
        if all(has_word(item_name, w) for w in must) and not any(has_word(item_name, w) for w in not_these):
            return n
    return 0


def patterns(must: list[str]) -> list[list[str]]:
    """For the database: every word in any of its spellings."""
    return [like_patterns(w) for w in must]


def model_word(model) -> str:
    """'Dio BS-4' -> 'DIO': the word the Item names have for the model."""
    said = str(model or "").upper()
    known = [m for m in MODELS if re.search(rf"\b{re.escape(m)}", said)]
    return known[0] if known else (search_words(said) or [""])[0]


def bs_version(bike: dict) -> str:
    """The '4' of 'Dio BS-4', the word the Item names have for a Dio's shape. Bike lists call the same bike
    'Dio 110 On Light', and a chassis number says it too."""
    model, chassis = str(bike.get("model") or "").upper(), chassis_key(bike.get("chassis"))
    said = re.search(r"BS[\s-]*(\d)", model)
    if said or "DIO" not in model:
        return said[1] if said else ""
    year = int(re.sub(r"\D", "", str(bike.get("year") or ""))[:4] or 0)
    if chassis.startswith(("ME4JF98", "ME4JF99")) or re.search(r"\b(?:125|STD|DLX|SMART)\b", model) or year > 2020:
        return "6"
    if re.search(r"ON LIGHT|\bDX\b", model) or 2017 <= year <= 2019:
        return "4"
    return "3" if re.search(r"(?:TWO|SINGLE) TONE", model) or 2012 <= year <= 2016 else ""


def is_genuine(group, word) -> bool:
    """'Honda Genuine' has the word for the maker's own parts. 'Non Genuine' has it too and says the opposite."""
    said = re.escape(str(word or "").strip())
    return bool(said) and bool(re.search(said, str(group), re.I)) and not re.search(rf"\b(?:non|not|un)[\s_.-]*{said}", str(group), re.I)


def side_of(name: str) -> str:
    left, right = bool(_LEFT.search(name)), bool(_RIGHT.search(name))
    return "" if left == right else "L" if left else "R"


def score(item: dict, wanted: list, job: dict, side: str = "") -> float | None:
    """How well an Item fits this part of this bike. None = another part, or the other side."""
    name = str(item.get("item_name") or "").upper()
    way = fits(name, wanted)
    if not way:
        return None
    points = 60.0 - 4 * min(way, 6)
    mine = model_word(job.get("model"))
    if mine and has_word(name, mine):
        points += 40
    elif any(re.search(rf"\b{re.escape(m)}", name) for m in MODELS):
        points -= 45
    group = str(item.get("item_group") or "").upper().replace("HERO HONDA", "HONDA")
    if is_genuine(group, "genuine"):
        points += 3   # of two that fit the same, the maker's own part first
    makes = [m for m in _MAKES if m in group]
    if makes and str(job.get("brand") or "").upper() not in ("", *makes):
        points -= 35   # another maker's own part
    version = bs_version(job)
    if version:
        its = [n for n, is_it in _VERSION.items() if re.search(is_it, name)]
        points += 15 if version in its else -15 if its else 0
    its_side = side_of(name)
    if side and its_side:
        if its_side != side:
            return None
        points += 12
    colour = str(job.get("color") or "").lower()
    named = _ANY_COLOUR.search(name)
    if colour and named:
        same = any((key in colour or re.search(form, colour.upper())) and re.search(form, name) for key, form in _COLOURS.items())
        points += 14 if same and bool(_MATT.search(name)) == ("mat" in colour) else 6 if same else -12
    if number(item.get("stock")) > 0:
        points += 20
    if number(item.get("price")) > 0:
        points += 4
    return points


def best(items: list[dict], wanted: list, job: dict, side: str = "", most: int = 8) -> list[dict]:
    found = [(score(item, wanted, job, side), item) for item in items]
    ranked = sorted((pair for pair in found if pair[0] is not None),
                    key=lambda pair: (-pair[0], str(pair[1].get("item_name"))))
    # with a part of this very model on the list, the ones of other bikes only confuse
    good = [pair for pair in ranked if pair[0] >= (72 if ranked[0][0] >= 90 else 30)] or ranked[:3]
    return [item for _points, item in good[:most]]


# ---------------------------------------------------------------- the final bill

def remarks(data: dict, title: str, walk_in: bool = False) -> str:
    """What the bill says about the job. On a walk-in bill also whose it is: nothing else there tells."""
    customer = data["customer"] if walk_in else {}
    ins = data["ins"] if data.get("insured") else {}
    said = [("Repair book", title), ("Vehicle", data.get("plate")),
            ("Bike", " ".join(str(data.get(k) or "") for k in ("brand", "model")).strip()), ("Chassis", data.get("chassis")),
            ("Insurance", ins.get("company")), ("Claim", ins.get("claim")), ("Approval", ins.get("ref"))]
    said += [("Customer", customer.get("name")), ("Phone", customer.get("phone")), ("Address", customer.get("address"))]
    return "\n".join(f"{label}: {text(value)}" for label, value in said if text(value))


def without_item(data: dict) -> list[str]:
    """New parts on the bill for which nobody said yet which Item of the stock it is, or that it is none."""
    return [line["id"] for line in billed(data) if not is_work(line) and not (line.get("item") or {}).get("code")
            and not line.get("outside")]


def bill_rows(data: dict, labour: str, outside: str) -> list[dict]:
    """The rows of the Sales Invoice: a new part is the Item that was picked, work is the Labour Item, a part that is
    not from the stock is the Item kept for that. The paper's own words go in as name and description."""
    colour, rows = data.get("color") or "", []
    for line in billed(data):
        name, picked = line_name(line, colour), (line.get("item") or {}).get("code")
        note = text(line.get("note"), 300)
        row = {"qty": number(line.get("qty")) or 1, "rate": round(number(line.get("price")), 2),
               "description": name + (f"\n{note}" if note else "")}
        if is_work(line):
            row.update(item_code=labour, item_name=name[:140])
        elif picked and not line.get("outside"):
            row.update(item_code=str(picked), stock=True)
        else:
            row.update(item_code=outside, item_name=name[:140])
        rows.append(row)
    return rows


def mobile(value) -> str:
    """A Sri Lanka mobile number as the ERP keeps it: 077 123 4567 -> +94771234567. Nothing for any other number."""
    digits = re.sub(r"\D", "", str(value or ""))
    digits = re.sub(r"^(?:0094|94|0)", "", digits)
    return f"+94{digits}" if re.fullmatch(r"7\d{8}", digits) else ""


# a mobile number among other words: "Nimal 071 555 0101 (wife 072 555 0101)"
MOBILE = re.compile(r"(?<!\d)(?:\+?94|0094|0)?[ .()-]{0,2}7\d(?:[ .()-]{0,2}\d){7}(?!\d)")


def first_mobile(*said) -> str:
    """The first Sri Lanka mobile number of these fields, one of which may hold two; else what stands in the first."""
    said = [text(value) for value in said if text(value)]
    every = [part.strip() for value in said for part in re.split(r"[/,;|]|\s{2,}", value)]
    inside = (found.group() for value in said if (found := MOBILE.search(value)))
    return next((part for part in every if mobile(part)), None) or next(inside, said[0] if said else "")


# ---------------------------------------------------------------- a bike we know

PROVINCES = ("WP", "SP", "CP", "NP", "EP", "NW", "NC", "UP", "SG")
BIKE = ("plate", "brand", "model", "year", "color", "chassis", "engine")
LEAST_PLATE, LEAST_CHASSIS = 5, 6


def plate_key(value) -> str:
    """'SP BHZ-4410' -> 'BHZ4410': a bike's number without its province, dash and spaces."""
    return re.sub(rf"^(?:{'|'.join(PROVINCES)})(?=[A-Z]{{2,3}}\d{{4}}$)", "", re.sub(r"[^A-Z0-9]", "", str(value or "").upper()))


def plate_said(value) -> str:
    return re.sub(r"^([A-Z]{2,3}|\d{2,3})(\d{4})$", r"\1-\2", plate_key(value))


def chassis_key(value) -> str:
    """A chassis number has no letters O, I and Q, so one that was typed is the digit."""
    return re.sub(r"[^A-Z0-9]", "", str(value or "").upper()).translate(str.maketrans("OIQ", "010"))


def chassis_year(value) -> str:
    """The year in the chassis number of a Honda made in India: ME4JF39CDKT123456 -> 2019."""
    key = chassis_key(value)
    at = "ABCDEFGHJKLMNPRSTVWXY".find(key[9]) if len(key) == 17 and key.startswith("ME4") else -1
    return str(2010 + at) if at >= 0 else ""


def make_and_model(value) -> tuple[str, str]:
    """'HONDA DIO BS6' -> ('Honda', 'DIO BS6'): a list of bikes often has both in one field. A model alone tells the
    make when only one make has such a model."""
    said = text(value, 60) or ""
    brands = {brand: models for brand, models in words()["brands"].items() if models}
    for brand in brands:
        if rest := re.fullmatch(rf"{brand}\b[\s:/,-]*(.*)", said, re.I):
            return brand, rest[1]
    makes = {brand for brand, models in brands.items() for m in models if re.search(rf"\b{re.escape(m.split()[0])}\b", said, re.I)}
    return (makes.pop() if len(makes) == 1 else ""), said


def same_name(one, other) -> bool:
    """'Mr. K. Perera' and 'MR K PERERA' are one name: only the letters count, Sinhala ones too."""
    one, other = (re.sub(r"[^A-Z\u0D80-\u0DFF]", "", str(v or "").upper()) for v in (one, other))
    return bool(one) and one == other


def told(value) -> str:
    """Lists have a 0 or a dash where nobody knew the answer. On a paper that is no chassis number and no phone."""
    said = str(value or "").strip()
    return "" if re.fullmatch(r"[\W_0]*|n[./]?a\.?|nil|none|null|unknown|not known", said, re.I) else said


def known_bike(seen: list[dict], plate: str = "", chassis: str = "", sure: bool = True) -> dict:
    """One answer from what each place knows of a bike, the place trusted most first. Each has the bike's details, where
    it is `from`, the day it was sold or here (`when`) with the customer of that day, and the day we `bought` it. Its
    owner is the customer of the last such day: nobody, when we bought the bike after it. Without such a day it is the
    customer that a list of bikes names."""
    if not seen:
        return {}
    out = {k: next((said for place in seen if (said := told(place.get(k)))), "") for k in BIKE}
    owner_of = lambda place: {k: told((place.get("customer") or {}).get(k)) for k in ("name", "phone", "address")}   # noqa: E731
    days = [place for place in seen if place.get("when")]
    last = max(days, key=lambda place: place["when"], default=None)
    if last and max((place.get("bought") or "" for place in seen)) > last["when"]:
        last, owner = None, owner_of({})
    else:
        owner = owner_of(last or next((place for place in seen if any(owner_of(place).values())), {}))
    said = last or next((place for place in seen if not place.get("when")), {**seen[0], "from": "list"})
    other = (plate and out["plate"] and plate_key(out["plate"]) != plate_key(plate)) or (
        chassis and out["chassis"] and not chassis_key(out["chassis"]).endswith(chassis_key(chassis)))
    return {**out, "plate": plate_said(out["plate"]), "customer": owner,
            "from": said["from"], "when": last["when"] if last else "", "sure": bool(sure and not other)}


# ---------------------------------------------------------------- the handwriting

def prompt(job: dict) -> str:
    kind = "bike" if job.get("type") == "bike" else "scooter"
    bike = text(f"{job.get('brand') or ''} {job.get('model') or ''}", 60)
    return words()["prompt"][kind].replace("{{BIKE}}", f" ({bike})" if bike else "")


def read_lines(answer: dict | None) -> list[dict] | None:
    """The lines of the reader's answer, only the keys the page knows."""
    lines = (answer or {}).get("lines")
    if not isinstance(lines, list):
        return None
    out = []
    for line in lines[:60]:
        if isinstance(line, dict) and str(line.get("row") or "").strip().isdigit():
            out.append({"row": int(line["row"]), "said": text(line.get("said"), 120) or "", "name": text(line.get("name"), 80) or "",
                        "side": line.get("side") if line.get("side") in SIDE else "",
                        "work": line.get("work") if line.get("work") in WORK else "new",
                        "qty": min(99, max(1, round(number(line.get("qty")) or 1))),
                        "price": number(line.get("price")) or None, "sure": line.get("sure") is not False})
    return out
