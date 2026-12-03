import React, { useMemo } from 'react';
import katex from 'katex';

interface MathTextProps {
  text: string;
  className?: string;
}

interface Segment {
  kind: 'text' | 'inline' | 'display';
  content: string;
}

function parseSegments(input: string): Segment[] {
  const segments: Segment[] = [];
  let i = 0;
  let textBuf = '';

  const flushText = () => {
    if (textBuf) {
      segments.push({ kind: 'text', content: textBuf });
      textBuf = '';
    }
  };

  while (i < input.length) {
    if (input[i] === '\\' && input[i + 1] === '$') {
      textBuf += '$';
      i += 2;
      continue;
    }

    if (input[i] === '$' && input[i + 1] === '$') {
      const end = input.indexOf('$$', i + 2);
      if (end !== -1) {
        flushText();
        segments.push({ kind: 'display', content: input.slice(i + 2, end).trim() });
        i = end + 2;
        continue;
      }
    }

    if (input[i] === '$') {
      let end = -1;
      for (let j = i + 1; j < input.length; j++) {
        if (input[j] === '$' && input[j - 1] !== '\\') {
          end = j;
          break;
        }
      }
      if (end !== -1) {
        flushText();
        segments.push({ kind: 'inline', content: input.slice(i + 1, end).trim() });
        i = end + 1;
        continue;
      }
    }

    textBuf += input[i];
    i += 1;
  }

  flushText();
  return segments;
}

function renderBoldAndBreaks(text: string, keyPrefix: string): React.ReactNode[] {
  const lines = text.split('\n');
  const out: React.ReactNode[] = [];

  lines.forEach((line, lineIdx) => {
    if (lineIdx > 0) {
      out.push(<br key={`${keyPrefix}-br-${lineIdx}`} />);
    }
    const boldParts = line.split(/(\*\*[^*]+\*\*)/g);
    boldParts.forEach((part, partIdx) => {
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        out.push(
          <strong key={`${keyPrefix}-${lineIdx}-${partIdx}`} className="font-bold">
            {part.slice(2, -2)}
          </strong>
        );
      } else if (part) {
        out.push(<React.Fragment key={`${keyPrefix}-${lineIdx}-${partIdx}`}>{part}</React.Fragment>);
      }
    });
  });

  return out;
}

export const MathText: React.FC<MathTextProps> = React.memo(({ text, className = '' }) => {
  const rendered = useMemo(() => {
    const segments = parseSegments(text);
    return segments.map((seg, idx) => {
      if (seg.kind === 'text') {
        return <React.Fragment key={idx}>{renderBoldAndBreaks(seg.content, `t${idx}`)}</React.Fragment>;
      }
      try {
        const html = katex.renderToString(seg.content, {
          displayMode: seg.kind === 'display',
          throwOnError: false,
          strict: 'ignore',
          trust: false,
        });
        if (seg.kind === 'display') {
          return (
            <span
              key={idx}
              className="block my-2 overflow-x-auto py-1 text-center"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        }
        return (
          <span
            key={idx}
            className="inline-block align-baseline max-w-full overflow-x-auto"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        );
      } catch {
        return (
          <code key={idx} className="px-1 rounded bg-black/5 dark:bg-white/10 text-sm">
            {seg.content}
          </code>
        );
      }
    });
  }, [text]);

  return <span className={className}>{rendered}</span>;
});

MathText.displayName = 'MathText';
