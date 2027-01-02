"""The repair book without an ERP: the job, its names and sums (the same as the page's own), which Item fits a part."""
import json
import shutil
import subprocess
import unittest
from pathlib import Path

from repair_book.core import job as book

ROOT = Path(__file__).resolve().parents[2]
PAGE = ROOT / "repair_book" / "public" / "js" / "repair_book"
NODE = shutil.which("node")


def line(name, price=1000, **more):
    return {"id": name, "name": name, "side": "", "work": "new", "qty": 1, "price": price, "done": True, **more}


JOB = {"insured": True, "status": "repair", "no": 12, "plate": "BHZ-4410", "brand": "Honda", "model": "Dio BS-4", "color": "Red", "discount": 250,
       "customer": {"name": "Test Rider", "phone": "0715550101"}, "ins": {"company": "Test Insurance"}, "dates": {"quote": "2026-12-24T09:00:00"},
       "lines": [line("Headlight cowling", 14500), line("Mirror", 1450.5, side="L", qty=2), line("Body panel", 4500, work="paint"),
                 line("Swing arm", 800, work="fix"), line("Labour", 3000, work="labour"), line("Something of theirs", 700, side="R"),
                 line("Not finished", 999, done=False), line("Found later", 1200, extra=True, ok=True, okAmt=900)]}


class Job(unittest.TestCase):
    def test_not_a_job(self):
        for wrong in ("[]", {}, {"lines": {}}, {"lines": [{"name": "x"}]}, {"lines": [], "note": "x" * 700_000}):
            with self.assertRaises(ValueError):
                book.clean(wrong)

    def test_the_page_cannot_set_bill_or_status(self):
        got = book.clean({**JOB, "bill": {"name": "X"}, "rev": 9, "id": "a", "status": "paid"})
        self.assertNotIn("bill", got)
        self.assertNotIn("rev", got)
        self.assertEqual(got["status"], "draft")

    def test_what_the_desk_shows(self):
        got = book.fields(JOB)
        self.assertEqual((got["status"], got["insured"], got["quoted_on"], got["bike"]), ("In repair", 1, "2026-12-24", "Honda Dio BS-4 Red"))
        self.assertEqual(got["approved"], 0, "an extra line is not in the first approval")
        self.assertIn("Mirror - LH", got["items"])

    def test_mobile(self):
        for said in ("0715550101", "071 555 0101", "+94 71 555 0101", "94715550101", "0094715550101", "715550101"):
            self.assertEqual(book.mobile(said), "+94715550101", said)
        for said in ("", None, "0110000343", "07155501", "0715550101 / 0725550101"):
            self.assertEqual(book.mobile(said), "", said)


class Bill(unittest.TestCase):
    def test_rows(self):
        job = {**JOB, "lines": [line("Mirror", 1450, side="L", qty=2, item={"code": "A1"}), line("Crash bar", 3000, outside=True), line("Labour", 500, work="labour")]}
        rows = book.bill_rows(job, "LAB", "OUT")
        self.assertEqual([(r["item_code"], r["qty"], r["rate"], bool(r.get("stock"))) for r in rows], [("A1", 2, 1450, True), ("OUT", 1, 3000, False), ("LAB", 1, 500, False)])
        self.assertEqual(book.without_item(job), [])
        self.assertEqual(book.without_item({**job, "lines": [line("Mirror"), line("Labour", work="labour"), line("Not yet", done=False)]}), ["Mirror"])

    def test_at_our_price(self):
        job = {**JOB, "discount": 0, "lines": [line("Mirror", 1000, ok=True, okAmt=600)]}
        self.assertEqual(book.bill_total(job), 1000, "the bill is at the shop's price, not at the assessor's")

    def test_discount_never_below_nothing(self):
        self.assertEqual(book.bill_total({**JOB, "discount": 10**9}), 0)

    @unittest.skipUnless(NODE, "needs node")
    def test_same_as_the_page(self):
        code = f"""import {{ paperName, billSum, linesFor }} from {json.dumps((PAGE / 'doc.js').as_uri())};
        const job = {json.dumps(JOB)};
        console.log(JSON.stringify([job.lines.map((l) => paperName(l, job, true)), billSum(job), linesFor(job, 'invoice').map((l) => l.id)]));"""
        out = subprocess.run([NODE, "--input-type=module", "-e", code], capture_output=True, text=True, check=True).stdout
        names, total, billed = json.loads(out)
        self.assertEqual(names, [book.line_name(x, JOB["color"]) for x in JOB["lines"]])
        self.assertEqual(total, book.bill_total(JOB))
        self.assertEqual(billed, [x["id"] for x in book.billed(JOB)])

    @unittest.skipUnless(NODE, "needs node")
    def test_the_tablet_loses_nothing(self):
        done = subprocess.run([NODE, "--test", *map(str, sorted((ROOT / "try").glob("*.test.mjs")))], capture_output=True, text=True)
        self.assertEqual(done.returncode, 0, done.stdout[-3000:] + done.stderr[-1000:])

    @unittest.skipUnless(NODE, "needs node")
    def test_words_are_the_pages(self):
        done = subprocess.run([NODE, str(ROOT / "try" / "make_words.mjs"), "--check"], capture_output=True, text=True)
        self.assertEqual(done.returncode, 0, done.stdout + done.stderr)


class Items(unittest.TestCase):
    DIO = {"brand": "Honda", "model": "Dio BS-4", "color": "Red"}

    def best(self, part, names, side="", job=None):
        items = [{"item_name": n, "item_group": g, "price": 1, "stock": 1} for n, g in names]
        return [i["item_name"] for i in book.best(items, book.ways_for(part), job or self.DIO, side)]

    def test_colour_model_version(self):
        names = [("COVER SET FR(WL) BLACK DIO BS IV", "Honda Genuine"), ("COVER SET FR(WL) RED DIO BS VI", "Honda Genuine"),
                 ("COVER SET FR(WL) RED ACTIVA", "Honda Genuine"), ("COVER SET FR(WL) RED DIO BS IV", "Honda Genuine")]
        got = self.best("Headlight cowling", names)
        self.assertEqual(got[0], "COVER SET FR(WL) RED DIO BS IV")
        self.assertNotIn("COVER SET FR(WL) RED ACTIVA", got)

    def test_a_small_piece_is_not_the_part(self):
        """Only a piece that has the part's name in it."""
        for part, piece, real in (
                ("Brake cable", "45456-KWP-910 - SPRING BRAKE CABLE END - DIO 110", "DIO FRONT BRAKE CABLE LEFT"),
                ("Fork cover", "90102-KPL-900 - SCREW FORK COVER - DIO HET 110 NEW 2015", "DIO FORK COVER SET"),
                ("Battery", "50330-KZK-E00 - TRAY COMP BATTERY - DIO LED BS IV", "BATTERY - YTZ5S - 12V-5Ah / 10HR"),
                ("Seat", "35190-KWP-H01 - SWITCH ASSY SEAT OPENER - DIO DX", "SEAT ASSY - HONDA"),
                ("Seat cover", "83640-KZK-E00 - COVER SEAT LOCK CABLE - DIO LED BS IV", "SEAT COVER - DIO (BIJJAN)"),
                ("Engine cover", "53250-KZK-D20ZA - COVER COMP RR HANDLE (TO ALL CLRS) - DIO BS IV", "11341-KSP-910 - COVER L CRANK CASE - SHINE"),
                ("Handle switch", "KEY SWITCH SET (BODY PANAL LOCK) - DIO", "SWITCH SET DIO"),
                ("Front brake disc", "53219-K0L-D10 - STEM SUB ASSY STEERING (DISK FR. BRAKE)", "45251-KRY-971 - DISK FR.BRAKE"),
                ("Grab rail", "77301-KVT-900 - COVER RR GRIP - DIO BS IV", "77300-KZK-900ZC - GRIP RR GRAY - DIO 110"),
                ("Front tube", "FORK INNER TUBE", "INNER TUBE"),
                ("Chain and sprocket set", "TIMING CHAIN GUARD SET (KILOMILES) - DIO 110 HET", "CHAIN SPROCKET KIT - SHINE")):
            with self.subTest(part):
                self.assertEqual(self.best(part, [(piece, "Honda Genuine"), (real, "Honda Genuine")]), [real])

    def test_side(self):
        names = [("COVER R FLOOR SIDE RED DIO", "Honda Genuine"), ("COVER L FLOOR SIDE RED DIO", "Honda Genuine")]
        self.assertEqual(self.best("Floor side panel", names, "L"), ["COVER L FLOOR SIDE RED DIO"])
        self.assertEqual(book.side_of("MIRROR LH DIO"), "L")
        self.assertEqual(book.side_of("GRIP R L"), "")

    def test_the_names_of_bike_lists(self):
        """A bike that filled itself in is called 'Dio 110 On Light, Matt Gray', not 'Dio BS-4, Grey'."""
        for model, year, chassis, bs in (("Dio BS-4", "", "", "4"), ("Dio 110 On Light", "", "", "4"), ("Dio DX", "", "", "4"), ("Dio 110 Two Tone", "2015", "", "3"),
                                         ("Dio 110 DX", "2019", "ME4JF39RMKW000001", "4"), ("Dio 110 DX", "2021", "", "6"), ("DIO DLX", "", "", "6"),
                                         ("Dio 110 DX", "", "ME4JF98FKNW000001", "6"), ("Dio", "", "", ""), ("Pulsar 150", "2018", "", "")):
            self.assertEqual(book.bs_version({"model": model, "year": year, "chassis": chassis}), bs, (model, year, chassis))
        names = [("COVER SET FR MATT GREY DIO BS VI", "Honda Genuine"), ("COVER SET FR RED DIO BS IV", "Honda Genuine"), ("COVER SET FR MATT GRAY DIO BS IV", "Honda Genuine")]
        self.assertEqual(self.best("Headlight cowling", names, job={"brand": "Honda", "model": "Dio 110 On Light", "color": "Matt Gray"})[0], names[2][0])

    def test_model_word(self):
        for said, word in (("Dio BS-4", "DIO"), ("CD 110 Dream", "DREAM"), ("Gixxer SF", "GIXXER"), ("", "")):
            self.assertEqual(book.model_word(said), word)

    def test_reader(self):
        self.assertIsNone(book.read_lines({"lines": "x"}))
        self.assertIsNone(book.read_lines(None))
        got = book.read_lines({"lines": [{"row": "2", "name": "Mirror", "side": "X", "work": "eat", "qty": 500, "price": "1,200"}, {"row": None}]})
        self.assertEqual(got, [{"row": 2, "said": "", "name": "Mirror", "side": "", "work": "new", "qty": 99, "price": 1200.0, "sure": True}])
        self.assertNotIn("{{", book.prompt(self.DIO))


class KnownBike(unittest.TestCase):
    def test_numbers(self):
        for said in ("BHZ-4410", "bhz 4410", "SP BHZ-4410", "SPBHZ4410", "WP BHZ 4410"):
            self.assertEqual(book.plate_key(said), "BHZ4410", said)
        for said, key in (("SPA-1234", "SPA1234"), ("116-4811", "1164811"), ("UP JI-1234", "JI1234"), ("", ""), (None, "")):
            self.assertEqual(book.plate_key(said), key, said)
        self.assertEqual([book.plate_said(x) for x in ("spbhz4410", "1164811", "JI 1234", "")], ["BHZ-4410", "116-4811", "JI-1234", ""])
        self.assertEqual(book.chassis_key("me4jf39-cdkt1O34I6"), "ME4JF39CDKT103416")
        for chassis, year in (("ME4JF39RMKW000001", "2019"), ("ME4JF98FKTW000001", "2026"), ("MD2A11CZ9KCA00001", ""), ("KW000001", ""), ("", "")):
            self.assertEqual(book.chassis_year(chassis), year, chassis)

    def test_first_mobile(self):
        self.assertEqual(book.first_mobile("", "0110000343", "0715550101 / 0725550101"), "0715550101")
        self.assertEqual(book.first_mobile(None, "0110000343", ""), "0110000343", "a land line is better than nothing")
        self.assertEqual(book.first_mobile("", None), "")
        for said in ("071 555 0101 072 555 0101", "Nimal 071-5550101 (wife 0725550101)", "071 555 0101 ext 2", "(071) 555 0101, 2", "+94 71 555 0101 72"):
            self.assertEqual(book.mobile(book.first_mobile(said)), "+94715550101", said)
        for said in ("041 225 3343", "200071555010", "0771234", "041 225 3343 / 011 255 5555"):
            self.assertEqual(book.mobile(book.first_mobile(said)), "", said)

    USED = {"plate": "BHZ4410", "brand": "Honda", "model": "Dio 110 DX", "chassis": "ME4JF39RMKW000001"}

    def test_owner_is_the_one_of_the_last_day(self):
        def place(where, when, name, **more):
            return {**self.USED, "from": where, "when": when, "customer": {"name": name, "phone": "1", "address": ""}, **more}
        sale, used, job = place("sale", "2025-12-10", "First"), place("used", "2026-04-01", "Second", bought="2026-03-01"), place("job", "2026-06-01", "Third")
        self.assertEqual([book.known_bike(x)["customer"]["name"] for x in ([sale], [used, sale], [job, used, sale])], ["First", "Second", "Third"])
        got = book.known_bike([{**self.USED, "from": "stock", "bought": "9999"}, sale])
        self.assertEqual((got["customer"]["name"], got["from"], got["when"]), ("", "stock", ""), "we bought it back: nobody's")
        got = book.known_bike([{**self.USED, "from": "list", "bought": "2026-03-01"}, sale])
        self.assertEqual((got["customer"]["name"], got["from"]), ("", "list"))
        got = book.known_bike([place("used", "2026-04-01", "", bought=""), sale])
        self.assertEqual((got["customer"]["name"], got["from"]), ("", "used"), "sold on to a walk-in customer: not the first buyer's any more")

    def test_gaps_are_filled_from_the_next_place(self):
        got = book.known_bike([{"from": "list", **self.USED}, {"from": "sale", "engine": "JF39E1", "model": "DIO DLX", "color": "Red"}], "SP BHZ-4410")
        self.assertEqual((got["model"], got["engine"], got["color"], got["plate"], got["sure"]), ("Dio 110 DX", "JF39E1", "Red", "BHZ-4410", True))

    def test_the_owner_that_a_list_names(self):
        owner = {"name": "Owner", "phone": "0715550101", "address": ""}
        listed = {"from": "list", "plate": "BHZ-4410", "model": "DIO", "customer": owner}
        got = book.known_bike([listed], "BHZ4410")
        self.assertEqual((got["customer"], got["from"], got["when"], got["sure"]), (owner, "list", "", True))
        came = {"from": "job", "when": "2026-05-01", "plate": "BHZ-4410", "customer": {"name": "Next", "phone": "", "address": ""}}
        self.assertEqual(book.known_bike([came, listed])["customer"]["name"], "Next", "who came with it last is asked first")
        self.assertEqual(book.known_bike([{**listed, "customer": {}}])["customer"]["name"], "")

    def test_a_nought_in_a_list_is_no_answer(self):
        for said in ("0", "00", " 0 ", "-", "--", "N/A", "na", "nil", "None", "Unknown", "", None, 0):
            self.assertEqual(book.told(said), "", said)
        for said in ("ME4JF39CDKT900001", "0771234567", "Nalin", "0A", "Nil Perera", "සුනිල්"):
            self.assertEqual(book.told(said), said)
        got = book.known_bike([{"from": "list", "plate": "BHZ-4410", "model": "DIO", "chassis": "0", "engine": "0", "customer": {"name": "Owner", "phone": "0", "address": "-"}}, {"from": "list", "engine": "JF39E1"}])
        self.assertEqual((got["chassis"], got["engine"], got["customer"]), ("", "JF39E1", {"name": "Owner", "phone": "", "address": ""}))

    def test_make_and_model(self):
        for said, both in (("HONDA DIO BS6", ("Honda", "DIO BS6")), ("Honda - Dio 110", ("Honda", "Dio 110")), ("tvs/ntorq", ("TVS", "ntorq")), ("PULSAR 150", ("Bajaj", "PULSAR 150")),
                           ("Dio", ("Honda", "Dio")), ("HONDA", ("Honda", "")), ("KTM DUKE 200", ("", "KTM DUKE 200")), ("", ("", "")), (None, ("", ""))):
            self.assertEqual(book.make_and_model(said), both)

    def test_same_name(self):
        self.assertTrue(book.same_name("Mr. K. Perera", "MR K PERERA"))
        self.assertTrue(book.same_name("සුනිල් පෙරේරා", "සුනිල්  පෙරේරා"))
        self.assertFalse(book.same_name("K. Perera", "K. Silva"))
        self.assertFalse(book.same_name("", "") or book.same_name("123", "456"), "no letters is no name")

    def test_non_genuine_is_not_genuine(self):
        for group, is_it in (("Honda Genuine", True), ("GENUINE PARTS", True), ("NON GENUINE", False), ("Non-Genuine Honda", False), ("Not genuine", False), ("Magnum", False)):
            self.assertIs(book.is_genuine(group, "Genuine"), is_it, group)
        self.assertFalse(book.is_genuine("Honda Genuine", ""))

    def test_two_numbers_that_do_not_go_together_are_not_sure(self):
        seen = [{"from": "list", **self.USED}]
        for plate, chassis, sure in (("BHZ-4410", "", True), ("BHZ-4410", "ME4JF39RMKW000001", True), ("BHZ-4410", "W000001", True), ("", "ME4JF39RMKW000001", True),
                                     ("BHZ-4411", "ME4JF39RMKW000001", False), ("BHZ-4410", "ME4JF39RMKW000002", False)):
            self.assertIs(book.known_bike(seen, plate, chassis)["sure"], sure, (plate, chassis))
        self.assertIs(book.known_bike(seen, "", "000001", sure=False)["sure"], False)
        self.assertEqual(book.known_bike([]), {})


if __name__ == "__main__":
    unittest.main()
