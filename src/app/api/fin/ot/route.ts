import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";

import { finDb } from "@/db/fin";
import { finOt } from "@/db/fin-schema";
import { getCurrentUserProfile } from "@/lib/current-user";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getCurrentUserProfile();
    if (!user) {
      return NextResponse.json(
        { success: false, message: "ไม่พบข้อมูลผู้ใช้งาน หรือเซสชันหมดอายุ" },
        { status: 401 },
      );
    }

    const rows = await finDb
      .select()
      .from(finOt)
      .where(eq(finOt.userId, user.ac_id))
      .orderBy(desc(finOt.gMonth), desc(finOt.otId));

    return NextResponse.json({
      success: true,
      message: "ดึงข้อมูลค่าตอบแทน (OT) สำเร็จ",
      data: rows,
      profile: {
        ac_id: user.ac_id,
        ac_pname: user.ac_pname,
        ac_fname: user.ac_fname,
        ac_lname: user.ac_lname,
        dep_name: user.dep_name,
        ps_name: user.ps_name,
      },
    });
  } catch (error) {
    console.error("[GET /api/fin/ot ERROR]", error);
    return NextResponse.json(
      {
        success: false,
        message: "ไม่สามารถเชื่อมต่อฐานข้อมูลค่าตอบแทนได้ในขณะนี้",
      },
      { status: 500 },
    );
  }
}
