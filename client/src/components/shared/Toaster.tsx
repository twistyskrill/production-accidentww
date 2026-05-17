import { useToastStore } from '../../store/toast';
import { Icon } from '../ui';
import styles from './Toaster.module.css';

export function Toaster() {
  const toasts = useToastStore((s) => s.toasts);
  const dismiss = useToastStore((s) => s.dismiss);

  return (
    <div className={styles.region} role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`${styles.toast} ${styles[t.kind]}`}>
          <span className={styles.icon} aria-hidden="true">
            {t.kind === 'success' && <Icon.Check size={14} />}
            {t.kind === 'error' && <Icon.X size={14} />}
            {t.kind === 'info' && <Icon.Plus size={14} />}
          </span>
          <span className={styles.message}>{t.message}</span>
          <button type="button" className={styles.close} onClick={() => dismiss(t.id)} aria-label="Закрыть">
            <Icon.X size={12} />
          </button>
        </div>
      ))}
    </div>
  );
}
