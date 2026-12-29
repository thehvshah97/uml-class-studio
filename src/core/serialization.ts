import type {
  DiagramSnapshot,
  RelationshipType,
  UmlClass,
  UmlRelationship,
} from './types';

interface SerializedDiagram {
  version: 1;
  classes: UmlClass[];
  relationships: UmlRelationship[];
}

export function createId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-4)}`;
}

export function serializeToJson(snapshot: DiagramSnapshot): string {
  const payload: SerializedDiagram = {
    version: 1,
    classes: snapshot.classes,
    relationships: snapshot.relationships,
  };
  return JSON.stringify(payload, null, 2);
}

export function serializeToLegacyCsv(snapshot: DiagramSnapshot): string {
  const byId = new Map(snapshot.classes.map((c) => [c.id, c.name]));
  const lines: string[] = ['Classes'];
  for (const cls of snapshot.classes) {
    lines.push(`${cls.name},${Math.round(cls.x)},${Math.round(cls.y)}`);
  }
  lines.push('Relationships');
  for (const rel of snapshot.relationships) {
    const src = byId.get(rel.sourceId);
    const tgt = byId.get(rel.targetId);
    if (!src || !tgt) continue;
    const typeName = rel.type.charAt(0).toUpperCase() + rel.type.slice(1);
    lines.push(`${src},${tgt},${typeName}`);
  }
  return lines.join('\n');
}

function normalizeRelationshipType(raw: string): RelationshipType | null {
  const normalized = raw.trim().toLowerCase();
  if (
    normalized === 'association' ||
    normalized === 'inheritance' ||
    normalized === 'composition' ||
    normalized === 'aggregation'
  ) {
    return normalized;
  }
  return null;
}

export function parseLegacyCsv(content: string): DiagramSnapshot {
  const lines = content
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const classes: UmlClass[] = [];
  const relationships: UmlRelationship[] = [];
  const nameToId = new Map<string, string>();

  let section: 'none' | 'classes' | 'relationships' = 'none';

  for (const line of lines) {
    if (line.toLowerCase() === 'classes') {
      section = 'classes';
      continue;
    }
    if (line.toLowerCase() === 'relationships') {
      section = 'relationships';
      continue;
    }

    const parts = line.split(',').map((p) => p.trim());
    if (section === 'classes' && parts.length >= 3) {
      const name = parts[0];
      const x = Number.parseFloat(parts[1]);
      const y = Number.parseFloat(parts[2]);
      if (!name || Number.isNaN(x) || Number.isNaN(y)) continue;
      const id = createId('cls');
      // Shift very small legacy coordinates into a comfortable canvas area
      classes.push({
        id,
        name,
        stereotype: 'class',
        x: x < 40 ? x + 160 : x,
        y: y < 40 ? y + 120 : y,
        attributes: [],
        methods: [],
      });
      nameToId.set(name, id);
    } else if (section === 'relationships' && parts.length >= 3) {
      const sourceId = nameToId.get(parts[0]);
      const targetId = nameToId.get(parts[1]);
      const type = normalizeRelationshipType(parts[2]);
      if (!sourceId || !targetId || !type) continue;
      relationships.push({
        id: createId('rel'),
        type,
        sourceId,
        targetId,
      });
    }
  }

  return { classes, relationships };
}

export function parseDiagramFile(content: string): DiagramSnapshot {
  const trimmed = content.trim();
  if (trimmed.startsWith('{')) {
    const parsed = JSON.parse(trimmed) as Partial<SerializedDiagram>;
    if (!Array.isArray(parsed.classes) || !Array.isArray(parsed.relationships)) {
      throw new Error('Invalid JSON diagram file: missing classes or relationships.');
    }
    return {
      classes: parsed.classes.map((c) => ({
        id: c.id || createId('cls'),
        name: c.name || 'Class',
        stereotype:
          c.stereotype === 'abstract' || c.stereotype === 'interface'
            ? c.stereotype
            : 'class',
        x: typeof c.x === 'number' ? c.x : 200,
        y: typeof c.y === 'number' ? c.y : 200,
        attributes: Array.isArray(c.attributes) ? c.attributes : [],
        methods: Array.isArray(c.methods) ? c.methods : [],
      })),
      relationships: parsed.relationships
        .map((r) => {
          const type = normalizeRelationshipType(String(r.type ?? ''));
          if (!type || !r.sourceId || !r.targetId) return null;
          return {
            id: r.id || createId('rel'),
            type,
            sourceId: r.sourceId,
            targetId: r.targetId,
            label: r.label,
            sourceMultiplicity: r.sourceMultiplicity,
            targetMultiplicity: r.targetMultiplicity,
          } as UmlRelationship;
        })
        .filter((r): r is UmlRelationship => r !== null),
    };
  }

  return parseLegacyCsv(trimmed);
}
