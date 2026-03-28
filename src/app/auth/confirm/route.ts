import { type EmailOtpType } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

import { AUTH_ENABLED } from "@/lib/auth/config";
import { createClient } from "@/lib/supabase/server";

function getSafeNextPath(rawNext: string | null, fallback: string) {
  if (!rawNext || !rawNext.startsWith("/") || rawNext.startsWith("//")) {
    return fallback;
  }
  return rawNext;
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);

  if (!AUTH_ENABLED) {
    return NextResponse.redirect(`${origin}/login?offline=1`);
  }

  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = getSafeNextPath(searchParams.get("next"), "/dashboard");

  if (tokenHash && type) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type,
    });

    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=email_confirm_failed`);
}
