import { cn } from '../../utils/cn';
import styles from './Price.module.css';

interface PriceProps { value: number; old?: number | null; size?: 'sm' | 'md' | 'lg' }

export function Price({ value, old, size = 'md' }: PriceProps) {
  return (
    <span className={cn(styles.price, styles[size])}>
      <span className={styles.current}>{value.toLocaleString('ru-RU')} р.</span>
      {old && <span className={styles.old}>{old.toLocaleString('ru-RU')} р.</span>}
    </span>
  );
}
