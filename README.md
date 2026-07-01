# SQLForge — Interactive ER Designer & Mock Generator 🛠️

A premium, glassmorphic client-side database utility to design entity-relationship (ER) schemas, parse SQL DDL scripts, and generate relational mock data.

SQLForge is built with pure HTML5, CSS3, and vanilla JavaScript. It requires **no installations**, **no npm dependencies**, and runs completely offline in your browser.

## 🚀 Key Features

* **Interactive Draggable Canvas**: Create tables on an infinite grid, drag them around, and select them to configure columns in a contextual sidebar.
* **Inline Bezier Connectors**: Tracks card coordinates and automatically draws glowing, flowing SVG cubic Bezier paths representing foreign key relationships.
* **SQL DDL Parser**: Paste raw DDL queries. The tokenizer parses column declarations, primary keys, and references to populate the canvas visually.
* **Topological Dependency Sorter**: Automatically orders database inserts so child tables (like `orders`) are seeded after parent tables (like `users`) to prevent foreign key violation constraints during insertion.
* **Procedural Mock Data Engine**: Generates up to 500 rows of deterministic, typed mock records (indexes, names, emails, prices, dates, sentences, UUIDs) and exports as SQL DDL, SQL insert statements, or JSON.

---

## 🛠️ How to Run

1. Clone or download this repository.
2. Double-click `index.html` to open the designer in any web browser.
3. Start designing, or click **"Import DDL SQL"** to parse an existing schema!
