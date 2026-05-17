import type { ButtonHTMLAttributes, CSSProperties } from 'react';
import { cn } from '../../utils/cn';
import styles from './Button.module.css';

type ButtonVariant = 'primary' | 'ghost' | 'outline' | 'light' | 'invert' | 'link';
type ButtonSize = 'sm' | 'md' | 'lg' | 'xl';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  full?: boolean;
  style?: CSSProperties;
}

export function Button({
  variant = 'primary',
  size = 'md',
  full,
  className,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      className={cn(styles.btn, styles[size], styles[variant], full && styles.full, className)}
      {...rest}
    >
      {children}
    </button>
  );
}
