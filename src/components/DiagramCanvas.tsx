import {
  Maximize2,
  Minus,
  MousePointer2,
  Plus,
  SquarePlus,
} from 'lucide-react';
import {
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type RefObject,
  type WheelEvent as ReactWheelEvent,
} from 'react';
import { createRelationshipRenderer } from '../core/decorators/relationshipRenderer';
import {
  clipLineToRectEdge,
  formatAttributeLine,
  formatMethodLine,
  getClassMetrics,
  getClassRect,
  getDiagramBounds,
  getEdgeEndpoints,
  getSelfLoopPoints,
  rotatePoint,
  snapValue,
  type Point,
} from '../core/geometry';
import type { DiagramStore } from '../core/store';
import {
  RELATIONSHIP_LABELS,
  type DiagramState,
  type EditorTool,
  type RelationshipType,
  type UmlClass,
} from '../core/types';

interface DiagramCanvasProps {
  svgRef: RefObject<SVGSVGElement | null>;
  state: DiagramState;
  store: DiagramStore;
  onRequestNewClass: (worldX: number, worldY: number) => void;
  onRequestEditClass: (cls: UmlClass) => void;
}

const REL_TOOLS: RelationshipType[] = [
  'association',
  'inheritance',
  'composition',
  'aggregation',
];

function isRelTool(tool: EditorTool): tool is RelationshipType {
  return REL_TOOLS.includes(tool as RelationshipType);
}

function ToolIcon({ type }: { type: RelationshipType }) {
  return (
    <svg width="20" height="12" viewBox="0 0 24 12" aria-hidden="true">
      <line
        x1={type === 'composition' || type === 'aggregation' ? 11 : 1}
        y1="6"
        x2={type === 'inheritance' ? 15 : 22}
        y2="6"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      {type === 'association' && (
        <polyline
          points="16,2 22,6 16,10"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        />
      )}
      {type === 'inheritance' && (
        <polygon
          points="23,6 15,2 15,10"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        />
      )}
      {type === 'composition' && (
        <polygon
          points="1,6 6,2.5 11,6 6,9.5"
          fill="currentColor"
          stroke="currentColor"
          strokeWidth="1.2"
        />
      )}
      {type === 'aggregation' && (
        <polygon
          points="1,6 6,2.5 11,6 6,9.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        />
      )}
    </svg>
  );
}

export function DiagramCanvas({
  svgRef,
  state,
  store,
  onRequestNewClass,
  onRequestEditClass,
}: DiagramCanvasProps) {
  const dragRef = useRef<{
    kind: 'class';
    id: string;
    offsetX: number;
    offsetY: number;
    moved: boolean;
  } | {
    kind: 'pan';
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const [isPanning, setIsPanning] = useState(false);
  const [cursorWorld, setCursorWorld] = useState<Point | null>(null);

  const clientToWorld = (clientX: number, clientY: number): Point => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    return {
      x: (clientX - rect.left - state.viewport.x) / state.viewport.zoom,
      y: (clientY - rect.top - state.viewport.y) / state.viewport.zoom,
    };
  };

  const handleCanvasMouseDown = (e: ReactMouseEvent<SVGSVGElement>) => {
    const target = e.target as Element;
    const isBackground =
      target === e.currentTarget ||
      target.getAttribute('data-grid-bg') === 'true';

    if (!isBackground && e.button !== 1) return;

    const world = clientToWorld(e.clientX, e.clientY);

    if (e.button === 1 || state.tool === 'select') {
      store.setSelection(null);
      store.setPendingSource(null);
      dragRef.current = {
        kind: 'pan',
        startClientX: e.clientX,
        startClientY: e.clientY,
        origX: state.viewport.x,
        origY: state.viewport.y,
      };
      setIsPanning(true);
      return;
    }

    if (state.tool === 'add-class' && e.button === 0) {
      onRequestNewClass(
        snapValue(world.x, state.snapToGrid),
        snapValue(world.y, state.snapToGrid),
      );
      return;
    }

    if (isRelTool(state.tool) && state.pendingSourceId) {
      store.setPendingSource(null);
    }
  };

  const handleCanvasDoubleClick = (e: ReactMouseEvent<SVGSVGElement>) => {
    const target = e.target as Element;
    const isBackground =
      target === e.currentTarget ||
      target.getAttribute('data-grid-bg') === 'true';
    if (!isBackground) return;
    const world = clientToWorld(e.clientX, e.clientY);
    onRequestNewClass(
      snapValue(world.x, state.snapToGrid),
      snapValue(world.y, state.snapToGrid),
    );
  };

  const handleClassMouseDown = (
    e: ReactMouseEvent<SVGGElement>,
    cls: UmlClass,
  ) => {
    if (e.button !== 0) return;
    e.stopPropagation();

    if (isRelTool(state.tool)) {
      if (!state.pendingSourceId) {
        store.setPendingSource(cls.id);
      } else {
        store.addRelationship(state.tool, state.pendingSourceId, cls.id);
        store.setTool('select');
      }
      return;
    }

    if (state.tool !== 'select') return;

    const world = clientToWorld(e.clientX, e.clientY);
    store.setSelection({ kind: 'class', id: cls.id });
    dragRef.current = {
      kind: 'class',
      id: cls.id,
      offsetX: cls.x - world.x,
      offsetY: cls.y - world.y,
      moved: false,
    };
  };

  const handleMouseMove = (e: ReactMouseEvent<SVGSVGElement>) => {
    const world = clientToWorld(e.clientX, e.clientY);
    if (isRelTool(state.tool) && state.pendingSourceId) {
      setCursorWorld(world);
    } else if (cursorWorld) {
      setCursorWorld(null);
    }

    const drag = dragRef.current;
    if (!drag) return;

    if (drag.kind === 'pan') {
      store.setViewport({
        ...state.viewport,
        x: drag.origX + (e.clientX - drag.startClientX),
        y: drag.origY + (e.clientY - drag.startClientY),
      });
    } else if (drag.kind === 'class') {
      if (!drag.moved) {
        store.beginDrag();
        drag.moved = true;
      }
      const nextX = snapValue(world.x + drag.offsetX, state.snapToGrid);
      const nextY = snapValue(world.y + drag.offsetY, state.snapToGrid);
      store.moveClass(drag.id, nextX, nextY);
    }
  };

  const handleMouseUp = () => {
    const drag = dragRef.current;
    if (drag?.kind === 'class' && drag.moved) {
      store.finishDrag();
    }
    dragRef.current = null;
    if (isPanning) setIsPanning(false);
  };

  const handleWheel = (e: ReactWheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();

    if (e.ctrlKey || e.metaKey) {
      const factor = e.deltaY < 0 ? 1.1 : 0.9;
      const nextZoom = Math.max(0.35, Math.min(2.2, state.viewport.zoom * factor));
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const ratio = nextZoom / state.viewport.zoom;
      store.setViewport({
        x: mx - (mx - state.viewport.x) * ratio,
        y: my - (my - state.viewport.y) * ratio,
        zoom: nextZoom,
      });
    } else {
      store.setViewport({
        ...state.viewport,
        x: state.viewport.x - e.deltaX,
        y: state.viewport.y - e.deltaY,
      });
    }
  };

  const zoomBy = (factor: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const nextZoom = Math.max(0.35, Math.min(2.2, state.viewport.zoom * factor));
    const ratio = nextZoom / state.viewport.zoom;
    store.setViewport({
      x: cx - (cx - state.viewport.x) * ratio,
      y: cy - (cy - state.viewport.y) * ratio,
      zoom: nextZoom,
    });
  };

  const fitToContent = () => {
    const svg = svgRef.current;
    const bounds = getDiagramBounds(state.classes);
    if (!svg || !bounds) {
      store.setViewport({ x: 40, y: 20, zoom: 1 });
      return;
    }
    const rect = svg.getBoundingClientRect();
    const pad = 80;
    const scaleX = (rect.width - pad * 2) / Math.max(bounds.width, 1);
    const scaleY = (rect.height - pad * 2) / Math.max(bounds.height, 1);
    const zoom = Math.max(0.4, Math.min(1.25, Math.min(scaleX, scaleY)));
    const x = rect.width / 2 - (bounds.x + bounds.width / 2) * zoom;
    const y = rect.height / 2 - (bounds.y + bounds.height / 2) * zoom;
    store.setViewport({ x, y, zoom });
  };

  const classById = new Map(state.classes.map((c) => [c.id, c]));
  const pendingSource = state.pendingSourceId
    ? classById.get(state.pendingSourceId) ?? null
    : null;

  const modeClass = isPanning
    ? 'mode-panning'
    : state.tool === 'add-class'
      ? 'mode-add-class'
      : isRelTool(state.tool)
        ? 'mode-connect'
        : 'mode-select';

  return (
    <main className="canvas-stage">
      {/* Floating Tool Palette */}
      <div className="floating-tools" role="toolbar" aria-label="Diagram tools">
        <button
          type="button"
          className={`toolbar-btn ${state.tool === 'select' ? 'active' : ''}`}
          onClick={() => store.setTool('select')}
          title="Select & Move (V)"
        >
          <MousePointer2 size={14} /> Select
        </button>
        <button
          type="button"
          className={`toolbar-btn ${state.tool === 'add-class' ? 'active' : ''}`}
          onClick={() => store.setTool('add-class')}
          title="Add Class (C)"
        >
          <SquarePlus size={14} /> Class
        </button>
        <div className="divider-v" />
        {REL_TOOLS.map((type) => (
          <button
            key={type}
            type="button"
            className={`toolbar-btn ${state.tool === type ? 'active' : ''}`}
            onClick={() => store.setTool(type)}
            title={RELATIONSHIP_LABELS[type]}
          >
            <ToolIcon type={type} />
            <span>{RELATIONSHIP_LABELS[type]}</span>
          </button>
        ))}
      </div>

      <svg
        ref={svgRef}
        className={`diagram-svg ${modeClass}`}
        onMouseDown={handleCanvasMouseDown}
        onDoubleClick={handleCanvasDoubleClick}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
      >
        <defs>
          <pattern
            id="dot-grid"
            width={20 * state.viewport.zoom}
            height={20 * state.viewport.zoom}
            patternUnits="userSpaceOnUse"
            patternTransform={`translate(${state.viewport.x % (20 * state.viewport.zoom)}, ${state.viewport.y % (20 * state.viewport.zoom)})`}
          >
            <circle
              cx={1}
              cy={1}
              r={1.1}
              fill="var(--canvas-dot)"
            />
          </pattern>
        </defs>

        <rect
          data-grid-bg="true"
          width="100%"
          height="100%"
          fill="url(#dot-grid)"
        />

        <g
          data-export-root="true"
          transform={`translate(${state.viewport.x}, ${state.viewport.y}) scale(${state.viewport.zoom})`}
        >
          {/* Relationships */}
          {state.relationships.map((rel) => {
            const source = classById.get(rel.sourceId);
            const target = classById.get(rel.targetId);
            if (!source || !target) return null;

            const isSelected =
              state.selection?.kind === 'relationship' &&
              state.selection.id === rel.id;
            const strokeColor = isSelected
              ? 'var(--selection-ring)'
              : 'var(--line-color)';
            const renderer = createRelationshipRenderer(rel.type);

            if (source.id === target.id) {
              const loop = getSelfLoopPoints(source);
              const decorated = renderer.render(
                loop.start,
                loop.end,
                loop.startAngle,
                loop.endAngle,
              );
              return (
                <g key={rel.id}>
                  <path
                    d={loop.pathD}
                    fill="none"
                    stroke="transparent"
                    strokeWidth={14}
                    className="rel-hit"
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      store.setSelection({ kind: 'relationship', id: rel.id });
                    }}
                  />
                  <path
                    d={loop.pathD}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={isSelected ? 2.4 : 1.6}
                    style={{ pointerEvents: 'none' }}
                  />
                  {decorated.markers.map((m, idx) =>
                    m.kind === 'polygon' ? (
                      <polygon
                        key={idx}
                        points={m.points}
                        fill={
                          m.fill === 'solid'
                            ? strokeColor
                            : m.fill === 'background'
                              ? 'var(--canvas-bg)'
                              : 'none'
                        }
                        stroke={strokeColor}
                        strokeWidth={1.6}
                        style={{ pointerEvents: 'none' }}
                      />
                    ) : (
                      <polyline
                        key={idx}
                        points={m.points}
                        fill="none"
                        stroke={strokeColor}
                        strokeWidth={1.6}
                        style={{ pointerEvents: 'none' }}
                      />
                    ),
                  )}
                  {rel.label && (
                    <text
                      x={loop.labelPoint.x}
                      y={loop.labelPoint.y}
                      fontSize="11.5"
                      fill="var(--text-secondary)"
                      style={{ pointerEvents: 'none' }}
                    >
                      {rel.label}
                    </text>
                  )}
                </g>
              );
            }

            const { start, end, angle } = getEdgeEndpoints(source, target);
            const rendered = renderer.render(start, end, angle, angle);
            const srcMultPos = rotatePoint(start, 20, -10, angle);
            const tgtMultPos = rotatePoint(end, -22, -10, angle);

            return (
              <g key={rel.id}>
                <line
                  x1={start.x}
                  y1={start.y}
                  x2={end.x}
                  y2={end.y}
                  stroke="transparent"
                  strokeWidth={14}
                  className="rel-hit"
                  onMouseDown={(e) => {
                    e.stopPropagation();
                    store.setSelection({ kind: 'relationship', id: rel.id });
                  }}
                />
                <line
                  x1={rendered.lineStart.x}
                  y1={rendered.lineStart.y}
                  x2={rendered.lineEnd.x}
                  y2={rendered.lineEnd.y}
                  stroke={strokeColor}
                  strokeWidth={isSelected ? 2.4 : 1.6}
                  style={{ pointerEvents: 'none' }}
                />
                {rendered.markers.map((m, idx) =>
                  m.kind === 'polygon' ? (
                    <polygon
                      key={idx}
                      points={m.points}
                      fill={
                        m.fill === 'solid'
                          ? strokeColor
                          : m.fill === 'background'
                            ? 'var(--canvas-bg)'
                            : 'none'
                      }
                      stroke={strokeColor}
                      strokeWidth={1.6}
                      style={{ pointerEvents: 'none' }}
                    />
                  ) : (
                    <polyline
                      key={idx}
                      points={m.points}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth={1.6}
                      style={{ pointerEvents: 'none' }}
                    />
                  ),
                )}
                {rel.label && (
                  <g style={{ pointerEvents: 'none' }}>
                    <text
                      x={rendered.labelPoint.x}
                      y={rendered.labelPoint.y}
                      textAnchor="middle"
                      fontSize="11.5"
                      fontWeight="500"
                      fill="var(--text-secondary)"
                      stroke="var(--canvas-bg)"
                      strokeWidth="4"
                      paintOrder="stroke fill"
                    >
                      {rel.label}
                    </text>
                  </g>
                )}
                {rel.sourceMultiplicity && (
                  <text
                    x={srcMultPos.x}
                    y={srcMultPos.y}
                    textAnchor="middle"
                    fontSize="10.5"
                    fill="var(--text-muted)"
                    style={{ pointerEvents: 'none' }}
                  >
                    {rel.sourceMultiplicity}
                  </text>
                )}
                {rel.targetMultiplicity && (
                  <text
                    x={tgtMultPos.x}
                    y={tgtMultPos.y}
                    textAnchor="middle"
                    fontSize="10.5"
                    fill="var(--text-muted)"
                    style={{ pointerEvents: 'none' }}
                  >
                    {rel.targetMultiplicity}
                  </text>
                )}
              </g>
            );
          })}

          {/* Pending connection preview */}
          {pendingSource && cursorWorld && (() => {
            const start = clipLineToRectEdge(getClassRect(pendingSource), cursorWorld);
            return (
              <line
                x1={start.x}
                y1={start.y}
                x2={cursorWorld.x}
                y2={cursorWorld.y}
                stroke="var(--accent)"
                strokeWidth={1.8}
                strokeDasharray="6 4"
                style={{ pointerEvents: 'none' }}
              />
            );
          })()}

          {/* Classes */}
          {state.classes.map((cls) => {
            const metrics = getClassMetrics(cls);
            const rect = getClassRect(cls);
            const isSelected =
              state.selection?.kind === 'class' &&
              state.selection.id === cls.id;
            const isPending = state.pendingSourceId === cls.id;
            const headerFill =
              cls.stereotype === 'abstract'
                ? 'var(--card-header-abstract)'
                : cls.stereotype === 'interface'
                  ? 'var(--card-header-interface)'
                  : 'var(--card-header-class)';
            const clipId = `clip_${cls.id}`;

            return (
              <g
                key={cls.id}
                className={`class-node ${isRelTool(state.tool) ? 'connecting' : ''}`}
                onMouseDown={(e) => handleClassMouseDown(e, cls)}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  onRequestEditClass(cls);
                }}
              >
                <defs>
                  <clipPath id={clipId}>
                    <rect
                      x={rect.x}
                      y={rect.y}
                      width={metrics.width}
                      height={metrics.height}
                      rx={8}
                    />
                  </clipPath>
                </defs>

                {(isSelected || isPending) && (
                  <rect
                    x={rect.x - 4}
                    y={rect.y - 4}
                    width={metrics.width + 8}
                    height={metrics.height + 8}
                    rx={11}
                    fill="none"
                    stroke="var(--selection-ring)"
                    strokeWidth={2}
                    strokeDasharray={isPending ? '5 3' : undefined}
                    opacity={0.9}
                  />
                )}

                <g clipPath={`url(#${clipId})`}>
                  <rect
                    x={rect.x}
                    y={rect.y}
                    width={metrics.width}
                    height={metrics.height}
                    fill="var(--card-bg)"
                  />
                  <rect
                    x={rect.x}
                    y={rect.y}
                    width={metrics.width}
                    height={metrics.headerHeight}
                    fill={headerFill}
                  />
                  <line
                    x1={rect.x}
                    y1={rect.y + metrics.headerHeight}
                    x2={rect.x + metrics.width}
                    y2={rect.y + metrics.headerHeight}
                    stroke="var(--card-divider)"
                    strokeWidth={1}
                  />
                  <line
                    x1={rect.x}
                    y1={rect.y + metrics.headerHeight + metrics.attrSectionHeight}
                    x2={rect.x + metrics.width}
                    y2={rect.y + metrics.headerHeight + metrics.attrSectionHeight}
                    stroke="var(--card-divider)"
                    strokeWidth={1}
                  />
                </g>

                <rect
                  x={rect.x}
                  y={rect.y}
                  width={metrics.width}
                  height={metrics.height}
                  rx={8}
                  fill="none"
                  stroke={
                    isSelected || isPending
                      ? 'var(--selection-ring)'
                      : 'var(--card-border)'
                  }
                  strokeWidth={isSelected || isPending ? 1.8 : 1.3}
                />

                {cls.stereotype !== 'class' && (
                  <text
                    x={cls.x}
                    y={rect.y + 18}
                    textAnchor="middle"
                    fontSize="10.5"
                    fontStyle="italic"
                    fill="var(--text-muted)"
                  >
                    {`«${cls.stereotype}»`}
                  </text>
                )}

                <text
                  x={cls.x}
                  y={
                    cls.stereotype === 'class'
                      ? rect.y + 24
                      : rect.y + 37
                  }
                  textAnchor="middle"
                  fontSize="13.5"
                  fontWeight="700"
                  fontStyle={cls.stereotype === 'abstract' ? 'italic' : 'normal'}
                  fill="var(--text-primary)"
                >
                  {cls.name}
                </text>

                {cls.attributes.map((attr, idx) => (
                  <text
                    key={attr.id}
                    x={rect.x + 11}
                    y={rect.y + metrics.headerHeight + 21 + idx * 20}
                    fontSize="11.5"
                    fontFamily="var(--font-mono)"
                    fill="var(--text-secondary)"
                    clipPath={`url(#${clipId})`}
                  >
                    {formatAttributeLine(attr.visibility, attr.name, attr.type)}
                  </text>
                ))}

                {cls.methods.map((method, idx) => (
                  <text
                    key={method.id}
                    x={rect.x + 11}
                    y={
                      rect.y +
                      metrics.headerHeight +
                      metrics.attrSectionHeight +
                      21 +
                      idx * 20
                    }
                    fontSize="11.5"
                    fontFamily="var(--font-mono)"
                    fill="var(--text-secondary)"
                    clipPath={`url(#${clipId})`}
                  >
                    {formatMethodLine(
                      method.visibility,
                      method.name,
                      method.parameters,
                      method.returnType,
                    )}
                  </text>
                ))}
              </g>
            );
          })}
        </g>
      </svg>

      {state.classes.length === 0 && (
        <div className="canvas-empty-hint">
          <h3>Your canvas is empty</h3>
          <p>Double-click anywhere or select the Class tool to add a class.</p>
        </div>
      )}

      {/* Zoom Controls */}
      <div className="zoom-controls">
        <button
          type="button"
          className="icon-btn"
          onClick={() => zoomBy(0.85)}
          title="Zoom out"
        >
          <Minus size={14} />
        </button>
        <span className="zoom-label">{Math.round(state.viewport.zoom * 100)}%</span>
        <button
          type="button"
          className="icon-btn"
          onClick={() => zoomBy(1.18)}
          title="Zoom in"
        >
          <Plus size={14} />
        </button>
        <div className="divider-v" />
        <button
          type="button"
          className="icon-btn"
          onClick={fitToContent}
          title="Fit diagram to view"
        >
          <Maximize2 size={14} />
        </button>
      </div>
    </main>
  );
}
