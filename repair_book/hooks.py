app_name = "repair_book"
app_title = "Repair Book"
app_publisher = "Repair Book"
app_description = "Tablet book for accident and insurance repairs of motorbikes: quotation, assessor, repair, draft Sales Invoice"
app_license = "MIT"
required_apps = ["erpnext"]

after_install = "repair_book.install.after_install"

# On purpose: no doc_events, no scheduler_events, no fixtures, nothing on the desk's pages, no overrides of ERPNext code.
