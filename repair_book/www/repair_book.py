"""The page of the repair book, for the tablets in the workshop. Guests go to the login first."""
import json

import frappe

from repair_book import api

no_cache = 1
sitemap = 0


def get_context(context):
    if frappe.session.user == "Guest":
        frappe.local.flags.redirect_location = "/login?redirect-to=%2Frepair-book"
        raise frappe.Redirect(302)   # a lasting one would be kept by the browser and come back after the login
    context.allowed = api.allowed()
    context.ready = context.allowed and api.filled_in()
    context.desk = "System Manager" in frappe.get_roles()
    context.user = frappe.session.user
    if context.ready:
        context.start = json.dumps({**api.start(), "jspdf": "/assets/repair_book/js/lib/jspdf-2.5.1.umd.min.js"}).replace("<", "\\u003c")
        frappe.db.commit()   # the key for the page's own calls is new in this session
    return context
