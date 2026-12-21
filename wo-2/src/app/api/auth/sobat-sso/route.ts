import { NextRequest, NextResponse } from "next/server";
import {
  exchangeSobatSsoCode,
  SobatSsoError,
  upsertAndMintSupabaseSession,
} from "@/modules/sobat-sso/sobat-sso.service";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const code = typeof body?.code === "string" ? body.code.trim() : "";

    if (!code || code.length < 16) {
      return NextResponse.json(
        { error: "Kode verifikasi SSO tidak valid.", code: "INVALID_CODE" },
        { status: 400 }
      );
    }

    const sobatUser = await exchangeSobatSsoCode(code);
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
      { error: "Terjadi kesalahan saat memproses SSO Sobat-HR." },
      { status: 500 }
    );
  }
}
