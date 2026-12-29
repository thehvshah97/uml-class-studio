import { beforeEach, describe, expect, it } from 'vitest';
import { DiagramStore } from '../store';

describe('DiagramStore', () => {
  const store = DiagramStore.getInstance();

  beforeEach(() => {
    store.clearAll();
  });

  it('returns a singleton instance', () => {
    expect(DiagramStore.getInstance()).toBe(store);
  });

  it('notifies subscribers when classes and relationships are added', () => {
    let calls = 0;
    const unsubscribe = store.subscribe({
      update() {
        calls += 1;
      },
    });

    const a = store.addClass('User', 100, 100);
    const b = store.addClass('Profile', 300, 100);
    store.addRelationship('composition', a.id, b.id);

    expect(calls).toBe(3);
    expect(store.getState().classes).toHaveLength(2);
    expect(store.getState().relationships).toHaveLength(1);

    unsubscribe();
  });

  it('cascades relationship deletion and supports undo/redo', () => {
    const a = store.addClass('Parent', 100, 100);
    const b = store.addClass('Child', 300, 100);
    store.addRelationship('inheritance', b.id, a.id);

    store.deleteClass(a.id);
    expect(store.getState().classes).toHaveLength(1);
    expect(store.getState().relationships).toHaveLength(0);

    store.undo();
    expect(store.getState().classes).toHaveLength(2);
    expect(store.getState().relationships).toHaveLength(1);

    store.redo();
    expect(store.getState().classes).toHaveLength(1);
    expect(store.getState().relationships).toHaveLength(0);
  });
});
