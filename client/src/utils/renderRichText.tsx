import { Fragment, type ReactNode } from 'react';

// Recursive inline parser: supports **bold** and *italic*.
// Whitespace (\n, \t, multiple spaces) must be preserved by the consumer via
// `white-space: pre-wrap` on the wrapping element.
function parse(text: string, keyPrefix: string): ReactNode[] {
  const out: ReactNode[] = [];
  let i = 0;
  let chunkStart = 0;
  const flushChunk = (until: number) => {
    if (until > chunkStart) out.push(text.slice(chunkStart, until));
  };

  while (i < text.length) {
    if (text[i] === '*' && text[i + 1] === '*') {
      const end = text.indexOf('**', i + 2);
      if (end !== -1) {
        flushChunk(i);
        const inner = text.slice(i + 2, end);
        out.push(
          <strong key={`${keyPrefix}-b-${i}`}>{parse(inner, `${keyPrefix}-b-${i}`)}</strong>,
        );
        i = end + 2;
        chunkStart = i;
        continue;
      }
    } else if (text[i] === '*' && text[i + 1] !== '*') {
      // single *italic*
      let end = -1;
      let j = i + 1;
      while (j < text.length) {
        if (text[j] === '*' && text[j + 1] !== '*') { end = j; break; }
        j++;
      }
      if (end !== -1) {
        flushChunk(i);
        const inner = text.slice(i + 1, end);
        out.push(
          <em key={`${keyPrefix}-i-${i}`}>{parse(inner, `${keyPrefix}-i-${i}`)}</em>,
        );
        i = end + 1;
        chunkStart = i;
        continue;
      }
    }
    i++;
  }
  flushChunk(text.length);
  return out;
}

export function renderRichText(text: string | null | undefined): ReactNode {
  if (!text) return null;
  return <Fragment>{parse(text, 'r')}</Fragment>;
}
