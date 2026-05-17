import { useEffect, useRef, useState } from 'react';
import { ProductModal } from '../components/shared/ProductModal';
import { CatalogSection } from '../components/shared/CatalogSection';
import styles from './CatalogPage.module.css';
import type { Product } from '../../../shared/types';

export function CatalogPage() {
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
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
    <div className={styles.page}>
      <div className={styles.cover}>
        <video
          ref={videoRef}
          className={styles.coverMedia}
          src="/fork/video/hero.mp4"
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
        />
        <div className={styles.coverFilter} />
        <div className={styles.coverArrow}>
          <svg x="0px" y="0px" width="38.417px" height="18.592px" viewBox="0 0 38.417 18.592">
            <g>
              <path d="M19.208,18.592c-0.241,0-0.483-0.087-0.673-0.261L0.327,1.74c-0.408-0.372-0.438-1.004-0.066-1.413c0.372-0.409,1.004-0.439,1.413-0.066L19.208,16.24L36.743,0.261c0.411-0.372,1.042-0.342,1.413,0.066c0.372,0.408,0.343,1.041-0.065,1.413L19.881,18.332C19.691,18.505,19.449,18.592,19.208,18.592z" />
            </g>
          </svg>
        </div>
      </div>

      <div className={styles.heading}>
        <div className="container">
          <h1 className={styles.headingText}>Наш каталог</h1>
        </div>
      </div>

      <CatalogSection onSelect={setSelectedProduct} />

      <div className={styles.separator}>
        <div className={styles.separatorLine} />
      </div>

      <ProductModal
        product={selectedProduct}
        open={!!selectedProduct}
        onClose={() => setSelectedProduct(null)}
      />
    </div>
  );
}
