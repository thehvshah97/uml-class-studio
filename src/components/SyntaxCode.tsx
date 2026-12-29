import type { ReactNode } from 'react';

const KEYWORDS = new Set([
  'public',
  'private',
  'protected',
  'class',
  'abstract',
  'interface',
  'extends',
  'implements',
  'final',
  'readonly',
  'export',
  'import',
  'new',
  'throw',
  'return',
  'this',
  'super',
  'null',
  'void',
  'constructor',
]);

const BUILTIN_TYPES = new Set([
  'String',
  'string',
  'int',
  'long',
  'double',
  'float',
  'boolean',
  'number',
  'unknown',
  'Object',
  'List',
  'ArrayList',
  'UnsupportedOperationException',
  'Error',
]);

const TOKEN_REGEX =
  /(\/\/[^\n]*|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\b[A-Za-z_][A-Za-z0-9_]*\b)/g;

function highlightLine(line: string, lineIndex: number): ReactNode[] {
  const nodes: ReactNode[] = [];
  let lastIndex = 0;

  for (const match of line.matchAll(TOKEN_REGEX)) {
    const token = match[0];
    const start = match.index ?? 0;

    if (start > lastIndex) {
      nodes.push(line.slice(lastIndex, start));
    }

    if (token.startsWith('//')) {
      nodes.push(
        <span key={`${lineIndex}-${start}`} className="tok-comment">
          {token}
        </span>,
      );
    } else if (token.startsWith('"') || token.startsWith("'")) {
      nodes.push(
        <span key={`${lineIndex}-${start}`} className="tok-string">
          {token}
        </span>,
      );
    } else if (KEYWORDS.has(token)) {
      nodes.push(
        <span key={`${lineIndex}-${start}`} className="tok-keyword">
          {token}
        </span>,
      );
    } else if (BUILTIN_TYPES.has(token)) {
      nodes.push(
        <span key={`${lineIndex}-${start}`} className="tok-type">
          {token}
        </span>,
      );
    } else {
      nodes.push(token);
    }

    lastIndex = start + token.length;
  }

  if (lastIndex < line.length) {
    nodes.push(line.slice(lastIndex));
  }
  return nodes;
}

interface SyntaxCodeProps {
  code: string;
}

export function SyntaxCode({ code }: SyntaxCodeProps) {
  const lines = code.split('\n');
  return (
    <pre className="code-body">
      <code>
        {lines.map((line, idx) => (
          <span key={idx}>
            {highlightLine(line, idx)}
            {idx < lines.length - 1 ? '\n' : ''}
          </span>
        ))}
      </code>
    </pre>
  );
}
