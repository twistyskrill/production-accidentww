import { useState, useEffect } from 'react';
import { Price, Pill } from '../ui';
import { useAuthStore } from '../../store/auth';
import { useFavorites, useToggleFavorite } from '../../api/users';
import { cn } from '../../utils/cn';
import styles from './ProductCard.module.css';
import type { Product } from '../../../../shared/types';

interface ProductCardProps {
  product: Product;
  onClick?: (p: Product) => void;
}

export function ProductCard({ product, onClick }: ProductCardProps) {
  const user = useAuthStore((s) => s.user);
  const { data: favorites } = useFavorites();
  const toggleFav = useToggleFavorite();
  const [bursting, setBursting] = useState(false);

  const isFav = favorites?.some((f) => f.id === product.id) ?? false;
  const primaryImage = product.images.find((i) => i.isPrimary) ?? product.images[0];

  useEffect(() => {
    if (!bursting) return;
    const t = setTimeout(() => setBursting(false), 700);
    return () => clearTimeout(t);
  }, [bursting]);

  const handleFav = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user) return;
    if (!isFav) setBursting(true);
    toggleFav.mutate({ productId: product.id, isFav });
  };

  return (
    <article className={styles.card} onClick={() => onClick?.(product)}>
      <div className={styles.imageWrap}>
        {primaryImage ? (
          <img src={primaryImage.url} alt={product.title} className={styles.image} />
        ) : (
          <div className={styles.placeholder} />
        )}

        {product.oldPrice && (
          <span className={styles.badge}>
            <Pill tone="sale">−{Math.round((1 - product.price / product.oldPrice) * 100)}%</Pill>
          </span>
        )}
        {product.isNew && !product.oldPrice && (
          <span className={styles.badge}>
            <Pill tone="dark">NEW</Pill>
          </span>
        )}

        {user && (
          <button
            type="button"
            onClick={handleFav}
            className={cn(styles.favBtn, isFav && styles.favBtnActive, bursting && styles.favBtnBurst)}
            aria-label={isFav ? 'Убрать из избранного' : 'В избранное'}
          >
            <svg
              className={styles.favIcon}
              viewBox="0 0 24 24"
              width="20"
              height="20"
              aria-hidden="true"
            >
              <path
                d="M12 21s-7.5-4.6-9.5-9.2C1 7.7 3.5 4 7.2 4c2 0 3.4 1 4.8 2.8C13.4 5 14.8 4 16.8 4c3.7 0 6.2 3.7 4.7 7.8C19.5 16.4 12 21 12 21z"
                fill={isFav ? '#000000' : 'none'}
                stroke="#000000"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
            </svg>
            <span className={styles.burstWrap} aria-hidden="true">
              {[...Array(6)].map((_, i) => (
                <span key={i} className={styles.burstDot} style={{ '--i': i } as React.CSSProperties} />
              ))}
            </span>
          </button>
        )}
      </div>

      <div className={styles.textWrap}>
        <h3 className={styles.title}>{product.title}</h3>
        {product.subtitle && <p className={styles.subtitle}>{product.subtitle}</p>}
        <Price value={product.price} old={product.oldPrice} />
      </div>
    </article>
  );
}
