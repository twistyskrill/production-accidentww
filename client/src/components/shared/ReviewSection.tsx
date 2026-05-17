import { useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Button, Input, Icon } from '../ui';
import { useAuthStore } from '../../store/auth';
import {
  useReviews,
  useCreateReview,
  useUpdateReview,
  useDeleteReview,
  useReplyReview,
  useDeleteReply,
  useUploadReviewImages,
  useDeleteReviewImage,
} from '../../api/reviews';
import { useConfirm } from '../../store/confirm';
import { useToast } from '../../store/toast';
import { cn } from '../../utils/cn';
import styles from './ReviewSection.module.css';
import type { Review } from '../../../../shared/types';

function Stars({
  rating,
  size = 16,
  interactive = false,
  onChange,
}: {
  rating: number;
  size?: number;
  interactive?: boolean;
  onChange?: (n: number) => void;
}) {
  const [hover, setHover] = useState(0);

  return (
    <div className={cn(styles.stars, interactive && styles.starsInteractive)}>
      {[1, 2, 3, 4, 5].map((n) => {
        const filled = n <= (hover || Math.round(rating));
        const Star = (
          <svg width={size + (interactive ? 6 : 2)} height={size + (interactive ? 6 : 2)} viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M12 2 L14.9 8.8 L22 9.4 L16.5 14.3 L18.2 21.4 L12 17.6 L5.8 21.4 L7.5 14.3 L2 9.4 L9.1 8.8 Z"
              fill={filled ? '#000' : 'transparent'}
              stroke="#000"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
          </svg>
        );

        if (!interactive) return <span key={n}>{Star}</span>;
        return (
          <button
            key={n}
            type="button"
            onMouseEnter={() => setHover(n)}
            onMouseLeave={() => setHover(0)}
            onClick={() => onChange?.(n)}
            className={styles.starBtn}
            aria-label={`${n} из 5`}
          >
            {Star}
          </button>
        );
      })}
    </div>
  );
}

function initialsOf(name: string | null | undefined) {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

interface ReviewItemProps {
  review: Review;
  slug: string;
  currentUserId: string | undefined;
  isAdmin: boolean;
}

function ReviewItem({ review, slug, currentUserId, isAdmin }: ReviewItemProps) {
  const isOwner = currentUserId === review.user.id;
  const canEdit = isOwner || isAdmin;
  const canReply = isAdmin;

  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(review.text);
  const [editRating, setEditRating] = useState(review.rating);

  const [replying, setReplying] = useState(false);
  const [replyText, setReplyText] = useState(review.replyText ?? '');

  const updateReview = useUpdateReview(slug);
  const deleteReview = useDeleteReview(slug);
  const replyReview = useReplyReview(slug);
  const deleteReply = useDeleteReply(slug);
  const uploadImages = useUploadReviewImages(slug);
  const deleteImage = useDeleteReviewImage(slug);
  const confirm = useConfirm();
  const toast = useToast();

  const fileInput = useRef<HTMLInputElement>(null);
  const [lightbox, setLightbox] = useState<string | null>(null);

  const handleImagesPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    const available = 3 - review.images.length;
    const slice = files.slice(0, available);
    await uploadImages.mutateAsync({ reviewId: review.id, files: slice });
    if (fileInput.current) fileInput.current.value = '';
  };

  const handleImageDelete = async (imageId: string) => {
    const ok = await confirm({ message: 'Удалить это фото?', confirmText: 'Удалить', danger: true });
    if (!ok) return;
    await deleteImage.mutateAsync({ reviewId: review.id, imageId });
    toast.success('Фото удалено');
  };

  const handleEditSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!editText.trim()) return;
    await updateReview.mutateAsync({ id: review.id, text: editText.trim(), rating: editRating });
    setEditing(false);
  };

  const handleDelete = async () => {
    const ok = await confirm({
      title: 'Удалить отзыв?',
      message: 'Действие нельзя отменить.',
      confirmText: 'Удалить',
      danger: true,
    });
    if (!ok) return;
    await deleteReview.mutateAsync(review.id);
    toast.success('Отзыв удалён');
  };

  const handleReplySave = async (e: FormEvent) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    await replyReview.mutateAsync({ id: review.id, text: replyText.trim() });
    setReplying(false);
  };

  const handleReplyDelete = async () => {
    const ok = await confirm({
      title: 'Удалить ответ?',
      message: 'Ответ магазина исчезнет под этим отзывом.',
      confirmText: 'Удалить',
      danger: true,
    });
    if (!ok) return;
    await deleteReply.mutateAsync(review.id);
  };

  return (
    <article className={styles.review}>
      <div className={styles.reviewHead}>
        <div className={styles.avatar} aria-hidden="true">{initialsOf(review.user.name)}</div>
        <div className={styles.reviewHeadMain}>
          <div className={styles.reviewMeta}>
            <span className={styles.reviewAuthor}>{review.user.name ?? 'Покупатель'}</span>
            <span className={styles.reviewDot}>·</span>
            <span className={styles.reviewDate}>{formatDate(review.createdAt)}</span>
          </div>
          <Stars rating={review.rating} size={12} />
        </div>
        {(canEdit || canReply) && !editing && (
          <div className={styles.actions}>
            {canEdit && (
              <button type="button" className={styles.iconBtn} onClick={() => setEditing(true)} aria-label="Редактировать">
                <Icon.Plus size={14} />
                <span>Изм.</span>
              </button>
            )}
            {canEdit && (
              <button type="button" className={styles.iconBtnDanger} onClick={handleDelete} aria-label="Удалить">
                <Icon.X size={14} />
                <span>Удалить</span>
              </button>
            )}
            {canReply && !review.replyText && (
              <button type="button" className={styles.iconBtnPrimary} onClick={() => setReplying(true)}>
                Ответить
              </button>
            )}
          </div>
        )}
      </div>

      {!editing && <p className={styles.reviewText}>{review.text}</p>}

      {(review.images.length > 0 || canEdit) && !editing && (
        <div className={styles.imagesRow}>
          {review.images.map((img) => (
            <div key={img.id} className={styles.imageThumb}>
              <button type="button" onClick={() => setLightbox(img.url)} className={styles.imageBtn}>
                <img src={img.url} alt="" />
              </button>
              {canEdit && (
                <button
                  type="button"
                  className={styles.imageDelete}
                  onClick={() => handleImageDelete(img.id)}
                  aria-label="Удалить фото"
                >
                  <Icon.X size={10} />
                </button>
              )}
            </div>
          ))}
          {canEdit && review.images.length < 3 && (
            <button
              type="button"
              className={styles.imageAdd}
              onClick={() => fileInput.current?.click()}
              disabled={uploadImages.isPending}
              aria-label="Добавить фото"
            >
              {uploadImages.isPending ? '…' : <Icon.Plus size={20} />}
              <span>Фото</span>
            </button>
          )}
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={handleImagesPick}
          />
        </div>
      )}

      {lightbox && (
        <div className={styles.lightbox} onClick={() => setLightbox(null)} role="dialog">
          <img src={lightbox} alt="" />
          <button type="button" className={styles.lightboxClose} aria-label="Закрыть">×</button>
        </div>
      )}

      {editing && (
        <form onSubmit={handleEditSave} className={styles.editForm}>
          <Stars rating={editRating} size={16} interactive onChange={setEditRating} />
          <Input
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
            placeholder="Текст отзыва"
            required
          />
          <div className={styles.editFormActions}>
            <Button type="submit" size="sm" disabled={updateReview.isPending}>
              {updateReview.isPending ? '...' : 'Сохранить'}
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => { setEditing(false); setEditText(review.text); setEditRating(review.rating); }}>
              Отмена
            </Button>
          </div>
        </form>
      )}

      {review.replyText && (
        <div className={styles.reply}>
          <div className={styles.replyHead}>
            <span className={styles.replyBadge}>Ответ магазина</span>
            {review.replyAt && <span className={styles.replyDate}>{formatDate(review.replyAt)}</span>}
            {isAdmin && (
              <button type="button" className={styles.replyDelete} onClick={handleReplyDelete} aria-label="Удалить ответ">
                <Icon.X size={12} />
              </button>
            )}
          </div>
          <p className={styles.replyText}>{review.replyText}</p>
        </div>
      )}

      {replying && (
        <form onSubmit={handleReplySave} className={styles.replyForm}>
          <Input
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            placeholder="Ответ от магазина..."
            required
          />
          <div className={styles.editFormActions}>
            <Button type="submit" size="sm" disabled={replyReview.isPending}>
              {replyReview.isPending ? '...' : 'Опубликовать'}
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => { setReplying(false); setReplyText(''); }}>
              Отмена
            </Button>
          </div>
        </form>
      )}
    </article>
  );
}

interface ReviewSectionProps {
  slug: string;
}

export function ReviewSection({ slug }: ReviewSectionProps) {
  const user = useAuthStore((s) => s.user);
  const isAdmin = useAuthStore((s) => s.isAdmin)();
  const { data, isLoading } = useReviews(slug);
  const createReview = useCreateReview(slug);
  const uploadImages = useUploadReviewImages(slug);
  const toast = useToast();

  const [rating, setRating] = useState(5);
  const [text, setText] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const newFileInput = useRef<HTMLInputElement>(null);

  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => previews.forEach((url) => URL.revokeObjectURL(url)), [previews]);

  const ownReview = data?.reviews.find((r) => r.user.id === user?.id);

  const handleFilesPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []);
    if (!picked.length) return;
    setFiles((prev) => [...prev, ...picked].slice(0, 3));
    if (newFileInput.current) newFileInput.current.value = '';
  };

  const removeFile = (idx: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const created = await createReview.mutateAsync({ rating, text });
    if (files.length > 0) {
      try {
        await uploadImages.mutateAsync({ reviewId: created.id, files });
      } catch {
        toast.error('Отзыв опубликован, но фото не загрузились');
      }
    }
    setText('');
    setRating(5);
    setFiles([]);
    setSubmitted(true);
  };

  const status = (createReview.error as { response?: { status: number } } | null)?.response?.status;
  const alreadyReviewed = status === 409;
  const notPurchased = status === 403;

  const declCount = (n: number) => (n === 1 ? 'отзыв' : n < 5 ? 'отзыва' : 'отзывов');

  return (
    <div className={styles.wrap}>
      <div className={styles.header}>
        <h3 className={styles.heading}>Отзывы</h3>
        {data && data.count > 0 && (
          <div className={styles.ratingMeta}>
            <Stars rating={data.avgRating ?? 0} size={13} />
            <span className={styles.ratingText}>
              <strong>{data.avgRating?.toFixed(1)}</strong> · {data.count} {declCount(data.count)}
            </span>
          </div>
        )}
      </div>

      {isLoading ? (
        <div className={styles.loading}>Загрузка...</div>
      ) : data?.reviews.length === 0 ? (
        <div className={styles.emptyBox}>
          <div className={styles.emptyIcon}>
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#000" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2 L14.9 8.8 L22 9.4 L16.5 14.3 L18.2 21.4 L12 17.6 L5.8 21.4 L7.5 14.3 L2 9.4 L9.1 8.8 Z" />
            </svg>
          </div>
          <p className={styles.empty}>Отзывов пока нет. Станьте первым!</p>
        </div>
      ) : (
        <div className={styles.list}>
          {data?.reviews.map((r) => (
            <ReviewItem
              key={r.id}
              review={r}
              slug={slug}
              currentUserId={user?.id}
              isAdmin={isAdmin}
            />
          ))}
        </div>
      )}

      {user && !ownReview && !submitted && (
        <div className={styles.writeBox}>
          <h4 className={styles.writeHeading}>Написать отзыв</h4>
          <form onSubmit={handleSubmit} className={styles.writeForm}>
            <div>
              <div className={styles.ratingLabel}>Оценка</div>
              <Stars rating={rating} size={18} interactive onChange={setRating} />
            </div>
            <Input
              label="Ваш отзыв"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Расскажите о товаре..."
              required
            />
            <div className={styles.imagesRow}>
              {files.map((_file, idx) => (
                <div key={idx} className={styles.imageThumb}>
                  <img src={previews[idx]} alt="" />
                  <button
                    type="button"
                    className={styles.imageDelete}
                    onClick={() => removeFile(idx)}
                    aria-label="Убрать фото"
                  >
                    <Icon.X size={10} />
                  </button>
                </div>
              ))}
              {files.length < 3 && (
                <button
                  type="button"
                  className={styles.imageAdd}
                  onClick={() => newFileInput.current?.click()}
                  aria-label="Добавить фото"
                >
                  <Icon.Plus size={20} />
                  <span>Фото</span>
                </button>
              )}
              <input
                ref={newFileInput}
                type="file"
                accept="image/*"
                multiple
                hidden
                onChange={handleFilesPick}
              />
            </div>
            {notPurchased && (
              <p className={styles.errorMsg}>Оставить отзыв можно только после покупки</p>
            )}
            {alreadyReviewed && (
              <p className={styles.errorMsg}>Вы уже оставляли отзыв на этот товар</p>
            )}
            <Button type="submit" size="sm" disabled={createReview.isPending || uploadImages.isPending}>
              {createReview.isPending || uploadImages.isPending ? 'Отправка...' : 'Отправить'}
            </Button>
          </form>
        </div>
      )}
      {user && submitted && <p className={styles.success}>Спасибо за отзыв!</p>}
      {!user && <p className={styles.loginHint}>Войдите, чтобы оставить отзыв</p>}
    </div>
  );
}
