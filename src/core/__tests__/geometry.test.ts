import { describe, expect, it } from 'vitest';
import { createRelationshipRenderer } from '../decorators/relationshipRenderer';
import {
  clipLineToRectEdge,
  getEdgeEndpoints,
  getSelfLoopPoints,
} from '../geometry';
import type { UmlClass } from '../types';

const makeClass = (id: string, name: string, x: number, y: number): UmlClass => ({
  id,
  name,
  stereotype: 'class',
  x,
  y,
  attributes: [],
  methods: [],
});

describe('geometry & relationship decorators', () => {
  it('clips a horizontal ray cleanly to the right edge of a rect', () => {
    const point = clipLineToRectEdge(
      { x: 0, y: 0, width: 100, height: 60 },
      { x: 250, y: 30 },
    );
    expect(point.x).toBeCloseTo(100);
    expect(point.y).toBeCloseTo(30);
  });

  it('computes rotated marker coordinates along angled relationships', () => {
    const a = makeClass('a', 'A', 100, 100);
    const b = makeClass('b', 'B', 300, 300);
    const { start, end, angle } = getEdgeEndpoints(a, b);
    expect(angle).toBeCloseTo(Math.PI / 4);

    const rendered = createRelationshipRenderer('composition').render(
      start,
      end,
      angle,
      angle,
    );
    expect(rendered.markers).toHaveLength(1);
    expect(rendered.markers[0].fill).toBe('solid');
    expect(rendered.lineStart.x).toBeGreaterThan(start.x);
    expect(rendered.lineStart.y).toBeGreaterThan(start.y);
  });

  it('generates self-loop paths for recursive relationships', () => {
    const node = makeClass('n', 'Node', 200, 200);
    const loop = getSelfLoopPoints(node);
    expect(loop.pathD.startsWith('M ')).toBe(true);
    expect(loop.endAngle).toBeCloseTo(Math.PI / 2);
  });
});
