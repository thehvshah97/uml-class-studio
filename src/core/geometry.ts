import type { UmlClass } from './types';

export interface Point {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface BoxMetrics {
  width: number;
  height: number;
  headerHeight: number;
  attrSectionHeight: number;
  methodSectionHeight: number;
}

export const GRID_SIZE = 20;
const MIN_WIDTH = 168;
const MAX_WIDTH = 290;
const CHAR_WIDTH = 7.4;
const PADDING_X = 28;
const LINE_HEIGHT = 20;
const SECTION_PAD_Y = 8;

export function formatAttributeLine(
  visibility: string,
  name: string,
  type: string,
): string {
  return type ? `${visibility} ${name}: ${type}` : `${visibility} ${name}`;
}

export function formatMethodLine(
  visibility: string,
  name: string,
  parameters: string,
  returnType: string,
): string {
  const sig = `${visibility} ${name}(${parameters})`;
  return returnType ? `${sig}: ${returnType}` : sig;
}

export function getClassMetrics(cls: UmlClass): BoxMetrics {
  const headerHeight = cls.stereotype === 'class' ? 38 : 50;
  const attrLines = cls.attributes.length;
  const methodLines = cls.methods.length;

  const attrSectionHeight =
    attrLines > 0 ? attrLines * LINE_HEIGHT + SECTION_PAD_Y * 2 : 14;
  const methodSectionHeight =
    methodLines > 0 ? methodLines * LINE_HEIGHT + SECTION_PAD_Y * 2 : 14;

  let longestText = cls.name.length * 1.15;
  if (cls.stereotype !== 'class') {
    longestText = Math.max(longestText, cls.stereotype.length + 4);
  }
  for (const attr of cls.attributes) {
    longestText = Math.max(
      longestText,
      formatAttributeLine(attr.visibility, attr.name, attr.type).length,
    );
  }
  for (const method of cls.methods) {
    longestText = Math.max(
      longestText,
      formatMethodLine(
        method.visibility,
        method.name,
        method.parameters,
        method.returnType,
      ).length,
    );
  }

  const width = Math.max(
    MIN_WIDTH,
    Math.min(MAX_WIDTH, Math.ceil(longestText * CHAR_WIDTH + PADDING_X)),
  );
  const height = headerHeight + attrSectionHeight + methodSectionHeight;

  return {
    width,
    height,
    headerHeight,
    attrSectionHeight,
    methodSectionHeight,
  };
}

export function getClassRect(cls: UmlClass): Rect {
  const { width, height } = getClassMetrics(cls);
  return {
    x: cls.x - width / 2,
    y: cls.y - height / 2,
    width,
    height,
  };
}

/**
 * Computes the intersection point of a ray leaving the center of `rect`
 * toward `target` with the boundary of `rect`.
 */
export function clipLineToRectEdge(rect: Rect, target: Point): Point {
  const cx = rect.x + rect.width / 2;
  const cy = rect.y + rect.height / 2;
  const dx = target.x - cx;
  const dy = target.y - cy;

  if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) {
    return { x: cx + rect.width / 2, y: cy };
  }

  const halfW = rect.width / 2;
  const halfH = rect.height / 2;

  const scaleX = Math.abs(dx) > 0.001 ? halfW / Math.abs(dx) : Infinity;
  const scaleY = Math.abs(dy) > 0.001 ? halfH / Math.abs(dy) : Infinity;
  const scale = Math.min(scaleX, scaleY);

  return {
    x: cx + dx * scale,
    y: cy + dy * scale,
  };
}

export function getEdgeEndpoints(
  source: UmlClass,
  target: UmlClass,
): { start: Point; end: Point; angle: number } {
  const sourceRect = getClassRect(source);
  const targetRect = getClassRect(target);

  const start = clipLineToRectEdge(sourceRect, { x: target.x, y: target.y });
  const end = clipLineToRectEdge(targetRect, { x: source.x, y: source.y });
  const angle = Math.atan2(end.y - start.y, end.x - start.x);

  return { start, end, angle };
}

export function getSelfLoopPoints(cls: UmlClass): {
  pathD: string;
  start: Point;
  end: Point;
  startAngle: number;
  endAngle: number;
  labelPoint: Point;
} {
  const rect = getClassRect(cls);
  const loopW = 46;
  const loopH = 40;
  const sx = rect.x + rect.width;
  const sy = rect.y + Math.min(28, rect.height * 0.35);
  const ex = rect.x + rect.width - Math.min(34, rect.width * 0.25);
  const ey = rect.y;

  const p1 = { x: sx + loopW, y: sy };
  const p2 = { x: sx + loopW, y: ey - loopH };
  const p3 = { x: ex, y: ey - loopH };

  const pathD = `M ${sx} ${sy} L ${p1.x} ${p1.y} L ${p2.x} ${p2.y} L ${p3.x} ${p3.y} L ${ex} ${ey}`;
  return {
    pathD,
    start: { x: sx, y: sy },
    end: { x: ex, y: ey },
    startAngle: 0,
    endAngle: Math.PI / 2,
    labelPoint: { x: sx + loopW + 10, y: (p1.y + p2.y) / 2 },
  };
}

export function rotatePoint(
  origin: Point,
  localX: number,
  localY: number,
  angle: number,
): Point {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return {
    x: origin.x + localX * cos - localY * sin,
    y: origin.y + localX * sin + localY * cos,
  };
}

export function pointsToSvgString(points: Point[]): string {
  return points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
}

export function snapValue(value: number, enabled: boolean): number {
  return enabled ? Math.round(value / GRID_SIZE) * GRID_SIZE : value;
}

export function getDiagramBounds(classes: UmlClass[]): Rect | null {
  if (classes.length === 0) return null;

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const cls of classes) {
    const r = getClassRect(cls);
    minX = Math.min(minX, r.x);
    minY = Math.min(minY, r.y);
    maxX = Math.max(maxX, r.x + r.width);
    maxY = Math.max(maxY, r.y + r.height);
  }

  return {
    x: minX,
    y: minY,
    width: maxX - minX,
    height: maxY - minY,
  };
}

export function distanceToSegment(
  point: Point,
  a: Point,
  b: Point,
): number {
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const lenSq = abx * abx + aby * aby;
  if (lenSq < 0.001) {
    return Math.hypot(point.x - a.x, point.y - a.y);
  }
  const t = Math.max(
    0,
    Math.min(1, ((point.x - a.x) * abx + (point.y - a.y) * aby) / lenSq),
  );
  return Math.hypot(point.x - (a.x + t * abx), point.y - (a.y + t * aby));
}
