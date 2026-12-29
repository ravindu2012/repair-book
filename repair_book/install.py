"""Install: only the role of the book. Everything else is filled in by a person in Repair Book Settings."""
import frappe

ROLE = "Repair Book User"


def after_install():
    """The role opens the book and nothing else. Frappe makes it with the DocType, but with the desk: a tablet's own
    login must not get the desk."""
    if not frappe.db.exists("Role", ROLE):
        frappe.get_doc({"doctype": "Role", "role_name": ROLE, "desk_access": 0}).insert(ignore_permissions=True)
    elif frappe.db.get_value("Role", ROLE, "desk_access"):
        role = frappe.get_doc("Role", ROLE)
        role.desk_access = 0
        role.save(ignore_permissions=True)
