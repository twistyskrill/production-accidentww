import { useState, useEffect, useRef } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Tabs, Button, Input, RichTextarea, Select, Modal, IconButton, Icon, Pill } from '../components/ui';
import { useAuthStore } from '../store/auth';
import {
  useAdminProducts, useCreateProduct, useUpdateProduct, useDeleteProduct,
  useUploadImages, useDeleteImage, useReorderProductImages, useReorderProducts,
  useAdminOrders, useUpdateOrderStatus, useBulkOrdersStatus, useBulkProductAction,
  useAdminStats, useAdminPromos, useCreatePromo, useTogglePromo,
  useAdminOptions, useCreateOption, useUpdateOption, useDeleteOption,
  useCreateOptionValue, useUpdateOptionValue, useDeleteOptionValue, useUploadOptionValueImage,
  type AdminProductOption, type AdminOptionValue,
} from '../api/admin';
import { apiClient } from '../api/client';
import { useConfirm } from '../store/confirm';
import { useToast } from '../store/toast';
import { useCategories } from '../api/products';
import styles from './AdminPage.module.css';
import type { Product } from '../../../shared/types';

const STATUS_LABELS: Record<string, string> = {
  PENDING: 'Новый', CONFIRMED: 'Подтверждён', SHIPPED: 'Отправлен',
  DELIVERED: 'Доставлен', CANCELLED: 'Отменён',
};
const STATUS_COLORS: Record<string, string> = {
  PENDING: 'var(--color-text)', CONFIRMED: '#2E7D5B', SHIPPED: '#1a6fa8',
  DELIVERED: '#2E7D5B', CANCELLED: 'var(--color-discount)',
};
const DELIVERY_LABELS: Record<string, string> = { PICKUP: 'Самовывоз', COURIER: 'Курьер', POST: 'Почта' };

export function AdminPage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const [tab, setTab] = useState('products');

  if (!user || user.role !== 'ADMIN') {
    return (
      <div className={styles.guard}>
        <p className={styles.guardText}>Доступ запрещён</p>
        <Button onClick={() => navigate('/')}>На главную</Button>
      </div>
    );
  }

  return (
    <div className={`container ${styles.page}`}>
      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>Панель администратора</h1>
      </div>

      <div className={styles.tabs}>
        <Tabs value={tab} onChange={setTab} options={[
          { value: 'products', label: 'Товары' },
          { value: 'options', label: 'Опции' },
          { value: 'orders', label: 'Заказы' },
          { value: 'stats', label: 'Статистика' },
          { value: 'promo', label: 'Промокоды' },
        ]} />
      </div>

      {tab === 'products' && <ProductsTab />}
      {tab === 'options' && <OptionsTab />}
      {tab === 'orders' && <OrdersTab />}
      {tab === 'stats' && <StatsTab />}
      {tab === 'promo' && <PromoTab />}
    </div>
  );
}

// ─── Products Tab ─────────────────────────────────────────────────────────────

function ProductsTab() {
  const { data: products, isLoading } = useAdminProducts();
  const deleteProduct = useDeleteProduct();
  const updateProduct = useUpdateProduct();
  const bulkAction = useBulkProductAction();
  const reorderProducts = useReorderProducts();
  const confirm = useConfirm();
  const toast = useToast();
  const [editProductId, setEditProductId] = useState<string | null>(null);
  const editProduct = editProductId ? (products ?? []).find((p) => p.id === editProductId) ?? null : null;
  const [showCreate, setShowCreate] = useState(false);
  const [deleteError, setDeleteError] = useState<{ id: string; msg: string } | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const [dragId, setDragId] = useState<string | null>(null);
  const [localOrder, setLocalOrder] = useState<string[] | null>(null);

  const orderedProducts = (() => {
    const list = products ?? [];
    if (!localOrder) return list;
    const byId = new Map(list.map((p) => [p.id, p]));
    const ordered = localOrder.map((id) => byId.get(id)).filter(Boolean) as typeof list;
    for (const p of list) if (!localOrder.includes(p.id)) ordered.push(p);
    return ordered;
  })();

  const handleRowDragStart = (id: string) => (e: React.DragEvent) => {
    setDragId(id);
    setLocalOrder(orderedProducts.map((p) => p.id));
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleRowDragOver = (overId: string) => (e: React.DragEvent) => {
    e.preventDefault();
    if (!dragId || dragId === overId) return;
    setLocalOrder((cur) => {
      const base = cur ?? orderedProducts.map((p) => p.id);
      const fromIdx = base.indexOf(dragId);
      const toIdx = base.indexOf(overId);
      if (fromIdx < 0 || toIdx < 0) return cur;
      const next = [...base];
      next.splice(toIdx, 0, next.splice(fromIdx, 1)[0]);
      return next;
    });
  };

  const handleRowDragEnd = async () => {
    const original = (products ?? []).map((p) => p.id);
    const next = localOrder;
    setDragId(null);
    if (!next) return;
    const changed = next.length !== original.length || next.some((id, i) => original[i] !== id);
    if (!changed) {
      setLocalOrder(null);
      return;
    }
    try {
      await reorderProducts.mutateAsync(next);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setLocalOrder(null);
    }
  };

  const allIds = orderedProducts.map((p) => p.id);
  const allChecked = allIds.length > 0 && allIds.every((id) => selected.has(id));
  const someChecked = selected.size > 0 && !allChecked;

  const toggleAll = () => {
    if (allChecked) setSelected(new Set());
    else setSelected(new Set(allIds));
  };
  const toggleOne = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
  };

  const handleBulk = async (action: 'hide' | 'show' | 'delete') => {
    if (!selected.size) return;
    let force = false;
    if (action === 'delete') {
      const ok = await confirm({
        title: `Удалить выбранные товары (${selected.size})?`,
        message: 'Товары с историей заказов будут пропущены.',
        confirmText: 'Удалить',
        danger: true,
      });
      if (!ok) return;
    }
    let result = await bulkAction.mutateAsync({ ids: Array.from(selected), action });

    if (action === 'delete' && result.skipped && result.skipped > 0) {
      const goForce = await confirm({
        title: `Пропущено ${result.skipped}: у них есть заказы`,
        message: 'Удалить их принудительно? Позиции в заказах останутся как снимок. Откатить нельзя.',
        confirmText: 'Удалить принудительно',
        danger: true,
      });
      if (goForce) {
        force = true;
        const forceResult = await bulkAction.mutateAsync({ ids: Array.from(selected), action, force: true });
        result = { count: result.count + forceResult.count, skipped: 0 };
      }
    }

    setSelected(new Set());
    if (action === 'delete') {
      if (result.skipped) toast.info(`Удалено: ${result.count}, пропущено: ${result.skipped}`);
      else toast.success(`Удалено: ${result.count}${force ? ' (принудительно)' : ''}`);
    } else {
      toast.success(`Обновлено: ${result.count}`);
    }
  };

  return (
    <div>
      <div className={styles.tableActions}>
        <Button onClick={() => setShowCreate(true)}>+ Добавить товар</Button>
        {selected.size > 0 && (
          <div className={styles.bulkBar}>
            <span className={styles.bulkCount}>Выбрано: {selected.size}</span>
            <Button variant="outline" size="sm" onClick={() => handleBulk('show')}>Показать</Button>
            <Button variant="outline" size="sm" onClick={() => handleBulk('hide')}>Скрыть</Button>
            <Button variant="outline" size="sm" style={{ color: 'var(--color-discount)', borderColor: 'var(--color-discount)' }} onClick={() => handleBulk('delete')}>Удалить</Button>
            <button type="button" className={styles.bulkClear} onClick={() => setSelected(new Set())}>Снять выделение</button>
          </div>
        )}
      </div>

      {isLoading ? (
        <div className={styles.loading}>Загрузка...</div>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead className={styles.thead}>
              <tr>
                <th className={styles.th} style={{ width: 28 }} aria-label="Порядок" />
                <th className={styles.th} style={{ width: 36 }}>
                  <input
                    type="checkbox"
                    checked={allChecked}
                    ref={(el) => { if (el) el.indeterminate = someChecked; }}
                    onChange={toggleAll}
                    aria-label="Выбрать все"
                  />
                </th>
                {['Товар', 'Категория', 'Цена', 'Остаток', 'Видимость', ''].map((h) => (
                  <th key={h} className={styles.th}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {orderedProducts.map((p) => (
                <tr
                  key={p.id}
                  draggable
                  onDragStart={handleRowDragStart(p.id)}
                  onDragOver={handleRowDragOver(p.id)}
                  onDragEnd={handleRowDragEnd}
                  className={`${selected.has(p.id) ? styles.trSelected : ''} ${dragId === p.id ? styles.trDragging : ''}`.trim()}
                >
                  <td className={styles.td}>
                    <span className={styles.dragHandle} aria-hidden="true">⠿</span>
                  </td>
                  <td className={styles.td}>
                    <input
                      type="checkbox"
                      checked={selected.has(p.id)}
                      onChange={() => toggleOne(p.id)}
                      aria-label={`Выбрать ${p.title}`}
                    />
                  </td>
                  <td className={styles.td}>
                    <div className={styles.productCell}>
                      <div className={styles.productThumb}>
                        {p.images[0] && <img src={p.images[0].url} alt="" />}
                      </div>
                      <span className={styles.productName}>{p.title}</span>
                    </div>
                  </td>
                  <td className={styles.tdMute}>{p.category.name}</td>
                  <td className={styles.td}>
                    {p.price.toLocaleString('ru-RU')} р.
                    {p.oldPrice && <span className={styles.oldPrice}>{p.oldPrice.toLocaleString('ru-RU')} р.</span>}
                  </td>
                  <td className={styles.td}>{p.stock}</td>
                  <td className={styles.td}>
                    <Pill tone={p.isVisible ? 'dark' : 'default'}>{p.isVisible ? 'Виден' : 'Скрыт'}</Pill>
                  </td>
                  <td className={styles.td}>
                    <div className={styles.actionGroup}>
                      <Button variant="outline" size="sm" onClick={() => setEditProductId(p.id)}>Изменить</Button>
                      <Button
                        variant="ghost" size="sm"
                        style={{ color: 'var(--color-discount)' }}
                        onClick={async () => {
                          const ok = await confirm({
                            title: `Удалить «${p.title}»?`,
                            message: 'Если у товара есть заказы — удалить не получится. Можно скрыть или удалить принудительно (история сохранится).',
                            confirmText: 'Удалить',
                            danger: true,
                          });
                          if (!ok) return;
                          try {
                            await deleteProduct.mutateAsync({ id: p.id });
                            setDeleteError(null);
                            toast.success('Товар удалён');
                          } catch (err) {
                            setDeleteError({ id: p.id, msg: (err as Error).message });
                          }
                        }}
                      >
                        Удалить
                      </Button>
                      {deleteError?.id === p.id && (
                        <div className={styles.deleteError}>
                          {deleteError.msg}
                          <button
                            type="button"
                            className={styles.hideLink}
                            onClick={() => { updateProduct.mutate({ id: p.id, isVisible: false }); setDeleteError(null); }}
                          >
                            Скрыть
                          </button>
                          <button
                            type="button"
                            className={styles.hideLink}
                            style={{ color: 'var(--color-discount)' }}
                            onClick={async () => {
                              const ok = await confirm({
                                title: `Удалить «${p.title}» принудительно?`,
                                message: 'Товар исчезнет, но позиции в заказах останутся со снимком названия. Откатить нельзя.',
                                confirmText: 'Удалить принудительно',
                                danger: true,
                              });
                              if (!ok) return;
                              try {
                                await deleteProduct.mutateAsync({ id: p.id, force: true });
                                setDeleteError(null);
                                toast.success('Товар удалён принудительно');
                              } catch (err) {
                                setDeleteError({ id: p.id, msg: (err as Error).message });
                              }
                            }}
                          >
                            Удалить принудительно
                          </button>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ProductFormModal open={showCreate} onClose={() => setShowCreate(false)} />
      {editProduct && <ProductFormModal open product={editProduct} onClose={() => setEditProductId(null)} />}
    </div>
  );
}

// ─── Product Form Modal ───────────────────────────────────────────────────────

interface ProductFormModalProps { open: boolean; product?: Product; onClose: () => void }

function filesToFileList(files: File[]): FileList {
  const dt = new DataTransfer();
  files.forEach((f) => dt.items.add(f));
  return dt.files;
}

function ProductFormModal({ open, product, onClose }: ProductFormModalProps) {
  const { data: categories } = useCategories();
  const { data: allOptions } = useAdminOptions();
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const uploadImages = useUploadImages();
  const deleteImage = useDeleteImage();
  const reorderImages = useReorderProductImages();
  const fileRef = useRef<HTMLInputElement>(null);
  const toast = useToast();

  const [dragOver, setDragOver] = useState(false);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [localOrder, setLocalOrder] = useState<string[] | null>(null);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);

  const isEdit = !!product;

  const addPendingFiles = (files: FileList | File[]) => {
    const arr = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (!arr.length) return;
    setPendingFiles((cur) => [...cur, ...arr]);
  };

  const removePending = (idx: number) => setPendingFiles((cur) => cur.filter((_, i) => i !== idx));

  const handleFilesInput = (files: FileList) => {
    if (isEdit && product) {
      uploadImages.mutate({ id: product.id, files });
    } else {
      addPendingFiles(files);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const files = e.dataTransfer.files;
    if (!files?.length) return;
    handleFilesInput(files);
  };

  const orderedImages = product
    ? localOrder
      ? localOrder
          .map((id) => product.images.find((i) => i.id === id))
          .filter(Boolean) as typeof product.images
      : product.images
    : [];

  const handleThumbDragStart = (id: string) => () => setDraggingId(id);

  const handleThumbDragOver = (overId: string) => (e: React.DragEvent) => {
    e.preventDefault();
    if (!product || !draggingId || draggingId === overId) return;
    const current = orderedImages.map((i) => i.id);
    const fromIdx = current.indexOf(draggingId);
    const toIdx = current.indexOf(overId);
    if (fromIdx < 0 || toIdx < 0) return;
    const next = [...current];
    next.splice(toIdx, 0, next.splice(fromIdx, 1)[0]);
    setLocalOrder(next);
  };

  const handleThumbDragEnd = async () => {
    setDraggingId(null);
    if (product && localOrder && localOrder.length === product.images.length) {
      await reorderImages.mutateAsync({ productId: product.id, order: localOrder });
      setLocalOrder(null);
    }
  };

  const [title, setTitle] = useState(product?.title ?? '');
  const [slug, setSlug] = useState(product?.slug ?? '');
  const [subtitle, setSubtitle] = useState(product?.subtitle ?? '');
  const [description, setDescription] = useState(product?.description ?? '');
  const [price, setPrice] = useState(String(product?.price ?? ''));
  const [oldPrice, setOldPrice] = useState(String(product?.oldPrice ?? ''));
  const [stock, setStock] = useState(String(product?.stock ?? '0'));
  const [isNew, setIsNew] = useState(product?.isNew ?? false);
  const [isVisible, setIsVisible] = useState(product?.isVisible ?? true);
  const [categoryId, setCategoryId] = useState(product?.category?.id ?? '');
  const [selectedValueIds, setSelectedValueIds] = useState<Set<string>>(
    () => new Set((product?.optionValues ?? []).map((v) => v.id)),
  );

  const toggleValue = (id: string) => {
    setSelectedValueIds((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const isPending = createProduct.isPending || updateProduct.isPending || uploadImages.isPending;
  const error = (createProduct.error as Error)?.message ?? (updateProduct.error as Error)?.message;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const body = {
      title, slug, subtitle: subtitle || undefined, description: description || undefined,
      price: Number(price), oldPrice: oldPrice ? Number(oldPrice) : undefined,
      stock: Number(stock), isNew, isVisible, categoryId,
      optionValueIds: Array.from(selectedValueIds),
    };
    try {
      if (isEdit && product) {
        await updateProduct.mutateAsync({ id: product.id, ...body });
      } else {
        const created = await createProduct.mutateAsync(body);
        if (pendingFiles.length) {
          await uploadImages.mutateAsync({ id: created.id, files: filesToFileList(pendingFiles) });
        }
      }
      onClose();
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const categoryOptions = [
    { value: '', label: 'Выберите категорию' },
    ...(categories ?? []).map((c) => ({ value: c.id, label: c.name })),
  ];

  return (
    <Modal open={open} onClose={onClose} width={640}>
      <div className={styles.formModalHeader}>
        <h2 className={styles.formModalTitle}>
          {isEdit ? 'Редактировать товар' : 'Добавить товар'}
        </h2>
        <IconButton onClick={onClose} label="закрыть"><Icon.X /></IconButton>
      </div>

      <form onSubmit={handleSubmit} className={styles.formFields}>
        <div className={styles.formGrid2}>
          <Input label="Название" value={title} onChange={(e) => setTitle(e.target.value)} required />
          <Input label="Slug (URL)" value={slug} onChange={(e) => setSlug(e.target.value)} required placeholder="mini-travis-scott" />
        </div>
        <Input label="Подзаголовок" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} placeholder="Необязательно" />
        <RichTextarea
          label="Описание"
          value={description}
          onChange={setDescription}
          placeholder="Необязательно"
          rows={6}
        />
        <div className={styles.formGrid3}>
          <Input label="Цена (р.)" type="number" value={price} onChange={(e) => setPrice(e.target.value)} required min="1" />
          <Input label="Старая цена" type="number" value={oldPrice} onChange={(e) => setOldPrice(e.target.value)} placeholder="Необязательно" />
          <Input label="Остаток" type="number" value={stock} onChange={(e) => setStock(e.target.value)} min="0" />
        </div>
        <Select label="Категория" value={categoryId} onChange={setCategoryId} options={categoryOptions} />
        <div className={styles.checkboxRow}>
          <label className={styles.checkboxLabel}>
            <input type="checkbox" checked={isNew} onChange={(e) => setIsNew(e.target.checked)} />
            Новинка
          </label>
          <label className={styles.checkboxLabel}>
            <input type="checkbox" checked={isVisible} onChange={(e) => setIsVisible(e.target.checked)} />
            Виден в каталоге
          </label>
        </div>

        {(allOptions ?? []).length > 0 && (
          <div className={styles.optionsBox}>
            <div className={styles.imagesLabel}>Опции товара</div>
            <div className={styles.optionsGroups}>
              {(allOptions ?? []).map((opt) => (
                <div key={opt.id} className={styles.optionGroup}>
                  <div className={styles.optionGroupName}>{opt.name}</div>
                  <div className={styles.optionValueChips}>
                    {opt.values.length === 0 && (
                      <span className={styles.optionGroupEmpty}>нет значений — добавь в «Опции»</span>
                    )}
                    {opt.values.map((v) => {
                      const active = selectedValueIds.has(v.id);
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => toggleValue(v.id)}
                          className={`${styles.optionChip} ${active ? styles.optionChipActive : ''}`}
                        >
                          {v.imageUrl ? (
                            <img src={v.imageUrl} alt="" className={styles.optionChipImg} />
                          ) : v.colorHex ? (
                            <span className={styles.optionChipSwatch} style={{ background: v.colorHex }} />
                          ) : null}
                          <span>{v.value}</span>
                          {v.priceDelta !== 0 && (
                            <span className={styles.optionChipDelta}>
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
          </div>
        )}

        <div>
          <div className={styles.imagesLabel}>
            {isEdit ? 'Фотографии — перетащи в порядке отображения' : 'Фотографии — загрузятся при создании'}
          </div>
          <div
            className={`${styles.dropzone} ${dragOver ? styles.dropzoneActive : ''}`}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
          >
            <div className={styles.imagesList}>
              {isEdit && orderedImages.map((img) => (
                <div
                  key={img.id}
                  className={`${styles.imageThumb} ${draggingId === img.id ? styles.imageThumbDragging : ''}`}
                  draggable
                  onDragStart={handleThumbDragStart(img.id)}
                  onDragOver={handleThumbDragOver(img.id)}
                  onDragEnd={handleThumbDragEnd}
                >
                  <img
                    src={img.url}
                    alt=""
                    className={img.isPrimary ? styles.imageThumbImgPrimary : styles.imageThumbImg}
                    draggable={false}
                  />
                  <button
                    type="button"
                    onClick={() => product && deleteImage.mutate({ productId: product.id, imageId: img.id })}
                    className={styles.imageDeleteBtn}
                    aria-label="Удалить фото"
                  >
                    <Icon.X size={10} />
                  </button>
                  {img.isPrimary && <div className={styles.imagePrimaryBadge}>гл.</div>}
                </div>
              ))}
              {!isEdit && pendingFiles.map((f, idx) => (
                <div key={idx} className={styles.imageThumb}>
                  <img
                    src={URL.createObjectURL(f)}
                    alt=""
                    className={styles.imageThumbImg}
                    draggable={false}
                  />
                  <button
                    type="button"
                    onClick={() => removePending(idx)}
                    className={styles.imageDeleteBtn}
                    aria-label="Убрать фото"
                  >
                    <Icon.X size={10} />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className={styles.addImageBtn}
              >
                <Icon.Plus size={24} />
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                multiple
                style={{ display: 'none' }}
                onChange={(e) => {
                  if (e.target.files?.length) handleFilesInput(e.target.files);
                  e.target.value = '';
                }}
              />
            </div>
            <div className={styles.dropzoneHint}>
              {dragOver ? 'Отпусти, чтобы загрузить' : 'Можно перетащить файлы сюда'}
            </div>
          </div>
        </div>

        {error && <p className={styles.formError}>{error}</p>}

        <div className={styles.formActions}>
          <Button variant="outline" type="button" onClick={onClose}>Отмена</Button>
          <Button type="submit" disabled={isPending}>{isPending ? '...' : isEdit ? 'Сохранить' : 'Создать'}</Button>
        </div>
      </form>
    </Modal>
  );
}

// ─── Options Tab (master-detail) ─────────────────────────────────────────────

function OptionsTab() {
  const { data: options, isLoading } = useAdminOptions();
  const createOption = useCreateOption();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const toast = useToast();

  const selected = (options ?? []).find((o) => o.id === selectedId) ?? null;

  const submitNew = async (e: FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    try {
      const created = await createOption.mutateAsync(newName.trim());
      setNewName('');
      setCreating(false);
      setSelectedId(created.id);
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  return (
    <div className={styles.optionsMaster}>
      <aside className={styles.optionsSide}>
        <div className={styles.optionsSideHead}>
          <span className={styles.optionsSideTitle}>Опции</span>
          <Button size="sm" onClick={() => { setCreating(true); setSelectedId(null); }}>+ Новая</Button>
        </div>

        {isLoading ? (
          <div className={styles.loading}>Загрузка...</div>
        ) : (options?.length ?? 0) === 0 && !creating ? (
          <p className={styles.optionsEmpty}>Опций пока нет. Создай первую.</p>
        ) : (
          <ul className={styles.optionsSideList}>
            {(options ?? []).map((o) => (
              <li key={o.id}>
                <button
                  type="button"
                  onClick={() => { setSelectedId(o.id); setCreating(false); }}
                  className={`${styles.optionsSideItem} ${selectedId === o.id ? styles.optionsSideItemActive : ''}`}
                >
                  <span className={styles.optionsSideName}>{o.name}</span>
                  <span className={styles.optionsSideCount}>{o.values.length}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </aside>

      <section className={styles.optionsDetail}>
        {creating ? (
          <form onSubmit={submitNew} className={styles.optionsDetailEmpty}>
            <h3 className={styles.optionsDetailTitle}>Новая опция</h3>
            <Input
              label="Название"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Цвет, Звук, Размер..."
              required
              autoFocus
            />
            <div className={styles.formActions}>
              <Button variant="outline" type="button" onClick={() => { setCreating(false); setNewName(''); }}>Отмена</Button>
              <Button type="submit" disabled={createOption.isPending}>{createOption.isPending ? '...' : 'Создать'}</Button>
            </div>
          </form>
        ) : selected ? (
          <OptionEditor option={selected} onDeleted={() => setSelectedId(null)} />
        ) : (
          <div className={styles.optionsDetailEmpty}>
            <p className={styles.optionsEmpty}>Выбери опцию слева или создай новую.</p>
          </div>
        )}
      </section>
    </div>
  );
}

function OptionEditor({ option, onDeleted }: { option: AdminProductOption; onDeleted: () => void }) {
  const updateOption = useUpdateOption();
  const deleteOption = useDeleteOption();
  const createValue = useCreateOptionValue();
  const confirm = useConfirm();
  const toast = useToast();

  const [name, setName] = useState(option.name);
  useEffect(() => { setName(option.name); }, [option.id, option.name]);

  const [newValue, setNewValue] = useState('');

  const saveName = async () => {
    const trimmed = name.trim();
    if (!trimmed || trimmed === option.name) return;
    try {
      await updateOption.mutateAsync({ id: option.id, name: trimmed });
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const addValue = async (e: FormEvent) => {
    e.preventDefault();
    if (!newValue.trim()) return;
    try {
      await createValue.mutateAsync({ optionId: option.id, value: newValue.trim() });
      setNewValue('');
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  return (
    <div className={styles.optionEditor}>
      <div className={styles.optionEditorHead}>
        <Input
          label="Название опции"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={saveName}
        />
        <Button
          variant="ghost"
          style={{ color: 'var(--color-discount)' }}
          onClick={async () => {
            const ok = await confirm({
              title: `Удалить опцию «${option.name}»?`,
              message: 'Удалятся все её значения и связи с товарами.',
              confirmText: 'Удалить',
              danger: true,
            });
            if (!ok) return;
            await deleteOption.mutateAsync(option.id);
            toast.success('Опция удалена');
            onDeleted();
          }}
        >
          Удалить опцию
        </Button>
      </div>

      <div className={styles.optionValuesHeader}>Значения</div>
      <div className={styles.optionValuesList}>
        {option.values.map((v) => (
          <OptionValueRow key={v.id} optionId={option.id} value={v} />
        ))}
        {option.values.length === 0 && (
          <p className={styles.optionsEmpty}>Пока ни одного значения.</p>
        )}
      </div>

      <form onSubmit={addValue} className={styles.optionValueAddRow}>
        <Input
          value={newValue}
          onChange={(e) => setNewValue(e.target.value)}
          placeholder="Новое значение (напр. Красный)"
        />
        <Button type="submit" disabled={createValue.isPending}>+ Добавить</Button>
      </form>
    </div>
  );
}

function OptionValueRow({ optionId, value }: { optionId: string; value: AdminOptionValue }) {
  const updateValue = useUpdateOptionValue();
  const uploadImage = useUploadOptionValueImage();
  const deleteValue = useDeleteOptionValue();
  const confirm = useConfirm();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const [text, setText] = useState(value.value);
  const [priceDelta, setPriceDelta] = useState(String(value.priceDelta));
  const [stock, setStock] = useState(value.stock == null ? '' : String(value.stock));
  const [colorHex, setColorHex] = useState(value.colorHex ?? '');

  useEffect(() => {
    setText(value.value);
    setPriceDelta(String(value.priceDelta));
    setStock(value.stock == null ? '' : String(value.stock));
    setColorHex(value.colorHex ?? '');
  }, [value.id, value.value, value.priceDelta, value.stock, value.colorHex]);

  const saveField = async (patch: Partial<{ value: string; priceDelta: number; stock: number | null; colorHex: string | null }>) => {
    try {
      await updateValue.mutateAsync({ optionId, valueId: value.id, ...patch });
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const onPickFile = async (file: File) => {
    try {
      await uploadImage.mutateAsync({ optionId, valueId: value.id, file });
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  return (
    <div className={styles.optionValueRow}>
      <div className={styles.optionValuePreview}>
        {value.imageUrl ? (
          <img src={value.imageUrl} alt="" />
        ) : value.colorHex ? (
          <span className={styles.optionValueSwatch} style={{ background: value.colorHex }} />
        ) : (
          <span className={styles.optionValueSwatchEmpty}>—</span>
        )}
      </div>
      <Input
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={() => { if (text.trim() && text !== value.value) saveField({ value: text.trim() }); }}
      />
      <Input
        type="number"
        value={priceDelta}
        onChange={(e) => setPriceDelta(e.target.value)}
        onBlur={() => { const n = Number(priceDelta) || 0; if (n !== value.priceDelta) saveField({ priceDelta: n }); }}
        placeholder="+ цена"
      />
      <Input
        type="number"
        value={stock}
        onChange={(e) => setStock(e.target.value)}
        onBlur={() => {
          const n = stock === '' ? null : Number(stock);
          if (n !== value.stock) saveField({ stock: n });
        }}
        placeholder="∞"
        min="0"
      />
      <label className={styles.optionValueColorPick} title="Hex-цвет">
        <input
          type="color"
          value={colorHex || '#000000'}
          onChange={(e) => { setColorHex(e.target.value); saveField({ colorHex: e.target.value }); }}
        />
        <span>{colorHex ? colorHex.toUpperCase() : 'hex'}</span>
      </label>
      <button
        type="button"
        className={styles.optionValueIconBtn}
        title="Загрузить картинку"
        onClick={() => fileRef.current?.click()}
      >
        <Icon.Plus size={14} /> img
      </button>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={(e) => { const f = e.target.files?.[0]; if (f) onPickFile(f); e.target.value = ''; }}
      />
      {(value.colorHex || value.imageUrl) && (
        <button
          type="button"
          className={styles.optionValueIconBtn}
          title="Убрать превью"
          onClick={() => saveField({ colorHex: null, ...(value.imageUrl ? { /* image cleared by upload of nothing */ } : {}) })}
          style={{ color: 'var(--color-text-mute)' }}
        >
          сброс
        </button>
      )}
      <button
        type="button"
        aria-label="Удалить значение"
        className={styles.optionValueDelete}
        onClick={async () => {
          const ok = await confirm({
            title: `Удалить значение «${value.value}»?`,
            message: 'У товаров эта опция тоже снимется.',
            confirmText: 'Удалить',
            danger: true,
          });
          if (!ok) return;
          await deleteValue.mutateAsync({ optionId, valueId: value.id });
        }}
      >
        <Icon.X size={12} />
      </button>
    </div>
  );
}


// ─── Orders Tab ───────────────────────────────────────────────────────────────

function OrdersTab() {
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const { data, isLoading } = useAdminOrders(statusFilter || undefined, page);
  const updateStatus = useUpdateOrderStatus();
  const bulkStatus = useBulkOrdersStatus();
  const confirm = useConfirm();
  const toast = useToast();
  const [editOrder, setEditOrder] = useState<{ id: string; status: string; comment: string } | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkStatusValue, setBulkStatusValue] = useState('CONFIRMED');

  const allIds = (data?.data ?? []).map((o) => o.id);
  const allChecked = allIds.length > 0 && allIds.every((id) => selected.has(id));
  const someChecked = selected.size > 0 && !allChecked;

  const toggleAll = () => {
    if (allChecked) setSelected(new Set());
    else setSelected(new Set(allIds));
  };
  const toggleOne = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
  };

  const handleBulkStatus = async () => {
    if (!selected.size) return;
    const ok = await confirm({
      title: `Изменить статус заказов`,
      message: `У ${selected.size} заказ(ов) статус станет «${STATUS_LABELS[bulkStatusValue]}». Если переводите в «Доставлен» — пользователям начислятся баллы.`,
      confirmText: 'Применить',
    });
    if (!ok) return;
    const result = await bulkStatus.mutateAsync({ ids: Array.from(selected), status: bulkStatusValue });
    setSelected(new Set());
    toast.success(`Обновлено: ${result.count}`);
  };

  const handleExport = async () => {
    const resp = await apiClient.get('/admin/orders/export.csv', { responseType: 'blob' });
    const url = URL.createObjectURL(resp.data as Blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `orders_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const statusOptions = [
    { value: '', label: 'Все статусы' },
    ...Object.entries(STATUS_LABELS).map(([v, l]) => ({ value: v, label: l })),
  ];
  const bulkOptions = Object.entries(STATUS_LABELS).map(([v, l]) => ({ value: v, label: l }));

  return (
    <div>
      <div className={styles.ordersFilter}>
        <div className={styles.ordersFilterSelect}>
          <Select value={statusFilter} onChange={(v) => { setStatusFilter(v); setPage(1); }} options={statusOptions} />
        </div>
        {data && <span className={styles.ordersTotal}>Всего: {data.total}</span>}
        <div style={{ marginLeft: 'auto' }}>
          <Button variant="outline" size="sm" onClick={handleExport}>↓ Экспорт CSV</Button>
        </div>
      </div>

      {selected.size > 0 && (
        <div className={styles.bulkBar}>
          <span className={styles.bulkCount}>Выбрано: {selected.size}</span>
          <div style={{ width: 200 }}>
            <Select value={bulkStatusValue} onChange={setBulkStatusValue} options={bulkOptions} />
          </div>
          <Button size="sm" onClick={handleBulkStatus} disabled={bulkStatus.isPending}>Применить статус</Button>
          <button type="button" className={styles.bulkClear} onClick={() => setSelected(new Set())}>Снять выделение</button>
        </div>
      )}

      {isLoading ? (
        <div className={styles.loading}>Загрузка...</div>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead className={styles.thead}>
              <tr>
                <th className={styles.th} style={{ width: 36 }}>
                  <input
                    type="checkbox"
                    checked={allChecked}
                    ref={(el) => { if (el) el.indeterminate = someChecked; }}
                    onChange={toggleAll}
                    aria-label="Выбрать все"
                  />
                </th>
                {['ID', 'Покупатель', 'Товары', 'Доставка', 'Сумма', 'Статус', 'Дата', ''].map((h) => (
                  <th key={h} className={styles.th}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(data?.data ?? []).map((o) => (
                <tr key={o.id} className={selected.has(o.id) ? styles.trSelected : undefined}>
                  <td className={styles.td}>
                    <input
                      type="checkbox"
                      checked={selected.has(o.id)}
                      onChange={() => toggleOne(o.id)}
                      aria-label={`Выбрать ${o.id}`}
                    />
                  </td>
                  <td className={styles.tdMono}>{o.id.slice(-8)}</td>
                  <td className={styles.td}>
                    <div className={styles.customerName}>{o.contactName}</div>
                    <div className={styles.customerEmail}>{o.contactEmail}</div>
                  </td>
                  <td className={styles.tdMute}>
                    {o.items.map((i) => `${i.product?.title ?? i.titleSnapshot ?? '(удалён)'} ×${i.quantity}`).join(', ')}
                  </td>
                  <td className={styles.tdMute}>{DELIVERY_LABELS[o.deliveryType] ?? o.deliveryType}</td>
                  <td className={styles.td} style={{ fontWeight: 'var(--fw-medium)' }}>
                    {o.total.toLocaleString('ru-RU')} р.
                  </td>
                  <td className={styles.td}>
                    <span style={{ color: STATUS_COLORS[o.status], fontWeight: 'var(--fw-medium)' }}>
                      {STATUS_LABELS[o.status] ?? o.status}
                    </span>
                  </td>
                  <td className={styles.tdMute} style={{ whiteSpace: 'nowrap' }}>
                    {new Date(o.createdAt).toLocaleDateString('ru-RU')}
                  </td>
                  <td className={styles.td}>
                    <Button variant="outline" size="sm" onClick={() => setEditOrder({ id: o.id, status: o.status, comment: o.statusComment ?? '' })}>
                      Статус
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data && data.total > data.limit && (
        <div className={styles.pagination}>
          <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>← Назад</Button>
          <span className={styles.pageCounter}>
            {page} / {Math.ceil(data.total / data.limit)}
          </span>
          <Button variant="outline" size="sm" disabled={page * data.limit >= data.total} onClick={() => setPage(p => p + 1)}>Вперёд →</Button>
        </div>
      )}

      {editOrder && (
        <Modal open onClose={() => setEditOrder(null)} width={400}>
          <div className={styles.modalHeader}>
            <h3 className={styles.modalTitle}>Изменить статус</h3>
            <IconButton onClick={() => setEditOrder(null)} label="закрыть"><Icon.X /></IconButton>
          </div>
          <div className={styles.modalFields}>
            <Select
              label="Статус"
              value={editOrder.status}
              onChange={(v) => setEditOrder({ ...editOrder, status: v })}
              options={Object.entries(STATUS_LABELS).map(([v, l]) => ({ value: v, label: l }))}
            />
            <Input
              label="Комментарий (необязательно)"
              value={editOrder.comment}
              onChange={(e) => setEditOrder({ ...editOrder, comment: e.target.value })}
              placeholder="Трек-номер, уточнение..."
            />
            <div className={styles.modalActions}>
              <Button variant="outline" onClick={() => setEditOrder(null)}>Отмена</Button>
              <Button
                disabled={updateStatus.isPending}
                onClick={async () => {
                  await updateStatus.mutateAsync({ id: editOrder.id, status: editOrder.status, statusComment: editOrder.comment || undefined });
                  setEditOrder(null);
                }}
              >
                {updateStatus.isPending ? '...' : 'Сохранить'}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ─── Stats Tab ────────────────────────────────────────────────────────────────

const MONTH_NAMES = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];

function StatsTab() {
  const { data: stats, isLoading } = useAdminStats();

  if (isLoading) return <div className={styles.loading}>Загрузка...</div>;
  if (!stats) return null;

  const maxRevenue = Math.max(...stats.monthlyRevenue.map((m) => m.revenue), 1);
  const avgOrder = stats.totalOrders > 0 ? Math.round(stats.totalRevenue / stats.totalOrders) : 0;

  return (
    <div className={styles.statsGrid}>
      <div className={styles.metricCards}>
        {[
          { label: 'Выручка', value: `${stats.totalRevenue.toLocaleString('ru-RU')} р.` },
          { label: 'Заказы', value: stats.totalOrders },
          { label: 'Средний чек', value: `${avgOrder.toLocaleString('ru-RU')} р.` },
        ].map((card) => (
          <div key={card.label} className={styles.metricCard}>
            <div className={styles.metricLabel}>{card.label}</div>
            <div className={styles.metricValue}>{card.value}</div>
          </div>
        ))}
      </div>

      {stats.monthlyRevenue.length > 0 && (
        <div className={styles.chartBox}>
          <h3 className={styles.chartTitle}>Выручка по месяцам</h3>
          <div className={styles.chart}>
            {stats.monthlyRevenue.map((m) => {
              const height = Math.round((m.revenue / maxRevenue) * 120);
              const [year, month] = m.month.split('-');
              return (
                <div key={m.month} className={styles.chartBar}>
                  <div className={styles.chartBarLabel}>
                    {m.revenue > 0 ? `${Math.round(m.revenue / 1000)}k` : ''}
                  </div>
                  <div
                    className={styles.chartBarFill}
                    style={{ height: Math.max(height, 4) }}
                    title={`${m.revenue.toLocaleString('ru-RU')} р. · ${m.count} заказов`}
                  />
                  <div className={styles.chartBarMonth}>
                    {MONTH_NAMES[parseInt(month, 10) - 1]} {year.slice(2)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className={styles.statusBox}>
        <h3 className={styles.statusTitle}>По статусам</h3>
        <div className={styles.statusList}>
          {stats.byStatus.map((s) => (
            <div key={s.status} className={styles.statusRow}>
              <span className={styles.statusLabel} style={{ color: STATUS_COLORS[s.status] ?? 'var(--color-text)' }}>
                {STATUS_LABELS[s.status] ?? s.status}
              </span>
              <span className={styles.statusCount}>{s.count}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Promo Tab ────────────────────────────────────────────────────────────────

function PromoTab() {
  const { data: promos, isLoading } = useAdminPromos();
  const createPromo = useCreatePromo();
  const togglePromo = useTogglePromo();

  const [code, setCode] = useState('');
  const [discount, setDiscount] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [formError, setFormError] = useState('');

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    try {
      await createPromo.mutateAsync({
        code,
        discountPercent: Number(discount),
        expiresAt: expiresAt || undefined,
      });
      setCode('');
      setDiscount('');
      setExpiresAt('');
    } catch (err) {
      setFormError((err as Error).message);
    }
  };

  return (
    <div className={styles.promoLayout}>
      <div>
        {isLoading ? (
          <div className={styles.loading}>Загрузка...</div>
        ) : !promos?.length ? (
          <p className={styles.promoEmpty}>Промокодов пока нет</p>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead className={styles.thead}>
                <tr>
                  {['Код', 'Скидка', 'Использований', 'Действует до', 'Статус', ''].map((h) => (
                    <th key={h} className={styles.th}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {promos.map((p) => (
                  <tr key={p.id}>
                    <td className={styles.td}><span className={styles.promoCodeCell}>{p.code}</span></td>
                    <td className={styles.td}>{p.discountPercent}%</td>
                    <td className={styles.tdMute}>{p.usedCount}</td>
                    <td className={styles.tdMute}>
                      {p.expiresAt ? new Date(p.expiresAt).toLocaleDateString('ru-RU') : '—'}
                    </td>
                    <td className={styles.td}>
                      <Pill tone={p.isActive ? 'dark' : 'default'}>{p.isActive ? 'Активен' : 'Отключён'}</Pill>
                    </td>
                    <td className={styles.td}>
                      <Button
                        variant="ghost"
                        size="sm"
                        className={p.isActive ? styles.promoToggleActive : styles.promoToggleInactive}
                        onClick={() => togglePromo.mutate({ id: p.id, isActive: !p.isActive })}
                      >
                        {p.isActive ? 'Отключить' : 'Включить'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className={styles.promoCreateBox}>
        <h3 className={styles.promoCreateTitle}>Создать промокод</h3>
        <form onSubmit={handleCreate} className={styles.promoCreateForm}>
          <Input
            label="Код"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="SUMMER20"
            required
          />
          <Input
            label="Скидка (%)"
            type="number"
            value={discount}
            onChange={(e) => setDiscount(e.target.value)}
            placeholder="20"
            min="1"
            max="100"
            required
          />
          <Input
            label="Срок действия (необязательно)"
            type="date"
            value={expiresAt}
            onChange={(e) => setExpiresAt(e.target.value)}
          />
          {formError && <p className={styles.promoFormError}>{formError}</p>}
          <Button type="submit" disabled={createPromo.isPending}>
            {createPromo.isPending ? '...' : 'Создать'}
          </Button>
        </form>
      </div>
    </div>
  );
}
