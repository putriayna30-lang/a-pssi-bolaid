import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  resend: vi.fn(),
  verifyOtp: vi.fn(),
  resetPasswordForEmail: vi.fn(),
  signInWithOtp: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      resend: mocks.resend,
      verifyOtp: mocks.verifyOtp,
      resetPasswordForEmail: mocks.resetPasswordForEmail,
      signInWithOtp: mocks.signInWithOtp,
    },
  },
}));

import {
  sendPasswordlessOtp,
  sendRecoveryOtp,
  sendSignupOtp,
  verifyPasswordlessOtp,
  verifyRecoveryOtp,
  verifySignupOtp,
} from "@/lib/auth-otp";

beforeEach(() => vi.clearAllMocks());

describe("native Supabase OTP", () => {
  it("kirim ulang signup OTP", async () => {
    mocks.resend.mockResolvedValue({ data: {}, error: null });
    await sendSignupOtp("  atlet@example.com  ");
    expect(mocks.resend).toHaveBeenCalledWith({ type: "signup", email: "atlet@example.com" });
  });

  it("verifikasi signup memakai tipe signup", async () => {
    mocks.verifyOtp.mockResolvedValue({ data: { session: null }, error: null });
    await verifySignupOtp("atlet@example.com", "123456");
    expect(mocks.verifyOtp).toHaveBeenCalledWith({ email: "atlet@example.com", token: "123456", type: "signup" });
  });

  it("pemulihan memakai tipe recovery", async () => {
    mocks.resetPasswordForEmail.mockResolvedValue({ data: {}, error: null });
    mocks.verifyOtp.mockResolvedValue({ data: { session: {} }, error: null });
    await sendRecoveryOtp("  pemulih@example.com ");
    await verifyRecoveryOtp("pemulih@example.com", "654321");
    expect(mocks.resetPasswordForEmail).toHaveBeenCalledWith("pemulih@example.com");
    expect(mocks.verifyOtp).toHaveBeenCalledWith({ email: "pemulih@example.com", token: "654321", type: "recovery" });
  });

  it("login passwordless tidak membuat user baru", async () => {
    mocks.signInWithOtp.mockResolvedValue({ data: {}, error: null });
    mocks.verifyOtp.mockResolvedValue({ data: { session: {} }, error: null });
    await sendPasswordlessOtp("  lama@example.com ");
    await verifyPasswordlessOtp("lama@example.com", "111111");
    expect(mocks.signInWithOtp).toHaveBeenCalledWith({
      email: "lama@example.com",
      options: { shouldCreateUser: false },
    });
    expect(mocks.verifyOtp).toHaveBeenCalledWith({ email: "lama@example.com", token: "111111", type: "email" });
  });
});
