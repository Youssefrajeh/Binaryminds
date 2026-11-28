import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Nav } from "../components/Nav";
import { useAuth } from "../context/AuthContext";
import { apiErrorMessage, isNotFound } from "../lib/errors";
import { NotFoundState } from "../components/NotFoundState";
import { fileToDataUrl, photoError } from "../lib/image";
import { FormSkeleton } from "../components/Skeletons";
import { FieldError } from "../components/FieldError";
import { CharCount, DraftHint, DraftNotice, PreviewPanel } from "../components/FormExtras";
import { errorProps, type Errors } from "../lib/fieldErrors";
import { useDraft } from "../lib/useDraft";
import { useUnsavedChanges } from "../lib/useUnsavedChanges";
import {
  createListing,
  getCategories,
  getListing,
  updateListing,
  type Category,
} from "../services/listingService";

const MAX_PHOTOS = 5;
const TITLE_MAX = 100;
const DESCRIPTION_MAX = 2000;

const CONDITIONS = [
  { value: "NEW", label: "New" },
  { value: "LIKE_NEW", label: "Like new" },
  { value: "GOOD", label: "Good" },
  { value: "FAIR", label: "Fair" },
  { value: "POOR", label: "Poor" },
];

/** A photo already on the listing (url) or one picked in this form (file) */
type Photo = { preview: string; url?: string; file?: File };

type Field = "title" | "description" | "price" | "categoryId" | "condition" | "photos";

const emptyForm = { title: "", description: "", price: "", categoryId: "", condition: "" };
type Form = typeof emptyForm;

function validate(form: Form, photoCount: number): Errors<Field> {
  const errors: Errors<Field> = {};
  if (!form.title.trim()) errors.title = "Give your listing a title.";
  else if (form.title.trim().length < 3) errors.title = "Use at least 3 characters.";
  if (!form.description.trim()) errors.description = "Tell buyers about the item.";
  if (form.price.trim() === "") errors.price = "Enter a price (use 0 to give it away).";
  else {
    const cents = Math.round(Number(form.price) * 100);
    if (!Number.isFinite(Number(form.price)) || cents < 0 || !Number.isSafeInteger(cents)) errors.price = "Enter a valid price, like 25 or 12.50.";
  }
  if (!form.categoryId) errors.categoryId = "Pick a category.";
  if (!form.condition) errors.condition = "Pick the item's condition.";
  if (photoCount === 0) errors.photos = "Add at least one photo.";
  return errors;
}

const isEmptyForm = (form: Form) => Object.values(form).every((value) => !value.trim());

/** Create and edit share this form; /marketplace/:id/edit loads the listing first */
export function CreateListingPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = !!id;
  const navigate = useNavigate();
  const { user } = useAuth();

  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [loadingListing, setLoadingListing] = useState(isEdit);
  const [loadError, setLoadError] = useState("");
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState<Form>(emptyForm);
  const [initial, setInitial] = useState<Form>(emptyForm);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [photoProblem, setPhotoError] = useState("");
  // Errors show for a field once the student has left it, or after Submit
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Drafts only for new listings; edits start from the saved listing
  const draft = useDraft(isEdit || !user ? null : `listing:${user.id}`, form, setForm, isEmptyForm);
  const dirty = !submitting && (JSON.stringify(form) !== JSON.stringify(initial) || photos.some((photo) => photo.file));
  const leaveGuard = useUnsavedChanges(dirty, isEdit ? undefined : "Your text is kept as a draft on this device, but any photos you added will be lost.");

  const allErrors = validate(form, photos.length);
  if (photoProblem) allErrors.photos = photoProblem;
  const shown: Errors<Field> = {};
  for (const key of Object.keys(allErrors) as Field[]) {
    if (submitted || touched[key]) shown[key] = allErrors[key];
  }
  const blur = (field: Field) => () => setTouched((current) => ({ ...current, [field]: true }));
  const set = (field: keyof Form) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((current) => ({ ...current, [field]: e.target.value }));

  // Object URLs for picked files must be released when they go away
  const photosRef = useRef(photos);
  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);
  useEffect(
    () => () => {
      photosRef.current.forEach((photo) => {
        if (photo.file) URL.revokeObjectURL(photo.preview);
      });
    },
    [],
  );

  useEffect(() => {
    async function loadCategories() {
      try {
        setCategories(await getCategories());
      } catch (err) {
        setError(apiErrorMessage(err, "Failed to load marketplace categories"));
      } finally {
        setLoadingCategories(false);
      }
    }

    loadCategories();
  }, []);

  useEffect(() => {
    if (!id) return;

    async function loadListing(listingId: string) {
      try {
        const listing = await getListing(listingId);
        if (listing.seller.id !== user?.id && user?.role !== "ADMINISTRATOR") {
          setLoadError("You can only edit your own listings.");
          return;
        }
        const loaded = {
          title: listing.title,
          description: listing.description,
          price: (listing.priceCents / 100).toFixed(2),
          categoryId: listing.category.id,
          condition: listing.condition,
        };
        setForm(loaded);
        setInitial(loaded);
        setPhotos(listing.images.map((image) => ({ preview: image.url, url: image.url })));
      } catch (err) {
        if (isNotFound(err)) setNotFound(true);
        else setLoadError(apiErrorMessage(err, "Failed to load the listing."));
      } finally {
        setLoadingListing(false);
      }
    }

    loadListing(id);
  }, [id, user?.id, user?.role]);

  function handlePhotoChange(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    setTouched((current) => ({ ...current, photos: true }));
    if (files.length === 0) return;

    const problem = files.map(photoError).find(Boolean);
    if (problem) {
      setPhotoError(problem);
      return;
    }
    if (photos.length + files.length > MAX_PHOTOS) {
      setPhotoError(`You can upload a maximum of ${MAX_PHOTOS} photos.`);
      return;
    }

    setPhotoError("");
    setPhotos((current) => [
      ...current,
      ...files.map((file) => ({ file, preview: URL.createObjectURL(file) })),
    ]);
  }

  function removePhoto(index: number) {
    const photo = photos[index];
    if (photo.file) URL.revokeObjectURL(photo.preview);
    setPhotoError("");
    setPhotos((current) => current.filter((_, photoIndex) => photoIndex !== index));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitted(true);

    if (Object.keys(allErrors).length > 0) {
      // Send keyboard and screen-reader users straight to the first problem
      const first = (Object.keys(allErrors) as Field[])[0];
      document.getElementById(`listing-${first}`)?.focus();
      return;
    }

    setSubmitting(true);
    try {
      // Existing photos are already data URLs; new ones are converted here
      const images = await Promise.all(
        photos.map(async (photo) => ({
          url: photo.url ?? (await fileToDataUrl(photo.file!)),
        })),
      );

      const input = {
        title: form.title.trim(),
        description: form.description.trim(),
        priceCents: Math.round(Number(form.price) * 100),
        categoryId: form.categoryId,
        condition: form.condition,
        images,
      };

      if (id) {
        await updateListing(id, input);
        navigate(`/marketplace/${id}`, { state: { flash: "Your listing has been updated." } });
        return;
      }

      const created = await createListing(input);
      draft.clear();
      navigate(`/marketplace/${created.id}`, { state: { flash: "Your listing is live!" } });
    } catch (err) {
      console.error("Save listing error:", err);
      setError(
        apiErrorMessage(
          err,
          isEdit ? "Failed to update listing. Please try again." : "Failed to create listing. Please try again.",
        ),
      );
      setSubmitting(false);
    }
  }

  function discardDraft() {
    draft.clear();
    setForm(emptyForm);
    setTouched({});
    setSubmitted(false);
  }

  const backTo = isEdit ? `/marketplace/${id}` : "/marketplace";
  const categoryName = categories.find((category) => category.id === form.categoryId)?.name;
  const conditionName = CONDITIONS.find((c) => c.value === form.condition)?.label;
  const priceNumber = Number(form.price);
  const previewPrice = form.price.trim() !== "" && Number.isFinite(priceNumber) && priceNumber >= 0
    ? priceNumber === 0 ? "Free" : `$${priceNumber.toFixed(2)}`
    : "$—";

  return (
    <div className="min-h-screen bg-canvas">
      <Nav />
      {leaveGuard}

      <main id="main" className="mx-auto w-full max-w-5xl px-4 py-10 sm:py-14">
        {!notFound && (
          <Link to={backTo} className="link text-sm">
            {isEdit ? "← Back to listing" : "← Back to Marketplace"}
          </Link>
        )}

        {notFound ? <NotFoundState title="Listing not found" message="This listing doesn't exist, so there's nothing to edit." backTo="/marketplace" backLabel="Back to Marketplace" /> : <h1 className="mt-3 text-2xl font-semibold tracking-tight text-ink">
          {isEdit ? "Edit listing" : "Sell an item"}
        </h1>}

        <p className="mt-1.5 text-sm text-ink-soft">
          {isEdit
            ? "Update the details buyers see."
            : "Create a marketplace listing for other Fanshawe students."}
        </p>

        {loadingListing && <FormSkeleton label="Loading listing..." fields={5} />}

        {loadError && (
          <div role="alert" className="alert-error mt-8">
            {loadError}
          </div>
        )}

        {!loadingListing && !loadError && !notFound && (
          <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
            <div className="rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-8">
              <form onSubmit={handleSubmit} noValidate aria-busy={submitting} className="space-y-6">
                {draft.restored && <DraftNotice onDiscard={discardDraft} note="Photos aren't saved, so add them again." />}

                {error && (
                  <div role="alert" className="alert-error">
                    {error}
                  </div>
                )}

                {submitted && Object.keys(allErrors).length > 0 && (
                  <div role="alert" className="alert-error">
                    Please fix the {Object.keys(allErrors).length === 1 ? "highlighted field" : `${Object.keys(allErrors).length} highlighted fields`} below.
                  </div>
                )}

                <div>
                  <div className="flex items-baseline justify-between">
                    <label htmlFor="listing-title" className="field-label">Title *</label>
                    <CharCount value={form.title} max={TITLE_MAX} />
                  </div>
                  <input
                    id="listing-title"
                    type="text"
                    maxLength={TITLE_MAX}
                    placeholder="e.g. Calculus textbook"
                    className="field-input"
                    value={form.title}
                    onChange={set("title")}
                    onBlur={blur("title")}
                    {...errorProps(shown, "listing", "title")}
                  />
                  <FieldError errors={shown} prefix="listing" field="title" />
                </div>

                <div>
                  <div className="flex items-baseline justify-between">
                    <label htmlFor="listing-description" className="field-label">Description *</label>
                    <CharCount value={form.description} max={DESCRIPTION_MAX} />
                  </div>
                  <textarea
                    id="listing-description"
                    rows={5}
                    maxLength={DESCRIPTION_MAX}
                    placeholder="Describe the item and its condition..."
                    className="field-input resize-none"
                    value={form.description}
                    onChange={set("description")}
                    onBlur={blur("description")}
                    {...errorProps(shown, "listing", "description")}
                  />
                  {shown.description ? (
                    <FieldError errors={shown} prefix="listing" field="description" />
                  ) : (
                    <p className="mt-1 text-xs text-muted">Mention edition, size, wear, or anything a buyer should know.</p>
                  )}
                </div>

                <div className="grid gap-6 sm:grid-cols-3">
                  <div>
                    <label htmlFor="listing-price" className="field-label">Price *</label>
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted">$</span>
                      <input
                        id="listing-price"
                        type="number"
                        inputMode="decimal"
                        min="0"
                        step="0.01"
                        placeholder="0.00"
                        className="field-input pl-7"
                        value={form.price}
                        onChange={set("price")}
                        onBlur={blur("price")}
                        {...errorProps(shown, "listing", "price")}
                      />
                    </div>
                    <FieldError errors={shown} prefix="listing" field="price" />
                  </div>

                  <div>
                    <label htmlFor="listing-categoryId" className="field-label">Category *</label>
                    <select
                      id="listing-categoryId"
                      className="field-input"
                      value={form.categoryId}
                      onChange={set("categoryId")}
                      onBlur={blur("categoryId")}
                      disabled={loadingCategories}
                      {...errorProps(shown, "listing", "categoryId")}
                    >
                      <option value="">{loadingCategories ? "Loading categories..." : "Select a category"}</option>
                      {categories.map((category) => (
                        <option key={category.id} value={category.id}>{category.name}</option>
                      ))}
                    </select>
                    <FieldError errors={shown} prefix="listing" field="categoryId" />
                  </div>

                  <div>
                    <label htmlFor="listing-condition" className="field-label">Condition *</label>
                    <select
                      id="listing-condition"
                      className="field-input"
                      value={form.condition}
                      onChange={set("condition")}
                      onBlur={blur("condition")}
                      {...errorProps(shown, "listing", "condition")}
                    >
                      <option value="">Select condition</option>
                      {CONDITIONS.map((c) => (
                        <option key={c.value} value={c.value}>{c.label}</option>
                      ))}
                    </select>
                    <FieldError errors={shown} prefix="listing" field="condition" />
                  </div>
                </div>

                <div>
                  <label htmlFor="listing-photos" className="field-label">Photos *</label>
                  <input
                    id="listing-photos"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={handlePhotoChange}
                    className="field-input"
                    aria-invalid={shown.photos ? true : undefined}
                    aria-describedby={shown.photos ? "listing-photos-error" : "listing-photos-hint"}
                  />
                  {shown.photos ? (
                    <FieldError errors={shown} prefix="listing" field="photos" />
                  ) : (
                    <p id="listing-photos-hint" className="mt-1 text-xs text-muted">
                      Add up to {MAX_PHOTOS} photos. JPG, PNG, or WebP. Maximum 2 MB each. The first photo is the cover.
                    </p>
                  )}

                  {photos.length > 0 && (
                    <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
                      {photos.map((photo, index) => (
                        <div key={photo.preview} className="relative overflow-hidden rounded-xl border border-line bg-surface">
                          <img src={photo.preview} alt={`Listing photo ${index + 1}`} className="aspect-square w-full object-cover" />
                          {index === 0 && (
                            <span className="absolute bottom-2 left-2 rounded-full bg-black/70 px-2 py-0.5 text-[11px] font-medium text-white">Cover</span>
                          )}
                          <button
                            type="button"
                            onClick={() => removePhoto(index)}
                            className="absolute right-2 top-2 rounded-full bg-black/70 px-2.5 py-1 text-xs text-white hover:bg-black"
                            aria-label={`Remove photo ${index + 1}`}
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <button type="submit" className="btn-primary px-6" disabled={submitting || loadingCategories}>
                    {submitting ? (isEdit ? "Saving..." : "Publishing...") : isEdit ? "Save changes" : "Create listing"}
                  </button>
                  <Link to={backTo} className="btn-secondary px-6">Cancel</Link>
                  <span className="sm:ml-auto"><DraftHint active={!isEdit && !isEmptyForm(form)} /></span>
                </div>
              </form>
            </div>

            <PreviewPanel>
              <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
                {photos[0] ? (
                  <img src={photos[0].preview} alt="" className="aspect-[4/3] w-full object-cover" />
                ) : (
                  <div className="flex aspect-[4/3] w-full items-center justify-center bg-canvas text-sm text-muted">Cover photo</div>
                )}
                <div className="space-y-1.5 p-5">
                  <p className={`line-clamp-2 font-semibold ${form.title.trim() ? "text-ink" : "text-muted"}`}>{form.title.trim() || "Your listing title"}</p>
                  <p className="text-lg font-bold text-brand">{previewPrice}</p>
                  <p className="text-xs text-muted">{[categoryName, conditionName].filter(Boolean).join(" · ") || "Category · Condition"}</p>
                  {form.description.trim() && <p className="line-clamp-3 pt-1 text-sm text-ink-soft">{form.description}</p>}
                </div>
              </div>
            </PreviewPanel>
          </div>
        )}
      </main>
    </div>
  );
}
