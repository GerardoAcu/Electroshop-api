# ElectroShop API

API REST para el catálogo de productos de ElectroShop: listar, crear, editar,
borrar productos y subir su foto.

## Stack

- **Node.js + Express**
- **SQLite** (vía `better-sqlite3`) — una base de datos, un solo archivo
  (`electroshop.db`), sin instalar ningún motor aparte.
- **Multer** para la subida de fotos (se guardan en `/uploads` y se sirven
  como archivos estáticos).

## Cómo correrla

```bash
npm install
npm run seed   # carga el catálogo inicial (33 productos) en la base
npm run dev    # http://localhost:4000
```

`npm run seed` solo carga datos la primera vez: si la tabla ya tiene
productos, no hace nada. Para reiniciar el catálogo desde cero, borrá
`electroshop.db` y volvé a correr `npm run seed`.

## Endpoints

| Método | Ruta                        | Descripción                                    |
|--------|------------------------------|-------------------------------------------------|
| GET    | `/api/products`              | Lista productos. Filtros: `?search=` `?category=` |
| GET    | `/api/products/:id`          | Detalle de un producto                          |
| POST   | `/api/products`               | Crea un producto (JSON)                         |
| PUT    | `/api/products/:id`          | Edita un producto (JSON)                        |
| DELETE | `/api/products/:id`          | Borra un producto                               |
| POST   | `/api/products/:id/photo`    | Sube/reemplaza la foto (`multipart/form-data`, campo `photo`) |

### Ejemplo: crear un producto

```bash
curl -X POST http://localhost:4000/api/products \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Mouse inalámbrico",
    "category": "Periféricos",
    "price": 25000,
    "stock": 15,
    "description": "Mouse ergonómico con batería recargable.",
    "specs": ["2.4GHz", "1600 DPI", "Batería recargable USB-C"]
  }'
```

Devuelve el producto creado, con su `id` nuevo.

### Ejemplo: subirle una foto

```bash
curl -X POST http://localhost:4000/api/products/1/photo \
  -F "photo=@/ruta/a/la/imagen.jpg"
```

Devuelve el producto con `photoUrl` actualizado (ej: `/uploads/product-1-...jpg`).
Para verla desde el navegador: `http://localhost:4000/uploads/product-1-....jpg`.

## Estructura

```
electroshop-api/
├── src/
│   ├── server.js              # servidor Express
│   ├── db/
│   │   ├── connection.js      # conexión SQLite + creación de tabla
│   │   ├── seed.js            # carga inicial del catálogo
│   │   └── seed-data.json     # datos de los 33 productos originales
│   ├── middleware/
│   │   └── upload.js          # configuración de multer
│   └── routes/
│       └── products.js        # endpoints CRUD + subida de foto
├── uploads/                    # fotos subidas (no se versiona)
├── electroshop.db              # base SQLite (se genera sola, no se versiona)
└── package.json
```

## Próximos pasos posibles

- Autenticación para el panel de administración (que no cualquiera pueda
  crear/borrar productos)
- Paginación en `GET /api/products` si el catálogo crece mucho
- Redimensionar/comprimir las fotos al subirlas (ej. con `sharp`)
