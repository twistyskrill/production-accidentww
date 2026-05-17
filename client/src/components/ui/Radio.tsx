import { cn } from '../../utils/cn';
import styles from './Radio.module.css';

interface RadioProps {
  checked: boolean;
  onChange: () => void;
  label: string;
  hint?: string;
  name?: string;
}

export function Radio({ checked, onChange, label, hint, name }: RadioProps) {
  return (
    <label className={styles.label}>
      <span className={cn(styles.dot, checked && styles.dotChecked)}>
        {checked && <span className={styles.dotInner} />}
      </span>
      <input
        type="radio"
        name={name}
        checked={checked}
        onChange={onChange}
        className={styles.hiddenInput}
      />
      <span className={styles.text}>
        {label}
        {hint && <span className={styles.hint}>{hint}</span>}
      </span>
    </label>
  );
}
