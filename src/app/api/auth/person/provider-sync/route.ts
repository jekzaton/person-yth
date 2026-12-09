import { type NextRequest, NextResponse } from "next/server";

import { AuthError, requireAuth } from "@/lib/auth";
import { syncMophProviderPersonnel } from "@/lib/moph-idp";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth(request);

    if (user.ac_role !== "admin" && user.ac_role !== "member") {
      return NextResponse.json(
        { success: false, message: "ไม่มีสิทธิ์ซิงค์ข้อมูล Provider ID" },
        { status: 403 },
      );
    }

    const result = await syncMophProviderPersonnel();

    return NextResponse.json({
      success: true,
      message: result.message,
      data: result,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.status },
      );
    }
    console.error("[POST /api/auth/person/provider-sync ERROR]", error);
    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "ไม่สามารถตรวจสอบสถานะ Provider ID ได้",
      },
      { status: 500 },
    );
  }
}
