frappe.ui.form.on("Repair Book Settings", {
	setup(frm) {
		const of_company = () => ({ filters: { company: frm.doc.company, is_group: 0 } });
		frm.set_query("warehouse", of_company);
		frm.set_query("cost_center", of_company);
		for (const field of ["labour_item", "outside_item"]) frm.set_query(field, () => ({ filters: { is_stock_item: 0, is_sales_item: 1, disabled: 0 } }));
	},
	refresh(frm) {
		frm.add_custom_button(__("Open the Repair Book"), () => window.open("/repair-book"));
	},
});
