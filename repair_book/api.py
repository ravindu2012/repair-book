"""The accident repair book: the page /repair-book keeps its jobs, photos and bills here. What belongs to one shop (its
company, Items, paper head) stands in Repair Book Settings, never in the code.

The page is for tablets in the workshop, so it has its own role (Repair Book User) that opens nothing else of the ERP.
Everything below therefore checks that role first and then works with the rights of the app, inside narrow limits: it
reads the name, price and stock of parts, it finds a customer only by the whole mobile number, and the only document of
the accounts it writes is a DRAFT Sales Invoice, which staff check and submit in the ERP."""
from __future__ import annotations

import hashlib
import io
import json
import re
from contextlib import contextmanager

import frappe
from frappe.utils import cint, flt, nowdate

from repair_book import reader
from repair_book.core import job as book

ROLE = "Repair Book User"
JOB = "Repair Book Job"
SETTINGS = "Repair Book Settings"
DONE_KEPT = 300                   # finished jobs the page holds; the older ones are found on the desk
ROWS_READ = 400                   # Items read for one part before they are ranked
PHOTO_BYTES, PHOTO_SIDE = 15_000_000, 1600
SALES_DAYS = 730                  # how far back the bills are read for "sells often"
LIST_SAYS = ("plate", "customer", "model", "chassis", "engine")   # what a list of bikes can tell: list_plate, ... in the settings
SAYS = {"Bike number": ("plate",), "Make and model": ("brand", "model"), "Chassis number": ("chassis",), "Engine number": ("engine",)}


def settings():
    return frappe.get_cached_doc(SETTINGS)


# ---------------------------------------------------------------- who may

def allowed(user: str | None = None) -> bool:
    roles = frappe.get_roles(user or frappe.session.user)
    return ROLE in roles or "System Manager" in roles


def _check() -> None:
    if frappe.session.user == "Guest" or not allowed():
        frappe.throw("The repair book is not on for your user.", title="Repair book", exc=frappe.PermissionError)


def filled_in() -> bool:
    s = settings()
    return bool(s.company and s.shop_name and s.labour_item)


def start() -> dict:
    """What the page needs before its first call: who it is, and the head of this shop's papers."""
    s = settings()
    said = {key: book.text(s.get(field), 200) or "" for key, field in (
        ("name", "shop_name"), ("line", "shop_line"), ("dealer", "dealer_line"), ("address", "address"), ("phones", "phones"),
        ("mail", "email"), ("tin", "tin"))}
    return {"user": frappe.session.user, "csrf": frappe.sessions.get_csrf_token(), "pen": cint(s.read_handwriting), "canRead": reader.ready(),
            "shop": said, "logo": s.logo or "", "brand": s.usual_brand or "Honda"}


# ---------------------------------------------------------------- jobs

def _numbers() -> list[dict]:
    fields = ["name", "rev", "modified", "sales_invoice"]
    live = frappe.get_all(JOB, filters={"status": ["!=", book.STATUS["done"]]}, fields=fields, limit_page_length=0)
    return live + frappe.get_all(JOB, filters={"status": book.STATUS["done"]}, fields=fields, order_by="modified desc",
                                 limit_page_length=DONE_KEPT)


@frappe.whitelist(methods=["POST"])
def jobs(mark: str | None = None) -> dict:
    """Which jobs there are and how new each is. The same mark back = nothing changed since."""
    _check()
    rows = _numbers()
    bills = _bills(rows)
    now = f"{len(rows)}:{sum(cint(r.rev) for r in rows)}:{max((str(r.modified) for r in rows), default='')}:" + hashlib.sha256(
        json.dumps(bills, sort_keys=True, default=str).encode()).hexdigest()[:16]    # the name too: an amended bill has a new one
    if mark == now:
        return {"mark": now, "same": 1}
    return {"mark": now, "revs": {r.name: cint(r.rev) for r in rows}, "bills": bills}


@frappe.whitelist(methods=["POST"])
def read(uids: list | str) -> dict:
    _check()
    uids = [str(u) for u in (json.loads(uids) if isinstance(uids, str) else uids)][:1000]
    rows = frappe.get_all(JOB, filters={"name": ["in", uids or [""]]}, fields=["name", "rev", "data"], limit_page_length=0)
    return {r.name: {"rev": cint(r.rev), "data": json.loads(r.data)} for r in rows}


@frappe.whitelist(methods=["POST"])
def save(uid: str, data: dict | str, rev: int = 0) -> dict:
    """Keeps a job. When another tablet was quicker, nothing is written: its job comes back, and the page puts both
    together and saves again."""
    _check()
    uid = _uid(uid)
    try:
        data = book.clean(data)
    except ValueError as exc:
        frappe.throw(str(exc), title="Repair book")
    held = frappe.db.get_value(JOB, uid, ["rev", "data"], as_dict=True, for_update=True)
    if held and cint(held.rev) != cint(rev):
        return {"conflict": 1, "rev": cint(held.rev), "data": json.loads(held.data)}
    if not held and cint(rev):
        return {"gone": 1}
    doc = frappe.get_doc(JOB, uid) if held else frappe.new_doc(JOB, uid=uid)
    if held:
        data["no"] = doc.no
    else:
        data["no"] = cint(frappe.model.naming.getseries("REPAIR-BOOK-", 6))
    doc.update({**book.fields(data), "no": data["no"], "rev": cint(rev) + 1, "title": _title(data),
                "data": json.dumps(data, ensure_ascii=False, separators=(",", ":"))})
    doc.flags.ignore_permissions = True
    doc.save()
    return {"rev": doc.rev, "data": data}


@frappe.whitelist(methods=["POST"])
def remove(uid: str) -> dict:
    _check()
    uid = _uid(uid)
    row = _locked(uid, ["name", "sales_invoice"])   # its bill may be made just now
    if row and _bill(row.sales_invoice):
        frappe.throw(f"This job has the bill {row.sales_invoice} in the ERP, so it stays.", title="Repair book")
    if row:
        frappe.delete_doc(JOB, uid, ignore_permissions=True)   # its photos go with it
    return {"gone": 1}


def _uid(uid) -> str:
    if not book.UID.fullmatch(str(uid or "")):
        frappe.throw("This is not a repair job.", title="Repair book")
    return str(uid)


def _title(data: dict) -> str:
    return f"{'QT' if data.get('insured') else 'ES'}-{cint(data.get('no')):04d} {book.text(data.get('plate')) or ''}".strip()


# ---------------------------------------------------------------- photos and handwriting

def _sent_picture() -> bytes:
    sent = (frappe.request.files if frappe.request else {}).get("photo")
    content = sent.stream.read(PHOTO_BYTES + 1) if sent else b""
    if not content or len(content) > PHOTO_BYTES:
        frappe.throw("The photo did not arrive.", title="Repair book")
    return content


def small_jpeg(content: bytes) -> bytes:
    """The picture made new, upright and not larger than a page needs: whatever else the file carried (the place where
    it was taken) is gone."""
    from PIL import Image, ImageOps
    try:
        with Image.open(io.BytesIO(content), formats=("JPEG", "PNG", "WEBP", "MPO")) as image:
            image = ImageOps.exif_transpose(image).convert("RGB")
            image.thumbnail((PHOTO_SIDE, PHOTO_SIDE))
            out = io.BytesIO()
            image.save(out, "JPEG", quality=82, optimize=True)
            return out.getvalue()
    except Exception:
        frappe.throw("This file is not a photo.", title="Repair book")


@frappe.whitelist(methods=["POST"])
def add_photo(uid: str) -> dict:
    _check()
    uid = _uid(uid)
    if not frappe.db.exists(JOB, uid):
        frappe.throw("Save the job first.", title="Repair book")
    photo = frappe.get_doc({"doctype": "File", "file_name": f"repair-{frappe.generate_hash(length=20)}.jpg",
                            "is_private": 1, "content": small_jpeg(_sent_picture()), "attached_to_doctype": JOB,
                            "attached_to_name": uid})
    photo.flags.ignore_permissions = True
    photo.insert()
    return {"id": photo.file_url.rsplit("/", 1)[-1]}


@frappe.whitelist(methods=["POST"])
def read_ink(uid: str) -> dict:
    """The written lines as parts. Only the picture of the writing and the model of the bike go to Claude: no name, no
    phone number, no bike number."""
    _check()
    held = frappe.db.get_value(JOB, _uid(uid), "data")
    job = json.loads(held) if held else {}
    if not reader.ready():
        return {"lines": None}
    return {"lines": book.read_lines(reader.read(small_jpeg(_sent_picture()), book.prompt(job)))}


# ---------------------------------------------------------------- parts: which Item, what price, how many

@frappe.whitelist(methods=["POST"])
def items(name: str = "", side: str = "", bike: dict | str | None = None, typed: str = "") -> list[dict]:
    """The Items this part can be on this bike, the likeliest first, with the shop's price and what is in stock."""
    _check()
    bike = json.loads(bike) if isinstance(bike, str) else bike or {}
    code = str(typed or "").strip()
    wanted = book.ways_for(name, code)
    found = _items_called(wanted, book.model_word(bike.get("model")))
    exact = {r.name for r in found if r.name.lower() == code.lower()}
    if len(code) >= 4:
        for row in _items_numbered(code):
            exact.add(row.name)
            found.append(row)
    rows = list({r.name: r for r in found}.values())
    _price_and_stock(rows)
    _sold(rows)
    front = [r for r in rows if r.name in exact]
    out = front + book.best([r for r in rows if r.name not in exact], wanted, bike, side)
    genuine = _genuine_groups()
    return [{"code": r.name, "name": r.item_name, "make": "Original" if r.item_group in genuine else "After market",
             "group": r.item_group, "price": flt(r.price), "stock": flt(r.stock),
             "sold": r.sold} for r in out[:8]]


FIELDS = "name, item_name, item_group"


def _sellable() -> tuple[str, list]:
    """What can be a part on a quotation: no whole bikes and none of the two Items the book itself puts on a bill."""
    s = settings()
    not_these = [i for i in (s.labour_item, s.outside_item) if i] or [""]
    groups = sorted(_under(s.bike_group)) if s.bike_group else [""]
    marks = lambda values: ", ".join(["%s"] * len(values))   # noqa: E731
    return (f"disabled = 0 and is_sales_item = 1 and has_variants = 0 and name not in ({marks(not_these)})"
            f" and ifnull(item_group, '-') not in ({marks(groups)})", [*not_these, *groups])


def _under(group: str) -> set[str]:
    """This Item Group and every group under it."""
    own = frappe.db.get_value("Item Group", group, ["lft", "rgt"], as_dict=True)
    return set(frappe.get_all("Item Group", filters={"lft": [">=", own.lft], "rgt": ["<=", own.rgt]}, pluck="name")) if own else set()


def _items_called(wanted: list, model: str) -> list[dict]:
    """Every Item with the words of one of these ways. Those of the bike's model first, so that a common word does not
    crowd them out."""
    if not wanted:
        return []
    clauses, values = [], []
    for must, _not in wanted[:8]:
        each = []
        for likes in book.patterns(must):
            each.append("(" + " or ".join(["item_name like %s"] * len(likes)) + ")")
            values += likes
        clauses.append("(" + " and ".join(each) + ")")
    called, rows = "(" + " or ".join(clauses) + ")", []
    sellable, not_these = _sellable()
    if model:
        likes = book.patterns([model])[0]
        of_model = "(" + " or ".join(["item_name like %s"] * len(likes)) + ")"
        rows = frappe.db.sql(f"select {FIELDS} from `tabItem` where {sellable} and {called} and {of_model} limit {ROWS_READ}",
                             [*not_these, *values, *likes], as_dict=True)
    if len(rows) < 3:
        rows += frappe.db.sql(f"select {FIELDS} from `tabItem` where {sellable} and {called} limit {ROWS_READ}",
                              [*not_these, *values], as_dict=True)
    return rows


def _items_numbered(code: str) -> list[dict]:
    """The Items with this code, part number or barcode; a number typed without its dashes too."""
    key = re.sub(r"[^A-Z0-9]", "", code.upper())
    names = {code} | set(frappe.get_all("Item Barcode", filters={"barcode": code}, pluck="parent"))
    names |= set(frappe.get_all("Item Supplier", filters={"supplier_part_no": code}, pluck="parent"))
    marks, (sellable, not_these) = ", ".join(["%s"] * len(names)), _sellable()
    bare = "replace(replace(upper({0}), '-', ''), ' ', '')"
    like = f" or {bare.format('name')} like %s or {bare.format('item_name')} like %s" if len(key) >= 5 and re.search(r"\d", key) else ""
    return frappe.db.sql(f"select {FIELDS} from `tabItem` where {sellable} and (name in ({marks}){like}) limit 8",
                         [*not_these, *names, *([f"{key}%"] * 2 if like else [])], as_dict=True)


def _price_and_stock(rows: list[dict]) -> None:
    codes = [r.name for r in rows]
    if not codes:
        return
    marks = ", ".join(["%s"] * len(codes))
    s = settings()
    stock = dict(frappe.db.sql(f"""select b.item_code, sum(b.actual_qty) from `tabBin` b join `tabWarehouse` w
        on w.name = b.warehouse where w.company = %s and ifnull(w.warehouse_type, '') != 'Transit' and %s in ('', w.name)
        and b.item_code in ({marks}) group by b.item_code""", [s.company, s.warehouse or "", *codes]))
    today, prices, price_list = nowdate(), {}, s.price_list or "Standard Selling"
    for code, rate in frappe.db.sql(f"""select p.item_code, p.price_list_rate from `tabItem Price` p join `tabItem` i
            on i.name = p.item_code where p.price_list = %s and ifnull(p.customer, '') = ''
            and ifnull(p.batch_no, '') = '' and ifnull(p.uom, i.stock_uom) in ('', i.stock_uom)
            and ifnull(p.valid_from, %s) <= %s and ifnull(p.valid_upto, %s) >= %s and p.item_code in ({marks})
            order by p.valid_from desc, p.modified desc""", [price_list, today, today, today, today, *codes]):
        prices.setdefault(code, rate)
    for r in rows:
        r["stock"], r["price"] = flt(stock.get(r.name)), flt(prices.get(r.name))


def _sold(rows: list[dict]) -> None:
    """On how many submitted bills of the last two years each Item stands."""
    codes = [r.name for r in rows]
    marks = ", ".join(["%s"] * len(codes))
    sold = dict(frappe.db.sql(f"""select row.item_code, count(distinct row.parent) from `tabSales Invoice Item` row
        join `tabSales Invoice` si on si.name = row.parent where si.docstatus = 1 and si.is_return = 0 and si.company = %s
        and si.posting_date >= %s and row.item_code in ({marks}) group by row.item_code""",
        [settings().company, frappe.utils.add_days(nowdate(), -SALES_DAYS), *codes])) if codes else {}
    for r in rows:
        r["sold"] = cint(sold.get(r.name))


def _genuine_groups() -> set[str]:
    """The Item Groups with the word for the maker's own parts in their name, and every group under them."""
    word = str(settings().genuine_word or "").strip()
    found = frappe.get_all("Item Group", filters={"name": ["like", f"%{word}%"]}, pluck="name", limit_page_length=50) if word else []
    opposite = [group for group in found if not book.is_genuine(group, word)]   # "Non Genuine"
    return set().union(*map(_under, set(found) - set(opposite))) - set().union(*map(_under, opposite))


# ---------------------------------------------------------------- a bike we know already

@frappe.whitelist(methods=["POST"])
def known(plate: str = "", chassis: str = "", uid: str = "") -> dict:
    """The bike and its owner from an earlier job or from the ERP's own list of bikes, by the bike's number or its
    chassis number. The last characters of a chassis number do when only one bike ends so; staff then say it is the one
    (`sure` is false)."""
    _check()
    plate, chassis = book.plate_key(plate), book.chassis_key(chassis)
    uid, sure = str(uid or ""), True
    plate = plate if len(plate) >= book.LEAST_PLATE else ""
    chassis = chassis if len(chassis) >= book.LEAST_CHASSIS else ""
    rows = _bikes({plate}, set(), uid) or _bikes(set(), {chassis}, uid)
    if not rows and chassis:
        rows, sure = _bikes(set(), set(), uid, ending=chassis), False
        if len({r.chassis for r in rows}) != 1:
            return {}
    # an earlier job, or the list, may know the same bike only by its other number
    rows = _bikes({r.plate for r in rows}, {r.chassis for r in rows}, uid)
    # and one with a wrong number in it does not get in the way of those that have what staff typed
    rows = [r for r in rows if (not plate or r.plate in ("", plate)) and (not chassis or not r.chassis or r.chassis.endswith(chassis))] or rows
    jobs, listed = ([r.name for r in rows if r.at == at] for at in ("job", "list"))
    return book.known_bike([*map(_job_bike, jobs[:3]), *map(_list_bike, listed[:2])], plate, chassis, sure)


_KEY = "regexp_replace(upper(ifnull(`{0}`, '')), '[^A-Z0-9]', '')"
_CHASSIS_KEY = f"replace(replace(replace({_KEY}, 'O', '0'), 'I', '1'), 'Q', '0')"


def _bikes(plates: set, chassis: set, uid: str, ending: str = "") -> list[dict]:
    """Where a bike with one of these numbers stands: the earlier jobs, the newest first, then the ERP's own list."""
    said = [prefix + p for p in plates if len(p) >= book.LEAST_PLATE for prefix in ("", *book.PROVINCES)]
    whole = [c for c in chassis if len(c) >= book.LEAST_CHASSIS]
    if not (said or whole or ending):
        return []
    places, found = [("job", JOB, "plate", "chassis", "name != %(uid)s")], []
    if fields := _bike_list():
        places.append(("list", settings().bike_list, fields["plate"], fields.get("chassis"), fields["only"]))
    for at, doctype, plate, chassis_field, only in places:
        number, frame = _KEY.format(plate), _CHASSIS_KEY.format(chassis_field) if chassis_field else "''"
        rows = frappe.db.sql(f"""select name, {number} as plate, {frame} as chassis from `tab{doctype}` where {only}
            and ({number} in %(plates)s or {frame} in %(chassis)s or (%(ending)s != '' and right({frame}, %(long)s) = %(ending)s))
            order by creation desc limit 20""", {"uid": uid, "plates": said or ["-"], "chassis": whole or ["-"], "ending": ending,
                                                 "long": len(ending)}, as_dict=True)
        found += [frappe._dict(r, at=at, plate=book.plate_key(r.plate)) for r in rows if r.plate or r.chassis]
    return found


def _bike_list() -> dict:
    """The ERP's own list of bikes, when the settings name one: which of its fields says what, and which rows count."""
    s = settings()
    if not s.bike_list or not frappe.db.exists("DocType", s.bike_list):
        return {}
    meta = frappe.get_meta(s.bike_list)
    fields = {what: field for what in LIST_SAYS if (field := s.get(f"list_{what}")) and (field == "name" or meta.has_field(field))}
    return {**fields, "only": "disabled = 0" if meta.has_field("disabled") else "1 = 1"} if fields.get("plate") else {}


def _list_bike(name: str) -> dict:
    row = _listed(name)
    brand, model = book.make_and_model(row.get("model"))
    return {"plate": row.get("plate"), "brand": brand, "model": model, "chassis": row.get("chassis"), "engine": row.get("engine"),
            "customer": _list_owner(row), "from": "list"}


def _listed(name: str) -> dict:
    """One bike of the ERP's list in the words of the book."""
    fields = {what: field for what, field in _bike_list().items() if what in LIST_SAYS}
    row = frappe.db.get_value(settings().bike_list, name, list(set(fields.values())), as_dict=True) or {}
    return {"name": name, **{what: book.text(row.get(field)) or "" for what, field in fields.items()}}


def _list_owner(row: dict) -> dict:
    """The customer of a bike in the list. Where customers are named by the number of their bike, that is no name for a
    quotation, so staff type it."""
    owner = frappe.db.get_value("Customer", row.get("customer"), ["name", "customer_name", "mobile_no", "primary_address"], as_dict=True) if row.get("customer") else None
    if not owner or owner.name == settings().walk_in_customer:
        return {}
    phone = book.told(owner.mobile_no) or frappe.db.sql("""select p.phone from `tabContact Phone` p join `tabDynamic Link` l on l.parent = p.parent
        and l.parenttype = 'Contact' and l.link_doctype = 'Customer' and l.link_name = %s order by p.is_primary_mobile_no desc, p.idx limit 1""", owner.name)
    country = frappe.get_cached_value("Company", settings().company, "country")
    address = [book.text(frappe.utils.strip_html(piece)) for piece in re.split(r"<br\s*/?>|\n", owner.primary_address or "")]
    return {"name": "" if book.plate_key(owner.customer_name) == book.plate_key(row.get("plate")) else book.text(owner.customer_name) or "",
            "phone": book.text(phone if isinstance(phone, str) else phone[0][0] if phone else "") or "",
            "address": ", ".join(piece for piece in address if piece and piece != country)}


def _in_list(data: dict) -> dict:
    """The bike of a job in the ERP's list, by its number or else by its whole chassis number."""
    for plates, chassis in (({book.plate_key(data.get("plate"))}, set()), (set(), {book.chassis_key(data.get("chassis"))})):
        for r in _bikes(plates, chassis, ""):
            if r.at == "list":
                return _listed(r.name)
    return {}


def _job_bike(name: str) -> dict:
    data, day = frappe.db.get_value(JOB, name, ["data", "creation"])
    job = json.loads(data)
    customer = {k: job["customer"].get(k) or "" for k in ("name", "phone", "address")}
    return {**{k: job.get(k) or "" for k in book.BIKE}, "customer": customer, "from": "job",
            "when": str(day)[:10] if customer["name"] else ""}


# ---------------------------------------------------------------- the final bill

def _bill(name: str | None) -> dict | None:
    """The Sales Invoice of a job as it is now: the corrected one when staff amended it, none when it is deleted or
    cancelled."""
    for _step in range(6):
        row = frappe.db.get_value("Sales Invoice", name, ["name", "docstatus", "grand_total", "customer"], as_dict=True) if name else None
        if not row:
            return None
        if row.docstatus < 2:
            return {"name": row.name, "docstatus": cint(row.docstatus), "total": flt(row.grand_total), "customer": row.customer}
        name = frappe.db.get_value("Sales Invoice", {"amended_from": row.name, "docstatus": ["<", 2]}, "name")
    return None


def _bills(rows: list[dict]) -> dict[str, dict]:
    return {r.name: bill for r in rows if r.sales_invoice and (bill := _bill(r.sales_invoice))}


def _customers_with(phone: str) -> list[dict]:
    """The customers with this whole mobile number, on the customer itself or on a contact of theirs."""
    number = book.mobile(book.first_mobile(phone))
    if not number:
        return []
    nine = f"%{number[3:]}%"   # the ERP's own field may hold two numbers as well
    bare = "replace(replace(replace(ifnull({0}, ''), ' ', ''), '-', ''), '+', '')"
    names = set(frappe.db.sql_list(f"select name from `tabCustomer` where disabled = 0 and {bare.format('mobile_no')} like %s limit 10", nine))
    names |= set(frappe.db.sql_list(f"""select l.link_name from `tabContact Phone` p join `tabDynamic Link` l on l.parent = p.parent
        and l.parenttype = 'Contact' and l.link_doctype = 'Customer' where {bare.format('p.phone')} like %s limit 10""", nine))
    return frappe.get_all("Customer", filters={"name": ["in", sorted(names) or [""]], "disabled": 0, "is_internal_customer": 0},
                          fields=["name", "customer_name"], limit_page_length=5)


def _bill_customers(data: dict) -> list[dict]:
    """Who the bill can go to: the customers with the mobile number of the job (`phone`) and the one whom the ERP's list
    of bikes has for this bike (`listed`). `same`: it is surely this one."""
    found = {c.name: {**c, "phone": 1} for c in _customers_with(data["customer"].get("phone"))}
    bike = _in_list(data)
    owner = frappe.db.get_value("Customer", {"name": bike["customer"], "disabled": 0, "is_internal_customer": 0}, ["name", "customer_name"],
                                as_dict=True) if bike.get("customer") else None
    if owner and owner.name != settings().walk_in_customer:
        found.setdefault(owner.name, {**owner})["listed"] = 1
    for c in found.values():
        by_the_bike = c.get("listed") and (c.get("phone") or book.plate_key(c["customer_name"]) == book.plate_key(bike["plate"]))
        c["same"] = cint(bool(by_the_bike) or book.same_name(c["customer_name"], data["customer"].get("name")))
    return list(found.values())


def _locked(uid: str, fields: list[str]):
    """The job for this request alone. MariaDB shows a request the ERP as it was at its first read, so a bill or customer
    that another tablet made while this one waited for the lock would stay unseen: the commit (nothing is written yet)
    lets it read anew."""
    frappe.get_meta(JOB)
    frappe.db.commit()
    return frappe.db.get_value(JOB, uid, fields, as_dict=True, for_update=True)


def _job(uid: str, lock: bool = False):
    fields = ["name", "rev", "sales_invoice", "title", "data"]
    row = _locked(_uid(uid), fields) if lock else frappe.db.get_value(JOB, _uid(uid), fields, as_dict=True)
    if not row:
        frappe.throw("This job is not in the ERP.", title="Repair book")
    return row, json.loads(row.data)


@frappe.whitelist(methods=["POST"])
def bill_ready(uid: str) -> dict:
    """Before the bill: which customer it goes to and which parts have no Item yet."""
    _check()
    row, data = _job(uid)
    return {"bill": _bill(row.sales_invoice), "customers": _bill_customers(data),
            "mobile": book.mobile(book.first_mobile(data["customer"].get("phone"))), "missing": book.without_item(data),
            "total": book.bill_total(data), "walkIn": settings().walk_in_customer or ""}


@contextmanager
def _by_the_app():
    """ERPNext asks for the user's own rights to accounts, price lists and warehouses even when a document is saved for
    them. The tablet's user has none of these on purpose, so the app saves the draft and gives it back to that user."""
    session = frappe.session
    user, sid, data = session.user, session.sid, session.data
    frappe.set_user("Administrator")
    try:
        yield user
    finally:
        frappe.set_user(user)
        session.sid, session.data = sid, data


def _made_by(doc, user: str) -> None:
    frappe.db.set_value(doc.doctype, doc.name, {"owner": user, "modified_by": user}, update_modified=False)


@frappe.whitelist(methods=["POST"])
def make_bill(uid: str, customer: str = "") -> dict:
    """The final bill as a DRAFT Sales Invoice. Asked again while it is still a draft, the same draft is made new; a
    submitted bill is never touched."""
    _check()
    row, data = _job(uid, lock=True)
    lines = book.billed(data)
    if not lines:
        frappe.throw("Nothing is ticked as finished, so there is nothing to bill.", title="Repair book")
    if any(book.number(line.get("price")) <= 0 for line in lines):
        frappe.throw("A line of the bill has no price.", title="Repair book")
    if book.without_item(data):
        frappe.throw("Pick the Item of every part first.", title="Repair book")
    s = settings()
    for field, label in (("company", "Company"), ("labour_item", "Labour Item"), ("outside_item", "Item for Outside Parts")):
        if not s.get(field):
            frappe.throw(f"First fill in {label} in {SETTINGS}.", title="Repair book")
    held = _bill(row.sales_invoice)
    if held and held["docstatus"] == 1:
        frappe.throw(f"The bill {held['name']} is submitted already.", title="Repair book")
    with _by_the_app() as user:
        doc = frappe.get_doc("Sales Invoice", held["name"]) if held else frappe.new_doc("Sales Invoice")
        party = _party(data, customer, user)
        if held and held["customer"] != party:   # what the draft still has of the customer before
            doc.update(dict.fromkeys(("customer_name", "contact_person", "contact_display", "contact_mobile", "contact_email", "customer_address",
                                      "address_display", "shipping_address_name", "shipping_address", "debit_to", "payment_terms_template", "tax_id")))
        rows = book.bill_rows(data, s.labour_item, s.outside_item)
        center = s.usual_cost_center()
        if not center:
            frappe.throw(f"First choose the Cost Center in {SETTINGS}: {s.company} has no usual one.", title="Repair book")
        places = _places([r["item_code"] for r in rows if r.pop("stock", None)])
        doc.update({"company": s.company, "customer": party, "posting_date": nowdate(), "due_date": nowdate(), "update_stock": 1,
                    "cost_center": center, "ignore_pricing_rule": 1, "remarks": book.remarks(data, row.title, party == settings().walk_in_customer),
                    "apply_discount_on": "Grand Total", "discount_amount": min(flt(data.get("discount")), sum(r["qty"] * r["rate"] for r in rows)),
                    "additional_discount_percentage": 0, "is_pos": 0, "payment_schedule": [], "items": []})
        own = frappe.db.get_value("Customer", party, ["customer_group", "territory"], as_dict=True) or {}
        doc.update({field: value for field, value in own.items() if value})
        for r in rows:
            doc.append("items", {**r, "price_list_rate": r["rate"], "cost_center": center, "warehouse": places.get(r["item_code"]) or places[""]})
        doc.update(_extra_fields("Sales Invoice", data))
        doc.flags.ignore_permissions = True
        doc.flags.ignore_mandatory = True   # what this ERP asks for more, the office fills in before it submits
        doc.save()
        if not held:
            _made_by(doc, user)
        if doc.docstatus != 0:
            frappe.throw("Safety stop: the bill is not a draft.", title="Repair book")
    frappe.db.set_value(JOB, uid, "sales_invoice", doc.name)
    bill = _bill(doc.name)
    ours = book.bill_total(data)
    if abs(bill["total"] - ours) > 0.99:
        bill["differs"] = ours
    if open_fields := [df.label or df.fieldname for df in doc.meta.get("fields", {"reqd": 1}) if doc.get(df.fieldname) in (None, "", [])]:
        bill["open"] = open_fields
    return bill


def _places(codes: list[str]) -> dict[str, str]:
    """Item -> the warehouse of the shop that has most of it. "" -> the shop's usual one."""
    s = settings()
    usual = [w for w in frappe.get_all("Warehouse", filters={"company": s.company, "is_group": 0, "disabled": 0},
                                       fields=["name", "warehouse_type"], order_by="name") if w.warehouse_type != "Transit"]
    names = [w.name for w in usual]
    if s.warehouse in names:
        names = [s.warehouse]   # parts of a repair come only from this one
    out = {"": next((n for n in names if n.startswith("Stores")), names[0] if names else None)}
    for b in frappe.get_all("Bin", filters={"item_code": ["in", codes or [""]], "warehouse": ["in", names or [""]], "actual_qty": [">", 0]},
                            fields=["item_code", "warehouse"], order_by="actual_qty desc"):
        out.setdefault(b.item_code, b.warehouse)
    return out


def _party(data: dict, picked: str, user: str) -> str:
    """The customer of the bill: the one staff picked of those with this mobile number or this bike, the only one there
    is, or a new one. Without a mobile number it goes to the walk-in customer, and the name stands in the remarks."""
    name, phone = book.text(data["customer"].get("name")), book.first_mobile(data["customer"].get("phone"))
    found = _bill_customers(data)
    if picked and picked != "new":
        if picked not in [c["name"] for c in found]:
            frappe.throw("This customer does not have the mobile number of the job, nor its bike.", title="Repair book")
        return picked
    if len(found) == 1 and picked != "new" and (found[0].get("phone") or found[0]["same"]):
        return found[0]["name"]
    if found and picked != "new":
        frappe.throw("Two customers fit this bill. Pick one." if len(found) > 1 else
                     f"In the ERP this bike belongs to {found[0]['customer_name']}. Pick whose bill it is.", title="Repair book")
    if not name:
        frappe.throw("Write the customer's name first.", title="Repair book")
    if not book.mobile(phone):
        walk_in = settings().walk_in_customer
        if not walk_in:
            frappe.throw("Write the customer's mobile number first.", title="Repair book")
        return walk_in
    doc = frappe.new_doc("Customer", customer_name=name, customer_type="Individual", mobile_no=book.mobile(phone),
                         customer_group=_first("Customer Group", "Customer", "Individual"),
                         territory=_first("Territory", "Sri Lanka"))
    if address := book.text(data["customer"].get("address")):
        country = frappe.get_cached_value("Company", settings().company, "country")
        doc.update({"address_line1": address, "city": address.split(",")[-1].strip()[:60] or address[:60], "country": country})
    doc.update(_extra_fields("Customer", data))
    doc.flags.ignore_permissions = True
    doc.insert()
    _made_by(doc, user)
    return doc.name


def _extra_fields(doctype: str, data: dict) -> dict:
    """What this shop wants in more fields of its bills or new customers, from the table in the settings."""
    out, meta = {}, frappe.get_meta(doctype)
    for row in settings().extra_fields or []:
        if row.on_form != doctype or not meta.has_field(row.field):
            continue
        if row.what == "Bike in the list":
            out[row.field] = _in_list(data).get("name")
        elif row.what == "Fixed value":
            out[row.field] = row.value
        elif value := book.text(" ".join(str(data.get(k) or "") for k in SAYS[row.what])):
            out[row.field] = value
    return out


def _first(doctype: str, *names: str) -> str | None:
    return next((n for n in names if frappe.db.exists(doctype, {"name": n, "is_group": 0})), None) or frappe.db.get_value(
        doctype, {"is_group": 0}, "name")
