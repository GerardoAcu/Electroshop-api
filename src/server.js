import express from "express";
import cors from "cors";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { productsRouter } from "./routes/products.js";
import { UPLOADS_DIR } from "./middleware/upload.js";
import "./db/connection.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 4000;

const app = express();

app.use(cors());
app.use(express.json());

// Sirve las fotos subidas como archivos estáticos: /uploads/nombre-archivo.jpg
app.use("/uploads", express.static(UPLOADS_DIR));

app.use("/api/products", productsRouter);

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

// Manejo de errores de multer (ej. tipo de archivo no permitido, tamaño excedido)
app.use((err, req, res, next) => {
  if (err) {
    return res.status(400).json({ error: err.message });
  }
  next();
});

app.listen(PORT, () => {
  console.log(`ElectroShop API corriendo en http://localhost:${PORT}`);
});
