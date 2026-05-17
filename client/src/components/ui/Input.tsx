import type { ReactNode } from 'react';
import type React from 'react';
import { cn } from '../../utils/cn';
import styles from './Input.module.css';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  icon?: ReactNode;
}

export function Input({ label, hint, error, icon, className, ...rest }: InputProps) {
  return (
    <label className={styles.label}>
      {label && <span className={styles.labelText}>{label}</span>}
      <div className={styles.wrap}>
        <input
          className={cn(styles.input, error && styles.inputError, icon && styles.inputIcon, className)}
          {...rest}
        />
        {icon && <span className={styles.icon}>{icon}</span>}
      </div>
      {error && <div className={styles.error}>{error}</div>}
      {!error && hint && <div className={styles.hint}>{hint}</div>}
    </label>
  );
}
