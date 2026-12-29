import type { Point } from '../geometry';
import { pointsToSvgString, rotatePoint } from '../geometry';
import type { RelationshipType } from '../types';

export interface MarkerPrimitive {
  kind: 'polygon' | 'polyline';
  points: string;
  fill: 'solid' | 'background' | 'none';
}

export interface RenderedConnection {
  lineStart: Point;
  lineEnd: Point;
  markers: MarkerPrimitive[];
  labelPoint: Point;
}

export interface ConnectionRenderer {
  render(
    start: Point,
    end: Point,
    startAngle: number,
    endAngle: number,
  ): RenderedConnection;
}

export class UndirectedConnectionRenderer implements ConnectionRenderer {
  render(start: Point, end: Point): RenderedConnection {
    return {
      lineStart: start,
      lineEnd: end,
      markers: [],
      labelPoint: {
        x: (start.x + end.x) / 2,
        y: (start.y + end.y) / 2 - 10,
      },
    };
  }
}

export abstract class RelationshipDecorator implements ConnectionRenderer {
  protected readonly wrapped: ConnectionRenderer;

  constructor(wrapped: ConnectionRenderer) {
    this.wrapped = wrapped;
  }

  render(
    start: Point,
    end: Point,
    startAngle: number,
    endAngle: number,
  ): RenderedConnection {
    return this.wrapped.render(start, end, startAngle, endAngle);
  }
}

export class AssociationDecorator extends RelationshipDecorator {
  override render(
    start: Point,
    end: Point,
    startAngle: number,
    endAngle: number,
  ): RenderedConnection {
    const base = super.render(start, end, startAngle, endAngle);
    const wingA = rotatePoint(end, -12, -6, endAngle);
    const wingB = rotatePoint(end, -12, 6, endAngle);

    return {
      ...base,
      markers: [
        ...base.markers,
        {
          kind: 'polyline',
          points: pointsToSvgString([wingA, end, wingB]),
          fill: 'none',
        },
      ],
    };
  }
}

export class InheritanceDecorator extends RelationshipDecorator {
  override render(
    start: Point,
    end: Point,
    startAngle: number,
    endAngle: number,
  ): RenderedConnection {
    const base = super.render(start, end, startAngle, endAngle);
    const triLen = 14;
    const baseA = rotatePoint(end, -triLen, -7, endAngle);
    const baseB = rotatePoint(end, -triLen, 7, endAngle);
    const shortenedEnd = rotatePoint(end, -triLen, 0, endAngle);

    return {
      ...base,
      lineEnd: shortenedEnd,
      markers: [
        ...base.markers,
        {
          kind: 'polygon',
          points: pointsToSvgString([end, baseA, baseB]),
          fill: 'background',
        },
      ],
    };
  }
}

export class CompositionDecorator extends RelationshipDecorator {
  override render(
    start: Point,
    end: Point,
    startAngle: number,
    endAngle: number,
  ): RenderedConnection {
    const base = super.render(start, end, startAngle, endAngle);
    const diamondLen = 16;
    const mid = rotatePoint(start, diamondLen / 2, 0, startAngle);
    const top = rotatePoint(mid, 0, -6, startAngle);
    const tip = rotatePoint(start, diamondLen, 0, startAngle);
    const bottom = rotatePoint(mid, 0, 6, startAngle);

    return {
      ...base,
      lineStart: tip,
      markers: [
        ...base.markers,
        {
          kind: 'polygon',
          points: pointsToSvgString([start, top, tip, bottom]),
          fill: 'solid',
        },
      ],
    };
  }
}

export class AggregationDecorator extends RelationshipDecorator {
  override render(
    start: Point,
    end: Point,
    startAngle: number,
    endAngle: number,
  ): RenderedConnection {
    const base = super.render(start, end, startAngle, endAngle);
    const diamondLen = 16;
    const mid = rotatePoint(start, diamondLen / 2, 0, startAngle);
    const top = rotatePoint(mid, 0, -6, startAngle);
    const tip = rotatePoint(start, diamondLen, 0, startAngle);
    const bottom = rotatePoint(mid, 0, 6, startAngle);

    return {
      ...base,
      lineStart: tip,
      markers: [
        ...base.markers,
        {
          kind: 'polygon',
          points: pointsToSvgString([start, top, tip, bottom]),
          fill: 'background',
        },
      ],
    };
  }
}

export function createRelationshipRenderer(
  type: RelationshipType,
): ConnectionRenderer {
  const base = new UndirectedConnectionRenderer();
  switch (type) {
    case 'association':
      return new AssociationDecorator(base);
    case 'inheritance':
      return new InheritanceDecorator(base);
    case 'composition':
      return new CompositionDecorator(base);
    case 'aggregation':
      return new AggregationDecorator(base);
  }
}
