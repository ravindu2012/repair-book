import re

import frappe
from frappe.model import no_value_fields
from frappe.model.document import Document

OUTSIDE = "REPAIR-PART"
# by which words the fields of a list of bikes are known, when nobody chose them
LIST_WORDS = {"plate": r"regist?ration (?:n(?:o|umber)\b|mark)|reg(?:istration)?\.? ?n(?:o|umber)|number plate|licen[cs]e plate|plate|(?:bike|vehicle) n(?:o|umber)|^registration$",
	"model": r"model", "chassis": r"chassis|frame n|\bvin\b", "engine": r"engine n|^engine$"}
OURS = ("company", "customer", "posting_date", "due_date", "update_stock", "cost_center", "ignore_pricing_rule", "remarks", "apply_discount_on",
	"discount_amount", "additional_discount_percentage", "is_pos", "is_return", "amended_from", "customer_name", "customer_type", "mobile_no")


class RepairBookSettings(Document):
	"""All that belongs to one shop: its company, the Items of a repair bill, the head of its papers, its Claude key."""

	def validate(self):
		for field in ("warehouse", "cost_center"):
			if self.get(field) and frappe.db.get_value(self.meta.get_options(field), self.get(field), "company") != self.company:
				frappe.throw(f"{self.meta.get_label(field)}: {self.get(field)} is not of {self.company}.")
		if not self.usual_cost_center():
			frappe.throw(f"Choose the Cost Center: {self.company} has no usual one, and a bill needs it.")
		if not self.outside_item:
			self.outside_item = self.make_outside_item()
		for field in ("labour_item", "outside_item"):
			if frappe.db.get_value("Item", self.get(field), "is_stock_item"):
				frappe.throw(f"{self.meta.get_label(field)}: {self.get(field)} is a stock Item. Choose one that is not kept in stock.")
		self.check_bike_list()
		for row in self.extra_fields:
			self.check_extra_field(row)
		if self.logo and self.logo.startswith("/private/"):
			self.logo = self.public_logo()

	def check_bike_list(self):
		"""The fields of the list of bikes: those that nobody chose are found by their names."""
		names = ("plate", "customer", "model", "chassis", "engine")
		if not self.bike_list:
			self.update({f"list_{what}": None for what in names})
			return
		meta = frappe.get_meta(self.bike_list)
		if meta.issingle or meta.istable or meta.is_virtual:
			frappe.throw(f"List of Bikes: {self.bike_list} is not a list with one record for each bike.")
		if self.has_value_changed("bike_list") and not self.is_new():
			for what in names:   # the fields of the list before
				if self.get(f"list_{what}") and not self.of(meta, self.get(f"list_{what}")):
					self.set(f"list_{what}", None)
		for what in names:
			field = f"list_{what}"
			if not self.get(field):
				self.set(field, self.guess(meta, what))
			elif not self.of(meta, self.get(field)):
				frappe.throw(f"{self.meta.get_label(field)}: {self.bike_list} has no field {self.get(field)}.")
		if not self.list_plate:
			frappe.throw(f"Choose which field of {self.bike_list} has the bike number.")
		if self.list_customer and (self.list_customer == "name" or meta.get_field(self.list_customer).options != "Customer"):
			frappe.throw(f"{self.meta.get_label('list_customer')}: {self.list_customer} is not a link to Customer.")

	@staticmethod
	def of(meta, field) -> bool:
		return field == "name" or bool(meta.has_field(field) and meta.get_field(field).fieldtype not in no_value_fields)

	@staticmethod
	def guess(meta, what) -> str | None:
		fields = [df for df in meta.fields if df.fieldtype not in no_value_fields]
		if what == "customer":
			return next((df.fieldname for df in fields if df.fieldtype == "Link" and df.options == "Customer"), None)
		texts = [df for df in fields if df.fieldtype in ("Data", "Link", "Select", "Small Text", "Autocomplete", "Read Only") and df.options != "Customer"]
		return next((df.fieldname for df in texts if re.search(LIST_WORDS[what], str(df.label or "").strip(), re.I)
			or re.search(LIST_WORDS[what], df.fieldname.replace("custom_", "").replace("_", " "), re.I)), None)

	def check_extra_field(self, row):
		meta, where = frappe.get_meta(row.on_form), f"More Fields, row {row.idx}"
		if not self.of(meta, row.field) or row.field == "name":
			frappe.throw(f"{where}: the {row.on_form} has no field {row.field}.")
		if row.field in OURS:
			frappe.throw(f"{where}: the repair book fills in {row.field} itself.")
		df = meta.get_field(row.field)
		if row.what == "Bike in the list":
			if not self.bike_list or df.fieldtype != "Link" or df.options != self.bike_list:
				frappe.throw(f"{where}: {row.field} is not a link to the list of bikes.")
		elif row.what == "Fixed value":
			if not row.value:
				frappe.throw(f"{where}: write the value.")
			if df.fieldtype == "Select" and row.value not in (df.options or "").split("\n"):
				frappe.throw(f"{where}: {row.field} can only be one of: {', '.join(filter(None, (df.options or '').split(chr(10))))}.")
			if df.fieldtype == "Link" and not frappe.db.exists(df.options, row.value):
				frappe.throw(f"{where}: there is no {df.options} {row.value}.")

	def usual_cost_center(self) -> str | None:
		"""The one chosen here, else the usual one of the company, else the only one it has."""
		if self.cost_center:
			return self.cost_center
		of_company = frappe.get_all("Cost Center", {"company": self.company, "is_group": 0, "disabled": 0}, pluck="name")
		usual = frappe.db.get_value("Company", self.company, "cost_center")
		return usual if usual in of_company else of_company[0] if len(of_company) == 1 else None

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
