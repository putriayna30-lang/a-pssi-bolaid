import type { Invoice, InvoiceCategory, RoleKey } from "./boladid-data";

export type ReceivingRole = "apssi" | "pssi" | "admin";

export function isReceivingRole(role: RoleKey): role is ReceivingRole {
  return role === "apssi" || role === "pssi" || role === "admin";
}

export const receivingCategoriesByRole: Record<ReceivingRole, InvoiceCategory[]> = {
  apssi: ["kta", "lisensi"],
  pssi: ["kompetisi", "iuran"],
  admin: ["iuran", "kta", "lisensi", "kompetisi"],
};

export function allowedReceivingCategories(role: ReceivingRole): InvoiceCategory[] {
  return receivingCategoriesByRole[role] ?? ["iuran", "kta", "lisensi", "kompetisi"];
}

// Presentation policy only; database permissions remain governed by RLS.
export function financeMode(role: RoleKey): "receiving" | "payer" {
  return isReceivingRole(role) ? "receiving" : "payer";
}

export function receivingTotals(invoices: readonly Invoice[]) {
  return invoices.reduce((totals, invoice) => {
    if (invoice.status === "paid") totals.received += invoice.amount;
    else {
      totals.outstanding += invoice.amount;
      if (invoice.status === "overdue") totals.overdue += invoice.amount;
    }
    return totals;
  }, { received: 0, outstanding: 0, overdue: 0 });
}