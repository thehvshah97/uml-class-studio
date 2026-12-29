import { Check, Code2, Copy, Download, PanelLeftClose } from 'lucide-react';
import { useMemo, useState } from 'react';
import { generateCode } from '../core/codegen/generator';
import { downloadTextFile } from '../core/export';
import type { CodeLanguage, UmlClass, UmlRelationship } from '../core/types';
import { SyntaxCode } from './SyntaxCode';

interface CodePanelProps {
  classes: UmlClass[];
  relationships: UmlRelationship[];
  language: CodeLanguage;
  onLanguageChange: (language: CodeLanguage) => void;
  onCollapse: () => void;
  onNotify: (message: string) => void;
}

export function CodePanel({
  classes,
  relationships,
  language,
  onLanguageChange,
  onCollapse,
  onNotify,
}: CodePanelProps) {
  const [copied, setCopied] = useState(false);

  const code = useMemo(
    () => generateCode(classes, relationships, language),
    [classes, relationships, language],
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      onNotify('Copied generated code to clipboard.');
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      onNotify('Could not access clipboard.');
    }
  };

  const handleDownload = () => {
    const ext = language === 'java' ? 'java' : 'ts';
    const filename =
      classes.length === 1
        ? `${classes[0].name}.${ext}`
        : `DiagramModels.${ext}`;
    downloadTextFile(filename, code, 'text/plain;charset=utf-8');
    onNotify(`Downloaded ${filename}.`);
  };

  return (
    <aside className="side-panel code-panel">
      <div className="panel-header">
        <span className="panel-title">
          <Code2 size={14} />
          Generated Code
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <div className="segmented" role="tablist" aria-label="Target language">
            <button
              type="button"
              className={language === 'java' ? 'active' : ''}
              onClick={() => onLanguageChange('java')}
            >
              Java
            </button>
            <button
              type="button"
              className={language === 'typescript' ? 'active' : ''}
              onClick={() => onLanguageChange('typescript')}
            >
              TS
            </button>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onCollapse}
            title="Hide code panel"
          >
            <PanelLeftClose size={14} />
          </button>
        </div>
      </div>

      <SyntaxCode code={code} />

      <div className="code-actions">
        <button
          type="button"
          className="toolbar-btn"
          style={{ flex: 1, justifyContent: 'center' }}
          onClick={handleCopy}
        >
          {copied ? <Check size={14} /> : <Copy size={14} />}
          {copied ? 'Copied' : 'Copy'}
        </button>
        <button
          type="button"
          className="toolbar-btn"
          style={{ flex: 1, justifyContent: 'center' }}
          onClick={handleDownload}
        >
          <Download size={14} />
          Download
        </button>
      </div>
    </aside>
  );
}
