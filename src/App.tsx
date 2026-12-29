import { useCallback, useEffect, useRef, useState } from 'react';
import { AddClassModal } from './components/AddClassModal';
import { CodePanel } from './components/CodePanel';
import { DiagramCanvas } from './components/DiagramCanvas';
import { InspectorPanel } from './components/InspectorPanel';
import { StatusBar } from './components/StatusBar';
import { Toolbar } from './components/Toolbar';
import { downloadTextFile, exportPng, exportSvg } from './core/export';
import { getDiagramBounds } from './core/geometry';
import { createSampleDiagram } from './core/sampleData';
import {
  parseDiagramFile,
  serializeToJson,
  serializeToLegacyCsv,
} from './core/serialization';
import type { ClassStereotype, UmlClass } from './core/types';
import { useDiagramStore } from './hooks/useDiagramStore';

type ModalState =
  | { kind: 'create'; x: number; y: number }
  | { kind: 'edit'; cls: UmlClass }
  | null;

export function App() {
  const { state, store } = useDiagramStore();
  const svgRef = useRef<SVGSVGElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [showCodePanel, setShowCodePanel] = useState(true);
  const [showInspectorPanel, setShowInspectorPanel] = useState(true);
  const [modal, setModal] = useState<ModalState>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2200);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.theme);
  }, [state.theme]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (modal) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        if (isTyping) return;
        e.preventDefault();
        if (e.shiftKey) store.redo();
        else store.undo();
        return;
      }

      if (isTyping) return;

      if (e.key === 'Escape') {
        store.setTool('select');
        store.setSelection(null);
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (state.selection) {
          e.preventDefault();
          store.deleteSelection();
        }
      } else if (e.key.toLowerCase() === 'v') {
        store.setTool('select');
      } else if (e.key.toLowerCase() === 'c') {
        store.setTool('add-class');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [modal, state.selection, store]);

  const handleNew = () => {
    if (
      state.classes.length > 0 &&
      !window.confirm('Clear the current diagram and start fresh?')
    ) {
      return;
    }
    store.clearAll();
  };

  const handleLoadSample = () => {
    if (
      state.classes.length > 0 &&
      !window.confirm('Replace the current diagram with the sample diagram?')
    ) {
      return;
    }
    store.loadSnapshot(
      createSampleDiagram(),
      'Loaded sample e-commerce order diagram.',
    );
    store.setViewport({ x: 40, y: 20, zoom: 1 });
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const content = await file.text();
      const snapshot = parseDiagramFile(content);
      if (snapshot.classes.length === 0) {
        showToast('No classes found in file.');
        return;
      }
      store.loadSnapshot(snapshot, `Imported "${file.name}".`);
      store.setViewport({ x: 60, y: 40, zoom: 1 });
      showToast(`Imported ${snapshot.classes.length} classes.`);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to parse file.';
      store.setStatus(message);
      showToast(message);
    }
  };

  const handleExportJson = () => {
    downloadTextFile(
      'diagram.json',
      serializeToJson(store.getSnapshot()),
      'application/json;charset=utf-8',
    );
    showToast('Saved diagram.json.');
  };

  const handleExportLegacyCsv = () => {
    downloadTextFile(
      'diagram-legacy.txt',
      serializeToLegacyCsv(store.getSnapshot()),
      'text/plain;charset=utf-8',
    );
    showToast('Saved diagram-legacy.txt.');
  };

  const handleExportSvg = () => {
    if (!svgRef.current) return;
    exportSvg(svgRef.current, getDiagramBounds(state.classes));
    showToast('Exported diagram.svg.');
  };

  const handleExportPng = async () => {
    if (!svgRef.current) return;
    try {
      await exportPng(svgRef.current, getDiagramBounds(state.classes));
      showToast('Exported diagram.png.');
    } catch {
      showToast('PNG export failed.');
    }
  };

  const handleModalSubmit = (name: string, stereotype: ClassStereotype) => {
    if (!modal) return;
    if (modal.kind === 'create') {
      store.addClass(name, modal.x, modal.y, stereotype);
      store.setTool('select');
    } else {
      store.updateClass(modal.cls.id, { name, stereotype });
    }
    setModal(null);
  };

  return (
    <div className="app-shell">
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,.csv,.txt"
        hidden
        onChange={handleFileChange}
      />

      <Toolbar
        canUndo={state.canUndo}
        canRedo={state.canRedo}
        snapToGrid={state.snapToGrid}
        theme={state.theme}
        showCodePanel={showCodePanel}
        showInspectorPanel={showInspectorPanel}
        onNew={handleNew}
        onLoadSample={handleLoadSample}
        onImport={handleImportClick}
        onExportJson={handleExportJson}
        onExportLegacyCsv={handleExportLegacyCsv}
        onExportSvg={handleExportSvg}
        onExportPng={handleExportPng}
        onUndo={() => store.undo()}
        onRedo={() => store.redo()}
        onToggleGrid={() => store.toggleSnapToGrid()}
        onToggleTheme={() => store.toggleTheme()}
        onShowCodePanel={() => setShowCodePanel(true)}
        onShowInspectorPanel={() => setShowInspectorPanel(true)}
      />

      <div className="workspace">
        {showCodePanel && (
          <CodePanel
            classes={state.classes}
            relationships={state.relationships}
            language={state.codeLanguage}
            onLanguageChange={(lang) => store.setCodeLanguage(lang)}
            onCollapse={() => setShowCodePanel(false)}
            onNotify={showToast}
          />
        )}

        <DiagramCanvas
          svgRef={svgRef}
          state={state}
          store={store}
          onRequestNewClass={(x, y) => setModal({ kind: 'create', x, y })}
          onRequestEditClass={(cls) => setModal({ kind: 'edit', cls })}
        />

        {showInspectorPanel && (
          <InspectorPanel
            state={state}
            store={store}
            onCollapse={() => setShowInspectorPanel(false)}
          />
        )}
      </div>

      <StatusBar
        message={state.statusMessage}
        classCount={state.classes.length}
        relationshipCount={state.relationships.length}
        zoom={state.viewport.zoom}
      />

      <AddClassModal
        open={modal !== null}
        title={modal?.kind === 'edit' ? 'Edit Class' : 'New Class'}
        submitLabel={modal?.kind === 'edit' ? 'Save' : 'Create'}
        defaultName={
          modal?.kind === 'edit'
            ? modal.cls.name
            : `Class${state.classes.length + 1}`
        }
        initialStereotype={
          modal?.kind === 'edit' ? modal.cls.stereotype : 'class'
        }
        onCancel={() => setModal(null)}
        onSubmit={handleModalSubmit}
      />

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
export default App;
