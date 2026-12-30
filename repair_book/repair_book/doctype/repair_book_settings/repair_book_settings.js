const LIST = ["plate", "customer", "model", "chassis", "engine"];
/** The fields of some forms, to choose from by their labels. The name stands behind the label: Frappe takes the first of two that look alike. */
async function fields_of(doctypes) {
	const all = new Map();
	for (const doctype of doctypes) {
		await frappe.model.with_doctype(doctype);
		for (const df of frappe.get_meta(doctype).fields) if (!frappe.model.no_value_type.includes(df.fieldtype) && !all.has(df.fieldname)) all.set(df.fieldname, { value: df.fieldname, label: `${__(df.label || df.fieldname)} (${df.fieldname})`, description: doctype });
	}
	return [...all.values()];
}
frappe.ui.form.on("Repair Book Settings", {
	setup(frm) {
		const of_company = () => ({ filters: { company: frm.doc.company, is_group: 0 } });
		frm.set_query("warehouse", of_company);
		frm.set_query("cost_center", of_company);
		frm.set_query("bike_list", () => ({ filters: { issingle: 0, istable: 0 } }));
		for (const field of ["labour_item", "outside_item"]) frm.set_query(field, () => ({ filters: { is_stock_item: 0, is_sales_item: 1, disabled: 0 } }));
	},
	refresh(frm) {
		frm.add_custom_button(__("Open the Repair Book"), () => window.open("/repair-book"));
		frm.trigger("list_fields");
		fields_of(["Sales Invoice", "Customer"]).then((all) => {
			const grid = frm.fields_dict.extra_fields.grid;
			grid.update_docfield_property("field", "options", all);
			grid.refresh();
		});
	},
	bike_list(frm) {
		for (const what of LIST) frm.set_value(`list_${what}`, "");
		frm.trigger("list_fields");
	},
	list_fields(frm) {
		if (!frm.doc.bike_list) return;
		fields_of([frm.doc.bike_list]).then((all) => LIST.forEach((what) => {
			frm.set_df_property(`list_${what}`, "options", all);
			frm.fields_dict[`list_${what}`].set_data(all);   // a field that is drawn already does not take new options by itself
			frm.refresh_field(`list_${what}`);
		}));
	},
});
