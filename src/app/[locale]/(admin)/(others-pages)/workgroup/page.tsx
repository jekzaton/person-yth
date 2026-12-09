import type { Metadata } from "next";

import WorkGroup from "@/components/profile/workGroup/WorkGroup";
import {
  queryDepartmentAttendance,
  type GroupAttendanceApiResponse,
} from "@/lib/attendance-query";
import { requireRole } from "@/lib/current-user";

export const metadata: Metadata = {
  title: "รายงานการลงเวลาปฏิบัติงานประจำแผนก | YTH",
  description:
    "ตรวจสอบและสั่งพิมพ์รายงานการลงเวลาปฏิบัติงานของเจ้าหน้าที่ตามหน่วยงาน/แผนก โรงพยาบาลยางตลาด",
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

export default async function WorkGroupPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  // จำกัดสิทธิ์เฉพาะ admin และ member เท่านั้น (หากเป็น user จะถูก Redirect อัตโนมัติ)
  const { user, role } = await requireRole(locale, ["admin", "member"]);
  const { startDate, endDate } = getCurrentMonthRange();

  let initialData: GroupAttendanceApiResponse | undefined;

  try {
    initialData = await queryDepartmentAttendance({
      depId: user.dep_id ?? null,
      startDate,
      endDate,
      page: 1,
      pageSize: 10,
    });
  } catch (error) {
    console.error("[WORK_GROUP_PAGE_ERROR]", error);
  }

  const preparedBy =
    [user.ac_pname, user.ac_fname, user.ac_lname].filter(Boolean).join(" ") ||
    user.ac_username ||
    undefined;

  return (
    <WorkGroup
      userRole={role}
      preparedBy={preparedBy}
      initialData={initialData}
      initialDepId={initialData?.department?.dep_id ?? user.dep_id ?? null}
      initialStartDate={startDate}
      initialEndDate={endDate}
    />
  );
}
