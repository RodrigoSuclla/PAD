import React, { useMemo } from 'react';
import katex from 'katex';

interface MathTextProps {
  text: string;
  className?: string;
  /** When true, wraps display equations with a clean subtle card container */
  boxedDisplay?: boolean;
}

type Token =
  | { kind: 'text'; content: string }
  | { kind: 'inline'; content: string }
  | { kind: 'display'; content: string }
  | { kind: 'bold'; children: Token[] }
  | { kind: 'newline' };

const KATEX_MACROS: Record<string, string> = {
  '\\sen': '\\operatorname{sen}',
  '\\Var': '\\operatorname{Var}',
  '\\Cov': '\\operatorname{Cov}',
  '\\round': '\\operatorname{round}',
};

/**
 * Parses text into an AST supporting:
 * - Display math: $$...$$
 * - Inline math: $...$
 * - Escaped dollar: \$
 * - Bold text that CAN safely contain inline math: **Media $\mu_X(t)$ constante**
 * - Line breaks: \n
 */
function tokenizeInline(input: string, allowBold = true): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  let textBuf = '';

  const flushText = () => {
    if (textBuf) {
      tokens.push({ kind: 'text', content: textBuf });
      textBuf = '';
    }
  };

  while (i < input.length) {
    // Escaped dollar
    if (input[i] === '\\' && input[i + 1] === '$') {
      textBuf += '$';
      i += 2;
      continue;
    }

    // Newline
    if (input[i] === '\n') {
      flushText();
      tokens.push({ kind: 'newline' });
      i += 1;
      continue;
    }

    // Display math $$...$$
    if (input[i] === '$' && input[i + 1] === '$') {
      const end = input.indexOf('$$', i + 2);
      if (end !== -1) {
        flushText();
        tokens.push({ kind: 'display', content: input.slice(i + 2, end).trim() });
        i = end + 2;
        continue;
      }
    }

    // Bold **...** (can wrap inline math $...$ cleanly!)
    if (allowBold && input[i] === '*' && input[i + 1] === '*') {
      // Find matching closing ** on the same paragraph (not across \n\n)
      let j = i + 2;
      let inMath = false;
      let closeIdx = -1;
      while (j < input.length - 1) {
        if (input[j] === '\\' && input[j + 1] === '$') {
          j += 2;
          continue;
        }
        if (input[j] === '$') {
          inMath = !inMath;
          j += 1;
          continue;
        }
        if (!inMath && input[j] === '\n') {
          break;
        }
        if (!inMath && input[j] === '*' && input[j + 1] === '*') {
          closeIdx = j;
          break;
        }
        j += 1;
      }
      if (closeIdx !== -1 && closeIdx > i + 2) {
        flushText();
        const inner = input.slice(i + 2, closeIdx);
        tokens.push({ kind: 'bold', children: tokenizeInline(inner, false) });
        i = closeIdx + 2;
        continue;
      }
    }

    // Inline math $...$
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
        tokens.push({ kind: 'inline', content: input.slice(i + 1, end).trim() });
        i = end + 1;
        continue;
      }
    }

    textBuf += input[i];
    i += 1;
  }

  flushText();
  return tokens;
}

function renderKatex(expr: string, displayMode: boolean): string {
  return katex.renderToString(expr, {
    displayMode,
    throwOnError: false,
    strict: 'ignore',
    trust: false,
    macros: KATEX_MACROS,
  });
}

function renderTokens(tokens: Token[], keyPrefix: string, boxedDisplay: boolean): React.ReactNode[] {
  return tokens.map((tok, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (tok.kind === 'text') {
      return <React.Fragment key={key}>{tok.content}</React.Fragment>;
    }
    if (tok.kind === 'newline') {
      return <br key={key} />;
    }
    if (tok.kind === 'bold') {
      return (
        <strong key={key} className="font-extrabold text-inherit">
          {renderTokens(tok.children, `${key}-b`, boxedDisplay)}
        </strong>
      );
    }
    if (tok.kind === 'display') {
      const html = renderKatex(tok.content, true);
      return (
        <span
          key={key}
          className={`math-display-wrap ${
            boxedDisplay
              ? 'my-2.5 rounded-xl bg-slate-50/90 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-700/80 px-3 py-2.5'
              : 'my-2 py-1'
          }`}
          dangerouslySetInnerHTML={{ __html: html }}
        />
      );
    }
    // Inline math: MUST remain display: inline (never inline-block + overflow-x: auto)
    // so CSS baselines align cleanly with surrounding Spanish words and punctuation.
    const html = renderKatex(tok.content, false);
    return (
      <span
        key={key}
        className="math-inline"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  });
}

export const MathText: React.FC<MathTextProps> = React.memo(
  ({ text, className = '', boxedDisplay = false }) => {
    const nodes = useMemo(() => {
      const tokens = tokenizeInline(text);
      return renderTokens(tokens, 'm', boxedDisplay);
    }, [text, boxedDisplay]);

    return <span className={`math-prose ${className}`}>{nodes}</span>;
  }
);

MathText.displayName = 'MathText';
