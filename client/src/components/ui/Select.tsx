import { Icon } from './Icon';
import styles from './Select.module.css';

interface SelectOption { value: string; label: string }

interface SelectProps {
  label?: string;
  value: string;
  onChange: (v: string) => void;
  options: SelectOption[];
  hint?: string;
}

export function Select({ label, value, onChange, options, hint }: SelectProps) {
  return (
    <label className={styles.label}>
      {label && <span className={styles.labelText}>{label}</span>}
      <div className={styles.wrap}>
        <select
          className={styles.select}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        >
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <span className={styles.chevron}><Icon.ChevronDown /></span>
      </div>
      {hint && <div className={styles.hint}>{hint}</div>}
    </label>
  );
}
