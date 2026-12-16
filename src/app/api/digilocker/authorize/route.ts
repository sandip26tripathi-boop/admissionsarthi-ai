import { NextRequest, NextResponse } from "next/server";
import { getServerEnv } from "@/lib/env";

export async function GET(request: NextRequest) {
  const { digilockerClientId, digilockerRedirectUri, appUrl } = getServerEnv();

  if (!digilockerClientId) {
    return NextResponse.json({
      configured: false,
      message:
        "DIGILOCKER_CLIENT_ID is not configured yet. Add API Setu DigiLocker credentials in Vercel Environment Variables to enable live OAuth fetch.",
    });
  }

  const state = request.nextUrl.searchParams.get("state") ?? "sarthi_dl_auth";
  const authUrl = new URL("https://digilocker.meripehchaan.gov.in/public/oauth2/1/authorize");
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("client_id", digilockerClientId);
  authUrl.searchParams.set("redirect_uri", digilockerRedirectUri);
  authUrl.searchParams.set("state", state);

  if (request.nextUrl.searchParams.get("redirect") === "1") {
    return NextResponse.redirect(authUrl.toString());
  }

  return NextResponse.json({
    configured: true,
    authorizeUrl: authUrl.toString(),
    callbackUrl: `${appUrl}/api/digilocker/callback`,
  });
}
