import { NextRequest, NextResponse } from "next/server";
import { getServerEnv } from "@/lib/env";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const error = searchParams.get("error");
  const { digilockerClientId, digilockerClientSecret, digilockerRedirectUri } =
    getServerEnv();

  if (error || !code) {
    return NextResponse.redirect(`${origin}/?digilocker=cancelled`);
  }

  if (!digilockerClientId || !digilockerClientSecret) {
    return NextResponse.redirect(`${origin}/?digilocker=unconfigured`);
  }

  try {
    const tokenRes = await fetch(
      "https://digilocker.meripehchaan.gov.in/public/oauth2/1/token",
      {
        method: "POST",
        signal: AbortSignal.timeout(5000),
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code,
          grant_type: "authorization_code",
          client_id: digilockerClientId,
          client_secret: digilockerClientSecret,
          redirect_uri: digilockerRedirectUri,
        }),
      }
    );

    if (!tokenRes.ok) {
      return NextResponse.redirect(`${origin}/?digilocker=token_error`);
    }

    return NextResponse.redirect(`${origin}/?digilocker=verified`);
  } catch {
    return NextResponse.redirect(`${origin}/?digilocker=error`);
  }
}
