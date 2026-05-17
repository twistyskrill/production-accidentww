import { cn } from '../../utils/cn';
import styles from './Tabs.module.css';

interface TabOption { value: string; label: string }

interface TabsProps {
  value: string;
  onChange: (v: string) => void;
  options: TabOption[];
}

export function Tabs({ value, onChange, options }: TabsProps) {
  return (
    <div className={styles.tabs}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          className={cn(styles.tab, value === o.value && styles.active)}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
