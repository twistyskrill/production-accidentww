import { IconButton } from './IconButton';
import { Icon } from './Icon';
import styles from './QtyStepper.module.css';

interface QtyStepperProps { value: number; onChange: (v: number) => void; min?: number }

export function QtyStepper({ value, onChange, min = 1 }: QtyStepperProps) {
  return (
    <div className={styles.stepper}>
      <IconButton size={28} onClick={() => onChange(Math.max(min, value - 1))} label="убрать">
        <Icon.Minus size={20} />
      </IconButton>
      <span className={styles.value}>{value}</span>
      <IconButton size={28} onClick={() => onChange(value + 1)} label="добавить">
        <Icon.Plus size={20} />
      </IconButton>
    </div>
  );
}
