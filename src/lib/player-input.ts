import { z } from "zod";

export const attendanceInput = z.object({
  sessionId: z.string().uuid(),
  footballId: z.string().uuid(),
  status: z.enum(["hadir", "izin", "sakit"]),
  offline: z.boolean().default(false),
});
export type PlayerAttendanceInput = z.input<typeof attendanceInput>;

export const registrationInput = z.object({
  fullName: z.string().trim().min(2).max(200),
  email: z.string().email(),
  password: z.string().min(8),
  phone: z.string().trim().max(30),
  nik: z.string().regex(/^\d{16}$/),
  nisn: z.union([z.literal(""), z.string().regex(/^\d{10}$/)]),
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((date) => {
    const parsed = new Date(date);
    return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date && date >= "1900-01-01" && parsed <= new Date();
  }),
  birthPlace: z.string().trim().min(1).max(200),
  gender: z.enum(["L", "P"]),
});

export const parentRegistrationInput = z.object({
  fullName: z.string().trim().min(2).max(200),
  email: z.string().email(),
  password: z.string().min(8),
  phone: z.string().trim().max(30),
  nik: z.string().regex(/^\d{16}$/, "NIK wali wajib 16 digit angka"),
  relationship: z.enum(["Ayah", "Ibu", "Wali Sah"]),
});

export const coachRegistrationInput = z.object({
  fullName: z.string().trim().min(2).max(200),
  email: z.string().email(),
  password: z.string().min(8),
  phone: z.string().trim().max(30),
  licenseLevel: z.string().min(1, "Pilih lisensi kepelatihan"),
  ktaNumber: z.string().trim().optional(),
  dpdRegion: z.string().trim().min(2, "Provinsi/wilayah DPD wajib diisi"),
});

export const academyRegistrationInput = z.object({
  fullName: z.string().trim().min(2).max(200),
  email: z.string().email(),
  password: z.string().min(8),
  phone: z.string().trim().max(30),
  orgName: z.string().trim().min(3, "Nama SSB/Akademi minimal 3 karakter"),
  city: z.string().trim().min(2, "Kota domisili wajib diisi"),
  province: z.string().trim().min(2, "Provinsi wajib diisi"),
});

export const refereeRegistrationInput = z.object({
  fullName: z.string().trim().min(2).max(200),
  email: z.string().email(),
  password: z.string().min(8),
  phone: z.string().trim().max(30),
  licenseLevel: z.string().min(1, "Pilih lisensi wasit"),
  asprovOrigin: z.string().trim().min(2, "Asal Pengcab/Asprov PSSI wajib diisi"),
});

export const competitionRegistrationInput = z.object({
  fullName: z.string().trim().min(2).max(200),
  email: z.string().email(),
  password: z.string().min(8),
  phone: z.string().trim().max(30),
  organizerName: z.string().trim().min(3, "Nama badan/asosiasi penyelenggara minimal 3 karakter"),
  city: z.string().trim().min(2, "Kota operasional wajib diisi"),
});

export type RegistrableRole = "player" | "parent" | "coach" | "academy" | "referee" | "competition";

export async function hashIdentity(nik: string) {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(nik));
  return Array.from(new Uint8Array(hash), (value) => value.toString(16).padStart(2, "0")).join("");
}