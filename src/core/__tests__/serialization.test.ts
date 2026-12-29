import { describe, expect, it } from 'vitest';
import {
  parseDiagramFile,
  parseLegacyCsv,
  serializeToJson,
  serializeToLegacyCsv,
} from '../serialization';
import type { DiagramSnapshot } from '../types';

describe('serialization', () => {
  it('round-trips JSON format without data loss', () => {
    const snapshot: DiagramSnapshot = {
      classes: [
        {
          id: 'c1',
          name: 'Account',
          stereotype: 'class',
          x: 120,
          y: 240,
          attributes: [
            { id: 'a1', visibility: '-', name: 'balance', type: 'double' },
          ],
          methods: [
            {
              id: 'm1',
              visibility: '+',
              name: 'deposit',
              parameters: 'double amount',
              returnType: 'void',
            },
          ],
        },
      ],
      relationships: [],
    };

    const json = serializeToJson(snapshot);
    const parsed = parseDiagramFile(json);
    expect(parsed.classes).toEqual(snapshot.classes);
    expect(parsed.relationships).toEqual([]);
  });

  it('imports legacy Classes/Relationships CSV format', () => {
    const legacy = `Classes
Order,120,160
Product,360,200
Relationships
Order,Product,Composition`;

    const parsed = parseLegacyCsv(legacy);
    expect(parsed.classes).toHaveLength(2);
    expect(parsed.classes[0].name).toBe('Order');
    expect(parsed.relationships).toHaveLength(1);
    expect(parsed.relationships[0].type).toBe('composition');
    expect(parsed.relationships[0].sourceId).toBe(parsed.classes[0].id);
    expect(parsed.relationships[0].targetId).toBe(parsed.classes[1].id);
  });

  it('exports legacy CSV format cleanly', () => {
    const snapshot: DiagramSnapshot = {
      classes: [
        { id: 'a', name: 'Alpha', stereotype: 'class', x: 100, y: 100, attributes: [], methods: [] },
        { id: 'b', name: 'Beta', stereotype: 'class', x: 300, y: 100, attributes: [], methods: [] },
      ],
      relationships: [
        { id: 'r', type: 'inheritance', sourceId: 'a', targetId: 'b' },
      ],
    };

    const csv = serializeToLegacyCsv(snapshot);
    expect(csv).toContain('Alpha,100,100');
    expect(csv).toContain('Alpha,Beta,Inheritance');
  });

  it('throws on invalid JSON diagram file', () => {
    expect(() => parseDiagramFile('{"foo": 123}')).toThrow(/Invalid JSON/);
  });
});
