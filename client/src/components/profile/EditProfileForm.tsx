"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { FiCamera, FiCheckCircle, FiMapPin, FiTrash2, FiUser } from "react-icons/fi";
import {
  bloodGroups,
  districts,
  upazilasByDistrict,
} from "@/lib/bangladesh-locations";
import { updateProfile } from "@/lib/profile-api";
import type { ProfileUser } from "@/lib/profile-api";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";

export type ProfileFormValues = {
  name: string;
  bloodGroup: string;
  district: string;
  upazila: string;
};

export type ProfileEditPayload = ProfileFormValues & {
  imageUrl?: string | null;
};

type FieldErrors = Partial<Record<keyof ProfileFormValues | "photo", string>>;

type EditProfileFormProps = {
  initialValues?: Partial<ProfileFormValues>;
  currentImageUrl?: string | null;
  onUploadPhoto?: (file: File) => Promise<string>;
  onSave?: (payload: ProfileEditPayload) => Promise<ProfileUser | void>;
  onSaved?: (user: ProfileUser) => Promise<void> | void;
};

const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
const ALLOWED_PHOTO_TYPES = ["image/jpeg", "image/png"];

const bloodGroupOptions = bloodGroups.map((value) => ({ value, label: value }));
const districtOptions = [...districts]
  .sort((a, b) => a.localeCompare(b))
  .map((value) => ({ value, label: value }));

const DEFAULT_VALUES: ProfileFormValues = {
  name: "",
  bloodGroup: "",
  district: "",
  upazila: "",
};

async function defaultUploadPhoto(file: File): Promise<string> {
  const body = new FormData();
  body.set("file", file);

  const response = await fetch("/api/uploads/avatar", {
    method: "POST",
    body,
  });

  let payload: { url?: string; error?: { message?: string } } | null = null;
  try {
    payload = (await response.json()) as {
      url?: string;
      error?: { message?: string };
    };
  } catch {
    payload = null;
  }

  if (!response.ok) {
    throw new Error(
      typeof payload?.error?.message === "string" && payload.error.message.trim()
        ? payload.error.message
        : "Could not upload the profile photo.",
    );
  }

  if (!payload?.url || typeof payload.url !== "string") {
    throw new Error("The photo upload did not return a usable image URL.");
  }

  return payload.url;
}

async function saveProfile(payload: ProfileEditPayload): Promise<ProfileUser> {
  return updateProfile({
    name: payload.name,
    image: payload.imageUrl === undefined ? undefined : payload.imageUrl,
    bloodGroup: payload.bloodGroup,
    district: payload.district,
    upazila: payload.upazila,
  });
}

function validate(values: ProfileFormValues): FieldErrors {
  const errors: FieldErrors = {};

  if (!values.name.trim()) errors.name = "Full name is required.";
  if (!values.bloodGroup) errors.bloodGroup = "Choose a blood group.";
  if (!values.district) {
    errors.district = "Choose a district.";
    errors.upazila = "Choose a district first.";
  } else if (!values.upazila) {
    errors.upazila = "Choose an upazila / area.";
  }

  return errors;
}

export function EditProfileForm({
  initialValues,
  currentImageUrl,
  onUploadPhoto = defaultUploadPhoto,
  onSave = saveProfile,
  onSaved,
}: EditProfileFormProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const photoPreviewRef = useRef<string | null>(null);

  const [formData, setFormData] = useState<ProfileFormValues>({
    ...DEFAULT_VALUES,
    ...initialValues,
  });
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [savedImageUrl, setSavedImageUrl] = useState<string | null>(
    currentImageUrl ?? null,
  );
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);

  useEffect(() => {
    photoPreviewRef.current = photoPreview;
  }, [photoPreview]);

  useEffect(() => {
    return () => {
      if (photoPreviewRef.current) URL.revokeObjectURL(photoPreviewRef.current);
    };
  }, []);

  const upazilaOptions = (upazilasByDistrict[formData.district] ?? []).map(
    (value) => ({ value, label: value }),
  );

  function updateField<K extends keyof ProfileFormValues>(
    key: K,
    value: ProfileFormValues[K],
  ) {
    setFormData((current) => ({
      ...current,
      [key]: value,
      ...(key === "district" ? { upazila: "" } : {}),
    }));
    setFieldErrors((current) => ({ ...current, [key]: undefined }));
    if (key === "district") {
      setFieldErrors((current) => ({ ...current, upazila: undefined }));
    }
  }

  function replacePhotoPreview(next: string | null) {
    setPhotoPreview((current) => {
      if (current) URL.revokeObjectURL(current);
      return next;
    });
  }

  function handlePhotoChange(file: File | undefined) {
    setFieldErrors((current) => ({ ...current, photo: undefined }));
    setFormError(null);

    if (!file) {
      setPhotoFile(null);
      replacePhotoPreview(null);
      return;
    }

    if (!ALLOWED_PHOTO_TYPES.includes(file.type)) {
      setFieldErrors((current) => ({
        ...current,
        photo: "Choose a JPG or PNG image.",
      }));
      return;
    }

    if (file.size > MAX_PHOTO_BYTES) {
      setFieldErrors((current) => ({
        ...current,
        photo: "Photo must be 2 MB or smaller.",
      }));
      return;
    }

    setPhotoFile(file);
    replacePhotoPreview(URL.createObjectURL(file));
  }

  function handleRemovePhoto() {
    setPhotoFile(null);
    replacePhotoPreview(null);
    setSavedImageUrl(null);
    setNotice("Photo removed. Save changes to apply it to your profile.");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending) return;

    setFormError(null);
    setNotice(null);

    const errors = validate(formData);
    setFieldErrors(errors);
    if (Object.values(errors).some(Boolean)) return;

    setIsPending(true);
    try {
      let imageUrl = savedImageUrl;

      if (photoFile) {
        imageUrl = await onUploadPhoto(photoFile);
        setSavedImageUrl(imageUrl);
        setPhotoFile(null);
        replacePhotoPreview(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
      }

      const savedUser = await onSave({ ...formData, imageUrl });

      if (savedUser) {
        if ("image" in savedUser) {
          setSavedImageUrl(savedUser.image ?? null);
        }
        if (savedUser.name?.trim()) {
          setFormData((current) => ({ ...current, name: savedUser.name }));
        }
        if (onSaved) await onSaved(savedUser);
      }

      setNotice("Profile updated successfully.");
    } catch (error) {
      setFormError(
        error instanceof Error && error.message
          ? error.message
          : "Could not update your profile. Please try again.",
      );
    } finally {
      setIsPending(false);
    }
  }

  const displayedImage = photoPreview ?? savedImageUrl;

  return (
    <section aria-labelledby="edit-profile-heading">
      <Card className="grid gap-5">
      <div className="grid gap-1">
        <p className="auth-eyebrow">Account details</p>
        <h2
          className="text-lg font-extrabold tracking-[-0.03em] text-text-primary"
          id="edit-profile-heading"
        >
          Edit profile
        </h2>
      </div>

      <form className="grid gap-5" noValidate onSubmit={handleSubmit}>
        {formError && (
          <p
            aria-live="polite"
            className="rounded-control border border-error/30 bg-primary-soft px-3 py-2.5 text-sm font-medium text-error"
            role="alert"
          >
            {formError}
          </p>
        )}
        {notice && (
          <p
            aria-live="polite"
            className="flex items-center gap-2 rounded-control border border-success/30 bg-secondary px-3 py-2.5 text-sm font-medium text-success"
            role="status"
          >
            <FiCheckCircle aria-hidden="true" className="size-4 flex-none" />
            {notice}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-canvas px-3 py-3">
          <span className="grid size-16 flex-none place-items-center overflow-hidden rounded-full bg-primary-soft text-primary-text">
            {displayedImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                alt=""
                className="size-full object-cover"
                src={displayedImage}
              />
            ) : (
              <FiUser aria-hidden="true" className="size-6" />
            )}
          </span>
          <div className="grid gap-1">
            <label className="inline-flex w-fit cursor-pointer items-center gap-2 rounded-button border border-border bg-surface px-3 py-2 text-xs font-bold text-text-primary transition-colors hover:bg-secondary">
              <FiCamera aria-hidden="true" className="size-4" />
              {photoFile ? "Change photo" : "Upload photo"}
              <input
                accept="image/png,image/jpeg"
                aria-label="Upload profile photo"
                className="sr-only"
                disabled={isPending}
                onChange={(event) => handlePhotoChange(event.target.files?.[0])}
                ref={fileInputRef}
                type="file"
              />
            </label>
            {(photoFile || savedImageUrl) && (
              <button
                className="inline-flex w-fit items-center gap-1.5 rounded-sm px-1 py-1 text-xs font-semibold text-error transition-colors hover:underline"
                disabled={isPending}
                onClick={handleRemovePhoto}
                type="button"
              >
                <FiTrash2 aria-hidden="true" className="size-3.5" />
                Remove photo
              </button>
            )}
            <small className="text-[11px] text-text-muted">
              JPG or PNG, max 2 MB
            </small>
            {fieldErrors.photo && (
              <small className="text-[11px] font-medium text-error">
                {fieldErrors.photo}
              </small>
            )}
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Input
            disabled={isPending}
            error={fieldErrors.name}
            icon={<FiUser aria-hidden="true" />}
            label="Full name"
            name="name"
            onChange={(event) => updateField("name", event.target.value)}
            placeholder="Your full name"
            required
            type="text"
            value={formData.name}
          />
          <Select
            disabled={isPending}
            error={fieldErrors.bloodGroup}
            label="Blood group"
            name="bloodGroup"
            onChange={(event) => updateField("bloodGroup", event.target.value)}
            options={bloodGroupOptions}
            placeholder="Choose blood group"
            required
            value={formData.bloodGroup}
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Select
            disabled={isPending}
            error={fieldErrors.district}
            icon={<FiMapPin aria-hidden="true" />}
            label="District"
            name="district"
            onChange={(event) => updateField("district", event.target.value)}
            options={districtOptions}
            placeholder="Choose district"
            required
            value={formData.district}
          />
          <Select
            disabled={isPending || !formData.district}
            error={fieldErrors.upazila}
            hint={
              formData.district
                ? undefined
                : "Choose a district to enable upazila options."
            }
            label="Upazila / area"
            name="upazila"
            onChange={(event) => updateField("upazila", event.target.value)}
            options={upazilaOptions}
            placeholder="Choose upazila / area"
            required
            value={formData.upazila}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-text-muted">
            Changes are saved to your profile.
          </p>
          <Button disabled={isPending} size="md" type="submit">
            {isPending ? "Saving..." : "Save changes"}
          </Button>
        </div>
      </form>
      </Card>
    </section>
  );
}
