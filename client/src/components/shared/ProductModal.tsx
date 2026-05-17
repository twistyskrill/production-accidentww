import { useState, useEffect, useMemo, useRef } from 'react';
import type { FormEvent } from 'react';
import { Modal, IconButton, Icon, Price, Button, Input } from '../ui';
import { renderRichText } from '../../utils/renderRichText';
import { useCartStore } from '../../store/cart';
import { useSimilarProducts } from '../../api/products';
import { useNotifyOnStock } from '../../api/notifications';
import { ReviewSection } from './ReviewSection';
import { ShareMenu } from './ShareMenu';
import { useToast } from '../../store/toast';
import { estimateDelivery } from '../../utils/deliveryEstimate';
import { cn } from '../../utils/cn';
import styles from './ProductModal.module.css';
import type { Product } from '../../../../shared/types';

interface ProductModalProps {
  product: Product | null;
  open: boolean;
  onClose: () => void;
}

const SWIPE_THRESHOLD = 50;

export function ProductModal({ product: productProp, open, onClose }: ProductModalProps) {
  const [imgIdx, setImgIdx] = useState(0);
  const [product, setProduct] = useState<Product | null>(productProp);
  const [selectedValues, setSelectedValues] = useState<Record<string, string>>({});
  const addItem = useCartStore((s) => s.addItem);
  const openCart = useCartStore((s) => s.openCart);
  const { data: similar } = useSimilarProducts(product?.slug ?? '');
  const notifyStock = useNotifyOnStock();
  const toast = useToast();

  const [notifyEmail, setNotifyEmail] = useState('');
  const [notifyOpen, setNotifyOpen] = useState(false);

  const touchStartX = useRef<number | null>(null);
  const touchDx = useRef(0);

  useEffect(() => {
    setProduct(productProp);
    setImgIdx(0);
    setNotifyOpen(false);
    notifyStock.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productProp]);

  type OptValue = { id: string; value: string; priceDelta: number; stock: number | null; colorHex: string | null; imageUrl: string | null };
  const optionGroups = useMemo(() => {
    if (!product?.optionValues?.length) return [];
    const map = new Map<string, { id: string; name: string; sortOrder: number; values: OptValue[] }>();
    for (const v of product.optionValues) {
      const cur = map.get(v.option.id);
      const entry: OptValue = {
        id: v.id, value: v.value,
        priceDelta: v.priceDelta ?? 0,
        stock: v.stock ?? null,
        colorHex: v.colorHex ?? null,
        imageUrl: v.imageUrl ?? null,
      };
      if (cur) cur.values.push(entry);
      else map.set(v.option.id, { id: v.option.id, name: v.option.name, sortOrder: v.option.sortOrder, values: [entry] });
    }
    return Array.from(map.values()).sort((a, b) => a.sortOrder - b.sortOrder);
  }, [product]);

  useEffect(() => {
    if (!optionGroups.length) {
      setSelectedValues({});
      return;
    }
    setSelectedValues((cur) => {
      const next: Record<string, string> = {};
      for (const g of optionGroups) {
        next[g.id] = cur[g.id] && g.values.some((v) => v.id === cur[g.id]) ? cur[g.id] : g.values[0].id;
      }
      return next;
    });
  }, [optionGroups]);

  if (!product) return null;

  const handlePickSimilar = (p: Product) => {
    setProduct(p);
    setImgIdx(0);
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const images = product.images.slice().sort((a, b) => a.sortOrder - b.sortOrder);

  const next = () => setImgIdx((imgIdx + 1) % Math.max(images.length, 1));
  const prev = () => setImgIdx((imgIdx - 1 + Math.max(images.length, 1)) % Math.max(images.length, 1));

  const onTouchStart = (e: React.TouchEvent) => {
    if (images.length <= 1) return;
    touchStartX.current = e.touches[0].clientX;
    touchDx.current = 0;
  };
  const onTouchMove = (e: React.TouchEvent) => {
    if (touchStartX.current == null) return;
    touchDx.current = e.touches[0].clientX - touchStartX.current;
  };
  const onTouchEnd = () => {
    if (Math.abs(touchDx.current) > SWIPE_THRESHOLD) {
      if (touchDx.current < 0) next();
      else prev();
    }
    touchStartX.current = null;
    touchDx.current = 0;
  };

  const selectedValuesList = optionGroups
    .map((g) => g.values.find((x) => x.id === selectedValues[g.id]) ?? null);
  const priceDeltaTotal = selectedValuesList.reduce((sum, v) => sum + (v?.priceDelta ?? 0), 0);
  const effectivePrice = product.price + priceDeltaTotal;
  const effectiveOldPrice = product.oldPrice != null ? product.oldPrice + priceDeltaTotal : null;

  const anyOutOfStock = selectedValuesList.some((v) => v && v.stock !== null && v.stock <= 0);
  const inStock = product.stock > 0 && !anyOutOfStock;

  const selectionLabel = optionGroups
    .map((g, i) => {
      const v = selectedValuesList[i];
      return v ? `${g.name}: ${v.value}` : null;
    })
    .filter(Boolean)
    .join(', ');

  const handleAdd = () => {
    if (!inStock) return;
    addItem(product, selectionLabel || null);
    toast.success(`«${product.title}» в корзине`);
    openCart();
    onClose();
  };

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/catalog?product=${encodeURIComponent(product.slug)}`
      : `/catalog?product=${encodeURIComponent(product.slug)}`;

  const handleNotifySubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!notifyEmail.trim()) return;
    await notifyStock.mutateAsync({ email: notifyEmail.trim(), productId: product.id });
    setNotifyEmail('');
  };

  const notifyError = notifyStock.error
    ? (notifyStock.error as { response?: { data?: { error?: string } } }).response?.data?.error ?? 'Не удалось подписаться'
    : null;

  const deliveryWindow = estimateDelivery('COURIER');

  return (
    <Modal open={open} onClose={onClose} fullScreen>
      <div className={styles.topBar}>
        <button type="button" onClick={onClose} className={styles.backBtn}>
          <Icon.ArrowLeft size={16} /> Все товары
        </button>
        <IconButton onClick={onClose} label="закрыть"><Icon.X /></IconButton>
      </div>

      <div className={styles.content}>
        <div className={styles.grid}>
          {/* Gallery */}
          <div>
            <div
              className={styles.galleryMain}
              onTouchStart={onTouchStart}
              onTouchMove={onTouchMove}
              onTouchEnd={onTouchEnd}
            >
              {images.length > 1 && (
                <IconButton size={44} className={styles.galleryPrev} onClick={prev}>
                  <Icon.ChevronLeft />
                </IconButton>
              )}
              {images[imgIdx] ? (
                <img src={images[imgIdx].url} alt="" className={styles.galleryImg} draggable={false} />
              ) : (
                <div className={styles.galleryPlaceholder} />
              )}
              {images.length > 1 && (
                <IconButton size={44} className={styles.galleryNext} onClick={next}>
                  <Icon.ChevronRight />
                </IconButton>
              )}
              {images.length > 1 && (
                <div className={styles.galleryDots} aria-hidden="true">
                  {images.map((img, i) => (
                    <span key={img.id} className={cn(styles.galleryDot, i === imgIdx && styles.galleryDotActive)} />
                  ))}
                </div>
              )}
            </div>
            {images.length > 1 && (
              <div className={styles.thumbs}>
                {images.map((img, i) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setImgIdx(i)}
                    className={cn(styles.thumb, i === imgIdx && styles.thumbActive)}
                  >
                    <img src={img.url} alt="" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div className={styles.info}>
            <div className={styles.infoTitleRow}>
              <h1 className={styles.infoTitle}>{product.title}</h1>
              <ShareMenu url={shareUrl} title={product.title} />
            </div>
            <div className={styles.infoPrice}>
              <Price value={effectivePrice} old={effectiveOldPrice} size="lg" />
            </div>
            {optionGroups.length > 0 && (
              <div className={styles.optionsBlock}>
                {optionGroups.map((g) => (
                  <div key={g.id} className={styles.optionRow}>
                    <div className={styles.optionRowLabel}>{g.name}</div>
                    <div className={styles.optionRowChips}>
                      {g.values.map((v) => {
                        const active = selectedValues[g.id] === v.id;
                        const soldOut = v.stock !== null && v.stock <= 0;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            disabled={soldOut}
                            onClick={() => setSelectedValues((cur) => ({ ...cur, [g.id]: v.id }))}
                            className={cn(
                              styles.optionPill,
                              active && styles.optionPillActive,
                              soldOut && styles.optionPillDisabled,
                            )}
                            title={soldOut ? 'Нет в наличии' : undefined}
                          >
                            {v.imageUrl ? (
                              <img src={v.imageUrl} alt="" className={styles.optionPillImg} />
                            ) : v.colorHex ? (
                              <span className={styles.optionPillSwatch} style={{ background: v.colorHex }} />
                            ) : null}
                            <span>{v.value}</span>
                            {v.priceDelta !== 0 && (
                              <span className={styles.optionPillDelta}>
                                {v.priceDelta > 0 ? `+${v.priceDelta}` : v.priceDelta}₽
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {inStock ? (
              <>
                <div className={styles.infoAddBtn}>
                  <Button size="lg" onClick={handleAdd}>BUY NOW</Button>
                </div>
                <div className={styles.deliveryEstimate}>
                  <Icon.Box size={14} />
                  <span>Курьером — получите {deliveryWindow}</span>
                </div>
              </>
            ) : (
              <div className={styles.notifyBlock}>
                {!notifyOpen && !notifyStock.isSuccess && (
                  <>
                    <div className={styles.outOfStockBadge}>Нет в наличии</div>
                    <Button size="lg" variant="outline" onClick={() => setNotifyOpen(true)}>
                      Уведомить когда появится
                    </Button>
                  </>
                )}
                {notifyOpen && !notifyStock.isSuccess && (
                  <form onSubmit={handleNotifySubmit} className={styles.notifyForm}>
                    <Input
                      type="email"
                      placeholder="Ваш email"
                      value={notifyEmail}
                      onChange={(e) => setNotifyEmail(e.target.value)}
                      required
                    />
                    <Button type="submit" disabled={notifyStock.isPending}>
                      {notifyStock.isPending ? '...' : 'Подписаться'}
                    </Button>
                    {notifyError && <p className={styles.notifyError}>{notifyError}</p>}
                  </form>
                )}
                {notifyStock.isSuccess && (
                  <div className={styles.notifySuccess}>
                    <Icon.Check size={14} />
                    {notifyStock.data?.already
                      ? 'Вы уже подписаны на этот товар'
                      : 'Готово! Напишем когда появится'}
                  </div>
                )}
              </div>
            )}

            {product.description && (
              <div className={styles.infoDetails}>
                <div className={styles.detailsText}>{renderRichText(product.description)}</div>
              </div>
            )}
          </div>
        </div>

        <div className={styles.reviews}>
          <ReviewSection slug={product.slug} />
        </div>

        {similar && similar.length > 0 && (
          <div className={styles.similar}>
            <h3 className={styles.similarTitle}>Похожие товары</h3>
            <div className={styles.similarGrid}>
              {similar.map((p) => {
                const img = p.images.find((i) => i.isPrimary) ?? p.images[0];
                return (
                  <button
                    type="button"
                    key={p.id}
                    className={styles.similarCard}
                    onClick={() => handlePickSimilar(p)}
                  >
                    <div className={styles.similarImageWrap}>
                      {img && <img src={img.url} alt={p.title} />}
                    </div>
                    <div className={styles.similarName}>{p.title}</div>
                    <Price value={p.price} old={p.oldPrice} />
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
