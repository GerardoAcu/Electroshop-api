import path from "node:path";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";
import { db } from "./connection.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const seedData = JSON.parse(readFileSync(path.join(__dirname, "seed-data.json"), "utf-8"));

const { count } = db.prepare("SELECT COUNT(*) as count FROM products").get();

if (count > 0) {
  console.log(`La tabla products ya tiene ${count} filas. No se vuelve a sembrar.`);
  console.log("Si querés reiniciar el catálogo, borrá electroshop.db y corré 'npm run seed' de nuevo.");
  process.exit(0);
}

const insert = db.prepare(`
  INSERT INTO products (name, category, price, stock, description, specs, tag)
  VALUES (@name, @category, @price, @stock, @description, @specs, @tag)
`);

const insertMany = db.transaction((products) => {
  for (const product of products) {
    insert.run({
      ...product,
      specs: JSON.stringify(product.specs || []),
      tag: product.tag || null,
    });
  }
});

insertMany(seedData);

console.log(`Se cargaron ${seedData.length} productos en electroshop.db`);
