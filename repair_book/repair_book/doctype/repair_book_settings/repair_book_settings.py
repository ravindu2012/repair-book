import frappe
from frappe.model.document import Document

OUTSIDE = "REPAIR-PART"


class RepairBookSettings(Document):
	"""All that belongs to one shop: its company, the Items of a repair bill, the head of its papers, its Claude key."""

	def validate(self):
		for field in ("warehouse", "cost_center"):
			if self.get(field) and frappe.db.get_value(self.meta.get_options(field), self.get(field), "company") != self.company:
				frappe.throw(f"{self.meta.get_label(field)}: {self.get(field)} is not of {self.company}.")
		if not self.outside_item:
			self.outside_item = self.make_outside_item()
		for field in ("labour_item", "outside_item"):
			if frappe.db.get_value("Item", self.get(field), "is_stock_item"):
				frappe.throw(f"{self.meta.get_label(field)}: {self.get(field)} is a stock Item. Choose one that is not kept in stock.")
		if self.logo and self.logo.startswith("/private/"):
			self.logo = self.public_logo()

	def make_outside_item(self) -> str:
		"""An Item for the parts that are bought outside for one repair. The bill line says which part it was."""
		if not frappe.db.exists("Item", OUTSIDE):
			labour = frappe.db.get_value("Item", self.labour_item, ["item_group", "stock_uom", "brand"], as_dict=True)
			# set_name: a Document Naming Rule of the ERP may give every other new Item the next number
			frappe.get_doc({"doctype": "Item", "item_code": OUTSIDE, "item_name": "REPAIR PART - NOT FROM STOCK", "item_group": labour.item_group,
				"stock_uom": labour.stock_uom, "brand": labour.brand, "is_stock_item": 0, "is_sales_item": 1, "is_purchase_item": 0,
				"description": "A part of a repair that was not taken from the stock. The bill line says which."}).insert(set_name=OUTSIDE)
		return OUTSIDE

	def public_logo(self) -> str:
		"""The tablets print the logo, and their login cannot open a private file of these settings: a public copy."""
		file = frappe.get_doc("File", {"file_url": self.logo})
		return frappe.get_doc({"doctype": "File", "file_name": file.file_name, "content": file.get_content(), "is_private": 0,
			"attached_to_doctype": self.doctype, "attached_to_name": self.name, "attached_to_field": "logo"}).insert(ignore_permissions=True).file_url
