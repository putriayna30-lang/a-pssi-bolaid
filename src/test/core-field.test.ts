import { describe, expect, it } from "vitest";
import { acknowledgeFieldActions, addFieldAction, readFieldQueue, type FieldAction } from "@/lib/field-queue";
import { searchEcosystem } from "@/lib/ecosystem-search";
const pending: FieldAction = { id: "a", personId: "BID-3273-0815-2011", sessionId: "SES-2026-1210", kind: "checkin", label: "Presensi", status: "pending", createdAt: "2026-12-10T07:17:00Z" };
describe("Pencarian lintas ekosistem", () => {
  it("mencari pemain berdasarkan Football ID", () => { expect(searchEcosystem("BID-3273-0815-2011", true).map((item) => item.title)).toEqual(["Rizky Pratama"]); });
  it("mencari SSB berdasarkan nama dan wilayah", () => { expect(searchEcosystem("garuda bandung", true).some((item) => item.title === "SSB Garuda Muda")).toBe(true); });
  it("mencari pelatih berdasarkan nomor KTA", () => { expect(searchEcosystem("KTA-APSSI-32-004812", true).map((item) => item.title)).toEqual(["Dimas Saputra"]); });
  it("mencari jadwal laga", () => { expect(searchEcosystem("arcamanik", true).some((item) => item.group === "Jadwal Laga")).toBe(true); });
  it("mencari dokumen regulasi PSSI", () => { expect(searchEcosystem("safeguarding pssi", true).map((item) => item.title)).toEqual(["Pedoman Child Safeguarding PSSI"]); });
  it("tidak menampilkan daftar pemain internal di pencarian publik", () => { expect(searchEcosystem("Rizky", false)).toEqual([]); });
  it("menghasilkan daftar kosong untuk nama yang tidak ada", () => { expect(searchEcosystem("zzzz-no-result", true)).toEqual([]); });
});
describe("Antrean aktivitas lokal", () => {
  it("memulihkan antrean setelah muat ulang", () => { expect(readFieldQueue(JSON.stringify([pending]))).toEqual([pending]); });
  it("mengabaikan penyimpanan rusak", () => { expect(readFieldQueue("invalid-json")).toEqual([]); expect(readFieldQueue('[{"id":"a"}]')).toEqual([]); });
  it("mencegah presensi ganda pada sesi yang sama", () => { expect(addFieldAction([pending], { ...pending, id: "b" }).map((item) => item.id)).toEqual(["b"]); });
  it("tetap menyimpan antrean ketika jaringan terputus", () => { expect(acknowledgeFieldActions([pending], ["a"], false)[0]?.status).toBe("pending"); });
  it("hanya mengakui aktivitas yang disinkronkan saat online", () => { const queue = [pending, { ...pending, id: "b", sessionId: "other" }]; expect(acknowledgeFieldActions(queue, ["a"], true).map((item) => item.status)).toEqual(["synced", "pending"]); });
});
