import { useEffect, useRef, useState } from 'react';
import { ProductModal } from '../components/shared/ProductModal';
import { CatalogSection } from '../components/shared/CatalogSection';
import styles from './HomePage.module.css';
import type { Product } from '../../../shared/types';

export function HomePage() {
  const [selected, setSelected] = useState<Product | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = true;
    const tryPlay = () => video.play().catch(() => undefined);
    tryPlay();
    video.addEventListener('canplay', tryPlay);
    return () => video.removeEventListener('canplay', tryPlay);
  }, []);

  return (
    <>
      <section className={styles.hero}>
        <video
          ref={videoRef}
          className={styles.heroVideo}
          src="/fork/video/hero.mp4"
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
        />
        <div className={styles.heroFilter} />
        <div className={styles.heroArrow}>
          <svg x="0px" y="0px" width="38.417px" height="18.592px" viewBox="0 0 38.417 18.592">
            <g>
              <path d="M19.208,18.592c-0.241,0-0.483-0.087-0.673-0.261L0.327,1.74c-0.408-0.372-0.438-1.004-0.066-1.413c0.372-0.409,1.004-0.439,1.413-0.066L19.208,16.24L36.743,0.261c0.411-0.372,1.042-0.342,1.413,0.066c0.372,0.408,0.343,1.041-0.065,1.413L19.881,18.332C19.691,18.505,19.449,18.592,19.208,18.592z" />
            </g>
          </svg>
        </div>
      </section>

      <section className={styles.heading}>
        <div className="container">
          <h1 className={styles.headingText}>Наш каталог</h1>
        </div>
      </section>

      <CatalogSection onSelect={setSelected} />

      <div className={styles.separator}>
        <div className={styles.separatorLine} />
      </div>

      <section className={styles.showcase}>
        <div className={`container ${styles.showcaseGrid}`}>
          <div className={styles.showcaseItem}>
            <img
              src="/fork/static.tildacdn.com/tild3565-6661-4666-b763-396661636331/photo_2025-05-19_17-.jpg"
              alt=""
              loading="lazy"
            />
          </div>
          <div className={styles.showcaseItem}>
            <img
              src="/fork/static.tildacdn.com/tild6463-3064-4338-b463-653436396234/photo_2025-09-27_22-.jpg"
              alt=""
              loading="lazy"
            />
          </div>
          <div className={styles.showcaseItem}>
            <img
              src="/fork/static.tildacdn.com/tild3666-3234-4834-b765-663130396562/photo_2025-11-08_16-.jpg"
              alt=""
              loading="lazy"
            />
          </div>
        </div>
      </section>

      <section id="contacts" className={styles.contacts}>
        <div className={`container ${styles.contactsInner}`}>
          <h2 className={styles.contactsTitle}>Остались какие-то вопросы?</h2>
          <p className={styles.contactsBody}>
            Возникли какие-либо проблемы с совершением нового заказа или же существующим? В таком случае
            Вам необходимо обратиться к нашей технической поддержке, которая постарается оперативно
            урегулировать все возникшие проблемы как можно скорее.
            <br />
            <br />
            На выбор предоставляются сразу 3 возможных варианта отправки обращения нашей технической
            поддержке, которые представлены ниже.
          </p>
          <p className={styles.contactsMuted}>
            Среднее время ожидания ответа от технической поддержки может варьироваться от 5 минут до 12 часов.
          </p>
          <div className={styles.contactsBtns}>
            <a href="https://t.me/accidentworldwide" target="_blank" rel="nofollow noopener" className={styles.contactsBtnOutline}>
              Telegram
            </a>
            <a href="https://vk.com/accidentworldwide" target="_blank" rel="nofollow noopener" className={styles.contactsBtnOutline}>
              ВКонтакте
            </a>
            <a href="mailto:accidentworldwide@gmail.com" className={styles.contactsBtnFill}>
              accidentworldwide@gmail.com
            </a>
          </div>
        </div>
      </section>

      <ProductModal product={selected} open={!!selected} onClose={() => setSelected(null)} />
    </>
  );
}
