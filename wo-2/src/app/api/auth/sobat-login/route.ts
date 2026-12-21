import { NextRequest, NextResponse } from "next/server";
import {
  SobatSsoError,
  upsertAndMintSupabaseSession,
  verifySobatCredentials,
} from "@/modules/sobat-sso/sobat-sso.service";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const email = typeof body?.email === "string" ? body.email.trim() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email dan password Sobat-HR wajib diisi.", code: "MISSING_CREDENTIALS" },
        { status: 400 }
      );
    }

    const sobatUser = await verifySobatCredentials(email, password);
    const session = await upsertAndMintSupabaseSession(sobatUser);

    return NextResponse.json({
      success: true,
      access_token: session.access_token,
      refresh_token: session.refresh_token,
      profile: session.profile,
    });
  } catch (err) {
    if (err instanceof SobatSsoError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status }
      );
    }
    return NextResponse.json(
      { error: "Terjadi kesalahan saat login dengan Sobat-HR." },
      { status: 500 }
    );
  }
}
