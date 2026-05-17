import { Link, useLocation } from 'react-router-dom';
import { Button } from '../components/ui';
import styles from './OrderSuccessPage.module.css';

interface SuccessState {
  orderId?: string;
  email?: string;
}

export function OrderSuccessPage() {
  const location = useLocation();
  const state = (location.state as SuccessState | null) ?? null;
  const shortId = state?.orderId ? state.orderId.slice(-8).toUpperCase() : null;
  const trackHref = state?.orderId
    ? `/track?id=${encodeURIComponent(state.orderId)}${state.email ? `&email=${encodeURIComponent(state.email)}` : ''}`
    : '/track';

  return (
    <div className={styles.page}>
      <div className={styles.icon}>✓</div>
      <h1 className={styles.title}>Заказ оформлен!</h1>
      {shortId && (
        <p className={styles.orderId}>
          Номер заказа: <strong>#{shortId}</strong>
        </p>
      )}
      <p className={styles.description}>
        Мы получили ваш заказ и скоро свяжемся с вами. Статус заказа придёт на email.
      </p>
      <p className={styles.hint}>Отправка в течение 1–2 недель с момента заказа</p>
      <div className={styles.actions}>
        <Link to={trackHref}>
          <Button size="lg" variant="outline">Отследить заказ</Button>
        </Link>
        <Link to="/catalog">
          <Button size="lg">Продолжить покупки</Button>
        </Link>
      </div>
    </div>
  );
}
