import type { Metadata } from "next";

import WorkProfile from "@/components/profile/workProfile/WorkProfile";
import { queryMyAttendance } from "@/lib/attendance-query";
import { requireCurrentUser } from "@/lib/current-user";
import type { WorkAttendanceApiResponse } from "@/types/attendanceType";

export const metadata: Metadata = {
  title: "ประวัติการลงเวลาปฏิบัติงาน | YTH",
  description:
    "ตรวจสอบประวัติการลงเวลาเข้า-ออกงานตามช่วงวันที่ และสั่งพิมพ์รายงาน โรงพยาบาลยางตลาด",
};

export const dynamic = "force-dynamic";

function getCurrentMonthRange(): { startDate: string; endDate: string } {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const lastDay = new Date(year, now.getMonth() + 1, 0).getDate();
  return {
    startDate: `${year}-${month}-01`,
    endDate: `${year}-${month}-${String(lastDay).padStart(2, "0")}`,
  };
}

export default async function WorkProfilePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const { user } = await requireCurrentUser(locale);
  const { startDate, endDate } = getCurrentMonthRange();

  let initialData: WorkAttendanceApiResponse | undefined;

  try {
    initialData = await queryMyAttendance({
      acId: user.ac_id,
      startDate,
      endDate,
      page: 1,
      pageSize: 10,
    });
  } catch (error) {
    console.error("[WORK_PROFILE_PAGE_ERROR]", error);
  }

  const ownerName =
    [user.ac_pname, user.ac_fname, user.ac_lname].filter(Boolean).join(" ") ||
    user.ac_username ||
    undefined;

  return (
    <WorkProfile
      initialData={initialData}
      initialStartDate={startDate}
      initialEndDate={endDate}
      ownerName={ownerName}
    />
  );
}
