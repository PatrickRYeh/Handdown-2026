"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import { createListing, updateListing } from "@/app/(app)/listings/actions";
import { PhotoPicker, type Photo } from "@/components/photo-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { CATEGORY_LABELS, CONDITION_LABELS } from "@/lib/format";
import { listingSchema, REGIONS, type ListingInput } from "@/lib/listing-schema";
import { FEED_KEY } from "@/lib/listings";
import { PHOTO_BUCKET, photoUrl } from "@/lib/photos";
import { createClient } from "@/lib/supabase/client";

type Field = keyof ListingInput;
type Values = Record<Exclude<Field, "photos">, string>;
type Errors = Partial<Record<Field, string>>;
/** The saved values when editing. Compared with the form to send only what changed. */
export type ExistingListing = { id: string; version: string; values: Values; photos: string[] };

const EMPTY: Values = { title: "", description: "", price: "", condition: "", category: "", region: "" };
const FIELD_ORDER: Field[] = ["photos", "title", "price", "category", "condition", "region", "description"];
const CONTROL = "h-11 text-base md:text-base";

type Props = { uid: string; existing?: ExistingListing };

/**
 * Next.js keeps visited pages alive in the background, so without a new key
 * this form would still hold the last listing's details the next time it opens.
 */
export function ListingForm(props: Props) {
  const [round, setRound] = useState(0);
  return <Form key={`${round}:${props.existing?.version}`} {...props} onDone={() => setRound(round + 1)} />;
}

function Form({ uid, existing, onDone }: Props & { onDone: () => void }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const formRef = useRef<HTMLFormElement>(null);
  const prefix = useId();
  // Fixed for the life of the form, so trying again can't publish it twice.
  const [id] = useState(() => existing?.id ?? crypto.randomUUID());
  const [values, setValues] = useState(existing?.values ?? EMPTY);
  const [photos, setPhotos] = useState<Photo[]>(
    () => existing?.photos.map((path) => ({ key: path, path, preview: photoUrl(path) })) ?? [],
  );
  const [errors, setErrors] = useState<Errors>({});
  const [problem, setProblem] = useState<string>();
  const [preparing, setPreparing] = useState(false);
  const [saving, setSaving] = useState(false);

  const clearError = (field: Field) => setErrors((current) => ({ ...current, [field]: undefined }));
  const field = (name: keyof Values) => ({
    id: prefix + name,
    name,
    value: values[name],
    disabled: saving,
    "aria-invalid": !!errors[name],
    "aria-describedby": errors[name] ? `${prefix}${name}-error` : undefined,
    onChange: (event: { target: { value: string } }) => {
      setValues((current) => ({ ...current, [name]: event.target.value }));
      clearError(name);
    },
  });

  /** Uploads whatever isn't uploaded yet and returns every path, in order. */
  async function uploadPhotos(): Promise<string[]> {
    const bucket = createClient().storage.from(PHOTO_BUCKET);
    const results = await Promise.allSettled(
      photos.map(async (photo) => {
        if (photo.path || !photo.blob) return photo;
        const path = `${uid}/${id}/${crypto.randomUUID()}.jpg`;
        const { error } = await bucket.upload(path, photo.blob, { contentType: "image/jpeg" });
        if (error) throw error;
        return { ...photo, path };
      }),
    );
    // Remember what worked, so trying again only uploads the rest.
    const next = results.map((result, i) => (result.status === "fulfilled" ? result.value : photos[i]));
    setPhotos(next);
    if (results.some((result) => result.status === "rejected")) throw new Error("upload");
    return next.map((photo) => photo.path!);
  }

  function leave(to: "/campus" | "/profile/listings") {
    router.push(to);
    onDone();
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (saving || preparing) return;
    setProblem(undefined);

    const check = listingSchema.safeParse({ ...values, photos: photos.map((photo) => photo.path ?? photo.key) });
    if (!check.success) {
      const found: Errors = {};
      for (const issue of check.error.issues) found[issue.path[0] as Field] ??= issue.message;
      setErrors(found);
      const first = FIELD_ORDER.find((name) => found[name]);
      const target = first === "photos" ? 'input[type="file"]' : `[name="${first}"]`;
      formRef.current?.querySelector<HTMLElement>(target)?.focus();
      return;
    }

    setSaving(true);
    let uploading = true;
    try {
      const paths = await uploadPhotos();
      uploading = false;
      const result = existing
        ? await updateListing(id, changesFrom(existing, values, paths))
        : await createListing(id, { ...(values as Omit<ListingInput, "photos">), photos: paths });
      if (result.error) {
        setProblem(result.error);
        setSaving(false);
        return;
      }
      // Also refreshes feeds that aren't on screen, so the change is there on arrival.
      await queryClient.invalidateQueries({ queryKey: FEED_KEY, refetchType: "all" });
      leave(existing ? "/profile/listings" : "/campus");
    } catch {
      setProblem(
        uploading
          ? "Some photos didn't upload. Check your connection and try again."
          : "We couldn't reach Handdown. Check your connection and try again.",
      );
      setSaving(false);
    }
  }

  const label = existing ? "Save changes" : "Publish";
  return (
    <form ref={formRef} onSubmit={save} noValidate className="flex flex-col gap-5">
      <PhotoPicker
        photos={photos}
        onChange={(update) => {
          setPhotos(update);
          clearError("photos");
        }}
        onBusy={setPreparing}
        error={errors.photos}
        disabled={saving}
      />
      <Row id={prefix + "title"} label="Title" error={errors.title}>
        <Input {...field("title")} maxLength={100} placeholder="IKEA desk" className={CONTROL} />
      </Row>
      <Row id={prefix + "price"} label="Price ($)" error={errors.price}>
        <Input {...field("price")} inputMode="decimal" autoComplete="off" placeholder="45" className={CONTROL} />
      </Row>
      <Row id={prefix + "category"} label="Category" error={errors.category}>
        <Choices {...field("category")} options={Object.entries(CATEGORY_LABELS)} />
      </Row>
      <Row id={prefix + "condition"} label="Condition" error={errors.condition}>
        <Choices {...field("condition")} options={Object.entries(CONDITION_LABELS)} />
      </Row>
      <Row id={prefix + "region"} label="Location" error={errors.region}>
        <Choices {...field("region")} options={REGIONS.map((region) => [region, region])} />
      </Row>
      <Row id={prefix + "description"} label="Description" error={errors.description}>
        <Textarea {...field("description")} maxLength={4000} rows={5}
          placeholder="Size, age, any scratches, and when it can be picked up" className="text-base md:text-base" />
      </Row>
      {problem && (
        <p role="alert" className="text-destructive">
          {problem}
        </p>
      )}
      <div className="flex gap-3">
        {existing && (
          <Button type="button" variant="outline" disabled={saving} onClick={() => leave("/profile/listings")} className="h-12 flex-1 text-base">
            Cancel
          </Button>
        )}
        <Button type="submit" disabled={saving || preparing} className="h-12 flex-1 text-base">
          {saving ? "Saving…" : label}
        </Button>
      </div>
    </form>
  );
}

function changesFrom(existing: ExistingListing, values: Values, paths: string[]): Partial<ListingInput> {
  const changed = Object.entries(values).filter(([name, value]) => value !== existing.values[name as keyof Values]);
  const samePhotos = paths.length === existing.photos.length && paths.every((path, i) => path === existing.photos[i]);
  return { ...Object.fromEntries(changed), ...(samePhotos ? {} : { photos: paths }) };
}

function Row(props: { id: string; label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={props.id}>{props.label}</Label>
      {props.children}
      {props.error && (
        <p id={`${props.id}-error`} className="text-sm text-destructive">
          {props.error}
        </p>
      )}
    </div>
  );
}

function Choices({ options, ...props }: { options: string[][] } & React.ComponentProps<typeof NativeSelect>) {
  return (
    <NativeSelect {...props} className="w-full [&_select]:h-11 [&_select]:text-base">
      <NativeSelectOption value="" disabled>
        Choose one
      </NativeSelectOption>
      {options.map(([value, label]) => (
        <NativeSelectOption key={value} value={value}>
          {label}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  );
}
