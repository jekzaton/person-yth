import "dotenv/config";
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "mysql",
  out: "./src/db/fin-schema",
  dbCredentials: {
    host: process.env.FIN_DB_HOST!,
    port: Number(process.env.FIN_DB_PORT ?? 3306),
    user: process.env.FIN_DB_USER!,
    password: process.env.FIN_DB_PASSWORD!,
    database: process.env.FIN_DB_NAME!,
  },
  // ระบุเฉพาะชื่อตารางที่ต้องการดึง (หรือลบบรรทัดนี้ถ้าต้องการทุกตาราง)
  // tablesFilter: ["tbl_salary"],
});
