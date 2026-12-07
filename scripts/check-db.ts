import postgres from "postgres";

const url = Bun.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");

const sql = postgres(url, { max: 1, connect_timeout: 5 });

try {
  const [row] = await sql`select version(), current_database(), current_user`;
  console.log("✅ Connected:", row);
} catch (err) {
  console.error("❌ Connection failed:", err);
  process.exitCode = 1;
} finally {
  await sql.end();
}
