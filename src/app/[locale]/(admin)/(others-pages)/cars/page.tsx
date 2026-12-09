import type { Metadata } from "next";
import { asc, desc, eq, isNull, ne, or, sql } from "drizzle-orm";

import Cars from "@/components/car/Cars";
import { db } from "@/db";
import { departments, tblAccount } from "@/db/schema";
import { carLicense } from "@/db/schema/car_license";
import { requireRole } from "@/lib/current-user";
import type { CarLicenseRow, LookupOption } from "@/types/carType";

export const metadata: Metadata = {
  title: "จัดการทะเบียนยานพาหนะ | YTH",
  description: "ระบบจัดการข้อมูลทะเบียนรถยนต์และรถจักรยานยนต์บุคลากร โรงพยาบาลยางตลาด",
};

export default async function CarsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  await requireRole(locale, ["admin", "member"]);

  let initialCars: CarLicenseRow[] = [];
  let initialAccounts: LookupOption[] = [];

  try {
    const [carRows, accountRows] = await Promise.all([
      db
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
          owner_name: sql<string | null>`NULLIF(TRIM(CONCAT_WS(' ', ${tblAccount.ac_pname}, ${tblAccount.ac_fname}, ${tblAccount.ac_lname})), '')`,
          dep_name: departments.dep_name,
        })
        .from(carLicense)
        .leftJoin(tblAccount, eq(carLicense.ac_id, tblAccount.ac_id))
        .leftJoin(departments, eq(tblAccount.dep_id, departments.dep_id))
        .orderBy(desc(carLicense.car_license_id)),

      db
        .select({
          ac_id: tblAccount.ac_id,
          ac_pname: tblAccount.ac_pname,
          ac_fname: tblAccount.ac_fname,
          ac_lname: tblAccount.ac_lname,
          ac_username: tblAccount.ac_username,
          dep_name: departments.dep_name,
        })
        .from(tblAccount)
        .leftJoin(departments, eq(tblAccount.dep_id, departments.dep_id))
        .where(or(ne(tblAccount.ac_active, 0), isNull(tblAccount.ac_active)))
        .orderBy(asc(tblAccount.ac_fname), asc(tblAccount.ac_lname)),
    ]);

    initialCars = carRows;
    initialAccounts = accountRows.map((row) => {
      const fullName = [row.ac_pname, row.ac_fname, row.ac_lname]
        .filter(Boolean)
        .join(" ")
        .trim();

      return {
        id: row.ac_id,
        name: fullName || row.ac_username || `บุคลากร #${row.ac_id}`,
        description: row.dep_name
          ? `${row.dep_name} (รหัส #${row.ac_id})`
          : `รหัสบุคลากร #${row.ac_id}`,
      };
    });
  } catch (error) {
    console.error("[CARS_PAGE_LOAD_ERROR]", error);
  }

  return (
    <Cars
      initialCars={initialCars}
      initialOptions={{ accounts: initialAccounts }}
    />
  );
}
