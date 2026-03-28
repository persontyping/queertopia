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
  const next = getSafeNextPath(searchParams.get("next"), "/dashboard");

  if (tokenHash) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: "invite",
    });

    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=invite_accept_failed`);
}
