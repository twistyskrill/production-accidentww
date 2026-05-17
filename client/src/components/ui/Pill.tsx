import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';
import styles from './Pill.module.css';

type PillTone = 'default' | 'dark' | 'sale';

interface PillProps { children: ReactNode; tone?: PillTone }

export function Pill({ children, tone = 'default' }: PillProps) {
  return (
    <span className={cn(styles.pill, styles[tone])}>
      {children}
    </span>
  );
}
