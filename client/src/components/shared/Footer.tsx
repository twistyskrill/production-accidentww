import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Logo, Icon } from '../ui';
import { useNewsletterSubscribe } from '../../api/newsletter';
import { useToast } from '../../store/toast';
import styles from './Footer.module.css';

const SOCIALS = [
  {
    label: 'Telegram',
    href: 'https://t.me/accidentworldwide',
    svg: <img src="/fork/static.tildacdn.com/tild3432-6636-4537-a135-363839636364/tg.png" alt="" />,
  },
  {
    label: 'ВКонтакте',
    href: 'https://vk.com/accidentworldwide',
    svg: <img src="/fork/static.tildacdn.com/tild3234-3630-4463-b435-666163636135/vk.png" alt="" />,
  },
  {
    label: 'TikTok',
    href: 'https://www.tiktok.com/@accidentworldwide',
    svg: (
      <svg width="25" height="25" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path fillRule="evenodd" clipRule="evenodd" d="M50 100c27.614 0 50-22.386 50-50S77.614 0 50 0 0 22.386 0 50s22.386 50 50 50Zm5.5-73.5h8.25C64.362 33.115 68.116 36 73 36v8c-3.573 0-6.884-1.04-9.625-2.813V57.5C63.375 65.508 56.883 72 48.875 72 40.867 72 34.375 65.508 34.375 57.5S40.867 43 48.875 43c.437 0 .868.027 1.292.077V51.2a6.625 6.625 0 1 0 5.333 6.55V26.5Z" fill="#ffffff" />
      </svg>
    ),
  },
];

const COLS = [
  {
    title: 'Информация',
    items: [
      { label: 'Главная', to: '/' },
      { label: 'Галерея', to: '/photos' },
      { label: 'Отследить заказ', to: '/track' },
      { label: 'Отзывы', to: 'https://t.me/accidentworldwide/137', external: true },
      { label: 'Контакты', to: '/contacts' },
    ],
  },
  {
    title: 'Подробности',
    items: [
      { label: 'Договор оферты', to: '/info' },
      { label: 'Политика конфиденциальности', to: '/policy' },
      { label: 'Оплата и возврат', to: '/payment' },
      { label: 'Отправка заказов', to: '/delivery' },
    ],
  },
  {
    title: 'Следите за нами',
    items: [
      { label: 'Telegram', to: 'https://t.me/accidentworldwide', external: true },
      { label: 'ВКонтакте', to: 'https://vk.com/accidentworldwide', external: true },
      { label: 'Tik Tok', to: 'https://www.tiktok.com/@accidentworldwide', external: true },
    ],
  },
];

function NewsletterForm() {
  const [email, setEmail] = useState('');
  const [issued, setIssued] = useState<string | null>(null);
  const subscribe = useNewsletterSubscribe();
  const toast = useToast();

  const handle = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    try {
      const result = await subscribe.mutateAsync(email.trim());
      const code = result.promoCode ?? null;
      if (result.already) {
        if (code) {
          toast.info(`Вы уже подписаны. Ваш промокод: ${code}`);
          setIssued(code);
        } else {
          toast.info('Вы уже подписаны на рассылку');
        }
      } else if (code) {
        toast.success(`Промокод ${code} (−${result.discountPercent ?? 10}%) скопирован в буфер`);
        try { await navigator.clipboard.writeText(code); } catch { /* noop */ }
        setIssued(code);
      } else {
        toast.success('Готово! Спасибо за подписку');
      }
      setEmail('');
    } catch (err) {
      const msg = (err as { response?: { data?: { error?: string } } }).response?.data?.error ?? 'Не удалось подписаться';
      toast.error(msg);
    }
  };

  if (issued) {
    return (
      <div className={styles.newsletterDone}>
        <div className={styles.newsletterDoneLabel}>Ваш промокод</div>
        <div className={styles.newsletterPromo}>{issued}</div>
        <p className={styles.newsletterHint}>Используйте при оформлении заказа.</p>
      </div>
    );
  }

  return (
    <form className={styles.newsletter} onSubmit={handle}>
      <div className={styles.newsletterText}>Подпишитесь — пришлём промокод −10% на первый заказ.</div>
      <div className={styles.newsletterRow}>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="your@email.com"
          className={styles.newsletterInput}
          aria-label="Email для подписки"
        />
        <button type="submit" disabled={subscribe.isPending} className={styles.newsletterBtn} aria-label="Подписаться">
          {subscribe.isPending ? '…' : <Icon.Mail size={16} />}
        </button>
      </div>
    </form>
  );
}

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.grid}`}>
        <div className={styles.brand}>
          <Logo size={48} variant="white" />
          <NewsletterForm />
          <p className={styles.copyright}>© Accident Worldwide 2026</p>
        </div>
        {COLS.map((col) => (
          <div key={col.title} className={styles.col}>
            <h4 className={styles.colTitle}>{col.title}</h4>
            <ul className={styles.colLinks}>
              {col.items.map((item) => (
                <li key={item.label}>
                  {item.external ? (
                    <a href={item.to} target="_blank" rel="nofollow noopener" className={styles.colLink}>{item.label}</a>
                  ) : (
                    <Link to={item.to} className={styles.colLink}>{item.label}</Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </footer>
  );
}
