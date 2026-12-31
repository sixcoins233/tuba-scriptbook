import React from 'react';

function renderInline(line: string, keyPrefix: string): React.ReactNode[] {
  // Matches **bold**, ==highlight==, or *italic*
  const regex = /(\*\*[^*\n]+?\*\*|==[^=\n]+?==|\*[^*\n]+?\*)/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push(line.slice(lastIndex, match.index));
    }
    const token = match[0];
    const key = `${keyPrefix}-${idx++}`;
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={key} className="font-semibold text-amber-200">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith('==') && token.endsWith('==')) {
      parts.push(
        <mark
          key={key}
          className="rounded px-1 py-0.5 bg-amber-400/20 text-amber-100 border border-amber-400/30"
        >
          {token.slice(2, -2)}
        </mark>,
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(
        <em key={key} className="italic text-stone-300">
          {token.slice(1, -1)}
        </em>,
      );
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < line.length) {
    parts.push(line.slice(lastIndex));
  }
  return parts;
}

interface RichTextProps {
  text?: string | null;
  className?: string;
  placeholder?: string;
}

export function RichText({ text, className = '', placeholder }: RichTextProps) {
  const raw = (text ?? '').trim();
  if (!raw) {
    return placeholder ? <p className="text-stone-500 italic text-sm">{placeholder}</p> : null;
  }

  const lines = raw.split(/\r?\n/);

  return (
    <div className={`space-y-1.5 break-words ${className}`}>
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={i} className="h-1.5" />;
        }
        if (trimmed.startsWith('### ')) {
          return (
            <h4 key={i} className="font-semibold text-amber-200/90 pt-1 text-[1.05em]">
              {renderInline(trimmed.slice(4), `h3-${i}`)}
            </h4>
          );
        }
        if (trimmed.startsWith('## ')) {
          return (
            <h3 key={i} className="font-bold text-amber-300 pt-1.5 text-[1.12em]">
              {renderInline(trimmed.slice(3), `h2-${i}`)}
            </h3>
          );
        }
        if (trimmed.startsWith('# ')) {
          return (
            <h2 key={i} className="font-bold text-amber-300 pt-1.5 text-[1.18em]">
              {renderInline(trimmed.slice(2), `h1-${i}`)}
            </h2>
          );
        }
        if (/^[-*•]\s+/.test(trimmed)) {
          return (
            <div key={i} className="flex items-start gap-2 pl-1">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400/70" />
              <span className="flex-1">{renderInline(trimmed.replace(/^[-*•]\s+/, ''), `li-${i}`)}</span>
            </div>
          );
        }
        return <p key={i}>{renderInline(line, `p-${i}`)}</p>;
      })}
    </div>
  );
}
