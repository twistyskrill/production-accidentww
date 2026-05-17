import { useEffect } from 'react';
import { Button, Modal } from '../ui';
import { useConfirmStore } from '../../store/confirm';
import styles from './ConfirmHost.module.css';

export function ConfirmHost() {
  const current = useConfirmStore((s) => s.current);
  const answer = useConfirmStore((s) => s.answer);

  useEffect(() => {
    if (!current) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter') answer(true);
      if (e.key === 'Escape') answer(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [current, answer]);

  if (!current) return null;

  return (
    <Modal open onClose={() => answer(false)} width={420}>
      <div className={styles.body}>
        {current.title && <h3 className={styles.title}>{current.title}</h3>}
        <p className={styles.message}>{current.message}</p>
        <div className={styles.actions}>
          <Button variant="outline" onClick={() => answer(false)}>
            {current.cancelText ?? 'Отмена'}
          </Button>
          <Button
            onClick={() => answer(true)}
            style={current.danger ? { background: 'var(--color-discount)', borderColor: 'var(--color-discount)' } : undefined}
          >
            {current.confirmText ?? 'Подтвердить'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
