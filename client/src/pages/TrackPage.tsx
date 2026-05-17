import { useState } from 'react';
import type { FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button, Input, Icon } from '../components/ui';
import { useTrackOrder } from '../api/track';
import { estimateDelivery } from '../utils/deliveryEstimate';
import styles from './TrackPage.module.css';

const STATUS_LABEL: Record<string, string> = {
  PENDING: 'В обработке',
  CONFIRMED: 'Подтверждён',
  SHIPPED: 'Отправлен',
  DELIVERED: 'Доставлен',
  CANCELLED: 'Отменён',
};

const STAGES = ['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED'] as const;

export function TrackPage() {
  const [params, setParams] = useSearchParams();
  const [id, setId] = useState(params.get('id') ?? '');
  const [email, setEmail] = useState(params.get('email') ?? '');
  const track = useTrackOrder();

  const handle = (e: FormEvent) => {
    e.preventDefault();
    if (!id.trim() || !email.trim()) return;
    setParams({ id: id.trim(), email: email.trim() }, { replace: true });
    track.mutate({ id: id.trim(), email: email.trim() });
  };

  const error = track.error ? (track.error as { response?: { data?: { error?: string } } }).response?.data?.error ?? 'Не удалось найти заказ' : null;
  const order = track.data;
  const currentIdx = order ? STAGES.indexOf(order.status as typeof STAGES[number]) : -1;
  const cancelled = order?.status === 'CANCELLED';

  return (
    <section className={styles.page}>
      <div className="container">
        <h1 className={styles.title}>Отслеживание заказа</h1>
        <p className={styles.hint}>
          Введите номер заказа из письма-подтверждения и email, на который был оформлен заказ.
        </p>

        <form onSubmit={handle} className={styles.form}>
          <Input
            placeholder="Номер заказа"
            value={id}
            onChange={(e) => setId(e.target.value)}
            required
          />
          <Input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <Button type="submit" disabled={track.isPending} className={styles.submitBtn}>
            {track.isPending ? 'Ищу...' : 'Найти'}
          </Button>
        </form>

        {error && !track.isPending && <p className={styles.error}>{error}</p>}

        {order && (
          <article className={styles.card}>
            <div className={styles.cardHead}>
              <div>
                <div className={styles.label}>Заказ</div>
                <div className={styles.orderId}>#{order.id.slice(0, 8).toUpperCase()}</div>
              </div>
              <div className={cancelled ? styles.statusCancelled : styles.statusBadge}>
                {STATUS_LABEL[order.status]}
              </div>
            </div>

            {!cancelled && (
              <div className={styles.progress}>
                {STAGES.map((stage, i) => (
                  <div key={stage} className={styles.stage}>
                    <div className={`${styles.stageDot} ${i <= currentIdx ? styles.stageDotDone : ''}`}>
                      {i <= currentIdx && <Icon.Check size={10} />}
                    </div>
                    <div className={styles.stageLabel}>{STATUS_LABEL[stage]}</div>
                    {i < STAGES.length - 1 && (
                      <div className={`${styles.stageLine} ${i < currentIdx ? styles.stageLineDone : ''}`} />
                    )}
                  </div>
                ))}
              </div>
            )}

            {order.statusComment && (
              <p className={styles.comment}>{order.statusComment}</p>
            )}

            <div className={styles.row}>
              <span className={styles.label}>Получатель</span>
              <span>{order.contactName}</span>
            </div>
            <div className={styles.row}>
              <span className={styles.label}>Доставка</span>
              <span>
                {order.deliveryType === 'PICKUP' && 'Самовывоз'}
                {order.deliveryType === 'COURIER' && 'Курьер'}
                {order.deliveryType === 'POST' && 'Почта России'}
                {order.deliveryAddress && ` · ${order.deliveryAddress}`}
              </span>
            </div>
            {!['DELIVERED', 'CANCELLED'].includes(order.status) && (
              <div className={styles.row}>
                <span className={styles.label}>Ожидаемая дата</span>
                <span>{estimateDelivery(order.deliveryType, new Date(order.createdAt))}</span>
              </div>
            )}

            <div className={styles.items}>
              {order.items.map((item) => {
                const img = item.product?.images?.[0];
                const title = item.product?.title ?? item.titleSnapshot ?? '(товар удалён)';
                return (
                  <div key={item.id} className={styles.item}>
                    <div className={styles.itemImg}>
                      {img && <img src={img.url} alt="" />}
                    </div>
                    <div className={styles.itemMain}>
                      <div className={styles.itemTitle}>{title}</div>
                      <div className={styles.itemMeta}>{item.quantity} × {item.priceSnapshot.toLocaleString('ru-RU')} ₽</div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className={styles.totals}>
              <div className={styles.totalRow}>
                <span>Сумма</span>
                <span>{order.subtotal.toLocaleString('ru-RU')} ₽</span>
              </div>
              {order.discount > 0 && (
                <div className={styles.totalRow}>
                  <span>Скидка</span>
                  <span>−{order.discount.toLocaleString('ru-RU')} ₽</span>
                </div>
              )}
              <div className={styles.totalFinal}>
                <span>Итого</span>
                <strong>{order.total.toLocaleString('ru-RU')} ₽</strong>
              </div>
            </div>
          </article>
        )}
      </div>
    </section>
  );
}
