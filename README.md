# 🌹 Tienda De Doña Rosa
### Sistema de Gestión de Pedidos

---

## ▶️ Cómo correr el programa

### Opción 1 — Más fácil (sin instalar nada)

1. Descomprime el archivo `.zip`
2. Abre la carpeta resultante
3. Haz **doble clic** en `tienda-dona-rosa.html`
4. Se abrirá automáticamente en tu navegador (Chrome, Firefox o Edge)

> ✅ No requiere internet, servidor, ni ninguna instalación.

---

### Opción 2 — Con VS Code + Live Server

1. Instala [Visual Studio Code](https://code.visualstudio.com/)
2. Instala la extensión **Live Server** (de Ritwick Dey)
3. Abre la carpeta del proyecto en VS Code
4. Clic derecho sobre `tienda-dona-rosa.html` → **"Open with Live Server"**
5. Se abrirá en `http://127.0.0.1:5500`

---

### Opción 3 — Con Python

Abre una terminal en la carpeta del proyecto y ejecuta:

```bash
python -m http.server 8080
```

Luego abre tu navegador en:

```
http://localhost:8080/tienda-dona-rosa.html
```

> Requiere tener Python 3 instalado.

---

### Opción 4 — Con Node.js

```bash
npx serve .
```

Abre la URL que aparezca en la terminal.

> Requiere tener Node.js instalado.

---

## 📁 Estructura del proyecto

```
tienda-dona-rosa/
│
├── tienda-dona-rosa.html          ← Aplicación completa (abrir esto)
│
└── src/                           ← Código fuente TypeScript (referencia)
    ├── types.ts                   ← Interfaces y tipos
    ├── data-structures/
    │   └── LinkedList.ts          ← Estructura de datos lista enlazada
    ├── models/
    │   ├── Product.ts             ← Clase Product y ProductCatalog
    │   └── Order.ts               ← Clases Order, Quote, Invoice, Requisition
    ├── services/
    │   └── OrderWorkflowService.ts ← Lógica del flujo de pedidos
    └── utils/
        └── IdGenerator.ts         ← Generador de IDs únicos
```

> Los archivos `.ts` son la arquitectura de referencia en TypeScript.
> La aplicación funcional completa está autocontenida en el `.html`.

---

## 🗺️ Flujo del sistema

El sistema sigue el siguiente proceso basado en el diagrama de flujo original:

| Paso | Rol | Acción |
|------|-----|--------|
| 1 | 🚢 Oficina de Envíos | Prepara la requisición de productos |
| 2 | 🤝 Agente Comprador | Prepara la RFQ (¿necesita revisión del supervisor?) |
| 3 | 👔 Supervisor | Evalúa y aprueba o rechaza la solicitud |
| 4 | 💼 Vendedor | Revisa solicitud, prepara y envía cotización |
| 5 | 🤝 Agente Comprador | Revisa cotización (¿aceptable?) |
| 6 | 💼 Vendedor | Revisa pedido, despacha, genera factura y recibe pago |
| 7 | 📥 Agente Receptor | Confirma recepción y completa el pedido |

---

## 🏗️ Arquitectura técnica

- **Lenguaje:** TypeScript 5 (compilado a JS inline en el HTML)
- **Paradigma:** Programación Orientada a Objetos (POO)
- **Estructura de datos:** Lista enlazada (`LinkedList<T>`) para todos los repositorios
- **Patrón:** Singleton para catálogo y repositorios; Service Layer para el flujo de trabajo
- **Frontend:** HTML5 + CSS3 + JavaScript vanilla (sin frameworks externos)
- **Fuentes:** Google Fonts (Playfair Display + DM Sans + DM Mono)

---

## 🧩 Clases principales

| Clase | Descripción |
|-------|-------------|
| `LinkedList<T>` | Lista enlazada genérica con append, find, filter, update |
| `Product` | Modelo de producto con id, nombre, precio, stock |
| `ProductCatalog` | Catálogo Singleton con 15 productos sembrados |
| `Order` | Pedido con historial de transiciones de estado |
| `Quote` | Cotización con ítems y monto total |
| `Invoice` | Factura con nota de entrega y estado de pago |
| `Requisition` | Requisición inicial de la oficina de envíos |
| `OrderRepository` | Repositorio de pedidos (respaldado por LinkedList) |
| `OrderWorkflowService` | Servicio con 13 métodos que implementan el flujo completo |

---

*Desarrollado con TypeScript 5 · OOP · Clean Code*
