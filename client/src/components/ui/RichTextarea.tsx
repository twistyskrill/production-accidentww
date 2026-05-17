import { useRef } from 'react';
import inputStyles from './Input.module.css';
import own from './RichTextarea.module.css';
import textareaOwn from './Textarea.module.css';
import { cn } from '../../utils/cn';

interface RichTextareaProps {
  label?: string;
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  rows?: number;
  hint?: string;
  error?: string;
}

export function RichTextarea({ label, value, onChange, placeholder, rows = 6, hint, error }: RichTextareaProps) {
  const ref = useRef<HTMLTextAreaElement>(null);

  const wrap = (marker: string) => {
    const ta = ref.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const before = value.slice(0, start);
    const sel = value.slice(start, end);
    const after = value.slice(end);
    const next = before + marker + sel + marker + after;
    onChange(next);
    requestAnimationFrame(() => {
      const node = ref.current;
      if (!node) return;
      node.focus();
      const innerStart = start + marker.length;
      const innerEnd = end + marker.length;
      node.setSelectionRange(innerStart, innerEnd);
    });
  };

  return (
    <label className={inputStyles.label}>
      {label && <span className={inputStyles.labelText}>{label}</span>}
      <div className={own.toolbar}>
        <button type="button" className={own.toolBtn} onClick={() => wrap('**')} title="Жирный (Ctrl+B)">
          <strong>B</strong>
        </button>
        <button type="button" className={own.toolBtn} onClick={() => wrap('*')} title="Курсив (Ctrl+I)">
          <em>I</em>
        </button>
        <span className={own.toolHint}>Поддерживается **жирный**, *курсив*, переносы строк</span>
      </div>
      <div className={inputStyles.wrap}>
        <textarea
          ref={ref}
          rows={rows}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') { e.preventDefault(); wrap('**'); }
            else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'i') { e.preventDefault(); wrap('*'); }
          }}
          className={cn(inputStyles.input, textareaOwn.textarea, own.textarea, error && inputStyles.inputError)}
        />
      </div>
      {error && <div className={inputStyles.error}>{error}</div>}
      {!error && hint && <div className={inputStyles.hint}>{hint}</div>}
    </label>
  );
}
