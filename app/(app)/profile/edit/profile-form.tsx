"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import { updateProfile } from "@/app/(app)/profile/actions";
import { Avatar } from "@/components/avatar";
import { Choices, CONTROL, FormRow } from "@/components/form-fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { REGIONS } from "@/lib/listing-schema";
import { AVATAR_BUCKET } from "@/lib/photos";
import { preparePhoto } from "@/lib/prepare-photo";
import { profileSchema, type ProfileInput } from "@/lib/profile-schema";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

type Values = Record<keyof ProfileInput, string>;
type Props = { uid: string; version: string; values: Values; avatarPath: string | null };
/** A new picture that isn't saved yet. `path` is set once it's uploaded. */
type NewPicture = { blob: Blob; preview: string; path?: string };

/** The key gives every visit a fresh form (see ListingForm). */
export function ProfileForm(props: Props) {
  const [round, setRound] = useState(0);
  return <Form key={`${round}:${props.version}`} {...props} onDone={() => setRound(round + 1)} />;
}

function Form({ uid, values: saved, avatarPath, onDone }: Props & { onDone: () => void }) {
  const router = useRouter();
  const prefix = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState(saved);
  // undefined: keep the current picture. null: remove it.
  const [picture, setPicture] = useState<NewPicture | null>();
  const [errors, setErrors] = useState<Partial<Values>>({});
  const [problem, setProblem] = useState<string>();
  const [busy, setBusy] = useState<"photo" | "saving">();

  const field = (name: keyof Values) => ({
    id: prefix + name,
    name,
    value: values[name],
    disabled: busy === "saving",
    "aria-invalid": !!errors[name],
    "aria-describedby": errors[name] ? `${prefix}${name}-error` : undefined,
    onChange: (event: { target: { value: string } }) => {
      setValues((current) => ({ ...current, [name]: event.target.value }));
      setErrors((current) => ({ ...current, [name]: undefined }));
    },
  });

  function changePicture(next: NewPicture | null) {
    if (picture) URL.revokeObjectURL(picture.preview);
    setPicture(next);
  }

  async function choose(file: File | undefined) {
    if (!file) return;
    setProblem(undefined);
    setBusy("photo");
    try {
      const blob = await preparePhoto(file, 512);
      changePicture({ blob, preview: URL.createObjectURL(blob) });
    } catch {
      setProblem(`"${file.name}" couldn't be opened. Try a JPEG or PNG.`);
    }
    setBusy(undefined);
  }

  /** The path to save: undefined keeps the current picture, null removes it. */
  async function uploadPicture() {
    if (!picture || picture.path) return picture ? picture.path : picture;
    const path = `${uid}/${crypto.randomUUID()}.jpg`;
    const { error } = await createClient().storage.from(AVATAR_BUCKET).upload(path, picture.blob, { contentType: "image/jpeg" });
    if (error) throw error;
    // Remembered, so trying again doesn't upload it twice.
    setPicture({ ...picture, path });
    return path;
  }

  function leave() {
    router.push("/profile");
    onDone();
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setProblem(undefined);
    const check = profileSchema.safeParse(values);
    if (!check.success) {
      const found: Partial<Values> = {};
      for (const issue of check.error.issues) found[issue.path[0] as keyof Values] ??= issue.message;
      setErrors(found);
      formRef.current?.querySelector<HTMLElement>(`[name="${Object.keys(found)[0]}"]`)?.focus();
      return;
    }
    setBusy("saving");
    try {
      const { error } = await updateProfile(values as ProfileInput, await uploadPicture());
      if (!error) return leave();
      setProblem(error);
    } catch {
      setProblem("Couldn't save your profile. Check your connection and try again.");
    }
    setBusy(undefined);
  }

  const hasPicture = picture !== null && (!!picture || !!avatarPath);
  return (
    <form ref={formRef} onSubmit={save} noValidate className="flex flex-col gap-5">
      <div className="flex items-center gap-4">
        {picture ? (
          // A preview of a file that's only on this device, so next/image can't help.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={picture.preview} alt="Your new picture" className="size-24 rounded-full object-cover" />
        ) : (
          <Avatar name={values.name} path={picture === null ? null : avatarPath} className="size-24 text-3xl" />
        )}
        <div className="flex flex-col items-start gap-1">
          <label
            className={cn(
              "flex h-11 cursor-pointer items-center rounded-lg border px-4 font-medium has-focus-visible:border-ring has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
              busy && "opacity-50",
            )}
          >
            {busy === "photo" ? "Preparing…" : hasPicture ? "Change picture" : "Add a picture"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              disabled={!!busy}
              onChange={(event) => {
                void choose(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
          </label>
          {hasPicture && (
            <Button type="button" variant="ghost" disabled={!!busy} onClick={() => changePicture(null)} className="h-10">
              Remove
            </Button>
          )}
        </div>
      </div>
      <FormRow id={prefix + "name"} label="Name" error={errors.name}>
        <Input {...field("name")} autoComplete="name" maxLength={80} className={CONTROL} />
      </FormRow>
      <FormRow id={prefix + "classYear"} label="Class year (optional)" error={errors.classYear}>
        <Input {...field("classYear")} inputMode="numeric" maxLength={4} placeholder="2027" className={CONTROL} />
      </FormRow>
      <FormRow id={prefix + "major"} label="Major (optional)" error={errors.major}>
        <Input {...field("major")} maxLength={100} placeholder="Economics" className={CONTROL} />
      </FormRow>
      <FormRow id={prefix + "region"} label="Where you live (optional)" error={errors.region}>
        <Choices {...field("region")} blank="Prefer not to say" options={REGIONS.map((region) => [region, region])} />
      </FormRow>
      <p className="text-sm text-muted-foreground">Everyone signed in to Handdown can see your profile. Your email stays private.</p>
      {problem && (
        <p role="alert" className="text-destructive">
          {problem}
        </p>
      )}
      <div className="flex gap-3">
        <Button type="button" variant="outline" disabled={busy === "saving"} onClick={leave} className="h-12 flex-1 text-base">
          Cancel
        </Button>
        <Button type="submit" disabled={!!busy} className="h-12 flex-1 text-base">
          {busy === "saving" ? "Saving…" : "Save"}
        </Button>
      </div>
    </form>
  );
}
