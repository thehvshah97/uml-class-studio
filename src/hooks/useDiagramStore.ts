import { useEffect, useState } from 'react';
import { DiagramStore } from '../core/store';
import type { DiagramState } from '../core/types';

export function useDiagramStore(): {
  state: DiagramState;
  store: DiagramStore;
} {
  const store = DiagramStore.getInstance();
  const [state, setState] = useState<DiagramState>(() => store.getState());

  useEffect(() => {
    const unsubscribe = store.subscribe({
      update(nextState) {
        setState(nextState);
      },
    });
    return unsubscribe;
  }, [store]);

  return { state, store };
}
