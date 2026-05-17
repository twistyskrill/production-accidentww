import { useState, useEffect } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Input, Radio, Icon } from '../components/ui';
import { useCartStore } from '../store/cart';
import { useCreateOrder } from '../api/cart';
import { useProfile } from '../api/users';
import { useValidatePromo } from '../api/promo';
import { useLoyalty } from '../api/loyalty';
import { useAuthStore } from '../store/auth';
import { useToast } from '../store/toast';
import styles from './CheckoutPage.module.css';
import type { PromoResult } from '../api/promo';

type DeliveryType = 'PICKUP' | 'COURIER' | 'POST';

const DELIVERY_OPTIONS: { value: DeliveryType; label: string; hint: string }[] = [
  { value: 'PICKUP', label: 'Самовывоз', hint: 'Бесплатно' },
  { value: 'COURIER', label: 'Курьер', hint: 'По договорённости' },
  { value: 'POST', label: 'Почта России', hint: 'По тарифу' },
];

export function CheckoutPage() {
  const navigate = useNavigate();
  const items = useCartStore((s) => s.items);
  const total = useCartStore((s) => s.total());
  const createOrder = useCreateOrder();
  const validatePromo = useValidatePromo();
  const { data: profile } = useProfile();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [delivery, setDelivery] = useState<DeliveryType>('PICKUP');
  const [address, setAddress] = useState('');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<PromoResult | null>(null);
  const [pointsToUse, setPointsToUse] = useState(0);

  const user = useAuthStore((s) => s.user);
  const { data: loyalty } = useLoyalty(!!user);
  const toast = useToast();

  useEffect(() => {
    if (!profile) return;
    if (!name && profile.name) setName(profile.name); // eslint-disable-line react-hooks/set-state-in-effect
    if (!email && profile.email) setEmail(profile.email);
    if (!phone && profile.phone) setPhone(profile.phone);
  }, [profile]); // eslint-disable-line react-hooks/exhaustive-deps

  if (items.length === 0) {
    return (
      <div className={styles.empty}>
        <p className={styles.emptyText}>Корзина пуста</p>
        <Button onClick={() => navigate('/catalog')}>В каталог</Button>
      </div>
    );
  }

  const discount = appliedPromo ? Math.round(total * appliedPromo.discountPercent / 100) : 0;
  const afterPromo = total - discount;
  const pointsCap = Math.min(loyalty?.points ?? 0, Math.floor(afterPromo * 0.5));
  const pointsApplied = Math.min(pointsToUse, pointsCap);
  const finalTotal = afterPromo - pointsApplied;

  const handleApplyPromo = async () => {
    if (!promoInput.trim()) return;
    try {
      const result = await validatePromo.mutateAsync(promoInput.trim());
      setAppliedPromo(result);
    } catch {
      setAppliedPromo(null);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const result = await createOrder.mutateAsync({
        contactName: name,
        contactEmail: email,
        contactPhone: phone,
        deliveryType: delivery,
        deliveryAddress: delivery !== 'PICKUP' ? address : undefined,
        items: items.map((i) => ({ productId: i.product.id, quantity: i.quantity })),
        promoCode: appliedPromo?.code,
        pointsToUse: pointsApplied,
      });
      toast.success('Заказ оформлен');
      navigate('/order-success', { state: { orderId: result.order.id, email } });
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const promoError = validatePromo.error ? (validatePromo.error as Error).message : null;

  return (
    <div className={`container ${styles.page}`}>
      <button type="button" onClick={() => navigate(-1)} className={styles.backBtn}>
        <Icon.ArrowLeft size={16} /> Назад
      </button>

      <h1 className={`h1 ${styles.heading}`}>Оформление заказа</h1>

      <div className={styles.layout}>
        <form onSubmit={handleSubmit} className={styles.form}>
          <section>
            <h2 className={styles.sectionTitle}>Контактные данные</h2>
            <div className={styles.fieldGroup}>
              <Input label="Имя" placeholder="Ваше имя" value={name} onChange={(e) => setName(e.target.value)} required autoComplete="name" />
              <Input label="Email" type="email" placeholder="example@mail.ru" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
              <Input label="Телефон" type="tel" placeholder="+7 999 000 00 00" value={phone} onChange={(e) => setPhone(e.target.value)} required autoComplete="tel" />
            </div>
          </section>

          <section>
            <h2 className={styles.sectionTitle}>Способ доставки</h2>
            <div className={styles.deliveryOptions}>
              {DELIVERY_OPTIONS.map((opt) => (
                <Radio
                  key={opt.value}
                  name="delivery"
                  checked={delivery === opt.value}
                  onChange={() => setDelivery(opt.value)}
                  label={opt.label}
                  hint={opt.hint}
                />
              ))}
            </div>
            {delivery !== 'PICKUP' && (
              <div className={styles.deliveryAddress}>
                <Input
                  label="Адрес доставки"
                  placeholder="Город, улица, дом, квартира"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  required
                  autoComplete="street-address"
                />
              </div>
            )}
          </section>

          <section>
            <h2 className={styles.sectionTitle}>Промокод</h2>
            {appliedPromo ? (
              <div className={styles.promoApplied}>
                <span className={styles.promoCode}>
                  {appliedPromo.code} — скидка {appliedPromo.discountPercent}%
                </span>
                <button
                  type="button"
                  onClick={() => { setAppliedPromo(null); setPromoInput(''); }}
                  className={styles.promoRemove}
                >
                  Убрать
                </button>
              </div>
            ) : (
              <div className={styles.promoRow}>
                <div className={styles.promoInput}>
                  <Input
                    placeholder="Введите промокод"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    error={promoError ?? undefined}
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleApplyPromo}
                  disabled={validatePromo.isPending || !promoInput.trim()}
                  className={styles.promoBtn}
                >
                  {validatePromo.isPending ? '...' : 'Применить'}
                </Button>
              </div>
            )}
          </section>

          {user && loyalty && loyalty.points > 0 && pointsCap > 0 && (
            <section>
              <h2 className={styles.sectionTitle}>Баллы лояльности</h2>
              <div className={styles.loyaltyRow}>
                <div className={styles.loyaltyMeta}>
                  <span>Доступно: <strong>{loyalty.points}</strong></span>
                  <span className={styles.loyaltyMaxHint}>
                    Можно списать до {pointsCap} (50% суммы)
                  </span>
                </div>
                <div className={styles.loyaltySliderRow}>
                  <input
                    type="range"
                    min={0}
                    max={pointsCap}
                    step={1}
                    value={pointsApplied}
                    onChange={(e) => setPointsToUse(Number(e.target.value))}
                    className={styles.loyaltySlider}
                    aria-label="Количество баллов к списанию"
                  />
                  <input
                    type="number"
                    min={0}
                    max={pointsCap}
                    value={pointsApplied}
                    onChange={(e) => setPointsToUse(Math.max(0, Math.min(pointsCap, Number(e.target.value) || 0)))}
                    className={styles.loyaltyNumber}
                  />
                </div>
              </div>
            </section>
          )}

          {createOrder.error && (
            <p className={styles.formError}>{(createOrder.error as Error).message}</p>
          )}

          <Button type="submit" size="lg" disabled={createOrder.isPending}>
            {createOrder.isPending ? 'Оформляем...' : 'Подтвердить заказ'}
          </Button>
        </form>

        <aside className={styles.aside}>
          <h3 className={styles.asideTitle}>Ваш заказ</h3>
          <div className={styles.asideItems}>
            {items.map((item) => {
              const img = item.product.images.find((i) => i.isPrimary) ?? item.product.images[0];
              return (
                <div key={`${item.product.id}-${item.color}`} className={styles.asideItem}>
                  <div className={styles.asideItemImg}>
                    {img && <img src={img.url} alt="" />}
                  </div>
                  <div className={styles.asideItemInfo}>
                    <div className={styles.asideItemName}>{item.product.title}</div>
                    <div className={styles.asideItemQty}>{item.quantity} шт.</div>
                  </div>
                  <div className={styles.asideItemPrice}>
                    {(item.product.price * item.quantity).toLocaleString('ru-RU')} р.
                  </div>
                </div>
              );
            })}
          </div>

          <div className={styles.asideTotals}>
            <div className={styles.asideTotalRow}>
              <span className={styles.asideTotalLabel}>Подытог</span>
              <span className={styles.asideTotalValue}>{total.toLocaleString('ru-RU')} р.</span>
            </div>
            {discount > 0 && (
              <div className={styles.asideTotalRow}>
                <span className={styles.asideTotalLabel}>Скидка ({appliedPromo?.discountPercent}%)</span>
                <span className={styles.asideDiscountValue}>−{discount.toLocaleString('ru-RU')} р.</span>
              </div>
            )}
            {pointsApplied > 0 && (
              <div className={styles.asideTotalRow}>
                <span className={styles.asideTotalLabel}>Баллы</span>
                <span className={styles.asideDiscountValue}>−{pointsApplied.toLocaleString('ru-RU')} р.</span>
              </div>
            )}
            <div className={styles.asideFinalRow} style={{ borderTop: discount > 0 || pointsApplied > 0 ? '1px solid var(--color-border)' : 'none' }}>
              <span className={styles.asideFinalLabel}>Итого</span>
              <span className={styles.asideFinalValue}>{finalTotal.toLocaleString('ru-RU')} р.</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
