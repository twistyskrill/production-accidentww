import { useEffect, useRef, useState } from 'react';
import { Icon } from '../ui';
import { useToast } from '../../store/toast';
import styles from './ShareMenu.module.css';

interface ShareMenuProps {
  url: string;
  title: string;
}

export function ShareMenu({ url, title }: ShareMenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const toast = useToast();

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && 'share' in navigator) {
      try {
        await navigator.share({ title, url });
        return true;
      } catch {
        return false;
      }
    }
    return false;
  };

  const handleTrigger = async () => {
    const ok = await handleNativeShare();
    if (!ok) setOpen((v) => !v);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Ссылка скопирована');
    } catch {
      toast.error('Не удалось скопировать');
    }
    setOpen(false);
  };

  const encoded = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);

  return (
    <div className={styles.wrap} ref={ref}>
      <button
        type="button"
        className={styles.trigger}
        onClick={handleTrigger}
        aria-label="Поделиться"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <Icon.Share size={16} />
        <span>Поделиться</span>
      </button>
      {open && (
        <div className={styles.menu} role="menu">
          <button type="button" className={styles.item} onClick={copy}>
            <Icon.Link size={14} />
            <span>Скопировать ссылку</span>
          </button>
          <a
            className={styles.item}
            href={`https://t.me/share/url?url=${encoded}&text=${encodedTitle}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpen(false)}
            role="menuitem"
          >
            <Icon.Telegram size={14} />
            <span>Telegram</span>
          </a>
          <a
            className={styles.item}
            href={`https://api.whatsapp.com/send?text=${encodedTitle}%20${encoded}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpen(false)}
            role="menuitem"
          >
            <Icon.Whatsapp size={14} />
            <span>WhatsApp</span>
          </a>
          <a
            className={styles.item}
            href={`https://vk.com/share.php?url=${encoded}&title=${encodedTitle}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpen(false)}
            role="menuitem"
          >
            <Icon.Vk size={14} />
            <span>ВКонтакте</span>
          </a>
        </div>
      )}
    </div>
  );
}
