import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Logo, CartPill, Button } from '../ui';
import { useCartStore } from '../../store/cart';
import { useAuthStore } from '../../store/auth';
import { useLogout } from '../../api/auth';
import { AuthModal } from './AuthModal';
import { cn } from '../../utils/cn';
import styles from './Header.module.css';

const NAV = [
  { path: '/', label: 'Главная' },
  { path: '/photos', label: 'Галерея' },
  { path: '/track', label: 'Отслеживание' },
  { path: '/#contacts', label: 'Контакты' },
];

export function Header() {
  const location = useLocation();
  const total = useCartStore((s) => s.total());
  const count = useCartStore((s) => s.count());
  const openCart = useCartStore((s) => s.openCart);
  const user = useAuthStore((s) => s.user);
  const isAdmin = useAuthStore((s) => s.isAdmin);
  const logout = useLogout();
  const [authOpen, setAuthOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const isActiveLink = (path: string) => {
    if (path === '/') return location.pathname === '/';
    if (path.startsWith('/#')) return location.pathname === '/';
    return location.pathname === path;
  };

  return (
    <>
      <header className={styles.header}>
        <div className={`container ${styles.inner}`}>
          <Link to="/" className={styles.logoLink}>
            <Logo size={56} variant="black" />
          </Link>

          <nav className={styles.nav}>
            {NAV.map((item) => (
              <a
                key={item.path}
                href={item.path}
                className={cn(styles.navLink, isActiveLink(item.path) && styles.navLinkActive)}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className={styles.right}>
            {user ? (
              <>
                {isAdmin() && (
                  <Link to="/admin" className={styles.adminLink}>Админ</Link>
                )}
                <Link to="/account" className={styles.userLink}>
                  {user.name ?? user.email}
                </Link>
                <Button variant="ghost" size="sm" onClick={() => logout.mutate()} disabled={logout.isPending} className={styles.authBtn}>
                  Выйти
                </Button>
              </>
            ) : (
              <Button variant="outline" size="sm" onClick={() => setAuthOpen(true)} className={styles.authBtn}>
                Войти
              </Button>
            )}
            <CartPill total={total} count={count} onClick={openCart} />
            <button
              type="button"
              className={styles.menuBtn}
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              aria-label="Открыть меню"
            >
              Меню
            </button>
          </div>
        </div>
      </header>

      <div className={cn(styles.mobileMenu, menuOpen && styles.mobileMenuOpen)}>
        <div className={styles.mobileMenuInner}>
          <button type="button" className={styles.mobileClose} onClick={() => setMenuOpen(false)}>
            Закрыть
          </button>
          <div className={styles.mobileLinks}>
            {NAV.map((item) => (
              <a key={item.path} href={item.path} onClick={() => setMenuOpen(false)} className={styles.mobileLink}>
                {item.label}
              </a>
            ))}
            <a href="https://t.me/accidentworldwide/137" target="_blank" rel="noopener noreferrer" className={styles.mobileLink}>
              Отзывы
            </a>
            <a href="/info" className={styles.mobileLink}>Договор оферты</a>
            <a href="/payment" className={styles.mobileLink}>Оплата и возврат</a>
            <a href="/delivery" className={styles.mobileLink}>Отправка заказов</a>
          </div>
        </div>
      </div>

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </>
  );
}
