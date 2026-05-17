import type { ReactNode, CSSProperties } from 'react';
import { cn } from '../../utils/cn';
import styles from './IconButton.module.css';

interface IconButtonProps {
  children: ReactNode;
  onClick?: () => void;
  size?: number;
  label?: string;
  style?: CSSProperties;
  type?: 'button' | 'submit';
  className?: string;
}

export function IconButton({
  children,
  onClick,
  size = 36,
  label,
  style: extraStyle,
  type = 'button',
  className,
}: IconButtonProps) {
  return (
    <button
      type={type}
      onClick={onClick}
      aria-label={label}
      className={cn(styles.btn, className)}
      style={{ width: size, height: size, ...extraStyle }}
    >
      {children}
    </button>
  );
}
