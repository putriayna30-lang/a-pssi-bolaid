import { beforeEach, describe, expect, it, vi } from "vitest";
import { attendanceInput, hashIdentity, registrationInput } from "@/lib/player-input";

const mocks = vi.hoisted(() => ({
  read: vi.fn(),
  save: vi.fn(),
  signup: vi.fn(),
  getUser: vi.fn(),
  roles: vi.fn(),
  rpc: vi.fn(),
}));
vi.mock("@/lib/player.functions", () => ({
  readPlayerWorkspace: mocks.read,
  savePlayerAttendance: mocks.save,
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: { signUp: mocks.signup, getUser: mocks.getUser },
    from: () => ({ select: () => ({ eq: () => ({ eq: mocks.roles }) }) }),
    rpc: mocks.rpc,
  },
}));
import {
  createCompetition,
  fetchPlayerProfile,
  registerAccount,
  registerPlayer,
  syncFieldAttendanceBatch,
  mapPlayerProfile,
  verifyFootballId,
  submitReviewDecision,
  type PlayerWorkspaceData,
} from "@/lib/data-adapter";

const account = {
  fullName: "Atlet Uji",
  email: "atlet@example.com",
  password: "football-123",
  phone: "08123456789",
  nik: "1234567890123456",
  nisn: "",
  birthDate: "2008-03-14",
  birthPlace: "Jakarta",
  gender: "L",
};
const empty: PlayerWorkspaceData = {
  profile: { full_name: "Atlet Uji", city: null, province: null },
  identity: null,
  rosters: [],
  sessions: [],
  attendance: [],
  assessments: [],
  matches: [],
};
beforeEach(() => {
  vi.clearAllMocks();
});
describe("Identitas produksi", () => {
  it("menolak review admin tanpa permohonan verifikasi resmi sebelum penulisan", async () => {
    await expect(
      submitReviewDecision({
        applicationId: "request-1",
        organizationId: "org-1",
        reviewerRole: "admin",
        applicantType: "organization",
        decision: "verified",
      }),
    ).rejects.toThrow("Review admin memerlukan permohonan verifikasi resmi.");
    expect(mocks.rpc).not.toHaveBeenCalled();
    expect(mocks.getUser).not.toHaveBeenCalled();
  });
  it("tidak mengganti identitas kosong dengan pemain contoh", async () => {
    mocks.read.mockResolvedValue(empty);
    expect(await fetchPlayerProfile()).toBeNull();
  });
  it("meneruskan kegagalan database, bukan data pemain contoh", async () => {
    mocks.read.mockRejectedValue(new Error("database offline"));
    await expect(fetchPlayerProfile()).rejects.toThrow("database offline");
  });
  it("menampilkan BID pemilik dan status pending dari database", () => {
    expect(
      mapPlayerProfile({
        ...empty,
        identity: {
          id: "ca949fb1-ae61-4bbf-a267-a801126cf124",
          bid_number: "BID-ATLET-UJI",
          birth_date: "2008-03-14",
          primary_position: null,
          preferred_foot: null,
          status: "pending",
        },
      }),
    ).toMatchObject({
      name: "Atlet Uji",
      footballId: "BID-ATLET-UJI",
      status: "pending",
      org: "Belum ada afiliasi",
    });
  });
  it("menyimpan hash NIK, bukan NIK mentah, saat signup", async () => {
    mocks.signup.mockResolvedValue({
      data: { session: null, user: { id: "new-user" } },
      error: null,
    });
    await registerPlayer(account);
    const input = mocks.signup.mock.calls[0]?.[0];
    expect(input.options.data.nik_hash).toBe(await hashIdentity(account.nik));
    expect(JSON.stringify(input)).not.toContain(account.nik);
    expect(input.options.data.registration_role).toBe("player");
  });
  it("mengirim metadata pendaftaran orang tua tanpa self-assign role staf", async () => {
    mocks.signup.mockResolvedValue({
      data: { session: null, user: { id: "new-user" } },
      error: null,
    });
    await registerAccount("parent", { ...account, relationship: "Ibu" });
    const signupInput = mocks.signup.mock.calls[0]?.[0];
    expect(signupInput.options.data).toMatchObject({
      registration_role: "parent",
      full_name: account.fullName,
      phone: account.phone,
      guardian_nik_hash: await hashIdentity(account.nik),
      relationship: "Ibu",
    });
    expect(JSON.stringify(signupInput)).not.toContain(account.nik);
  });
  it.each(["coach", "academy", "referee", "competition"] as const)(
    "menolak pendaftaran self-service untuk role staf %s",
    async (role) => {
      await expect(registerAccount(role, account)).rejects.toThrow("persetujuan operator");
      expect(mocks.signup).not.toHaveBeenCalled();
    },
  );
  it("memverifikasi BID publik melalui hasil minimal tanpa data pribadi", async () => {
    mocks.rpc.mockResolvedValue({
      data: [{ bid_number: "BID-ATLET-UJI", status: "verified" }],
      error: null,
    });
    await expect(verifyFootballId(" bid-atlet-uji ")).resolves.toEqual({
      footballId: "BID-ATLET-UJI",
      status: "verified",
    });
    expect(mocks.rpc).toHaveBeenCalledWith("verify_public_football_id", {
      p_bid_number: "BID-ATLET-UJI",
    });
  });
  it("menyimpan persetujuan wali ke relasi yang dipilih melalui satu RPC", async () => {
    mocks.rpc.mockResolvedValue({
      data: { success: true, evidence_hash: "a".repeat(64), signed_at: "2026-12-12T10:00:00Z" },
      error: null,
    });
    const { submitGuardianConsent } = await import("@/lib/data-adapter");

    await expect(
      submitGuardianConsent({
        guardianshipId: "guardian-child-2",
        title: "Persetujuan wali",
        guardianName: "Nama Wali",
        medical: true,
        media: true,
        safeguarding: true,
      }),
    ).resolves.toMatchObject({ success: true, evidenceHash: "a".repeat(64) });

    expect(mocks.rpc).toHaveBeenCalledWith(
      "submit_guardian_consent",
      expect.objectContaining({
        p_guardianship_id: "guardian-child-2",
        p_guardian_name: "Nama Wali",
      }),
    );
  });
  it("tidak menganggap konfirmasi email sebagai sesi aktif", async () => {
    mocks.signup.mockResolvedValue({
      data: { session: null, user: { id: "new-user" } },
      error: null,
    });
    expect((await registerPlayer(account)).session).toBeNull();
  });
  it("menolak NIK yang bukan 16 digit", () => {
    expect(registrationInput.safeParse({ ...account, nik: "123" }).success).toBe(false);
  });
});
describe("Pendaftaran turnamen", () => {
  it("mengirim null untuk argumen opsional agar signature RPC tetap cocok", async () => {
    mocks.rpc.mockResolvedValue({
      data: { competition_id: "competition-1", name: "Turnamen U-10" },
      error: null,
    });
    await createCompetition({
      name: "Turnamen U-10",
      ageCategory: "KU-10",
      startDate: "2027-01-01",
      endDate: "2027-01-02",
    });
    expect(mocks.rpc).toHaveBeenCalledWith(
      "create_competition",
      expect.objectContaining({
        _registration_open_at: null,
        _registration_close_at: null,
        _format: null,
        _team_capacity: null,
        _half_duration_minutes: null,
        _ball_size: null,
        _substitution_rule: null,
        _primary_venue: null,
        _secondary_venue: null,
      }),
    );
  });
  it("menolak respons RPC kompetisi tanpa ID draf", async () => {
    mocks.rpc.mockResolvedValue({ data: { name: "Draf Uji" }, error: null });
    await expect(
      createCompetition({
        name: "Draf Uji",
        ageCategory: "KU-15",
        startDate: "2027-01-01",
        endDate: "2027-01-02",
      }),
    ).rejects.toThrow("Database tidak mengembalikan ID draf kompetisi.");
  });
});
describe("Presensi nyata", () => {
  it("menolak ID contoh sebelum penulisan", () => {
    expect(
      attendanceInput.safeParse({
        sessionId: "SES-2026-1210",
        footballId: "BID-ATLET",
        status: "hadir",
      }).success,
    ).toBe(false);
  });
  it("menolak status di luar hadir, izin, sakit", () => {
    expect(
      attendanceInput.safeParse({
        sessionId: "ca949fb1-ae61-4bbf-a267-a801126cf124",
        footballId: "ca949fb1-ae61-4bbf-a267-a801126cf125",
        status: "present",
      }).success,
    ).toBe(false);
  });
  it("tidak mengakui sinkronisasi yang gagal", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: { id: "atlet" } }, error: null });
    mocks.roles.mockResolvedValue({ data: [{ role: "player" }], error: null });
    mocks.save.mockRejectedValue(new Error("forbidden"));
    await expect(
      syncFieldAttendanceBatch([
        {
          sessionId: "ca949fb1-ae61-4bbf-a267-a801126cf124",
          personId: "ca949fb1-ae61-4bbf-a267-a801126cf125",
          kind: "checkin",
          label: "Presensi",
          timestamp: 0,
        },
      ]),
    ).rejects.toThrow("forbidden");
  });
  it("mengirim UUID asli dengan status hadir saat antrean dipulihkan", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: { id: "atlet" } }, error: null });
    mocks.roles.mockResolvedValue({ data: [{ role: "player" }], error: null });
    mocks.save.mockResolvedValue({ success: true });
    const item = {
      sessionId: "ca949fb1-ae61-4bbf-a267-a801126cf124",
      personId: "ca949fb1-ae61-4bbf-a267-a801126cf125",
      kind: "checkin",
      label: "Presensi",
      timestamp: 0,
    };
    expect(await syncFieldAttendanceBatch([item])).toEqual({ success: true, count: 1 });
    expect(mocks.save).toHaveBeenCalledWith({
      data: {
        sessionId: item.sessionId,
        footballId: item.personId,
        status: "hadir",
        offline: true,
      },
    });
  });
  it("mempertahankan kategori sakit saat sinkronisasi offline", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: { id: "atlet" } }, error: null });
    mocks.roles.mockResolvedValue({ data: [{ role: "player" }], error: null });
    mocks.save.mockResolvedValue({ success: true });
    await syncFieldAttendanceBatch([
      {
        sessionId: "ca949fb1-ae61-4bbf-a267-a801126cf124",
        personId: "ca949fb1-ae61-4bbf-a267-a801126cf125",
        kind: "leave",
        attendanceStatus: "sakit",
        label: "Izin",
        timestamp: 0,
      },
    ]);
    expect(mocks.save).toHaveBeenCalledWith({
      data: {
        sessionId: "ca949fb1-ae61-4bbf-a267-a801126cf124",
        footballId: "ca949fb1-ae61-4bbf-a267-a801126cf125",
        status: "sakit",
        offline: true,
      },
    });
  });
});
