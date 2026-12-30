from frappe.model.document import Document


class RepairBookJob(Document):
	"""One damaged bike of the repair book (/repair-book). The page writes it through repair_book.api; the desk only shows
	it. "data" is the whole job as the page keeps it, the other fields are made from it at every save."""
