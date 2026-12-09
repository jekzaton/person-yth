import { NextResponse } from "next/server";
import { getCurrentUserProfile } from "@/lib/current-user";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const profile = await getCurrentUserProfile();

    if (!profile) {
      return NextResponse.json(
        { success: false, message: "ไม่พบข้อมูลผู้ใช้งาน หรือเซสชันหมดอายุ" },
        { status: 401 },
      );
    }

    return NextResponse.json({
      success: true,
      message: "ดึงข้อมูลโปรไฟล์สำเร็จ",
      data: profile,
    });
  } catch (error) {
    console.error("[GET /api/auth/profile ERROR]", error);
    return NextResponse.json(
      { success: false, message: "เกิดข้อผิดพลาดในการดึงข้อมูลโปรไฟล์" },
      { status: 500 },
    );
  }
}
