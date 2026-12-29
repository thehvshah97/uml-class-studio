import { Observable } from './observer';
import { createSampleDiagram } from './sampleData';
import { createId, serializeToJson } from './serialization';
import type {
  ClassAttribute,
  ClassMethod,
  ClassStereotype,
  CodeLanguage,
  DiagramSnapshot,
  DiagramState,
  EditorTool,
  RelationshipType,
  SelectionState,
  ThemeMode,
  UmlClass,
  UmlRelationship,
  ViewportState,
} from './types';

const STORAGE_KEY = 'uml-class-studio:v1';
const THEME_KEY = 'uml-class-studio:theme';
const MAX_HISTORY = 50;

function cloneSnapshot(snapshot: DiagramSnapshot): DiagramSnapshot {
  return {
    classes: snapshot.classes.map((c) => ({
      ...c,
      attributes: c.attributes.map((a) => ({ ...a })),
      methods: c.methods.map((m) => ({ ...m })),
    })),
    relationships: snapshot.relationships.map((r) => ({ ...r })),
  };
}

function loadInitialDiagram(): DiagramSnapshot {
  if (typeof window === 'undefined') {
    return createSampleDiagram();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DiagramSnapshot>;
      if (Array.isArray(parsed.classes) && Array.isArray(parsed.relationships)) {
        return {
          classes: parsed.classes,
          relationships: parsed.relationships,
        };
      }
    }
  } catch {
    // Fall back to sample diagram if localStorage is unavailable or malformed
  }
  return createSampleDiagram();
}

function loadInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  try {
    const stored = window.localStorage.getItem(THEME_KEY);
    if (stored === 'dark' || stored === 'light') return stored;
    return window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  } catch {
    return 'light';
  }
}

export class DiagramStore extends Observable<DiagramState> {
  private static instance: DiagramStore | null = null;

  private classes: UmlClass[];
  private relationships: UmlRelationship[];
  private selection: SelectionState | null = null;
  private tool: EditorTool = 'select';
  private pendingSourceId: string | null = null;
  private statusMessage = 'Ready — double-click canvas to add a class or pick a relationship tool.';
  private viewport: ViewportState = { x: 40, y: 20, zoom: 1 };
  private snapToGrid = true;
  private codeLanguage: CodeLanguage = 'java';
  private theme: ThemeMode;
  private undoStack: DiagramSnapshot[] = [];
  private redoStack: DiagramSnapshot[] = [];

  private constructor() {
    super();
    const initial = loadInitialDiagram();
    this.classes = initial.classes;
    this.relationships = initial.relationships;
    this.theme = loadInitialTheme();
  }

  static getInstance(): DiagramStore {
    if (!DiagramStore.instance) {
      DiagramStore.instance = new DiagramStore();
    }
    return DiagramStore.instance;
  }

  getState(): DiagramState {
    return {
      classes: this.classes,
      relationships: this.relationships,
      selection: this.selection,
      tool: this.tool,
      pendingSourceId: this.pendingSourceId,
      statusMessage: this.statusMessage,
      viewport: this.viewport,
      snapToGrid: this.snapToGrid,
      codeLanguage: this.codeLanguage,
      theme: this.theme,
      canUndo: this.undoStack.length > 0,
      canRedo: this.redoStack.length > 0,
    };
  }

  getSnapshot(): DiagramSnapshot {
    return cloneSnapshot({
      classes: this.classes,
      relationships: this.relationships,
    });
  }

  private emit(): void {
    this.persist();
    this.notify(this.getState());
  }

  private persist(): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        serializeToJson({ classes: this.classes, relationships: this.relationships }),
      );
      window.localStorage.setItem(THEME_KEY, this.theme);
    } catch {
      // Ignore storage quota errors
    }
  }

  private pushHistory(): void {
    this.undoStack.push(this.getSnapshot());
    if (this.undoStack.length > MAX_HISTORY) {
      this.undoStack.shift();
    }
    this.redoStack = [];
  }

  addClass(
    name: string,
    x: number,
    y: number,
    stereotype: ClassStereotype = 'class',
  ): UmlClass {
    this.pushHistory();
    const newClass: UmlClass = {
      id: createId('cls'),
      name: name.trim() || `Class${this.classes.length + 1}`,
      stereotype,
      x,
      y,
      attributes: [],
      methods: [],
    };
    this.classes = [...this.classes, newClass];
    this.selection = { kind: 'class', id: newClass.id };
    this.statusMessage = `Added class "${newClass.name}".`;
    this.emit();
    return newClass;
  }

  updateClass(
    id: string,
    patch: Partial<Pick<UmlClass, 'name' | 'stereotype' | 'x' | 'y'>>,
    recordHistory = true,
  ): void {
    const exists = this.classes.some((c) => c.id === id);
    if (!exists) return;
    if (recordHistory) this.pushHistory();
    this.classes = this.classes.map((c) =>
      c.id === id ? { ...c, ...patch } : c,
    );
    this.emit();
  }

  beginDrag(): void {
    this.pushHistory();
  }

  moveClass(id: string, x: number, y: number): void {
    this.classes = this.classes.map((c) =>
      c.id === id ? { ...c, x, y } : c,
    );
    this.notify(this.getState());
  }

  finishDrag(): void {
    this.persist();
    this.notify(this.getState());
  }

  addAttribute(classId: string, attr?: Partial<Omit<ClassAttribute, 'id'>>): void {
    this.pushHistory();
    this.classes = this.classes.map((c) => {
      if (c.id !== classId) return c;
      const next: ClassAttribute = {
        id: createId('attr'),
        visibility: attr?.visibility ?? '-',
        name: attr?.name ?? `field${c.attributes.length + 1}`,
        type: attr?.type ?? 'String',
      };
      return { ...c, attributes: [...c.attributes, next] };
    });
    this.emit();
  }

  updateAttribute(
    classId: string,
    attrId: string,
    patch: Partial<Omit<ClassAttribute, 'id'>>,
  ): void {
    this.pushHistory();
    this.classes = this.classes.map((c) => {
      if (c.id !== classId) return c;
      return {
        ...c,
        attributes: c.attributes.map((a) =>
          a.id === attrId ? { ...a, ...patch } : a,
        ),
      };
    });
    this.emit();
  }

  removeAttribute(classId: string, attrId: string): void {
    this.pushHistory();
    this.classes = this.classes.map((c) =>
      c.id === classId
        ? { ...c, attributes: c.attributes.filter((a) => a.id !== attrId) }
        : c,
    );
    this.emit();
  }

  addMethod(classId: string, method?: Partial<Omit<ClassMethod, 'id'>>): void {
    this.pushHistory();
    this.classes = this.classes.map((c) => {
      if (c.id !== classId) return c;
      const next: ClassMethod = {
        id: createId('mtd'),
        visibility: method?.visibility ?? '+',
        name: method?.name ?? `method${c.methods.length + 1}`,
        parameters: method?.parameters ?? '',
        returnType: method?.returnType ?? 'void',
      };
      return { ...c, methods: [...c.methods, next] };
    });
    this.emit();
  }

  updateMethod(
    classId: string,
    methodId: string,
    patch: Partial<Omit<ClassMethod, 'id'>>,
  ): void {
    this.pushHistory();
    this.classes = this.classes.map((c) => {
      if (c.id !== classId) return c;
      return {
        ...c,
        methods: c.methods.map((m) =>
          m.id === methodId ? { ...m, ...patch } : m,
        ),
      };
    });
    this.emit();
  }

  removeMethod(classId: string, methodId: string): void {
    this.pushHistory();
    this.classes = this.classes.map((c) =>
      c.id === classId
        ? { ...c, methods: c.methods.filter((m) => m.id !== methodId) }
        : c,
    );
    this.emit();
  }

  deleteClass(id: string): void {
    const target = this.classes.find((c) => c.id === id);
    if (!target) return;
    this.pushHistory();
    this.classes = this.classes.filter((c) => c.id !== id);
    this.relationships = this.relationships.filter(
      (r) => r.sourceId !== id && r.targetId !== id,
    );
    if (this.selection?.id === id) this.selection = null;
    if (this.pendingSourceId === id) this.pendingSourceId = null;
    this.statusMessage = `Deleted class "${target.name}".`;
    this.emit();
  }

  addRelationship(
    type: RelationshipType,
    sourceId: string,
    targetId: string,
  ): UmlRelationship | null {
    const source = this.classes.find((c) => c.id === sourceId);
    const target = this.classes.find((c) => c.id === targetId);
    if (!source || !target) return null;

    this.pushHistory();
    const rel: UmlRelationship = {
      id: createId('rel'),
      type,
      sourceId,
      targetId,
    };
    this.relationships = [...this.relationships, rel];
    this.selection = { kind: 'relationship', id: rel.id };
    this.pendingSourceId = null;
    this.statusMessage = `Created ${type} from "${source.name}" to "${target.name}".`;
    this.emit();
    return rel;
  }

  updateRelationship(
    id: string,
    patch: Partial<Omit<UmlRelationship, 'id'>>,
  ): void {
    if (!this.relationships.some((r) => r.id === id)) return;
    this.pushHistory();
    this.relationships = this.relationships.map((r) =>
      r.id === id ? { ...r, ...patch } : r,
    );
    this.emit();
  }

  deleteRelationship(id: string): void {
    if (!this.relationships.some((r) => r.id === id)) return;
    this.pushHistory();
    this.relationships = this.relationships.filter((r) => r.id !== id);
    if (this.selection?.id === id) this.selection = null;
    this.statusMessage = 'Deleted relationship.';
    this.emit();
  }

  deleteSelection(): void {
    if (!this.selection) return;
    if (this.selection.kind === 'class') {
      this.deleteClass(this.selection.id);
    } else {
      this.deleteRelationship(this.selection.id);
    }
  }

  setSelection(selection: SelectionState | null): void {
    this.selection = selection;
    this.notify(this.getState());
  }

  setTool(tool: EditorTool): void {
    this.tool = tool;
    this.pendingSourceId = null;
    if (tool === 'select') {
      this.statusMessage = 'Select mode — drag classes to reposition or double-click to edit.';
    } else if (tool === 'add-class') {
      this.statusMessage = 'Click anywhere on the canvas to place a new class.';
    } else {
      this.statusMessage = `${tool[0].toUpperCase() + tool.slice(1)} tool — click source class, then target class.`;
    }
    this.notify(this.getState());
  }

  setPendingSource(classId: string | null): void {
    this.pendingSourceId = classId;
    if (classId) {
      const cls = this.classes.find((c) => c.id === classId);
      if (cls) {
        this.statusMessage = `Selected "${cls.name}" — now click the target class (or Esc to cancel).`;
      }
    }
    this.notify(this.getState());
  }

  setStatus(message: string): void {
    this.statusMessage = message;
    this.notify(this.getState());
  }

  setViewport(viewport: ViewportState): void {
    this.viewport = {
      x: viewport.x,
      y: viewport.y,
      zoom: Math.max(0.35, Math.min(2.2, viewport.zoom)),
    };
    this.notify(this.getState());
  }

  toggleSnapToGrid(): void {
    this.snapToGrid = !this.snapToGrid;
    this.statusMessage = `Snap to grid ${this.snapToGrid ? 'enabled' : 'disabled'}.`;
    this.notify(this.getState());
  }

  setCodeLanguage(language: CodeLanguage): void {
    this.codeLanguage = language;
    this.notify(this.getState());
  }

  toggleTheme(): void {
    this.theme = this.theme === 'light' ? 'dark' : 'light';
    this.emit();
  }

  loadSnapshot(snapshot: DiagramSnapshot, statusMessage?: string): void {
    this.pushHistory();
    const cloned = cloneSnapshot(snapshot);
    this.classes = cloned.classes;
    this.relationships = cloned.relationships;
    this.selection = null;
    this.pendingSourceId = null;
    this.statusMessage =
      statusMessage ??
      `Loaded ${cloned.classes.length} class${cloned.classes.length === 1 ? '' : 'es'} and ${cloned.relationships.length} relationship${cloned.relationships.length === 1 ? '' : 's'}.`;
    this.emit();
  }

  clearAll(): void {
    this.pushHistory();
    this.classes = [];
    this.relationships = [];
    this.selection = null;
    this.pendingSourceId = null;
    this.statusMessage = 'Started a new blank diagram.';
    this.emit();
  }

  undo(): void {
    const previous = this.undoStack.pop();
    if (!previous) return;
    this.redoStack.push(this.getSnapshot());
    this.classes = previous.classes;
    this.relationships = previous.relationships;
    this.selection = null;
    this.pendingSourceId = null;
    this.statusMessage = 'Undid last change.';
    this.emit();
  }

  redo(): void {
    const next = this.redoStack.pop();
    if (!next) return;
    this.undoStack.push(this.getSnapshot());
    this.classes = next.classes;
    this.relationships = next.relationships;
    this.selection = null;
    this.pendingSourceId = null;
    this.statusMessage = 'Redid change.';
    this.emit();
  }
}
