'use client';

// Shared Create / Update Listing form (PRD §6.4, §6.5). Identical fields and
// validation in both modes; edit mode diffs against the loaded listing and
// submits only what changed.
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { createListing, updateListing } from '@/app/listings/actions';
import { deleteUploadedImages, uploadListingImage } from '@/lib/image-upload';
import { LISTINGS_QUERY_ROOT } from '@/lib/listings';
import { CameraIcon } from '@/components/icons';
import {
  Badge,
  Button,
  Field,
  Input,
  Select,
  Textarea,
} from '@/components/ui';
import { cn } from '@/lib/cn';
import type { Category, Condition, Listing } from '@/lib/types';

const CONDITIONS: { value: Condition; label: string }[] = [
  { value: 'new', label: 'New' },
  { value: 'like_new', label: 'Like New' },
  { value: 'good', label: 'Good' },
  { value: 'fair', label: 'Fair' },
  { value: 'used', label: 'Used' },
];

const CATEGORIES: { value: Category; label: string }[] = [
  { value: 'furniture', label: 'Furniture' },
  { value: 'apparel', label: 'Apparel' },
  { value: 'electronics', label: 'Electronics' },
  { value: 'books', label: 'Books' },
  { value: 'other', label: 'Other' },
];

const REGIONS = ['Southside', 'Northside', 'Downtown', 'Westbrae', 'Other'];

const MAX_PHOTOS = 10;

// One photo slot: an already-uploaded image (edit mode) or a new local file.
type PhotoItem = { key: string; url: string; file?: File };

type FormErrors = Partial<
  Record<'photos' | 'title' | 'description' | 'price' | 'condition' | 'category' | 'region' | 'submit', string>
>;

export function ListingForm({
  listing,
  currentUid,
}: {
  listing?: Listing;
  /** Owner of the storage folder photos upload into (migration 0002). */
  currentUid: string;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const isEdit = !!listing;

  const [photos, setPhotos] = useState<PhotoItem[]>(() =>
    (listing?.listing_images ?? [])
      .slice()
      .sort((a, b) => a.position - b.position)
      .map((img) => ({ key: img.id, url: img.image_url })),
  );
  const [title, setTitle] = useState(listing?.title ?? '');
  const [description, setDescription] = useState(listing?.description ?? '');
  const [price, setPrice] = useState(
    listing ? (listing.price_cents / 100).toString() : '',
  );
  const [condition, setCondition] = useState<Condition | ''>(listing?.condition ?? '');
  const [category, setCategory] = useState<Category | ''>(listing?.category ?? '');
  const [region, setRegion] = useState(listing?.region_id ?? '');

  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function addFiles(files: FileList | File[]) {
    const incoming = Array.from(files).filter((f) => f.type.startsWith('image/'));
    setPhotos((prev) =>
      [
        ...prev,
        ...incoming.map((file) => ({
          key: crypto.randomUUID(),
          url: URL.createObjectURL(file),
          file,
        })),
      ].slice(0, MAX_PHOTOS),
    );
    setErrors((e) => ({ ...e, photos: undefined }));
  }

  function removePhoto(key: string) {
    setPhotos((prev) => {
      const item = prev.find((p) => p.key === key);
      if (item?.file) URL.revokeObjectURL(item.url);
      return prev.filter((p) => p.key !== key);
    });
  }

  function movePhoto(key: string, dir: -1 | 1) {
    setPhotos((prev) => {
      const i = prev.findIndex((p) => p.key === key);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= prev.length) return prev;
      const next = prev.slice();
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }

  function validate(): FormErrors {
    const errs: FormErrors = {};
    if (photos.length < 1) errs.photos = 'Add at least one photo.';
    if (!title.trim()) errs.title = 'Title is required.';
    if (!description.trim()) errs.description = 'Description is required.';
    const priceNum = Number.parseFloat(price);
    if (!price || Number.isNaN(priceNum) || priceNum <= 0) {
      errs.price = 'Enter a price greater than 0.';
    }
    if (!condition) errs.condition = 'Pick a condition.';
    if (!category) errs.category = 'Pick a category.';
    if (!region) errs.region = 'Pick a location.';
    return errs;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      const listingId = listing?.id ?? crypto.randomUUID();

      // Upload any new files, preserving slot order. Track which URLs are new
      // so they can be removed again if the publish itself fails.
      const uploaded: string[] = [];
      const imageUrls = await Promise.all(
        photos.map(async (p) => {
          if (!p.file) return p.url;
          const url = await uploadListingImage(currentUid, listingId, p.file);
          uploaded.push(url);
          return url;
        }),
      );

      const price_cents = Math.round(Number.parseFloat(price) * 100);
      const fields = {
        title: title.trim(),
        description: description.trim(),
        price_cents,
        condition: condition as Condition,
        category: category as Category,
        region_id: region,
      };

      let result;
      if (!isEdit) {
        result = await createListing({ id: listingId, ...fields, images: imageUrls });
      } else {
        // Change tracking (PRD §6.5): send only fields that differ.
        const changed: Partial<typeof fields> = {};
        if (fields.title !== listing.title) changed.title = fields.title;
        if (fields.description !== listing.description) changed.description = fields.description;
        if (fields.price_cents !== listing.price_cents) changed.price_cents = fields.price_cents;
        if (fields.condition !== listing.condition) changed.condition = fields.condition;
        if (fields.category !== listing.category) changed.category = fields.category;
        if (fields.region_id !== (listing.region_id ?? '')) changed.region_id = fields.region_id;

        const originalUrls = (listing.listing_images ?? [])
          .slice()
          .sort((a, b) => a.position - b.position)
          .map((i) => i.image_url);
        const imagesChanged =
          imageUrls.length !== originalUrls.length ||
          imageUrls.some((url, i) => url !== originalUrls[i]);

        result = await updateListing({
          id: listingId,
          fields: changed,
          ...(imagesChanged ? { images: imageUrls } : {}),
        });
      }

      if (result.error) {
        // The listing row was rolled back; drop the bytes too so Storage
        // doesn't accumulate photos for a listing that never existed (C8).
        await deleteUploadedImages(uploaded);
        setErrors({ submit: result.error });
        setSubmitting(false);
        return;
      }
      // Drop the cached feed pages so the new listing is visible the moment we
      // land on it, instead of after staleTime expires (plan finding C1).
      await queryClient.invalidateQueries({ queryKey: [LISTINGS_QUERY_ROOT] });
      router.push(isEdit ? '/profile/listings' : '/campus');
      router.refresh();
    } catch (err) {
      setErrors({ submit: err instanceof Error ? err.message : 'Something went wrong.' });
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5 pb-10">
      {/* Photos (PRD §6.4: hero dropzone) */}
      <Field label={`Photos (${photos.length}/${MAX_PHOTOS})`} error={errors.photos}>
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => { e.preventDefault(); setDragOver(false); addFiles(e.dataTransfer.files); }}
          className={cn(
            'rounded-xl border-2 border-dashed p-3 transition-colors',
            dragOver ? 'border-brand bg-brand-soft' : 'border-hairline-strong',
          )}
        >
          {photos.length > 0 && (
            <ul className="mb-3 grid grid-cols-3 gap-2">
              {photos.map((p, i) => (
                <li key={p.key} className="relative">
                  <div className="relative aspect-square overflow-hidden rounded-lg bg-surface-muted">
                    {/* Local previews are blob: URLs — next/image can't optimize those */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.url} alt={`Photo ${i + 1}`} className="h-full w-full object-cover" />
                  </div>
                  {i === 0 && (
                    <Badge className="absolute left-1 top-1 px-1.5 text-[10px]">Cover</Badge>
                  )}
                  <div className="mt-1 flex justify-center gap-1">
                    <PhotoButton label={`Move photo ${i + 1} earlier`} disabled={i === 0} onClick={() => movePhoto(p.key, -1)}>←</PhotoButton>
                    <PhotoButton label={`Remove photo ${i + 1}`} onClick={() => removePhoto(p.key)}>✕</PhotoButton>
                    <PhotoButton label={`Move photo ${i + 1} later`} disabled={i === photos.length - 1} onClick={() => movePhoto(p.key, 1)}>→</PhotoButton>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {photos.length < MAX_PHOTOS && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex w-full flex-col items-center gap-1.5 rounded-lg py-6 text-sm text-muted transition-colors hover:bg-surface-hover"
            >
              <CameraIcon className="h-7 w-7" />
              Tap to add photos, or drag &amp; drop
            </button>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files) addFiles(e.target.files);
              e.target.value = '';
            }}
          />
        </div>
      </Field>

      <Field label="Title" htmlFor="title" error={errors.title}>
        <Input
          id="title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={120}
          placeholder="IKEA desk — great condition"
          invalid={!!errors.title}
        />
      </Field>

      <Field label="Description" htmlFor="description" error={errors.description}>
        <Textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={2000}
          rows={4}
          placeholder="Condition details, dimensions, pickup spot…"
          invalid={!!errors.description}
        />
      </Field>

      <Field label="Price ($)" htmlFor="price" error={errors.price}>
        <Input
          id="price"
          type="number"
          inputMode="decimal"
          min="0.01"
          step="0.01"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          placeholder="45"
          invalid={!!errors.price}
        />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Condition" htmlFor="condition" error={errors.condition}>
          <Select
            id="condition"
            value={condition}
            onChange={(e) => setCondition(e.target.value as Condition)}
            invalid={!!errors.condition}
          >
            <option value="" disabled>Select…</option>
            {CONDITIONS.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </Select>
        </Field>

        <Field label="Category" htmlFor="category" error={errors.category}>
          <Select
            id="category"
            value={category}
            onChange={(e) => setCategory(e.target.value as Category)}
            invalid={!!errors.category}
          >
            <option value="" disabled>Select…</option>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </Select>
        </Field>
      </div>

      <Field label="Location" htmlFor="region" error={errors.region}>
        <Select
          id="region"
          value={region}
          onChange={(e) => setRegion(e.target.value)}
          invalid={!!errors.region}
        >
          <option value="" disabled>Where can buyers pick up?</option>
          {REGIONS.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </Select>
      </Field>

      {errors.submit && (
        <p role="alert" className="rounded-lg bg-danger-soft p-3 text-sm text-danger-strong">
          {errors.submit}
        </p>
      )}

      <div className="flex gap-3">
        {isEdit && (
          <Button
            variant="outline"
            size="lg"
            fullWidth
            onClick={() => router.push('/profile/listings')}
            disabled={submitting}
          >
            Cancel
          </Button>
        )}
        <Button type="submit" size="lg" fullWidth loading={submitting}>
          {submitting
            ? isEdit ? 'Saving…' : 'Publishing…'
            : isEdit ? 'Update' : 'Publish'}
        </Button>
      </div>
    </form>
  );
}

function PhotoButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="rounded bg-surface-muted px-1.5 py-0.5 text-xs text-foreground transition-colors hover:bg-hairline disabled:opacity-40"
    >
      {children}
    </button>
  );
}
