import { Router } from "express";
import { db } from "../db/connection.js";
import { upload } from "../middleware/upload.js";

export const productsRouter = Router();

function serialize(row) {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    price: row.price,
    stock: row.stock,
    description: row.description,
    specs: JSON.parse(row.specs || "[]"),
    tag: row.tag,
    photoUrl: row.photo_url,
  };
}

/** GET /api/products?search=&category= -> lista el catálogo, con filtros opcionales. */
productsRouter.get("/", (req, res) => {
  const { search, category } = req.query;

  let query = "SELECT * FROM products";
  const conditions = [];
  const params = {};

  if (search) {
    conditions.push("(name LIKE @search OR description LIKE @search)");
    params.search = `%${search}%`;
  }
  if (category) {
    conditions.push("category = @category");
    params.category = category;
  }
  if (conditions.length > 0) {
    query += " WHERE " + conditions.join(" AND ");
  }
  query += " ORDER BY id ASC";

  const rows = db.prepare(query).all(params);
  res.json(rows.map(serialize));
});

/** GET /api/products/:id -> detalle de un producto puntual. */
productsRouter.get("/:id", (req, res) => {
  const row = db.prepare("SELECT * FROM products WHERE id = ?").get(req.params.id);
  if (!row) return res.status(404).json({ error: "Producto no encontrado." });
  res.json(serialize(row));
});

/** POST /api/products -> crea un producto nuevo. */
productsRouter.post("/", (req, res) => {
  const { name, category, price, stock, description, specs, tag } = req.body;

  if (!name || !category || price == null) {
    return res.status(400).json({ error: "name, category y price son obligatorios." });
  }
  if (Number(price) < 0 || (stock != null && Number(stock) < 0)) {
    return res.status(400).json({ error: "price y stock no pueden ser negativos." });
  }

  const insert = db.prepare(`
    INSERT INTO products (name, category, price, stock, description, specs, tag)
    VALUES (@name, @category, @price, @stock, @description, @specs, @tag)
  `);

  const result = insert.run({
    name,
    category,
    price: Number(price),
    stock: Number(stock ?? 0),
    description: description || "",
    specs: JSON.stringify(specs || []),
    tag: tag || null,
  });

  const created = db.prepare("SELECT * FROM products WHERE id = ?").get(result.lastInsertRowid);
  res.status(201).json(serialize(created));
});

/** PUT /api/products/:id -> edita un producto existente. */
productsRouter.put("/:id", (req, res) => {
  const existing = db.prepare("SELECT * FROM products WHERE id = ?").get(req.params.id);
  if (!existing) return res.status(404).json({ error: "Producto no encontrado." });

  const { name, category, price, stock, description, specs, tag } = req.body;

  if (price != null && Number(price) < 0) {
    return res.status(400).json({ error: "price no puede ser negativo." });
  }
  if (stock != null && Number(stock) < 0) {
    return res.status(400).json({ error: "stock no puede ser negativo." });
  }

  db.prepare(`
    UPDATE products SET
      name = @name,
      category = @category,
      price = @price,
      stock = @stock,
      description = @description,
      specs = @specs,
      tag = @tag
    WHERE id = @id
  `).run({
    id: req.params.id,
    name: name ?? existing.name,
    category: category ?? existing.category,
    price: price != null ? Number(price) : existing.price,
    stock: stock != null ? Number(stock) : existing.stock,
    description: description ?? existing.description,
    specs: JSON.stringify(specs ?? JSON.parse(existing.specs || "[]")),
    tag: tag ?? existing.tag,
  });

  const updated = db.prepare("SELECT * FROM products WHERE id = ?").get(req.params.id);
  res.json(serialize(updated));
});

/** DELETE /api/products/:id -> elimina un producto. */
productsRouter.delete("/:id", (req, res) => {
  const result = db.prepare("DELETE FROM products WHERE id = ?").run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: "Producto no encontrado." });
  res.status(204).send();
});

/**
 * PATCH /api/products/:id/stock -> ajusta el stock sumando/restando un delta,
 * de forma atómica en la base (evita que dos compras simultáneas se pisen
 * al leer y escribir el stock por separado). Body: { delta: number }.
 * Ej: delta -2 al confirmar una compra, delta +2 al cancelar un pedido.
 */
productsRouter.patch("/:id/stock", (req, res) => {
  const { delta } = req.body;

  if (typeof delta !== "number" || !Number.isFinite(delta)) {
    return res.status(400).json({ error: "delta debe ser un número." });
  }

  const existing = db.prepare("SELECT * FROM products WHERE id = ?").get(req.params.id);
  if (!existing) return res.status(404).json({ error: "Producto no encontrado." });

  db.prepare("UPDATE products SET stock = MAX(stock + ?, 0) WHERE id = ?").run(
    delta,
    req.params.id
  );

  const updated = db.prepare("SELECT * FROM products WHERE id = ?").get(req.params.id);
  res.json(serialize(updated));
});

/** POST /api/products/:id/photo -> sube/reemplaza la foto de un producto (campo "photo"). */
productsRouter.post("/:id/photo", upload.single("photo"), (req, res) => {
  const existing = db.prepare("SELECT * FROM products WHERE id = ?").get(req.params.id);
  if (!existing) return res.status(404).json({ error: "Producto no encontrado." });
  if (!req.file) return res.status(400).json({ error: "No se recibió ningún archivo (campo 'photo')." });

  const photoUrl = `/uploads/${req.file.filename}`;
  db.prepare("UPDATE products SET photo_url = ? WHERE id = ?").run(photoUrl, req.params.id);

  const updated = db.prepare("SELECT * FROM products WHERE id = ?").get(req.params.id);
  res.json(serialize(updated));
});
