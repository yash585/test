import type { ReactNode } from 'react';

const VALUE_TOKENS = /("(?:[^"\\]|\\.)*"|'[^']*'|#.*$|\btrue\b|\bfalse\b|-?\d[\d_.:+-]*)/;

function value(text: string): ReactNode[] {
  return text.split(VALUE_TOKENS).map((part, i) => {
    if (!part) return null;
    if (part.startsWith('#')) return <span key={i} className="tok-comment">{part}</span>;
    if (part.startsWith('"') || part.startsWith("'")) return <span key={i} className="tok-string">{part}</span>;
    if (/^(true|false)$/.test(part) || /^-?\d/.test(part)) return <span key={i} className="tok-number">{part}</span>;
    return part;
  });
}

function line(text: string): ReactNode {
  const comment = /^(\s*)(#.*)$/.exec(text);
  if (comment) return <>{comment[1]}<span className="tok-comment">{comment[2]}</span></>;
  const table = /^(\s*)(\[\[?)([^\]]+)(\]\]?)(.*)$/.exec(text);
  if (table) return <>{table[1]}<span className="tok-punct">{table[2]}</span><span className="tok-table">{table[3]}</span><span className="tok-punct">{table[4]}</span>{value(table[5])}</>;
  const pair = /^(\s*)([A-Za-z0-9_."'-]+)(\s*=\s*)(.*)$/.exec(text);
  if (pair) return <>{pair[1]}<span className="tok-key">{pair[2]}</span><span className="tok-punct">{pair[3]}</span>{value(pair[4])}</>;
  return text;
}

/** Read-only, syntax-coloured TOML (comments, tables, keys, strings, numbers) with line numbers. */
export function TomlView({ code, label = 'File contents' }: { code: string; label?: string }) {
  const lines = code.replace(/\n$/, '').split('\n');
  return <pre className="toml-view" tabIndex={0} aria-label={label}><code>{lines.map((text, i) => <span className="toml-line" key={i}>{line(text)}{'\n'}</span>)}</code></pre>;
}
