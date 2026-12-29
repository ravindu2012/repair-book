"""The repair book on a clean TEST site with ERPNext (never a live one): settings, who may use it, jobs of two tablets,
photos, which Items a part can be, a bike that was here before, and the final bill as a draft Sales Invoice. Claude's
answer is made up, the rest is the real ERP. It makes Items, stock, customers and bills on the site.
Run: bench --site <test site> execute repair_book.tests.site_book.run"""
from __future__ import annotations

import copy
import io
import json
from contextlib import contextmanager
from types import SimpleNamespace
from unittest import mock

import frappe
from frappe.utils import flt

from repair_book import api as repair
from repair_book import install, reader

TABLET, BLOCKED, STAFF = "tablet@test.local", "nobook@test.local", "staff@test.local"
MAGNUM, WALK_IN, LABOUR, OUTSIDE = "MAGNUM", "WALK IN", "LABOUR", "REPAIR-PART"
RESULTS = []


def check(ok, text) -> None:
    RESULTS.append((bool(ok), text))
    print(("PASS " if ok else "FAIL ") + text)


def raises(fn, exc=Exception, contains=None) -> bool:
    try:
        fn()
    except exc as e:
        frappe.db.rollback()
        return contains is None or contains.lower() in str(e).lower()
    except Exception as e:
        frappe.db.rollback()
        print("     instead:", type(e).__name__, e)
    return False


def company() -> str:
    return frappe.get_all("Company", pluck="name", order_by="creation")[0]


def stores() -> str:
    return frappe.db.get_value("Warehouse", {"company": company(), "is_group": 0, "warehouse_name": "Stores"}, "name")


PARTS = (("RB-100", "COVER SET FR(WL) RED DIO BS IV", "Honda Genuine", 14500, 2),
         ("RB-101", "COVER SET FR(WL) BLACK DIO BS IV", "Honda Genuine", 14500, 1),
         ("RB-102", "COVER SET FR RED DIO BS IV", MAGNUM, 6800, 5),
         ("RB-103", "COVER SET FR(WL) RED ACTIVA", "Honda Genuine", 15900, 3),
         ("RB-110", "COVER R FLOOR SIDE RED DIO BS IV", "Honda Genuine", 5200, 0),
         ("RB-111", "COVER L FLOOR SIDE RED DIO BS IV", "Honda Genuine", 5200, 3),
         ("RB-120", "MIRROR SET BACK DIO", MAGNUM, 0, 4))
JOB = {"insured": True, "status": "draft", "plate": "BHZ-4410", "type": "scooter", "brand": "Honda", "model": "Dio BS-4",
       "year": "2019", "color": "Red", "chassis": "ME4JF39CDKT123456", "engine": "", "discount": 0,
       "customer": {"name": "Test Rider", "phone": "071 555 0101", "address": "Test Road, Galle"},
       "ins": {"company": "Test Insurance", "claim": "CL-1", "assessor": "", "ref": "AP-7"}, "dates": {}, "paid": {}, "lines": []}


def refused(call, why: str = "", exc=frappe.ValidationError) -> None:
    """It must say no, and leave everything as it was."""
    frappe.db.commit()
    check(raises(call, exc, why or None), f"refused: {why or exc.__name__}")


def line(uid: str, name: str, price: float, **more) -> dict:
    return {"id": uid, "name": name, "side": "", "work": "new", "qty": 1, "price": price, "done": True, **more}


def job(**more) -> dict:
    return {**copy.deepcopy(JOB), **more}


def make(doctype: str, name: str, **more) -> None:
    if not frappe.db.exists(doctype, name):
        frappe.get_doc({"doctype": doctype, **more}).insert()


def ground() -> None:
    """Items, stock, customers and users. The settings are filled in by settings_page."""
    frappe.set_user("Administrator")
    for group in ("Honda Genuine", MAGNUM, "Whole Bikes"):
        make("Item Group", group, item_group_name=group, parent_item_group="All Item Groups")
    make("Brand", "Labour", brand="Labour")
    make("Item", LABOUR, item_code=LABOUR, item_name="Labour Charges", stock_uom="Nos", item_group="Services", is_stock_item=0, brand="Labour")
    make("Item", "BIKE-1", item_code="BIKE-1", item_name="HONDA DIO BS IV RED MIRROR BIKE", stock_uom="Nos", item_group="Whole Bikes", is_stock_item=1)
    make("Customer", WALK_IN, customer_name=WALK_IN, customer_type="Individual")
    receive = []
    for code, name, group, price, stock in PARTS:
        make("Item", code, item_code=code, item_name=name, item_group=group, stock_uom="Nos", is_stock_item=1)
        if price and not frappe.db.exists("Item Price", {"item_code": code}):
            frappe.get_doc({"doctype": "Item Price", "item_code": code, "price_list": "Standard Selling", "price_list_rate": price}).insert()
        short = stock - flt(frappe.db.get_value("Bin", {"item_code": code, "warehouse": stores()}, "actual_qty"))
        if short > 0:   # earlier runs sold some
            receive.append({"item_code": code, "qty": short, "basic_rate": 100, "t_warehouse": stores()})
    if receive:
        entry = frappe.get_doc({"doctype": "Stock Entry", "stock_entry_type": "Material Receipt", "company": company(), "items": receive})
        entry.insert()
        entry.submit()
    install.after_install()
    for email, roles in ((TABLET, [repair.ROLE]), (BLOCKED, ["Sales User"]), (STAFF, ["Accounts User", "Accounts Manager", "Sales User", "Stock User"])):
        make("User", email, email=email, first_name=email.split("@")[0], send_welcome_email=0)
        frappe.get_doc("User", email).add_roles(*roles)
    clear()


def fill_in(**more):
    doc = frappe.get_doc(repair.SETTINGS)
    doc.update({"company": company(), "labour_item": LABOUR, "outside_item": OUTSIDE if frappe.db.exists("Item", OUTSIDE) else None, "walk_in_customer": WALK_IN,
                "bike_group": "Whole Bikes", "shop_name": "Trial Motors", "shop_line": "Spare Parts", "dealer_line": "", "address": "No. 1, Test Road, Galle", "phones": "071 555 0199",
                "email": "", "tin": "", "warehouse": None, "cost_center": None, "logo": None, "read_handwriting": 0, "reads_a_day": 100, **more})
    doc.save()
    frappe.db.commit()
    return doc


def settings_page() -> None:
    from frappe.custom.doctype.property_setter.property_setter import make_property_setter
    check(frappe.db.get_value("Role", repair.ROLE, "desk_access") == 0, "the role of the tablets opens no desk")
    check(not repair.filled_in() or frappe.db.exists("Item", OUTSIDE), "before the settings are filled in the page says so")
    if frappe.db.exists("Item", OUTSIDE) and not frappe.db.exists("Sales Invoice Item", {"item_code": OUTSIDE}):
        frappe.db.set_single_value(repair.SETTINGS, "outside_item", None)
        frappe.delete_doc("Item", OUTSIDE)
    # an ERP where an Item needs a brand and a rule numbers every Item
    rule = make_property_setter("Item", "brand", "reqd", 1, "Check")
    numbers = frappe.get_doc({"doctype": "Document Naming Rule", "document_type": "Item", "prefix": "0", "prefix_digits": 6, "priority": 1}).insert()
    try:
        doc = fill_in(outside_item=None)
    finally:
        frappe.delete_doc("Property Setter", rule.name)
        frappe.delete_doc("Document Naming Rule", numbers.name)
        frappe.db.commit()
        frappe.clear_cache(doctype="Item")
    made = frappe.db.get_value("Item", OUTSIDE, ["is_stock_item", "brand", "item_group"], as_dict=True)
    check(doc.outside_item == OUTSIDE and made == {"is_stock_item": 0, "brand": "Labour", "item_group": "Services"}, f"the Item for outside parts is made by itself: {made}")
    refused(lambda: fill_in(labour_item="RB-100"), "is a stock Item")
    other = frappe.db.get_value("Warehouse", {"company": ["!=", company()], "is_group": 0}, "name")
    if other:
        refused(lambda: fill_in(warehouse=other), "is not of")
    logo = frappe.get_doc({"doctype": "File", "file_name": "try-logo.png", "is_private": 1, "attached_to_doctype": repair.SETTINGS, "attached_to_name": repair.SETTINGS,
                           "content": picture((400, 160), 1, "PNG")}).insert()
    doc = fill_in(logo=logo.file_url)
    check(doc.logo.startswith("/files/") and frappe.db.get_value("File", {"file_url": doc.logo}, "is_private") == 0, f"a private logo becomes one that the tablets can print: {doc.logo}")
    frappe.set_user(TABLET)
    with mock.patch("frappe.sessions.get_csrf_token", lambda: "x"):   # a console has no session of a browser
        start = repair.start()
    check(start["shop"]["name"] == "Trial Motors" and start["canRead"] is False and start["logo"] == doc.logo, f"the page gets the head of the papers: {start['shop']}")
    check("claude_key" not in json.dumps(start) and not frappe.has_permission(repair.SETTINGS, "read"), "but the tablet never the settings themselves")
    frappe.set_user("Administrator")
    fill_in(read_handwriting=1, claude_key="made-up-key-for-the-test", reads_a_day=2)
    check(reader.ready() and "made-up" not in str(frappe.get_doc(repair.SETTINGS).as_dict()), "with a key the handwriting is on, and the key is not shown again")


def clear() -> None:
    """What an earlier run left."""
    frappe.set_user("Administrator")
    for row in frappe.get_all("Repair Book Job", fields=["name", "sales_invoice"]):
        frappe.db.set_value("Repair Book Job", row.name, "sales_invoice", None)
        if row.sales_invoice and frappe.db.get_value("Sales Invoice", row.sales_invoice, "docstatus") == 0:
            frappe.delete_doc("Sales Invoice", row.sales_invoice, force=1)
        frappe.delete_doc("Repair Book Job", row.name, force=1)
    for name in frappe.get_all("Customer", {"mobile_no": ["like", "%555010%"]}, pluck="name"):
        if not frappe.db.exists("Sales Invoice", {"customer": name}):
            frappe.delete_doc("Customer", name, force=1)
        else:
            frappe.db.set_value("Customer", name, "mobile_no", None)
            for contact in frappe.get_all("Dynamic Link", {"link_doctype": "Customer", "link_name": name, "parenttype": "Contact"}, pluck="parent"):
                frappe.delete_doc("Contact", contact, force=1)
    frappe.db.commit()


@contextmanager
def sent_photo(content: bytes):
    with mock.patch.object(frappe.local, "request", SimpleNamespace(host="test.local", headers={}, files={"photo": SimpleNamespace(stream=io.BytesIO(content))}), create=True):
        yield


def picture(size=(3000, 2000), turned=6, kind="JPEG") -> bytes:
    from PIL import Image
    image, out = Image.new("RGB", size, "red"), io.BytesIO()
    exif = Image.Exif()
    exif[0x0112], exif[0x010F] = turned, "SECRETCAMERA"
    image.save(out, kind, exif=exif)
    return out.getvalue()


# ---------------------------------------------------------------- the checks

def who_may() -> None:
    for user in ("Guest", BLOCKED):
        frappe.set_user(user)
        for call in (repair.jobs, lambda: repair.read([]), lambda: repair.save("aaaaaa11", job()), lambda: repair.remove("aaaaaa11"),
                     lambda: repair.add_photo("aaaaaa11"), lambda: repair.read_ink("aaaaaa11"), lambda: repair.items("Mirror"),
                     lambda: repair.known("BHZ-4410"), lambda: repair.bill_ready("aaaaaa11"), lambda: repair.make_bill("aaaaaa11")):
            refused(call, exc=frappe.PermissionError)
    frappe.set_user(TABLET)
    check(repair.allowed(), "the tablet's user may use the book")
    for doctype in ("Sales Invoice", "Customer", "Item", "Item Price", "Journal Entry", "Employee"):
        check(not frappe.has_permission(doctype, "read"), f"and cannot open {doctype}")
    check(not frappe.has_permission("Repair Book Job", "write") and not frappe.has_permission("Repair Book Job", "create"),
          "a job changes only through the page")


def jobs_of_two_tablets() -> None:
    frappe.set_user(TABLET)
    first = repair.save("aaaaaa11", job(no=77, bill={"name": "X"}, lines=[line("l1", "Mirror", 1500, side="L")]))
    check(first["rev"] == 1 and first["data"]["no"] >= 1 and first["data"]["no"] != 77, f"the ERP gives the number: {first['data']['no']}")
    check("bill" not in first["data"], "the page cannot say which bill a job has")
    again = repair.save("aaaaaa12", job(insured=False, plate="BAA-1111"))
    check(again["data"]["no"] == first["data"]["no"] + 1, "the next job has the next number")
    row = frappe.db.get_value("Repair Book Job", "aaaaaa11", ["title", "status", "customer_name", "quoted", "items", "insurer"], as_dict=True)
    check(row.title.startswith("QT-") and "BHZ-4410" in row.title and row.status == "Quotation" and row.quoted == 1500
          and "Mirror - LH" in row["items"] and row.insurer == "Test Insurance", f"the desk shows it: {row.title}")
    second = repair.save("aaaaaa11", {**first["data"], "color": "Black"}, 1)
    check(second["rev"] == 2, "a change makes it newer")
    late = repair.save("aaaaaa11", {**first["data"], "color": "Blue"}, 1)
    check(late.get("conflict") == 1 and late["rev"] == 2 and late["data"]["color"] == "Black", "the slower tablet gets the newer job, nothing is lost")
    check(repair.save("aaaaaa19", job(), 3) == {"gone": 1}, "a job that was deleted does not come back")
    seen = repair.jobs()
    check(seen["revs"] == {"aaaaaa11": 2, "aaaaaa12": 1} and repair.jobs(seen["mark"]).get("same") == 1, "a look with nothing new is short")
    check(set(repair.read(json.dumps(["aaaaaa11", "zzzzzz99"]))) == {"aaaaaa11"}, "reading gives the jobs that are there")
    for wrong in ("x", '{"lines": 5}', {"lines": [{"name": "no id"}]}, job(lines=[line(f"l{n}", "x", 1) for n in range(201)])):
        refused(lambda wrong=wrong: repair.save("aaaaaa13", wrong), exc=Exception)
    refused(lambda: repair.save("../../x", job()))
    repair.remove("aaaaaa12")
    check(repair.jobs(seen["mark"])["revs"] == {"aaaaaa11": 2}, "a removed job is gone for all")


def photos() -> None:
    from PIL import Image
    frappe.set_user(TABLET)
    with sent_photo(picture()):
        made = repair.add_photo("aaaaaa11")
    doc = frappe.get_doc("File", {"file_url": f"/private/files/{made['id']}"})
    content = doc.get_content()
    image = Image.open(io.BytesIO(content))
    check(doc.is_private and image.size == (1067, 1600), f"a photo is private, upright and small: {image.size}")
    check(b"SECRETCAMERA" not in content and not image.getexif(), "nothing about the phone stays in it")
    check(doc.has_permission("read"), "the tablet may see it")
    frappe.set_user(BLOCKED)
    check(not frappe.get_doc("File", doc.name).has_permission("read"), "another user may not")
    frappe.set_user(TABLET)
    for wrong in (b"", b"<svg onload=alert(1)>", b"%PDF-1.4"):
        with sent_photo(wrong):
            refused(lambda: repair.add_photo("aaaaaa11"))
    with sent_photo(picture()):
        refused(lambda: repair.add_photo("nojob123"))
    repair.remove("aaaaaa11")
    check(not frappe.db.exists("File", doc.name), "the photos go with the job")


def handwriting() -> None:
    import anthropic
    frappe.set_user(TABLET)
    repair.save("bbbbbb11", job())
    answer = {"lines": [{"row": 1, "said": "kannadiya L", "name": "Mirror", "side": "L", "work": "new", "qty": 1, "price": None, "sure": True},
                        {"row": "x"}, "junk"]}
    asked = []

    class Claude:
        def __init__(self, **how):
            asked.append(how)
            self.messages = self

        def create(self, **what):
            asked.append(what)
            if len(asked) > 2:
                raise RuntimeError("no credit")
            return SimpleNamespace(content=[SimpleNamespace(type="text", text="```json\n" + json.dumps(answer) + "\n```")])
    frappe.cache.delete_value(f"repair_book_reads:{frappe.utils.nowdate()}")
    with mock.patch.object(anthropic, "Anthropic", Claude):
        with sent_photo(picture((900, 400), 1)):
            out = repair.read_ink("bbbbbb11")
        check([x["name"] for x in out["lines"]] == ["Mirror"] and out["lines"][0]["side"] == "L", "the written line comes back as a part")
        told = json.dumps({**asked[1], "messages": [b for b in asked[1]["messages"][0]["content"] if b["type"] == "text"]})
        check("Dio BS-4" in told and not any(x in told for x in ("Test Rider", "5550101", "555 0101", "4410", "ME4JF39", "CL-1")),
              "Claude gets the writing and the model, and nothing about the customer")
        with sent_photo(picture((900, 400), 1)):
            check(repair.read_ink("bbbbbb11") == {"lines": None}, "an error of Claude: staff name the lines themselves")
        with sent_photo(picture((900, 400), 1)):
            check(repair.read_ink("bbbbbb11") == {"lines": None} and len(asked) == 4, "after the most pictures of a day nothing more is sent")
    frappe.set_user("Administrator")
    logged = frappe.get_all("Error Log", {"method": ["like", "Repair book%"]}, ["method", "error"], order_by="creation desc", limit=2)
    check(len(logged) == 2 and "made-up-key" not in str(logged), f"the office sees why: {[x.method for x in logged]}")
    fill_in()
    frappe.set_user(TABLET)
    with sent_photo(picture()):
        check(repair.read_ink("bbbbbb11") == {"lines": None}, "with the reader off the page says so")


def items_of_a_part() -> None:
    frappe.set_user(TABLET)
    dio = {"brand": "Honda", "model": "Dio BS-4", "color": "Red"}
    rows = repair.items("Headlight cowling", "", json.dumps(dio))
    check([r["code"] for r in rows[:2]] == ["RB-100", "RB-102"] and "RB-103" not in [r["code"] for r in rows],
          f"red Dio cowling first, no Activa: {[r['code'] for r in rows]}")
    check((rows[0]["make"], rows[0]["price"], rows[0]["stock"]) == ("Original", 14500, flt(frappe.db.get_value("Bin", {"item_code": "RB-100"}, "actual_qty"))) and rows[1]["make"] == "After market",
          "with price, stock, and which is original")
    check([r["code"] for r in repair.items("Floor side panel", "L", dio)][:1] == ["RB-111"]
          and "RB-110" not in [r["code"] for r in repair.items("Floor side panel", "L", dio)], "the left side is the left side")
    check(repair.items("", "", dio, "RB-120")[0]["code"] == "RB-120", "typed code finds the Item")
    check("BIKE-1" not in [r["code"] for r in repair.items("Mirror", "", dio) + repair.items("", "", dio, "mirror") + repair.items("", "", dio, "BIKE-1")], "a whole bike is no part")
    check(repair.items("", "", dio, "zzqqxx") == [] and repair.items("", "", dio, "zz' or 'a'='a") == [], "nonsense finds nothing")


def known_bike() -> None:
    frappe.set_user(TABLET)
    got = repair.known("BHZ 4410")
    check((got["from"], got["sure"], got["customer"]["name"], got["model"]) == ("job", True, "Test Rider", "Dio BS-4"), "the bike's last job fills the page")
    check(repair.known("SPBHZ4410") == got and repair.known(chassis="me4jf39cdkti23456") == got, "written with the province, or by the chassis number with an I for the 1")
    check(repair.known("BHZ-4410", uid="bbbbbb11") == {}, "but not from itself")
    check(not repair.known(chassis="123456")["sure"], "by the end of the chassis number: staff say it is the one")
    check(repair.known("BHZ") == {} and repair.known("%") == {} and repair.known(chassis="%%%%%%%%") == {} and repair.known() == {}, "a piece of a number finds nobody")
    repair.save("knownb11", job(customer={"name": "Third Owner", "phone": "0715550113", "address": ""}))
    check(repair.known("BHZ4410")["customer"]["name"] == "Third Owner", "the last one who came with it is the owner now")
    repair.remove("knownb11")


def bill(uid: str, data: dict, customer: str = "", rev: int = 0) -> dict:
    frappe.set_user(TABLET)
    repair.save(uid, data, rev)
    return repair.make_bill(uid, customer)


def the_bill() -> None:
    lines = [line("a", "Headlight cowling", 14000, item={"code": "RB-100"}), line("b", "Floor side panel", 5200, side="L", qty=2, item={"code": "RB-111"}),
             line("c", "Crash bar", 3500, outside=True), line("d", "Body panel", 4500, work="paint"),
             line("e", "Mirror", 900, done=False)]
    prices = lambda: frappe.get_all("Item Price", {"item_code": ["in", ["RB-100", "RB-111"]]}, ["item_code", "price_list_rate"], order_by="name")   # noqa: E731
    before_the_bill = prices()
    ready_job = job(status="repair", lines=lines, discount=600)
    frappe.set_user(TABLET)
    repair.save("cccccc11", ready_job)
    ready = repair.bill_ready("cccccc11")
    check(ready["customers"] == [] and ready["mobile"] == "+94715550101" and ready["missing"] == [] and ready["total"] == 31800, f"before the bill: {ready}")
    made = repair.make_bill("cccccc11", "new")
    doc = frappe.get_doc("Sales Invoice", made["name"])
    check(made["docstatus"] == 0 and doc.docstatus == 0 and "differs" not in made, f"a draft: {made}")
    check(doc.grand_total == 31800 and doc.discount_amount == 600 and doc.company == company() and doc.update_stock == 1, "same total as the paper, stock goes down when submitted")
    check([(r.item_code, r.qty, r.rate) for r in doc.items] == [("RB-100", 1, 14000), ("RB-111", 2, 5200), (OUTSIDE, 1, 3500), (LABOUR, 1, 4500)],
          "each line is its Item, the outside part and the work their own")
    check(doc.items[1].description.startswith("Floor side panel - LH - Red") and doc.items[3].item_name == "Body panel, paint" and doc.items[0].item_name.startswith("COVER SET"),
          "the lines say what the paper says")
    check(all(w in doc.remarks for w in ("BHZ-4410", "Test Insurance", "CL-1", "AP-7")), "the remarks name the bike and the claim")
    party = frappe.get_doc("Customer", doc.customer)
    check(party.customer_name.upper() == "TEST RIDER" and party.mobile_no.replace(" ", "").endswith("715550101"), "a new customer with the mobile number")
    check(prices() == before_the_bill, "the shop's price of a part stays")
    check(frappe.session.user == TABLET and doc.owner == TABLET and party.owner == TABLET, "the tablet's user is the one who made it")
    # the same draft again
    changed = copy.deepcopy(ready_job)
    changed["lines"][3]["price"] = 5000
    now = bill("cccccc11", changed, rev=1)
    check(now["name"] == made["name"] and now["total"] == 32300 and now["customer"] == doc.customer, "sent again: the same draft, made new, the same customer")
    check(repair.jobs()["bills"]["cccccc11"]["name"] == made["name"], "every tablet sees the bill")
    refused(lambda: repair.remove("cccccc11"))
    # staff submit it
    frappe.db.commit()
    stock = lambda code: flt(frappe.db.get_value("Bin", {"item_code": code, "warehouse": stores()}, "actual_qty"))   # noqa: E731
    before = stock("RB-111")
    frappe.set_user(STAFF)
    doc = frappe.get_doc("Sales Invoice", made["name"])
    doc.submit()
    check(stock("RB-111") == before - 2, "staff submit it and the stock goes down")
    frappe.set_user(TABLET)
    check(repair.jobs()["bills"]["cccccc11"]["docstatus"] == 1, "the tablet sees that it is submitted")
    refused(lambda: repair.make_bill("cccccc11"), "submitted already")
    # cancelled and corrected
    frappe.set_user("Administrator")
    doc.reload()
    doc.cancel()
    check(repair._bill(made["name"]) is None, "a cancelled bill is no bill")
    better = frappe.copy_doc(doc)
    better.amended_from = doc.name
    better.docstatus = 0
    better.insert()
    check(repair._bill(made["name"])["name"] == better.name, f"the corrected one is found: {better.name}")
    better.delete()
    frappe.set_user(TABLET)
    fresh = repair.make_bill("cccccc11")
    check(fresh["name"] not in (made["name"],) and fresh["docstatus"] == 0, "after a deleted bill a new draft is made")
    frappe.set_user("Administrator")
    frappe.delete_doc("Sales Invoice", fresh["name"])
    check(frappe.db.exists("Repair Book Job", "cccccc11") and repair._bill(fresh["name"]) is None, "staff can delete the draft, the job stays")


def whose_bill() -> None:
    one = [line("a", "Labour", 1000, work="labour")]
    first = bill("dddddd11", job(lines=one))
    owner = first["customer"]
    check(first["total"] == 1000 and owner != WALK_IN, "the customer with this mobile number is taken")
    other = bill("dddddd12", job(lines=one, customer={"name": "Another Person", "phone": "0715550101"}), "new")
    check(other["customer"] != owner, "or a new one when staff say so")
    repair.save("dddddd13", job(lines=one))
    refused(lambda: repair.make_bill("dddddd13"), "Two customers")
    check(repair.make_bill("dddddd13", owner)["customer"] == owner, "with two, staff pick")
    refused(lambda: repair.make_bill("dddddd13", WALK_IN), "does not have the mobile")
    walk = bill("dddddd14", job(lines=one, customer={"name": "Old Uncle", "phone": "011 000 0343"}))
    check(walk["customer"] == WALK_IN, "no mobile number: the walk-in customer")
    refused(lambda: bill("dddddd15", job(lines=one, customer={"name": "", "phone": "0715550109"})), "name")
    refused(lambda: bill("dddddd16", job(lines=[line("a", "Mirror", 900)])), "Pick the Item")
    refused(lambda: bill("dddddd17", job(lines=[line("a", "Labour", 0, work="labour")])), "no price")
    refused(lambda: bill("dddddd18", job(lines=[line("a", "Labour", 5, work="labour", done=False)])), "Nothing is ticked")


def another_customer() -> None:
    one = [line("a", "Labour", 1000, work="labour")]
    first = bill("ffffff11", job(lines=one, customer={"name": "Wrong Rider", "phone": "0715550104", "address": "Test Road, Galle"}))
    old = frappe.get_doc("Sales Invoice", first["name"])
    check(bool(old.contact_person or old.customer_address), f"the draft has the contact of the first customer: {old.contact_person}, {old.customer_address}")
    second = bill("ffffff11", job(lines=one, customer={"name": "Right Rider", "phone": "0715550105"}), rev=1)
    new = frappe.get_doc("Sales Invoice", second["name"])
    check(second["name"] == first["name"] and second["customer"] != first["customer"], "the phone was corrected: the same draft goes to the right customer")
    check(not new.customer_address and new.contact_person != old.contact_person and new.customer_name.upper() == "RIGHT RIDER"
          and "5550104" not in (new.contact_mobile or ""), "with nothing of the first one on it")
    frappe.set_user(TABLET)
    odd = repair.save("ffffff12", job(customer={"name": "Two Phones", "phone": "071 555 0106 / 072 555 0106 (wife)", "address": ""}))
    check(odd["rev"] == 1, "two numbers in the phone field do not stop the job")
    bad = "<img src=x onerror=alert(1)>"
    held = repair.save("ffffff13", job(type=bad, photos={"length": bad}, lines=[{**line("a", bad, 1), "work": bad, "code": bad, "side": bad}]))["data"]
    check((held["type"], held["photos"], held["lines"][0]["work"], held["lines"][0]["code"], held["lines"][0]["side"]) == ("scooter", [], "new", "", ""),
          "no page code in the fields the page takes as given")


def the_assessors_price() -> None:
    lines = [line("a", "Headlight cowling", 14000, qty=2, ok=True, okAmt=20001, item={"code": "RB-100"}), line("b", "Labour", 3000, work="labour", ok=True),
             line("c", "Mirror", 900, ok=False, outside=True)]
    check(bill("eeeeee11", job(lines=lines, customer={"name": "Third Rider", "phone": "0715550103"}))["total"] == 31900, "the bill is at our price, also where the assessor passed less")


def one_warehouse() -> None:
    """With a warehouse in the settings a repair takes its parts only from there."""
    frappe.set_user("Administrator")
    other = frappe.db.get_value("Warehouse", {"company": company(), "is_group": 0, "warehouse_name": "Finished Goods"}, "name")
    lines = [line("a", "Headlight cowling", 14000, item={"code": "RB-100"})]
    first = bill("gggggg11", job(lines=lines, customer={"name": "Fourth Rider", "phone": "0715550107"}))
    check(frappe.db.get_value("Sales Invoice Item", {"parent": first["name"]}, "warehouse") == stores(), "without one: from where the part is")
    frappe.set_user("Administrator")
    fill_in(warehouse=other, walk_in_customer=None)
    second = bill("gggggg11", job(lines=lines, customer={"name": "Fourth Rider", "phone": "0715550107"}), rev=1)
    check(frappe.db.get_value("Sales Invoice Item", {"parent": second["name"]}, "warehouse") == other, "with one: only from there")
    check(repair.items("", "", {}, "RB-100")[0]["stock"] == 0, "and the tablet shows the stock of that one")
    refused(lambda: bill("gggggg12", job(lines=[line("a", "Labour", 5, work="labour")], customer={"name": "Old Uncle", "phone": ""})), "mobile number")
    frappe.set_user("Administrator")
    fill_in()


def sold_often() -> None:
    frappe.set_user("Administrator")
    before = repair.items("", "", {}, "RB-102")[0]["sold"]
    frappe.get_doc({"doctype": "Sales Invoice", "company": company(), "customer": WALK_IN, "due_date": frappe.utils.nowdate(), "items": [{"item_code": "RB-102", "qty": 1, "rate": 6800}]}).insert().submit()
    frappe.set_user(TABLET)
    check(repair.items("", "", {}, "RB-102")[0]["sold"] == before + 1, f"each Item says on how many bills it was: {before + 1}")


def run() -> None:
    RESULTS.clear()
    ground()
    try:
        for part in (settings_page, who_may, jobs_of_two_tablets, photos, handwriting, items_of_a_part, known_bike, the_bill, whose_bill, another_customer, the_assessors_price, one_warehouse, sold_often):
            print(f"\n{part.__name__}")
            part()
    finally:
        frappe.set_user("Administrator")
        clear()
    bad = [t for ok, t in RESULTS if not ok]
    print(f"\n{len(RESULTS) - len(bad)} of {len(RESULTS)} OK")
    if bad:
        raise SystemExit("FAILED:\n" + "\n".join(bad))
