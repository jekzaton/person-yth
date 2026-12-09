import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";

import * as finSchema from "./fin-schema";

const globalForFinDb = globalThis as unknown as {
  finPool: mysql.Pool | undefined;
};

const finPool =
  globalForFinDb.finPool ??
  mysql.createPool({
    host: process.env.FIN_DB_HOST,
    port: Number(process.env.FIN_DB_PORT ?? 3306),
    user: process.env.FIN_DB_USER,
    password: process.env.FIN_DB_PASSWORD,
    database: process.env.FIN_DB_NAME,
    waitForConnections: true,
    connectionLimit: 5,
    connectTimeout: 10_000,
    enableKeepAlive: true,
  });

if (process.env.NODE_ENV !== "production") {
  globalForFinDb.finPool = finPool;
}

export const finDb = drizzle({
  client: finPool,
  schema: finSchema,
  mode: "default",
});
