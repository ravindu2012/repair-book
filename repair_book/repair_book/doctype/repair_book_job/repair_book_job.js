frappe.ui.form.on("Repair Book Job", {
	refresh(frm) {
		frm.disable_save();
		frm.add_custom_button(__("Open in the Repair Book"), () => window.open(`/repair-book#job-${frm.doc.name}-quote`));
		if (frm.doc.sales_invoice) frm.add_custom_button(__("Open the Sales Invoice"), () => frappe.set_route("Form", "Sales Invoice", frm.doc.sales_invoice));
	},
});
