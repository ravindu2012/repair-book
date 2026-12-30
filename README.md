# Repair Book

A book for accident and insurance repairs of motorbikes, for a tablet in the workshop, inside ERPNext 16. It stands alone: no other app than Frappe and ERPNext is needed, nothing of ERPNext is changed.

What staff do at **`/repair-book`** (Sinhala or English, finger, pen or keyboard):

1. Details of the bike and the owner. A bike that was here before fills itself in.
2. Damage: tap the parts, type them, or write with the pen when that is on. The parts of the ERP come with price and stock, those that sell often first.
3. Quotation as a PDF for the insurance company (or an estimate for the customer).
4. What the assessor passed, then the repair as a list to tick, with photos.
5. The final bill: a **draft** Sales Invoice in ERPNext. Somebody of the office looks at it and submits it. The app never submits, and never changes a submitted bill.

Work goes on without internet and is sent later; two tablets can work on the same job.

## Install

On a bench: `bench get-app <address of this repository>`, `bench --site <site> install-app repair_book`. On Frappe Cloud: add the repository as an app of the private bench (the app is at the top of the repository), deploy the bench, then install *Repair Book* on the site. Take a backup of the site first.

The install makes two DocTypes (**Repair Book Job**, **Repair Book Settings**, with the small table *Repair Book Extra Field* in it) and the role **Repair Book User**. Nothing else. To take it away again: uninstall the app from the site; the jobs go with it, the Sales Invoices stay.

## Settings (once, by a System Manager: *Repair Book Settings*)

Until these are filled in, the page only says that it is not ready.

- **Company** and **Labour Item** (an Item that is not kept in stock). For parts from outside, the Item `REPAIR-PART` is made at the first save.
- Price List, Warehouse, Cost Center, Walk-in Customer: may stay as they are.
- **List of Bikes in this ERP**: when the ERP already has a form with one record for each bike (number, customer, model, chassis), name it here. Its fields are found by their names at the save; look at them once. The tablet then fills in the bike and its owner from there, and the bill goes to that customer. Where customers are named by the number of their bike, the name stays open for staff to type. The list itself is only read.
- **More Fields of the Bill**: fields that this ERP added to the Sales Invoice (a type of sale, the bike's number, a link to the bike in the list) or to the Customer, and what the repair book writes into them. A field that the ERP asks for and nobody filled in does not stop the draft: the tablet names it, and ERPNext asks for it when the office submits.
- Taxes: the draft has the sum of the paper. A default tax template is not put on by itself; the office adds it to the draft when the shop's bills have one.
- **Head of the Papers**: shop name, address, phones, logo. Empty lines are not printed.
- Item Group of Whole Bikes, so that bikes are not offered as parts. The word by which the Item Groups of genuine parts are known.
- **Handwriting** (may stay off): with a Claude API key of the shop, what is written with the pen becomes the list of parts. Only the picture of the writing and the model of the bike go to Claude. There is a limit of pictures in a day. When it is off, the page has no lines for the pen: staff tap the parts or type them. When it is on without a key, the writing stays as a picture beside each line and staff tap the part.

Then give the role *Repair Book User* to those who use the book. It opens no desk by itself: a tablet can have its own login with only this role.

## For whoever changes it

- `repair_book/api.py`: what the page may ask of the ERP. `core/job.py`: the same without the ERP (sums, names, which Item fits a part). `reader.py`: the handwriting. `public/js/repair_book/`: the page, plain modules.
- `core/words.json` is made from `words.js`: `node try/make_words.mjs` after every change there.
- Without an ERP: `node --test try/*.test.mjs` and `python -m unittest repair_book.tests.test_job`.
- On a clean TEST site with a company (it makes Items, customers and bills): `bench --site <test site> execute repair_book.tests.site_book.run`, then the browser: `TEST_PASSWORD=... node try/erp_flow.cjs http://<test site>`. With a list of bikes and more fields: `try/erp_list.cjs`, how is written at its top.
