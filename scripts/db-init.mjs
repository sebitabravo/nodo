import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { neon } from "@neondatabase/serverless";

// Ejecuta db/schema.sql contra tu base de datos Neon (requiere DATABASE_URL en entorno o .env.local).
const url = process.env.DATABASE_URL?.trim();
if (!url) {
  console.error("Falta DATABASE_URL. Copia .env.example a .env.local y pega tu connection string de neon.tech.");
  process.exit(1);
}

const schemaPath = resolve(process.cwd(), "db/schema.sql");
const rawSql = readFileSync(schemaPath, "utf8");
const statements = rawSql
  .split(/;\s*(?:\r?\n|$)/)
  .map((s) => s.trim())
  .filter((s) => s.length > 0 && !s.startsWith("--"));

const sql = neon(url);

for (const stmt of statements) {
  await sql.query(stmt);
}

console.log(`Esquema Neon inicializado correctamente (${statements.length} sentencias ejecutadas).`);
