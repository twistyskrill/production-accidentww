import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Tabs, Button, Input } from '../components/ui';
import { ProductCard } from '../components/shared/ProductCard';
import { ProductModal } from '../components/shared/ProductModal';
import { useAuthStore } from '../store/auth';
import { useProfile, useUpdateProfile, useUserOrders, useFavorites } from '../api/users';
import { useLoyalty } from '../api/loyalty';
import { useToast } from '../store/toast';
import styles from './AccountPage.module.css';
import type { Product } from '../../../shared/types';

const STATUS_LABELS: Record<string, string> = {
  PENDING: 'Новый', CONFIRMED: 'Подтверждён', SHIPPED: 'Отправлен',
  DELIVERED: 'Доставлен', CANCELLED: 'Отменён',
};
const STATUS_COLORS: Record<string, string> = {
  PENDING: '#a06020', CONFIRMED: '#2E7D5B', SHIPPED: '#1a6fa8',
  DELIVERED: '#2E7D5B', CANCELLED: 'var(--color-discount)',
};
const STATUS_BG: Record<string, string> = {
  PENDING: '#fdf3e3', CONFIRMED: '#e8f5ee', SHIPPED: '#e3f0fb',
  DELIVERED: '#e8f5ee', CANCELLED: '#fde8e8',
};

export function AccountPage() {
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();
  const [tab, setTab] = useState('orders');

  if (!user) {
    return (
      <div className={styles.guard}>
        <p className={styles.guardText}>Войдите, чтобы открыть личный кабинет</p>
        <Button onClick={() => navigate('/')}>На главную</Button>
      </div>
    );
  }

  return (
    <div className={`container ${styles.page}`}>
      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>Личный кабинет</h1>
        <p className={styles.pageSubtitle}>
          {user.name ? `${user.name} · ` : ''}{user.email}
        </p>
      </div>

      <div className={styles.tabs}>
        <Tabs value={tab} onChange={setTab} options={[
          { value: 'orders', label: 'Заказы' },
          { value: 'profile', label: 'Профиль' },
          { value: 'favorites', label: 'Избранное' },
        ]} />
      </div>

      {tab === 'orders' && <OrdersTab />}
      {tab === 'profile' && <ProfileTab />}
      {tab === 'favorites' && <FavoritesTab />}
    </div>
  );
}

function OrdersTab() {
  const { data: orders, isLoading } = useUserOrders();
  const user = useAuthStore((s) => s.user);

  if (isLoading) return <div className={styles.loading}>Загрузка...</div>;

  if (!orders?.length) {
    return (
      <div className={styles.emptyBox}>
        <p className={styles.emptyText}>У вас пока нет заказов</p>
        <Link to="/catalog"><Button>В каталог</Button></Link>
      </div>
    );
  }

  return (
    <div className={styles.orderList}>
      {orders.map((order) => (
        <div key={order.id} className={styles.order}>
          <div className={styles.orderHeader}>
            <div className={styles.orderMeta}>
              <div>
                <div className={styles.orderMetaLabel}>Заказ</div>
                <div className={styles.orderMetaValue}>#{order.id.slice(-8).toUpperCase()}</div>
              </div>
              <div>
                <div className={styles.orderMetaLabel}>Дата</div>
                <div className={styles.orderMetaDate}>
                  {new Date(order.createdAt).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })}
                </div>
              </div>
              <div>
                <div className={styles.orderMetaLabel}>Сумма</div>
                <div className={styles.orderMetaTotal}>{order.total.toLocaleString('ru-RU')} р.</div>
              </div>
            </div>
            <div className={styles.orderStatusRow}>
              {order.statusComment && (
                <span className={styles.orderComment}>{order.statusComment}</span>
              )}
              <span
                className={styles.statusPill}
                style={{
                  background: STATUS_BG[order.status] ?? '#f5f5f5',
                  color: STATUS_COLORS[order.status] ?? 'var(--color-text)',
                }}
              >
                {STATUS_LABELS[order.status] ?? order.status}
              </span>
              <Link
                to={`/track?id=${encodeURIComponent(order.id)}${user?.email ? `&email=${encodeURIComponent(user.email)}` : ''}`}
                className={styles.trackLink}
              >
                Отследить →
              </Link>
            </div>
          </div>

          <div className={styles.orderItems}>
            {order.items.map((item) => {
              const img = item.product?.images?.[0];
              const title = item.product?.title ?? item.titleSnapshot ?? '(товар удалён)';
              return (
                <div key={item.id} className={styles.orderItem}>
                  <div className={styles.orderItemImg}>
                    {img && <img src={img.url} alt="" />}
                  </div>
                  <div className={styles.orderItemInfo}>
                    <Link to="/catalog" className={styles.orderItemLink}>{title}</Link>
                    <div className={styles.orderItemDetail}>
                      {item.quantity} шт. · {item.priceSnapshot.toLocaleString('ru-RU')} р./шт.
                    </div>
                  </div>
                  <div className={styles.orderItemTotal}>
                    {(item.priceSnapshot * item.quantity).toLocaleString('ru-RU')} р.
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

function LoyaltyCard() {
  const { data } = useLoyalty();
  if (!data) return null;

  return (
    <div className={styles.loyaltyCard}>
      <div className={styles.loyaltyHead}>
        <div>
          <div className={styles.loyaltyLabel}>Баллов на счету</div>
          <div className={styles.loyaltyValue}>{data.points.toLocaleString('ru-RU')}</div>
        </div>
        <div className={styles.loyaltyHint}>
          Получайте 5% баллами с каждого доставленного заказа. <br />
          Используйте при оформлении (до 50% суммы), 1 балл = 1 ₽.
        </div>
      </div>
      {data.transactions.length > 0 && (
        <div className={styles.loyaltyList}>
          {data.transactions.slice(0, 6).map((t) => (
            <div key={t.id} className={styles.loyaltyTx}>
              <div className={styles.loyaltyTxMain}>
                <span className={t.type === 'EARN' ? styles.loyaltyEarn : styles.loyaltySpend}>
                  {t.type === 'EARN' ? '+' : '−'}{t.amount}
                </span>
                <span className={styles.loyaltyTxNote}>{t.note ?? (t.type === 'EARN' ? 'Начислено' : 'Списано')}</span>
              </div>
              <span className={styles.loyaltyTxDate}>
                {new Date(t.createdAt).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ProfileTab() {
  const { data: profile } = useProfile();
  const updateProfile = useUpdateProfile();
  const toast = useToast();

  const [name, setName] = useState(profile?.name ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const error = (updateProfile.error as Error)?.message;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await updateProfile.mutateAsync({
        name: name || undefined,
        phone: phone || undefined,
        currentPassword: currentPassword || undefined,
        newPassword: newPassword || undefined,
      });
      setCurrentPassword('');
      setNewPassword('');
      toast.success('Профиль обновлён');
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  return (
    <div className={styles.profileForm}>
      <LoyaltyCard />
      <form onSubmit={handleSubmit} className={styles.profileFields}>
        <Input label="Email" value={profile?.email ?? ''} disabled style={{ opacity: 0.6 }} />
        <Input label="Имя" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ваше имя" autoComplete="name" />
        <Input label="Телефон" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+7 999 000 00 00" autoComplete="tel" />

        <div className={styles.passwordSection}>
          <p className={styles.passwordHint}>Смена пароля — заполните, только если хотите изменить</p>
          <div className={styles.passwordFields}>
            <Input label="Текущий пароль" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} autoComplete="current-password" />
            <Input label="Новый пароль" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Минимум 6 символов" autoComplete="new-password" error={error} />
          </div>
        </div>

        <div className={styles.profileActions}>
          <Button type="submit" disabled={updateProfile.isPending}>
            {updateProfile.isPending ? '...' : 'Сохранить'}
          </Button>
        </div>
      </form>
    </div>
  );
}

function FavoritesTab() {
  const { data: favorites, isLoading } = useFavorites();
  const [selected, setSelected] = useState<Product | null>(null);

  if (isLoading) return <div className={styles.loading}>Загрузка...</div>;

  if (!favorites?.length) {
    return (
      <div className={styles.emptyBox}>
        <p className={styles.emptyText}>Список избранного пуст</p>
        <Link to="/catalog"><Button>В каталог</Button></Link>
      </div>
    );
  }

  return (
    <>
      <div className={styles.favGrid}>
        {favorites.map((product) => (
          <ProductCard key={product.id} product={product} onClick={setSelected} />
        ))}
      </div>
      <ProductModal product={selected} open={!!selected} onClose={() => setSelected(null)} />
    </>
  );
}
