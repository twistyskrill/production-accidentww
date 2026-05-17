import type React from 'react';
import { cn } from '../../utils/cn';
import styles from './Input.module.css';
import own from './Textarea.module.css';

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export function Textarea({ label, hint, error, className, rows = 4, ...rest }: TextareaProps) {
  return (
    <label className={styles.label}>
      {label && <span className={styles.labelText}>{label}</span>}
      <div className={styles.wrap}>
        <textarea
          rows={rows}
          className={cn(styles.input, own.textarea, error && styles.inputError, className)}
          {...rest}
        />
      </div>
      {error && <div className={styles.error}>{error}</div>}
      {!error && hint && <div className={styles.hint}>{hint}</div>}
    </label>
  );
}
