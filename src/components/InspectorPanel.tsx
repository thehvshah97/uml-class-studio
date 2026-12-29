import {
  ArrowLeftRight,
  PanelRightClose,
  Plus,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import type { DiagramStore } from '../core/store';
import {
  RELATIONSHIP_DESCRIPTIONS,
  RELATIONSHIP_LABELS,
  type ClassStereotype,
  type DiagramState,
  type RelationshipType,
  type Visibility,
} from '../core/types';

interface InspectorPanelProps {
  state: DiagramState;
  store: DiagramStore;
  onCollapse: () => void;
}

const VISIBILITIES: Visibility[] = ['+', '-', '#', '~'];
const STEREOTYPES: ClassStereotype[] = ['class', 'abstract', 'interface'];
const REL_TYPES: RelationshipType[] = [
  'association',
  'inheritance',
  'composition',
  'aggregation',
];

function RelationshipGlyph({ type }: { type: RelationshipType }) {
  return (
    <svg width="34" height="14" viewBox="0 0 34 14" aria-hidden="true">
      <line
        x1={type === 'composition' || type === 'aggregation' ? 14 : 2}
        y1="7"
        x2={type === 'inheritance' ? 22 : 31}
        y2="7"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      {type === 'association' && (
        <polyline
          points="24,3 31,7 24,11"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        />
      )}
      {type === 'inheritance' && (
        <polygon
          points="32,7 22,2.5 22,11.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        />
      )}
      {type === 'composition' && (
        <polygon
          points="2,7 8,3 14,7 8,11"
          fill="currentColor"
          stroke="currentColor"
          strokeWidth="1.3"
        />
      )}
      {type === 'aggregation' && (
        <polygon
          points="2,7 8,3 14,7 8,11"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        />
      )}
    </svg>
  );
}

export function InspectorPanel({
  state,
  store,
  onCollapse,
}: InspectorPanelProps) {
  const selectedClass =
    state.selection?.kind === 'class'
      ? state.classes.find((c) => c.id === state.selection?.id) ?? null
      : null;

  const selectedRel =
    state.selection?.kind === 'relationship'
      ? state.relationships.find((r) => r.id === state.selection?.id) ?? null
      : null;

  const classById = new Map(state.classes.map((c) => [c.id, c]));

  return (
    <aside className="side-panel inspector-panel">
      <div className="panel-header">
        <span className="panel-title">
          <SlidersHorizontal size={14} />
          Inspector
        </span>
        <button
          type="button"
          className="icon-btn"
          onClick={onCollapse}
          title="Hide inspector"
        >
          <PanelRightClose size={14} />
        </button>
      </div>

      <div className="inspector-scroll">
        {selectedClass && (
          <>
            <div className="field-group">
              <label className="field-label" htmlFor="cls-name-input">
                Class Name
              </label>
              <input
                id="cls-name-input"
                className="text-input"
                value={selectedClass.name}
                onChange={(e) =>
                  store.updateClass(selectedClass.id, { name: e.target.value })
                }
              />
            </div>

            <div className="field-group">
              <span className="field-label">Stereotype</span>
              <div className="stereotype-pills">
                {STEREOTYPES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={`pill-btn ${selectedClass.stereotype === s ? 'active' : ''}`}
                    onClick={() =>
                      store.updateClass(selectedClass.id, { stereotype: s })
                    }
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="section-card">
              <div className="section-card-head">
                <span className="field-label">
                  Attributes ({selectedClass.attributes.length})
                </span>
                <button
                  type="button"
                  className="mini-btn"
                  onClick={() => store.addAttribute(selectedClass.id)}
                >
                  <Plus size={12} /> Add
                </button>
              </div>
              {selectedClass.attributes.length === 0 ? (
                <p className="empty-note">No attributes yet.</p>
              ) : (
                selectedClass.attributes.map((attr) => (
                  <div className="member-row" key={attr.id}>
                    <div className="member-row-top">
                      <select
                        className="select-input vis-select"
                        value={attr.visibility}
                        onChange={(e) =>
                          store.updateAttribute(selectedClass.id, attr.id, {
                            visibility: e.target.value as Visibility,
                          })
                        }
                        aria-label="Attribute visibility"
                      >
                        {VISIBILITIES.map((v) => (
                          <option key={v} value={v}>
                            {v}
                          </option>
                        ))}
                      </select>
                      <input
                        className="text-input"
                        value={attr.name}
                        placeholder="name"
                        onChange={(e) =>
                          store.updateAttribute(selectedClass.id, attr.id, {
                            name: e.target.value,
                          })
                        }
                      />
                      <button
                        type="button"
                        className="mini-btn danger"
                        onClick={() =>
                          store.removeAttribute(selectedClass.id, attr.id)
                        }
                        title="Remove attribute"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                    <div className="member-row-bottom">
                      <input
                        className="text-input"
                        value={attr.type}
                        placeholder="Type (e.g. String)"
                        onChange={(e) =>
                          store.updateAttribute(selectedClass.id, attr.id, {
                            type: e.target.value,
                          })
                        }
                      />
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="section-card">
              <div className="section-card-head">
                <span className="field-label">
                  Methods ({selectedClass.methods.length})
                </span>
                <button
                  type="button"
                  className="mini-btn"
                  onClick={() => store.addMethod(selectedClass.id)}
                >
                  <Plus size={12} /> Add
                </button>
              </div>
              {selectedClass.methods.length === 0 ? (
                <p className="empty-note">No methods yet.</p>
              ) : (
                selectedClass.methods.map((method) => (
                  <div className="member-row" key={method.id}>
                    <div className="member-row-top">
                      <select
                        className="select-input vis-select"
                        value={method.visibility}
                        onChange={(e) =>
                          store.updateMethod(selectedClass.id, method.id, {
                            visibility: e.target.value as Visibility,
                          })
                        }
                        aria-label="Method visibility"
                      >
                        {VISIBILITIES.map((v) => (
                          <option key={v} value={v}>
                            {v}
                          </option>
                        ))}
                      </select>
                      <input
                        className="text-input"
                        value={method.name}
                        placeholder="methodName"
                        onChange={(e) =>
                          store.updateMethod(selectedClass.id, method.id, {
                            name: e.target.value,
                          })
                        }
                      />
                      <button
                        type="button"
                        className="mini-btn danger"
                        onClick={() =>
                          store.removeMethod(selectedClass.id, method.id)
                        }
                        title="Remove method"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                    <div className="member-row-bottom">
                      <input
                        className="text-input"
                        value={method.parameters}
                        placeholder="params (e.g. int x)"
                        onChange={(e) =>
                          store.updateMethod(selectedClass.id, method.id, {
                            parameters: e.target.value,
                          })
                        }
                      />
                      <input
                        className="text-input"
                        value={method.returnType}
                        placeholder="return"
                        style={{ maxWidth: 82 }}
                        onChange={(e) =>
                          store.updateMethod(selectedClass.id, method.id, {
                            returnType: e.target.value,
                          })
                        }
                      />
                    </div>
                  </div>
                ))
              )}
            </div>

            <button
              type="button"
              className="toolbar-btn danger"
              style={{ justifyContent: 'center' }}
              onClick={() => store.deleteClass(selectedClass.id)}
            >
              <Trash2 size={14} /> Delete Class
            </button>
          </>
        )}

        {selectedRel && (
          <>
            <div className="section-card">
              <span className="field-label">Connection</span>
              <div style={{ fontSize: 12.5, fontWeight: 600 }}>
                {classById.get(selectedRel.sourceId)?.name ?? 'Unknown'} →{' '}
                {classById.get(selectedRel.targetId)?.name ?? 'Unknown'}
              </div>
              <button
                type="button"
                className="mini-btn"
                style={{ alignSelf: 'flex-start' }}
                onClick={() =>
                  store.updateRelationship(selectedRel.id, {
                    sourceId: selectedRel.targetId,
                    targetId: selectedRel.sourceId,
                    sourceMultiplicity: selectedRel.targetMultiplicity,
                    targetMultiplicity: selectedRel.sourceMultiplicity,
                  })
                }
              >
                <ArrowLeftRight size={12} /> Reverse Direction
              </button>
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="rel-type-select">
                Relationship Type
              </label>
              <select
                id="rel-type-select"
                className="select-input"
                value={selectedRel.type}
                onChange={(e) =>
                  store.updateRelationship(selectedRel.id, {
                    type: e.target.value as RelationshipType,
                  })
                }
              >
                {REL_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {RELATIONSHIP_LABELS[t]}
                  </option>
                ))}
              </select>
              <p className="empty-note">
                {RELATIONSHIP_DESCRIPTIONS[selectedRel.type]}
              </p>
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="rel-label-input">
                Label / Role Name
              </label>
              <input
                id="rel-label-input"
                className="text-input"
                placeholder="e.g. items, owner"
                value={selectedRel.label ?? ''}
                onChange={(e) =>
                  store.updateRelationship(selectedRel.id, {
                    label: e.target.value,
                  })
                }
              />
            </div>

            <div className="row-2col">
              <div className="field-group">
                <label className="field-label" htmlFor="rel-src-mult">
                  Source Mult.
                </label>
                <input
                  id="rel-src-mult"
                  className="text-input"
                  placeholder="1"
                  value={selectedRel.sourceMultiplicity ?? ''}
                  onChange={(e) =>
                    store.updateRelationship(selectedRel.id, {
                      sourceMultiplicity: e.target.value,
                    })
                  }
                />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="rel-tgt-mult">
                  Target Mult.
                </label>
                <input
                  id="rel-tgt-mult"
                  className="text-input"
                  placeholder="1..*"
                  value={selectedRel.targetMultiplicity ?? ''}
                  onChange={(e) =>
                    store.updateRelationship(selectedRel.id, {
                      targetMultiplicity: e.target.value,
                    })
                  }
                />
              </div>
            </div>

            <button
              type="button"
              className="toolbar-btn danger"
              style={{ justifyContent: 'center' }}
              onClick={() => store.deleteRelationship(selectedRel.id)}
            >
              <Trash2 size={14} /> Delete Relationship
            </button>
          </>
        )}

        {!selectedClass && !selectedRel && (
          <>
            <div className="overview-stats">
              <div className="stat-tile">
                <div className="stat-value">{state.classes.length}</div>
                <div className="stat-label">Classes</div>
              </div>
              <div className="stat-tile">
                <div className="stat-value">{state.relationships.length}</div>
                <div className="stat-label">Relationships</div>
              </div>
            </div>

            <div className="section-card">
              <span className="field-label">Relationship Legend</span>
              <div className="legend-list">
                {REL_TYPES.map((t) => (
                  <div className="legend-item" key={t}>
                    <RelationshipGlyph type={t} />
                    <span>{RELATIONSHIP_LABELS[t]}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="section-card">
              <span className="field-label">Shortcuts</span>
              <div className="shortcut-list">
                <div className="shortcut-item">
                  <span>Add class</span>
                  <kbd>Double-click</kbd>
                </div>
                <div className="shortcut-item">
                  <span>Select tool</span>
                  <kbd>V</kbd>
                </div>
                <div className="shortcut-item">
                  <span>New class tool</span>
                  <kbd>C</kbd>
                </div>
                <div className="shortcut-item">
                  <span>Undo</span>
                  <kbd>⌘ / Ctrl + Z</kbd>
                </div>
                <div className="shortcut-item">
                  <span>Redo</span>
                  <kbd>⌘ / Ctrl + ⇧ + Z</kbd>
                </div>
                <div className="shortcut-item">
                  <span>Delete selected</span>
                  <kbd>Del</kbd>
                </div>
                <div className="shortcut-item">
                  <span>Cancel tool</span>
                  <kbd>Esc</kbd>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
