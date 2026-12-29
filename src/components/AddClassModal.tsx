import { useEffect, useRef, useState } from 'react';
import type { ClassStereotype } from '../core/types';

interface AddClassModalProps {
  open: boolean;
  defaultName: string;
  title?: string;
  submitLabel?: string;
  initialStereotype?: ClassStereotype;
  onCancel: () => void;
  onSubmit: (name: string, stereotype: ClassStereotype) => void;
}

const STEREOTYPES: ClassStereotype[] = ['class', 'abstract', 'interface'];

export function AddClassModal({
  open,
  defaultName,
  title = 'New Class',
  submitLabel = 'Create',
  initialStereotype = 'class',
  onCancel,
  onSubmit,
}: AddClassModalProps) {
  const [name, setName] = useState(defaultName);
  const [stereotype, setStereotype] =
    useState<ClassStereotype>(initialStereotype);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setName(defaultName);
      setStereotype(initialStereotype);
      requestAnimationFrame(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      });
    }
  }, [open, defaultName, initialStereotype]);

  if (!open) return null;

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = name.trim();
    if (!cleaned) return;
    onSubmit(cleaned, stereotype);
  };

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <form className="modal-card" onSubmit={handleFormSubmit}>
        <h2 className="modal-title">{title}</h2>

        <div className="field-group">
          <label className="field-label" htmlFor="new-class-name">
            Name
          </label>
          <input
            ref={inputRef}
            id="new-class-name"
            className="text-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. PaymentService"
          />
        </div>

        <div className="field-group">
          <span className="field-label">Type</span>
          <div className="stereotype-pills">
            {STEREOTYPES.map((s) => (
              <button
                key={s}
                type="button"
                className={`pill-btn ${stereotype === s ? 'active' : ''}`}
                onClick={() => setStereotype(s)}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="modal-actions">
          <button type="button" className="toolbar-btn" onClick={onCancel}>
            Cancel
          </button>
          <button
            type="submit"
            className="toolbar-btn primary"
            disabled={!name.trim()}
          >
            {submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
