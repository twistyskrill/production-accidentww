import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Input, CustomSelect, Icon } from '../ui';
import { ProductCard } from './ProductCard';
import { useProducts } from '../../api/products';
import { useDebounce } from '../../hooks/useDebounce';
import styles from './CatalogSection.module.css';
import type { Product } from '../../../../shared/types';

type SortKey = 'default' | 'newest' | 'price_asc' | 'price_desc';

const SORT_OPTIONS = [
  { value: 'default', label: 'По умолчанию', icon: <Icon.Grid size={14} /> },
  { value: 'newest', label: 'Сначала новые', icon: <Icon.Star size={14} /> },
  { value: 'price_asc', label: 'Сначала дешевле', icon: <Icon.SortDesc size={14} /> },
  { value: 'price_desc', label: 'Сначала дороже', icon: <Icon.SortDesc size={14} /> },
];

const TYPE_OPTIONS = [
  { value: '', label: 'Все типы', icon: <Icon.Grid size={14} /> },
  { value: 'plushie', label: 'Plushie', icon: <Icon.Box size={14} /> },
  { value: 'mini', label: 'Mini', icon: <Icon.Tag size={14} /> },
];

const VALID_SORTS: SortKey[] = ['default', 'newest', 'price_asc', 'price_desc'];

export function CatalogSection({ onSelect }: { onSelect: (product: Product) => void }) {
  const [params, setParams] = useSearchParams();

  const initialSort = (params.get('sort') as SortKey) || 'default';
  const [search, setSearch] = useState(() => params.get('q') ?? '');
  const [sort, setSort] = useState<SortKey>(
    VALID_SORTS.includes(initialSort) ? initialSort : 'default',
  );
  const [type, setType] = useState(() => params.get('type') ?? '');

  const debouncedSearch = useDebounce(search, 300);

  useEffect(() => {
    const next = new URLSearchParams(params);
    if (debouncedSearch) next.set('q', debouncedSearch);
    else next.delete('q');
    if (type) next.set('type', type);
    else next.delete('type');
    if (sort !== 'default') next.set('sort', sort);
    else next.delete('sort');

    if (next.toString() !== params.toString()) {
      setParams(next, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, type, sort]);

  const { data, isLoading } = useProducts({
    search: debouncedSearch || undefined,
    sort,
    category: type || undefined,
  });

  const handleSearch = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
  }, []);

  const products = useMemo(() => data?.data ?? [], [data]);

  return (
    <section id="catalog" className={styles.section}>
      <div className="container">
        <div className={styles.filters}>
          <div className={styles.searchCell}>
            <Input
              placeholder="Поиск по названию игрушки..."
              value={search}
              onChange={handleSearch}
              icon={<Icon.Search size={18} />}
            />
          </div>
          <div className={styles.selectCell}>
            <CustomSelect
              value={type}
              onChange={setType}
              options={TYPE_OPTIONS}
              leadingIcon={<Icon.Grid size={16} />}
              ariaLabel="Тип игрушки"
            />
          </div>
          <div className={styles.selectCell}>
            <CustomSelect
              value={sort}
              onChange={(v) => setSort(v as SortKey)}
              options={SORT_OPTIONS}
              leadingIcon={<Icon.SortDesc size={16} />}
              ariaLabel="Сортировка"
            />
          </div>
        </div>

        {isLoading ? (
          <ProductSkeleton />
        ) : !products.length ? (
          <div className={styles.empty}>Ничего не найдено</div>
        ) : (
          <div className={styles.grid}>
            {products.map((p, i) => (
              <div
                key={p.id}
                className={styles.cardWrap}
                style={{ animationDelay: `${Math.min(i, 9) * 50}ms` }}
              >
                <ProductCard product={p} onClick={onSelect} />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function ProductSkeleton() {
  return (
    <div className={styles.skeleton}>
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className={styles.skeletonCard}>
          <div className={styles.skeletonImg} />
          <div className={styles.skeletonLine} />
          <div className={styles.skeletonLineSm} />
        </div>
      ))}
    </div>
  );
}
