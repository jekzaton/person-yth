import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";

import CarProfile from "@/components/car/carProfile/CarProfile";
import { db } from "@/db";
import { carLicense } from "@/db/schema/car_license";
import { requireCurrentUser } from "@/lib/current-user";
import type { CarLicenseRow } from "@/types/carType";

export const metadata: Metadata = {
  title: "ยานพาหนะของฉัน | YTH",
  description:
    "จัดการข้อมูลทะเบียนรถยนต์และรถจักรยานยนต์ส่วนตัว โรงพยาบาลยางตลาด",
};

export const dynamic = "force-dynamic";

export default async function CarProfilePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const { user } = await requireCurrentUser(locale);

  let myCars: CarLicenseRow[] = [];

  try {
    myCars = await db
      .select({
        car_license_id: carLicense.car_license_id,
        car_license: carLicense.car_license,
        car_province: carLicense.car_province,
        car_brand: carLicense.car_brand,
        car_model: carLicense.car_model,
        car_color: carLicense.car_color,
        car_type: carLicense.car_type,
        print_status: carLicense.print_status,
        ac_id: carLicense.ac_id,
      })
      .from(carLicense)
      .where(eq(carLicense.ac_id, user.ac_id))
      .orderBy(desc(carLicense.car_license_id));
  } catch (error) {
    console.error("[CAR_PROFILE_PAGE_ERROR]", error);
  }

  const ownerName =
    [user.ac_pname, user.ac_fname, user.ac_lname].filter(Boolean).join(" ") ||
    user.ac_username ||
    undefined;

  return <CarProfile initialCars={myCars} ownerName={ownerName} />;
}
