# UML Class Studio

An interactive, browser-based UML class diagram editor with real-time **Java** and **TypeScript** code generation.

Built with **React 19**, **TypeScript**, **Vite**, and crisp **SVG** rendering — zero backend required, with automatic local persistence, full undo/redo history, and clean export workflows.

## Highlights

- **Interactive Diagram Canvas**
  - Create `class`, `abstract class`, and `interface` nodes with dynamic sizing based on member signatures.
  - Drag nodes with optional snap-to-grid, smooth panning, `Ctrl/Cmd + Scroll` zoom, and one-click **Fit to View**.
  - Edge-clipped relationships with properly rotated UML notation for **Association**, **Inheritance**, **Composition**, and **Aggregation**, including recursive self-loops.
- **Contextual Inspector**
  - Edit class names, stereotypes, attributes (visibility, name, type), and methods (visibility, name, parameters, return type).
  - Manage relationship types, role labels, multiplicities, and direction reversal.
- **Live Code Generation**
  - Real-time syntax-highlighted skeleton output in **Java** and **TypeScript** driven by a structured intermediate model.
  - Handles `extends` vs. `implements`, `final` / `readonly` composition fields, constructor initialization, field name deduplication, and `List<T>` / `T[]` collections for `*` multiplicities.
  - One-click **Copy** and **Download**.
- **Persistence & Export**
  - Automatic `localStorage` autosave and bounded **Undo / Redo** stack.
  - Versioned **JSON** save/import plus backward-compatible import/export for legacy `Classes` / `Relationships` CSV text files.
  - Vector **SVG** and **2× PNG** image export.
  - Light and dark theme support.

## Architecture

The core engine keeps state management, rendering geometry, and code generation cleanly decoupled using classic Gang of Four design patterns:

```mermaid
flowchart LR
    UI["React UI (Canvas / Inspector / Code Panel)"] -->|actions| Store["DiagramStore (Singleton + Observable)"]
    Store -->|notify| UI
    UI -->|edges| Decorators["ConnectionRenderer + Relationship Decorators"]
    UI -->|model| Chain["CodeGen Handler Chain (Inheritance → Composition → Aggregation → Association)"]
    Chain -->|AST-like model| Code["Java / TypeScript Renderer"]
```

| Pattern | Module | Responsibility |
| :--- | :--- | :--- |
| **Singleton** | `src/core/store.ts` | Single source of truth for classes, relationships, selection, viewport, and undo/redo history. |
| **Observer** | `src/core/observer.ts`, `src/hooks/useDiagramStore.ts` | Pushes state updates to the canvas, inspector, status bar, and code generator without polling. |
| **Decorator** | `src/core/decorators/relationshipRenderer.ts` | Composes rotated SVG markers (arrowheads, hollow triangles, filled/hollow diamonds) over a base line renderer. |
| **Chain of Responsibility** | `src/core/codegen/` | Routes each relationship through dedicated handlers to enrich class models before rendering source code. |

## Project Structure

```text
src/
├── components/           # Canvas, inspector, code panel, toolbar, modals, status bar
├── core/
│   ├── __tests__/        # Unit tests for codegen, geometry, serialization, and store
│   ├── codegen/          # Handler chain + Java/TypeScript emitters
│   ├── decorators/       # Relationship rendering decorators
│   ├── export.ts         # File, SVG, and 2× PNG exporters
│   ├── geometry.ts       # Dynamic box metrics, edge clipping, rotation, self-loops
│   ├── observer.ts       # Generic Observable / Observer primitives
│   ├── sampleData.ts     # Default e-commerce order sample diagram
│   ├── serialization.ts  # Versioned JSON + legacy CSV parsers/serializers
│   ├── store.ts          # Singleton state store with undo/redo and autosave
│   └── types.ts          # Domain and UI state types
├── hooks/                # React subscription bridge for DiagramStore
└── styles/               # Theme tokens and layout styles
```

## Getting Started

**Prerequisites:** Node.js 18+ and npm.

```bash
npm install
npm run dev
```

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the local Vite development server |
| `npm test` | Run the Vitest unit test suite |
| `npm run build` | Type-check (`tsc --noEmit`) and build production assets to `dist/` |
| `npm run preview` | Serve the production build locally |

## Keyboard Shortcuts

| Action | Shortcut |
| :--- | :--- |
| Add class | Double-click canvas or `C` |
| Select tool | `V` |
| Undo | `Cmd / Ctrl + Z` |
| Redo | `Cmd / Ctrl + Shift + Z` |
| Delete selected | `Delete` / `Backspace` |
| Cancel tool / deselect | `Esc` |

## File Formats

- **JSON (`version: 1`)** — Preserves full diagram fidelity including stereotypes, attributes, methods, labels, and multiplicities.
- **Legacy CSV (`.txt` / `.csv`)** — Reads and writes `Classes` / `Relationships` sections (`name,x,y` and `source,target,type`).

## Verification

- Strict TypeScript type-checking (`tsc --noEmit`)
- Unit tests covering code generation, relationship geometry/decorators, JSON & legacy CSV serialization, and store undo/redo (`npm test`)
