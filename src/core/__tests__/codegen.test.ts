import { describe, expect, it } from 'vitest';
import { generateCode } from '../codegen/generator';
import type { UmlClass, UmlRelationship } from '../types';

const sampleClasses: UmlClass[] = [
  {
    id: 'base',
    name: 'Entity',
    stereotype: 'abstract',
    x: 100,
    y: 100,
    attributes: [{ id: 'a1', visibility: '#', name: 'id', type: 'String' }],
    methods: [],
  },
  {
    id: 'iface',
    name: 'Serializable',
    stereotype: 'interface',
    x: 300,
    y: 100,
    attributes: [],
    methods: [
      {
        id: 'm1',
        visibility: '+',
        name: 'serialize',
        parameters: '',
        returnType: 'String',
      },
    ],
  },
  {
    id: 'order',
    name: 'Order',
    stereotype: 'class',
    x: 200,
    y: 250,
    attributes: [],
    methods: [
      {
        id: 'm2',
        visibility: '+',
        name: 'submit',
        parameters: '',
        returnType: 'void',
      },
    ],
  },
  {
    id: 'item',
    name: 'LineItem',
    stereotype: 'class',
    x: 400,
    y: 350,
    attributes: [],
    methods: [],
  },
  {
    id: 'cust',
    name: 'Customer',
    stereotype: 'class',
    x: 100,
    y: 350,
    attributes: [],
    methods: [],
  },
];

const sampleRelationships: UmlRelationship[] = [
  { id: 'r1', type: 'inheritance', sourceId: 'order', targetId: 'base' },
  { id: 'r2', type: 'inheritance', sourceId: 'order', targetId: 'iface' },
  {
    id: 'r3',
    type: 'composition',
    sourceId: 'order',
    targetId: 'item',
    label: 'items',
    targetMultiplicity: '1..*',
  },
  {
    id: 'r4',
    type: 'association',
    sourceId: 'order',
    targetId: 'cust',
  },
  {
    id: 'r5',
    type: 'aggregation',
    sourceId: 'order',
    targetId: 'cust',
  },
];

describe('generateCode', () => {
  it('returns helpful comment for empty canvas', () => {
    expect(generateCode([], [], 'java')).toContain('Add a class');
    expect(generateCode([], [], 'typescript')).toContain('Add a class');
  });

  it('generates valid Java class relationships via chain of responsibility', () => {
    const java = generateCode(sampleClasses, sampleRelationships, 'java');

    expect(java).toContain('import java.util.ArrayList;');
    expect(java).toContain('import java.util.List;');
    expect(java).toContain('public abstract class Entity');
    expect(java).toContain('public interface Serializable');
    expect(java).toContain('public class Order extends Entity implements Serializable');
    expect(java).toContain('private final List<LineItem> items; // composition');
    expect(java).toContain('public Order(List<LineItem> items)');
    expect(java).toContain('private Customer customer; // association');
    expect(java).toContain('private Customer customer2; // aggregation');
  });

  it('generates clean TypeScript models', () => {
    const ts = generateCode(sampleClasses, sampleRelationships, 'typescript');

    expect(ts).toContain('export abstract class Entity');
    expect(ts).toContain('export interface Serializable');
    expect(ts).toContain('export class Order extends Entity implements Serializable');
    expect(ts).toContain('private readonly items: LineItem[]; // composition');
    expect(ts).toContain('super();');
    expect(ts).toContain('serialize(): string;');
  });
});
