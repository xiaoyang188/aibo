import fs from "node:fs";
import mysql from "mysql2/promise";
const sql = fs.readFileSync("sql/004_lease_core_tables.sql", "utf8");
const c = await mysql.createConnection({
  host: "127.0.0.1",
  user: "aibo",
  password: "12345678",
  database: "aibo",
  charset: "utf8mb4",
  multipleStatements: true,
});
await c.query(sql);
const [a] = await c.query("SELECT COUNT(*) AS n FROM sales_person");
const [b] = await c.query("SELECT COUNT(*) AS n FROM service_region");
const [d] = await c.query("SELECT COUNT(*) AS n FROM customer");
const [e] = await c.query("SELECT COUNT(*) AS n FROM lease_order");
console.log({ sales: a[0].n, regions: b[0].n, customers: d[0].n, orders: e[0].n });
await c.end();
