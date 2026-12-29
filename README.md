# UML Class Studio

An interactive browser-based UML class diagram editor with live **Java** and **TypeScript** code generation.

## Features

- **Interactive SVG Canvas**
  - Double-click anywhere (or use the **Class** tool) to create `class`, `abstract class`, or `interface` nodes.
  - Smooth dragging with optional snap-to-grid, scroll/trackpad panning, pinch/`Ctrl+Scroll` zoom, and **Fit to View**.
  - Edge-clipped relationships with properly rotated UML markers for **Association**, **Inheritance**, **Composition**, and **Aggregation** — including self-relationship loops.
- **Contextual Inspector**
  - Edit class names, stereotypes, attributes (visibility, name, type), and methods (visibility, name, parameters, return type).
  - Edit relationship types, role labels, multiplicities, and reverse connection direction.
- **Live Code Generation**
  - Real-time skeleton generation in **Java** or **TypeScript**, including `extends` / `implements`, `final`/`readonly` composition fields, constructor initialization, and `List<T>` / `T[]` collections for `*` multiplicities.
  - One-click **Copy** and **Download**.
- **Persistence & Export**
  - Automatic `localStorage` autosave and **Undo / Redo** history.
  - Save/import versioned **JSON** diagrams.
  - Backward-compatible import/export for the legacy `Classes` / `Relationships` CSV text format.
  - Export diagrams as crisp **SVG** or **2× PNG**.
- **Light & Dark Themes**

## Architecture & Design Patterns

- **Singleton** (`src/core/store.ts`): `DiagramStore` manages diagram state, selection, viewport, and undo/redo history.
- **Observer** (`src/core/observer.ts`, `src/hooks/useDiagramStore.ts`): Subscribers react automatically to store updates so the canvas, inspector, status bar, and generated code stay in sync.
- **Decorator** (`src/core/decorators/relationshipRenderer.ts`): `UndirectedConnectionRenderer` draws the base segment and decorators (`AssociationDecorator`, `InheritanceDecorator`, `CompositionDecorator`, `AggregationDecorator`) layer rotated SVG markers onto it.
- **Chain of Responsibility** (`src/core/codegen/`): `InheritanceHandler` → `CompositionHandler` → `AggregationHandler` → `AssociationHandler` transform each relationship into structured class models before rendering Java or TypeScript source code.

## Getting Started

```bash
npm install
npm run dev
```

### Scripts

- `npm run dev` — Start the Vite development server
- `npm run test` — Run Vitest unit tests
- `npm run build` — Type-check and build the production bundle into `dist/`
- `npm run preview` — Preview the production build locally

## Deploying to GitHub Pages

`vite.config.ts` uses `base: './'`, so the contents of `dist/` can be deployed directly to GitHub Pages without extra path configuration.

## Keyboard Shortcuts

| Action | Shortcut |
| :--- | :--- |
| Add class | Double-click canvas or `C` |
| Select tool | `V` |
| Undo | `Cmd/Ctrl + Z` |
| Redo | `Cmd/Ctrl + Shift + Z` |
| Delete selected | `Delete` / `Backspace` |
| Cancel tool / deselect | `Esc` |
