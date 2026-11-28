import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { campusToday } from "@campushub/shared";
import { Link } from "react-router";
import { Nav } from "../components/Nav";
import { FieldError } from "../components/FieldError";
import { errorProps, type Errors } from "../lib/fieldErrors";
import { apiErrorMessage } from "../lib/errors";
import { fileToDataUrl, photoError } from "../lib/image";
import { useAuth } from "../context/AuthContext";
import { useDraft } from "../lib/useDraft";
import { useUnsavedChanges } from "../lib/useUnsavedChanges";
import { CharCount, DraftHint, DraftNotice, PreviewPanel } from "../components/FormExtras";
import {
  categoryLabel,
  createLostFoundPost,
  LOST_FOUND_CATEGORIES,
  type LostFoundCategory,
  type LostFoundKind,
} from "../services/lostFoundService";

type Field = "kind" | "title" | "description" | "category" | "location" | "occurredOn" | "photo";
type FieldErrors = Errors<Field>;

const emptyForm = {
  kind: "" as LostFoundKind | "",
  title: "",
  description: "",
  category: "" as LostFoundCategory | "",
  location: "",
  occurredOn: "",
};

function validate(form: typeof emptyForm): FieldErrors {
  const errors: FieldErrors = {};
  if (!form.kind) errors.kind = "Choose whether you lost or found this item.";
  if (!form.title.trim()) errors.title = "Title is required.";
  if (!form.description.trim()) errors.description = "Description is required.";
  if (!form.category) errors.category = "Select a category.";
  if (!form.location.trim()) errors.location = "Location is required.";
  if (!form.occurredOn) {
    errors.occurredOn = "Date is required.";
  } else if (form.occurredOn > campusToday()) {
    errors.occurredOn = "Date cannot be in the future.";
  }
  return errors;
}

const isEmptyForm = (form: typeof emptyForm) => Object.values(form).every((value) => !value.trim());

export function CreateLostFoundPage() {
  const { user } = useAuth();
  const [form, setForm] = useState(emptyForm);
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const draft = useDraft(user ? `lostfound:${user.id}` : null, form, setForm, isEmptyForm);
  const leaveGuard = useUnsavedChanges(!submitting && (!isEmptyForm(form) || photo !== null), "Your text is kept as a draft on this device, but the photo will be lost.");

  /** Check a field as soon as the student leaves it */
  function blur(field: Exclude<Field, "kind" | "photo">) {
    return () => {
      const problem = validate(form)[field];
      setErrors((current) => ({ ...current, [field]: problem }));
    };
  }

  function discardDraft() {
    draft.clear();
    setForm(emptyForm);
    setErrors({});
  }

  useEffect(() => {
    return () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    };
  }, [photoPreview]);

  function update<K extends keyof typeof emptyForm>(key: K, value: (typeof emptyForm)[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    // Clear a field's error as soon as the user fixes it
    setErrors((current) => ({ ...current, [key]: undefined }));
  }

  function handlePhotoChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const problem = photoError(file);
    if (problem) {
      setErrors((current) => ({ ...current, photo: problem }));
      return;
    }

    setErrors((current) => ({ ...current, photo: undefined }));
    setPhoto(file);
    setPhotoPreview(URL.createObjectURL(file));
  }

  function removePhoto() {
    setPhoto(null);
    setPhotoPreview("");
    setErrors((current) => ({ ...current, photo: undefined }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setSubmitError("");
    setSuccess(false);

    const found = validate(form);
    if (errors.photo) found.photo = errors.photo;
    setErrors(found);
    if (Object.keys(found).length > 0) {
      // Send keyboard and screen-reader users straight to the first problem
      const first = Object.keys(found)[0];
      const target = first === "kind" ? "input[name=lf-kind]" : `#lf-${first === "occurredOn" ? "date" : first}`;
      document.querySelector<HTMLElement>(target)?.focus();
      return;
    }

    setSubmitting(true);
    try {
      await createLostFoundPost({
        kind: form.kind as LostFoundKind,
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category as LostFoundCategory,
        location: form.location.trim(),
        occurredOn: form.occurredOn,
        imageUrl: photo ? await fileToDataUrl(photo) : null,
      });

      setSuccess(true);
      draft.clear();
      setForm(emptyForm);
      removePhoto();
    } catch (err) {
      setSubmitError(apiErrorMessage(err, "Failed to create post. Please try again."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-canvas">
      <Nav />
      {leaveGuard}

      <main id="main" className="mx-auto w-full max-w-5xl px-4 py-10 sm:py-14">
        <Link to="/lost-found" className="link text-sm">
          ← Back to Lost &amp; Found
        </Link>

        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-ink">
          Report a lost or found item
        </h1>

        <p className="mt-1.5 text-sm text-ink-soft">
          Help reunite Fanshawe students with their belongings.
        </p>

        <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-8">
          <form onSubmit={handleSubmit} noValidate aria-busy={submitting}>
            <fieldset disabled={submitting} className="min-w-0 space-y-6">
            {draft.restored && <DraftNotice onDiscard={discardDraft} note="Photos aren't saved, so add it again." />}

            {submitError && (
              <div role="alert" className="alert-error">
                {submitError}
              </div>
            )}

            {success && (
              <div role="status" className="alert-success">
                Your post is live.{" "}
                <Link to="/lost-found" className="font-semibold underline underline-offset-4">
                  View all posts
                </Link>
              </div>
            )}

            <fieldset disabled={submitting} aria-describedby={errors.kind ? "lf-kind-error" : undefined}>
              <legend className="field-label">Type *</legend>
              <div className="grid grid-cols-2 gap-3">
                {(["LOST", "FOUND"] as const).map((kind) => (
                  <label
                    key={kind}
                      className={`relative flex cursor-pointer items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand ${
                      form.kind === kind
                        ? "border-brand bg-brand-soft text-brand"
                        : "border-line bg-surface text-ink-soft hover:bg-canvas"
                    }`}
                  >
                    <input
                      type="radio"
                      name="lf-kind"
                      value={kind}
                      checked={form.kind === kind}
                      onChange={() => update("kind", kind)}
                      className="sr-only"
                    />
                    {kind === "LOST" ? "I lost something" : "I found something"}
                  </label>
                ))}
              </div>
              <FieldError errors={errors} prefix="lf" field="kind" />
            </fieldset>

            <div>
              <div className="flex items-baseline justify-between">
                <label htmlFor="lf-title" className="field-label">
                  Title *
                </label>
                <CharCount value={form.title} max={100} />
              </div>
              <input
                id="lf-title"
                type="text"
                maxLength={100}
                placeholder="e.g. Black backpack with laptop"
                className="field-input"
                value={form.title}
                onChange={(e) => update("title", e.target.value)}
                onBlur={blur("title")}
                {...errorProps(errors, "lf", "title")}
              />
              <FieldError errors={errors} prefix="lf" field="title" />
            </div>

            <div>
              <div className="flex items-baseline justify-between">
                <label htmlFor="lf-description" className="field-label">
                  Description *
                </label>
                <CharCount value={form.description} max={2000} />
              </div>
              <textarea
                id="lf-description"
                rows={4}
                maxLength={2000}
                placeholder="Colour, brand, distinguishing marks..."
                className="field-input resize-none"
                value={form.description}
                onChange={(e) => update("description", e.target.value)}
                onBlur={blur("description")}
                {...errorProps(errors, "lf", "description")}
              />
              <FieldError errors={errors} prefix="lf" field="description" />
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <label htmlFor="lf-category" className="field-label">
                  Category *
                </label>
                <select
                  id="lf-category"
                  className="field-input"
                  value={form.category}
                  onChange={(e) => update("category", e.target.value as LostFoundCategory)}
                  onBlur={blur("category")}
                  {...errorProps(errors, "lf", "category")}
                >
                  <option value="">Select a category</option>
                  {LOST_FOUND_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <FieldError errors={errors} prefix="lf" field="category" />
              </div>

              <div>
                <label htmlFor="lf-date" className="field-label">
                  Date {form.kind === "FOUND" ? "found" : "lost"} *
                </label>
                <input
                  id="lf-date"
                  type="date"
                  max={campusToday()}
                  className="field-input"
                  value={form.occurredOn}
                  onChange={(e) => update("occurredOn", e.target.value)}
                  onBlur={blur("occurredOn")}
                  aria-describedby={!errors.occurredOn ? "lf-date-hint" : undefined}
                  {...errorProps(errors, "lf", "occurredOn")}
                />
                <FieldError errors={errors} prefix="lf" field="occurredOn" />
                <p id="lf-date-hint" className="mt-1 text-xs text-muted">Dates use Toronto time.</p>
              </div>
            </div>

            <div>
              <label htmlFor="lf-location" className="field-label">
                Location *
              </label>
              <input
                id="lf-location"
                type="text"
                maxLength={120}
                placeholder="e.g. Library, 2nd floor"
                className="field-input"
                value={form.location}
                onChange={(e) => update("location", e.target.value)}
                onBlur={blur("location")}
                {...errorProps(errors, "lf", "location")}
              />
              <FieldError errors={errors} prefix="lf" field="location" />
            </div>

            <div>
              <label htmlFor="lf-photo" className="field-label">
                Photo
              </label>
              <input
                id="lf-photo"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handlePhotoChange}
                className="field-input"
                aria-describedby={errors.photo ? "lf-photo-error" : "lf-photo-hint"}
                aria-invalid={errors.photo ? true : undefined}
              />
              {errors.photo ? (
                <FieldError errors={errors} prefix="lf" field="photo" />
              ) : (
                <p id="lf-photo-hint" className="mt-1 text-xs text-muted">
                  Optional. JPG, PNG, or WebP. Maximum 2 MB.
                </p>
              )}

              {photoPreview && (
                <div className="relative mt-4 w-40 overflow-hidden rounded-xl border border-line">
                  <img
                    src={photoPreview}
                    alt="Selected item photo"
                    className="aspect-square w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={removePhoto}
                    className="absolute right-2 top-2 rounded-full bg-black/70 px-2.5 py-1 text-xs text-white hover:bg-black"
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <button type="submit" className="btn-primary px-6" disabled={submitting}>
                {submitting ? "Posting..." : "Create post"}
              </button>
              <Link to="/lost-found" className="btn-secondary px-6">
                Cancel
              </Link>
              <span className="sm:ml-auto"><DraftHint active={!isEmptyForm(form)} /></span>
            </div>
            </fieldset>
          </form>
        </div>

        <PreviewPanel>
          <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
            {photoPreview ? (
              <img src={photoPreview} alt="" className="aspect-[4/3] w-full object-cover" />
            ) : (
              <div className="flex aspect-[4/3] w-full items-center justify-center bg-canvas text-sm text-muted">No photo</div>
            )}
            <div className="space-y-2 p-5">
              <span className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${form.kind === "FOUND" ? "bg-success-soft text-success" : "bg-brand-soft text-brand"}`}>
                {form.kind === "FOUND" ? "Found" : form.kind === "LOST" ? "Lost" : "Lost or found"}
              </span>
              <p className={`line-clamp-2 font-semibold ${form.title.trim() ? "text-ink" : "text-muted"}`}>{form.title.trim() || "What is the item?"}</p>
              <p className="text-xs text-muted">
                {[form.category ? categoryLabel(form.category) : "", form.location.trim(), form.occurredOn].filter(Boolean).join(" · ") || "Category · Where · When"}
              </p>
              {form.description.trim() && <p className="line-clamp-3 text-sm text-ink-soft">{form.description}</p>}
            </div>
          </div>
        </PreviewPanel>
        </div>
      </main>
    </div>
  );
}
