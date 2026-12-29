import {
  ChevronDown,
  Download,
  FileCode2,
  FileJson,
  FilePlus2,
  FileSpreadsheet,
  FolderOpen,
  Grid,
  Image as ImageIcon,
  Layers,
  Moon,
  PanelLeftOpen,
  PanelRightOpen,
  Redo2,
  Sparkles,
  Sun,
  Undo2,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ThemeMode } from '../core/types';

interface ToolbarProps {
  canUndo: boolean;
  canRedo: boolean;
  snapToGrid: boolean;
  theme: ThemeMode;
  showCodePanel: boolean;
  showInspectorPanel: boolean;
  onNew: () => void;
  onLoadSample: () => void;
  onImport: () => void;
  onExportJson: () => void;
  onExportLegacyCsv: () => void;
  onExportSvg: () => void;
  onExportPng: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onToggleGrid: () => void;
  onToggleTheme: () => void;
  onShowCodePanel: () => void;
  onShowInspectorPanel: () => void;
}

export function Toolbar({
  canUndo,
  canRedo,
  snapToGrid,
  theme,
  showCodePanel,
  showInspectorPanel,
  onNew,
  onLoadSample,
  onImport,
  onExportJson,
  onExportLegacyCsv,
  onExportSvg,
  onExportPng,
  onUndo,
  onRedo,
  onToggleGrid,
  onToggleTheme,
  onShowCodePanel,
  onShowInspectorPanel,
}: ToolbarProps) {
  const [openMenu, setOpenMenu] = useState<'file' | 'export' | null>(null);
  const barRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(event.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const runAndClose = (fn: () => void) => {
    setOpenMenu(null);
    fn();
  };

  return (
    <header className="topbar" ref={barRef}>
      <div className="topbar-left">
        <div className="brand">
          <span className="brand-mark">
            <Layers size={15} />
          </span>
          <span>UML Class Studio</span>
        </div>

        <div className="menu-anchor">
          <button
            type="button"
            className={`toolbar-btn ${openMenu === 'file' ? 'active' : ''}`}
            onClick={() => setOpenMenu(openMenu === 'file' ? null : 'file')}
          >
            File <ChevronDown size={13} />
          </button>
          {openMenu === 'file' && (
            <div className="dropdown-menu">
              <button
                type="button"
                className="menu-item"
                onClick={() => runAndClose(onNew)}
              >
                <FilePlus2 size={14} /> New Blank Diagram
              </button>
              <button
                type="button"
                className="menu-item"
                onClick={() => runAndClose(onLoadSample)}
              >
                <Sparkles size={14} /> Load Sample Diagram
              </button>
              <div className="menu-sep" />
              <button
                type="button"
                className="menu-item"
                onClick={() => runAndClose(onImport)}
              >
                <FolderOpen size={14} /> Import JSON / Legacy CSV
              </button>
            </div>
          )}
        </div>

        <div className="menu-anchor">
          <button
            type="button"
            className={`toolbar-btn ${openMenu === 'export' ? 'active' : ''}`}
            onClick={() => setOpenMenu(openMenu === 'export' ? null : 'export')}
          >
            <Download size={14} /> Export <ChevronDown size={13} />
          </button>
          {openMenu === 'export' && (
            <div className="dropdown-menu">
              <button
                type="button"
                className="menu-item"
                onClick={() => runAndClose(onExportJson)}
              >
                <FileJson size={14} /> Save as JSON (.json)
              </button>
              <button
                type="button"
                className="menu-item"
                onClick={() => runAndClose(onExportLegacyCsv)}
              >
                <FileSpreadsheet size={14} /> Legacy CSV Format (.txt)
              </button>
              <div className="menu-sep" />
              <button
                type="button"
                className="menu-item"
                onClick={() => runAndClose(onExportSvg)}
              >
                <FileCode2 size={14} /> Export Vector (.svg)
              </button>
              <button
                type="button"
                className="menu-item"
                onClick={() => runAndClose(onExportPng)}
              >
                <ImageIcon size={14} /> Export Image (.png)
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="topbar-right">
        {!showCodePanel && (
          <button
            type="button"
            className="toolbar-btn"
            onClick={onShowCodePanel}
            title="Show code panel"
          >
            <PanelLeftOpen size={14} /> Code
          </button>
        )}

        <button
          type="button"
          className="icon-btn"
          disabled={!canUndo}
          onClick={onUndo}
          title="Undo (Ctrl/Cmd + Z)"
        >
          <Undo2 size={15} />
        </button>
        <button
          type="button"
          className="icon-btn"
          disabled={!canRedo}
          onClick={onRedo}
          title="Redo (Ctrl/Cmd + Shift + Z)"
        >
          <Redo2 size={15} />
        </button>

        <div className="divider-v" />

        <button
          type="button"
          className={`icon-btn ${snapToGrid ? 'active' : ''}`}
          onClick={onToggleGrid}
          title="Toggle snap to grid"
        >
          <Grid size={15} />
        </button>
        <button
          type="button"
          className="icon-btn"
          onClick={onToggleTheme}
          title={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
        >
          {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
        </button>

        {!showInspectorPanel && (
          <>
            <div className="divider-v" />
            <button
              type="button"
              className="toolbar-btn"
              onClick={onShowInspectorPanel}
              title="Show inspector"
            >
              <PanelRightOpen size={14} /> Inspector
            </button>
          </>
        )}
      </div>
    </header>
  );
}
