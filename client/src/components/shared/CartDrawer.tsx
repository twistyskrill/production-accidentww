import { useCartStore } from '../../store/cart';
import { Modal, IconButton, Icon, QtyStepper, Price, Button, Pill } from '../ui';
import styles from './CartDrawer.module.css';

interface CartDrawerProps {
  onCheckout: () => void;
}

export function CartDrawer({ onCheckout }: CartDrawerProps) {
  const isOpen = useCartStore((s) => s.isOpen);
  const closeCart = useCartStore((s) => s.closeCart);
  const items = useCartStore((s) => s.items);
  const removeItem = useCartStore((s) => s.removeItem);
  const updateQty = useCartStore((s) => s.updateQty);
  const total = useCartStore((s) => s.total());

  return (
    <Modal open={isOpen} onClose={closeCart} width={480}>
      <div className={styles.drawerHeader}>
        <div className={styles.drawerTitle}>
          <h2 className={styles.heading}>Корзина</h2>
          {items.length > 0 && <Pill>{items.length}</Pill>}
        </div>
        <IconButton onClick={closeCart} label="закрыть"><Icon.X /></IconButton>
      </div>

      {items.length === 0 ? (
        <div className={styles.empty}>Корзина пуста</div>
      ) : (
        <>
          <div className={styles.items}>
            {items.map((item) => {
              const primaryImage = item.product.images.find((i) => i.isPrimary) ?? item.product.images[0];
              return (
                <div key={`${item.product.id}-${item.color}`} className={styles.item}>
                  <div className={styles.itemImage}>
                    {primaryImage && (
                      <img src={primaryImage.url} alt={item.product.title} />
                    )}
                  </div>

                  <div className={styles.itemInfo}>
                    <div className={styles.itemTitle}>{item.product.title}</div>
                    {item.color && <div className={styles.itemColor}>{item.color}</div>}
                    <QtyStepper
                      value={item.quantity}
                      onChange={(q) => updateQty(item.product.id, item.color, q)}
                    />
                  </div>

                  <div className={styles.itemRight}>
                    <Price value={item.product.price * item.quantity} size="sm" />
                    <button
                      type="button"
                      onClick={() => removeItem(item.product.id, item.color)}
                      className={styles.removeBtn}
                      aria-label="Удалить"
                    >
                      <Icon.X size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className={styles.footer}>
            <div className={styles.totalRow}>
              <span className={styles.totalLabel}>Итого</span>
              <Price value={total} size="lg" />
            </div>
            <Button full size="lg" onClick={() => { closeCart(); onCheckout(); }}>
              Оформить заказ
            </Button>
          </div>
        </>
      )}
    </Modal>
  );
}
