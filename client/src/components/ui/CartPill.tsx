import styles from './CartPill.module.css';
import { Icon } from './Icon';

interface CartPillProps { total: number; count: number; onClick?: () => void }

export function CartPill({ total, count, onClick }: CartPillProps) {
  return (
    <button type="button" onClick={onClick} className={styles.pill} aria-label="Корзина">
      <span className={styles.total}>{total.toLocaleString('ru-RU')},00 ₽</span>
      <span className={styles.iconWrap}>
        <Icon.Bag size={20} />
        {count > 0 && <span className={styles.badge}>{count}</span>}
      </span>
      <span className={styles.action}>Корзина</span>
    </button>
  );
}
