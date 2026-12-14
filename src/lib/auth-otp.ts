import { supabase } from "@/integrations/supabase/client";

export async function sendSignupOtp(email: string) {
  return supabase.auth.resend({
    type: "signup",
    email: email.trim(),
  });
}

export async function verifySignupOtp(email: string, token: string) {
  return supabase.auth.verifyOtp({
    email: email.trim(),
    token,
    type: "signup",
  });
}

export async function sendRecoveryOtp(email: string) {
  return supabase.auth.resetPasswordForEmail(email.trim());
}

export async function verifyRecoveryOtp(email: string, token: string) {
  return supabase.auth.verifyOtp({
    email: email.trim(),
    token,
    type: "recovery",
  });
}

export async function sendPasswordlessOtp(email: string) {
  return supabase.auth.signInWithOtp({
    email: email.trim(),
    options: { shouldCreateUser: false },
  });
}

export async function verifyPasswordlessOtp(email: string, token: string) {
  return supabase.auth.verifyOtp({
    email: email.trim(),
    token,
    type: "email",
  });
}
