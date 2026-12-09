import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";

import * as schema from "./schema";

const globalForDb = globalThis as unknown as {
  mainPool: mysql.Pool | undefined;
};

const pool =
  globalForDb.mainPool ??
  mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    enableKeepAlive: true,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.mainPool = pool;
}

export const db = drizzle({
  client: pool,
  schema,
  mode: "default",
});
