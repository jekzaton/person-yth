import { desc, eq } from "drizzle-orm";
import Fin from "@/components/fin/Fin";
import { finDb } from "@/db/fin";
import { finSalary } from "@/db/fin-schema";
import { requireCurrentUser } from "@/lib/current-user";

export default async function FinSalaryPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const { user } = await requireCurrentUser(locale);

  let salaries: (typeof finSalary.$inferSelect)[] = [];
  try {
    salaries = await finDb
      .select()
      .from(finSalary)
      .where(eq(finSalary.userId, user.ac_id))
      .orderBy(desc(finSalary.gMonth), desc(finSalary.salaryId));
  } catch (err) {
    console.error("[FIN_SALARY_PAGE_ERROR]", err);
  }

  return <Fin initialSalaries={salaries} person={user} />;
}
