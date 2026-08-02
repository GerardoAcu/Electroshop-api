import Database from "better-sqlite3";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// En producción (Railway), DATABASE_PATH debe apuntar a un Volume persistente
// (ej: /data/electroshop.db), para que la base no se borre en cada deploy.
// En desarrollo local, si no está seteada, usa un archivo junto al proyecto.
const DB_PATH =
  process.env.DATABASE_PATH || path.join(__dirname, "..", "..", "electroshop.db");

export const db = new Database(DB_PATH);
db.pragma("journal_mode = WAL");

db.exec(`
  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    price INTEGER NOT NULL,
    stock INTEGER NOT NULL DEFAULT 0,
    description TEXT DEFAULT '',
    specs TEXT DEFAULT '[]',
    tag TEXT,
    photo_url TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );
`);
