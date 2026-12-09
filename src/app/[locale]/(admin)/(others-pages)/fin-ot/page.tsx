import { desc, eq } from "drizzle-orm";
import FinOT from "@/components/fin/fin-ot/FinOT";
import { finDb } from "@/db/fin";
import { finOt } from "@/db/fin-schema";
import { requireCurrentUser } from "@/lib/current-user";

export default async function FinOtPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const { user } = await requireCurrentUser(locale);

  let ots: (typeof finOt.$inferSelect)[] = [];
  try {
    ots = await finDb
      .select()
      .from(finOt)
      .where(eq(finOt.userId, user.ac_id))
      .orderBy(desc(finOt.gMonth), desc(finOt.otId));
  } catch (err) {
    console.error("[FIN_OT_PAGE_ERROR]", err);
  }

  return <FinOT initialOts={ots} person={user} />;
}
