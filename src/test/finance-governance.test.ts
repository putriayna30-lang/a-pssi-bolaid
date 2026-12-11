import { describe, expect, it } from "vitest";
import {
  financeMode,
  receivingTotals,
  allowedReceivingCategories,
  receivingCategoriesByRole,
} from "@/lib/finance-governance";

describe("Receiving-only finance workspaces & category separation", () => {
  it("APSSI receives and reconciles instead of paying", () => {
    expect(financeMode("apssi")).toBe("receiving");
  });

  it("PSSI receives and reconciles instead of paying", () => {
    expect(financeMode("pssi")).toBe("receiving");
  });

  it("platform admin receives and reconciles instead of paying", () => {
    expect(financeMode("admin")).toBe("receiving");
  });

  it("keeps player dues in the payer workspace", () => {
    expect(financeMode("player")).toBe("payer");
  });

  it("restricts APSSI receiving categories strictly to KTA and CPD licenses", () => {
    const apssiCats = allowedReceivingCategories("apssi");
    expect(apssiCats).toEqual(["kta", "lisensi"]);
    expect(apssiCats).not.toContain("kompetisi");
    expect(apssiCats).not.toContain("iuran");
  });

  it("restricts PSSI receiving categories strictly to competition and SSB affiliation dues", () => {
    const pssiCats = allowedReceivingCategories("pssi");
    expect(pssiCats).toEqual(["kompetisi", "iuran"]);
    expect(pssiCats).not.toContain("kta");
  });

  it("allows platform admin to monitor all ecosystem categories", () => {
    expect(allowedReceivingCategories("admin")).toEqual(["iuran", "kta", "lisensi", "kompetisi"]);
  });

  it("defines the full receiving category matrix", () => {
    expect(receivingCategoriesByRole.apssi).toEqual(["kta", "lisensi"]);
    expect(receivingCategoriesByRole.pssi).toEqual(["kompetisi", "iuran"]);
  });

  it("includes overdue invoices in outstanding receipts", () => {
    const base = {
      category: "kta" as const,
      title: "KTA",
      dueDate: "2026-12-11",
      recipient: "Anggota",
      biller: "APSSI",
      items: [],
    };
    expect(receivingTotals([
      { ...base, id: "1", amount: 50000, status: "paid" },
      { ...base, id: "2", amount: 75000, status: "overdue" },
      { ...base, id: "3", amount: 25000, status: "pending" },
    ])).toEqual({ received: 50000, outstanding: 100000, overdue: 75000 });
  });
});