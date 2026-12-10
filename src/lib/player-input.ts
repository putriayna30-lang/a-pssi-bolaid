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

export async function hashIdentity(nik: string) {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(nik));
  return Array.from(new Uint8Array(hash), (value) => value.toString(16).padStart(2, "0")).join("");
}