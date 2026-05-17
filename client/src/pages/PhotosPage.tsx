import { useState } from 'react';
import { Link } from 'react-router-dom';
import { usePhotoWall, type PhotoWallItem } from '../api/photos';
import styles from './PhotosPage.module.css';

export function PhotosPage() {
  const { data, isLoading } = usePhotoWall();
  const [active, setActive] = useState<PhotoWallItem | null>(null);

  return (
    <>
      <section className={styles.page}>
        <div className="container">
          <h1 className={styles.title}>Фото от покупателей</h1>
          <p className={styles.subtitle}>Настоящие игрушки на руках у тех, кто их получил.</p>

          {isLoading ? (
            <div className={styles.loading}>Загрузка…</div>
          ) : !data?.length ? (
            <div className={styles.empty}>Пока пусто. Купите игрушку — оставьте отзыв с фото!</div>
          ) : (
            <div className={styles.grid}>
              {data.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  className={styles.cell}
                  onClick={() => setActive(item)}
                >
                  <img src={item.url} alt="" loading="lazy" />
                  <div className={styles.cellOverlay}>
                    <div className={styles.cellRating}>{'★'.repeat(item.review.rating)}</div>
                    <div className={styles.cellTitle}>{item.review.product.title}</div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {active && (
        <div className={styles.lightbox} onClick={() => setActive(null)}>
          <div className={styles.lightboxInner} onClick={(e) => e.stopPropagation()}>
            <img src={active.url} alt="" className={styles.lightboxImg} />
            <div className={styles.lightboxInfo}>
              <div className={styles.lightboxStars}>{'★'.repeat(active.review.rating)}{'☆'.repeat(5 - active.review.rating)}</div>
              <div className={styles.lightboxAuthor}>{active.review.user.name ?? 'Покупатель'}</div>
              <Link to={`/catalog?product=${encodeURIComponent(active.review.product.slug)}`} className={styles.lightboxLink}>
                Смотреть товар «{active.review.product.title}» →
              </Link>
            </div>
          </div>
          <button type="button" className={styles.lightboxClose} aria-label="Закрыть">×</button>
        </div>
      )}
    </>
  );
}
