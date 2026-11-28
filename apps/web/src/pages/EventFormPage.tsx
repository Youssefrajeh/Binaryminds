import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Nav } from "../components/Nav";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { FieldError } from "../components/FieldError";
import { errorProps, type Errors } from "../lib/fieldErrors";
import { useAuth } from "../context/AuthContext";
import { apiErrorMessage, isNotFound } from "../lib/errors";
import { NotFoundState } from "../components/NotFoundState";
import { fileToDataUrl, photoError as validatePhoto } from "../lib/image";
import { FormSkeleton } from "../components/Skeletons";
import { DraftHint, DraftNotice, PreviewPanel } from "../components/FormExtras";
import { useDraft } from "../lib/useDraft";
import { useUnsavedChanges } from "../lib/useUnsavedChanges";
import { formatEventDateRange } from "../lib/format";
import {
  cancelEvent,
  canOrganizeEvents,
  createEvent,
  getEvent,
  updateEvent,
  type CampusEvent,
} from "../services/eventService";

type Field = "title" | "description" | "date" | "startTime" | "endDate" | "endTime" | "location";

const emptyForm = {
  title: "",
  description: "",
  date: "",
  startTime: "",
  endDate: "",
  endTime: "",
  imageUrl: "",
  location: "",
};

type Form = typeof emptyForm;

// Date and time inputs work in local time; the API stores ISO date-times
function toIso(date: string, time: string) {
  const instant = new Date(`${date}T${time}`);
  const offset = -instant.getTimezoneOffset();
  if (offset === 0) return instant.toISOString();
  const hours = String(Math.floor(Math.abs(offset) / 60)).padStart(2, "0");
  const minutes = String(Math.abs(offset) % 60).padStart(2, "0");
  // Preserve the selected calendar day at the API boundary, including DST.
  const local = new Date(instant.getTime() + offset * 60_000).toISOString().slice(0, 19);
  return `${local}${offset < 0 ? "-" : "+"}${hours}:${minutes}`;
}

function toForm(event: CampusEvent): Form {
  const start = new Date(event.startsAt);
  const end = event.endsAt ? new Date(event.endsAt) : null;
  const startDate = start.toLocaleDateString("en-CA");
  const endDate = end?.toLocaleDateString("en-CA");
  return {
    title: event.title,
    description: event.description,
    // en-CA formats as YYYY-MM-DD; toTimeString starts with HH:MM in local time
    date: startDate,
    startTime: start.toTimeString().slice(0, 5),
    endDate: endDate ? (event.endDate || endDate !== startDate ? endDate : "") : event.endDate || "",
    endTime: end?.toTimeString().slice(0, 5) ?? "",
    imageUrl: event.imageUrl ?? "",
    location: event.location,
  };
}

/** `originalStart` is the saved start of the event being edited, if any */
function validate(form: Form, originalStart?: string): Errors<Field> {
  const errors: Errors<Field> = {};
  if (!form.title.trim()) errors.title = "Title is required.";
  if (!form.description.trim()) errors.description = "Description is required.";
  if (!form.location.trim()) errors.location = "Location is required.";
  if (!form.date) errors.date = "Date is required.";
  if (!form.startTime) errors.startTime = "Start time is required.";
  if (form.endDate && form.date && form.endDate < form.date) errors.endDate = "End date cannot be before the start date.";

  if (form.date && form.startTime) {
    const start = new Date(`${form.date}T${form.startTime}`).getTime();
    // An event that has already started can still be edited if its start time stays the same
    const startUnchanged = originalStart !== undefined && start === new Date(originalStart).getTime();
    if (!startUnchanged && start <= Date.now()) {
      errors.startTime = "The event must start in the future.";
    }
    if (form.endTime && new Date(`${form.endDate || form.date}T${form.endTime}`).getTime() <= new Date(`${form.date}T${form.startTime}`).getTime()) {
      errors.endTime = "End time must be after the start time.";
    }
  }
  return errors;
}

// The photo is stored as a big data URL, so drafts keep only the text fields
const isEmptyForm = (form: Form) => Object.entries(form).every(([key, value]) => key === "imageUrl" || !value.trim());

export function EventFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = !!id;
  const navigate = useNavigate();
  const { user } = useAuth();

  const [form, setForm] = useState<Form>(emptyForm);
  const [event, setEvent] = useState<CampusEvent | null>(null);
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState("");
  const [notFound, setNotFound] = useState(false);
  const [errors, setErrors] = useState<Errors<Field>>({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const [uploading, setUploading] = useState(false);
  const photoRequest = useRef(0);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState("");

  const textOnly = useMemo(() => ({ ...form, imageUrl: "" }), [form]);
  // A restored draft keeps any photo already picked
  const draft = useDraft(isEdit || !user ? null : `event:${user.id}`, textOnly, (saved) => setForm((current) => ({ ...saved, imageUrl: current.imageUrl })), isEmptyForm);
  const saved = event ? toForm(event) : emptyForm;
  const leaveGuard = useUnsavedChanges(!submitting && !cancelling && JSON.stringify(form) !== JSON.stringify(saved), isEdit ? undefined : "Your text is kept as a draft on this device, but any photos you added will be lost.");

  /** Check a field as soon as the student leaves it */
  function blur(field: Field) {
    return () => {
      const problem = validate(form, event?.startsAt)[field];
      setErrors((current) => ({ ...current, [field]: problem }));
    };
  }

  useEffect(() => {
    if (!id) return;
    let stale = false;

    async function load(eventId: string) {
      try {
        const loaded = await getEvent(eventId);
        if (stale) return;
        setEvent(loaded);
        setForm(toForm(loaded));
      } catch (err) {
        if (stale) return;
        if (isNotFound(err)) setNotFound(true);
        else setLoadError(apiErrorMessage(err, "Failed to load the event."));
      } finally {
        if (!stale) setLoading(false);
      }
    }

    load(id);
    return () => {
      stale = true;
    };
  }, [id]);

  function update(key: Field, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  }

  async function handlePhoto(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const request = ++photoRequest.current;
    const invalid = validatePhoto(file);
    setPhotoError(invalid || "");
    setUploading(false);
    if (invalid) return;
    setUploading(true);
    try {
      const imageUrl = await fileToDataUrl(file);
      if (request === photoRequest.current) setForm((current) => ({ ...current, imageUrl }));
    } catch {
      if (request === photoRequest.current) setPhotoError("Unable to read this photo. Please choose another image.");
    } finally {
      if (request === photoRequest.current) setUploading(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (uploading || photoError || submitting) return;
    setSubmitError("");

    const found = validate(form, event?.startsAt);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      document.getElementById(`ev-${Object.keys(found)[0]}`)?.focus();
      return;
    }

    const input = {
      title: form.title.trim(),
      description: form.description.trim(),
      startsAt: toIso(form.date, form.startTime),
      endsAt: form.endTime ? toIso(form.endDate || form.date, form.endTime) : null,
      endDate: form.endDate || null,
      imageUrl: form.imageUrl || null,
      location: form.location.trim(),
    };

    setSubmitting(true);
    try {
      if (id) {
        await updateEvent(id, input);
        navigate("/events", { state: { flash: "Event updated." } });
      } else {
        await createEvent(input);
        draft.clear();
        navigate("/events", { state: { flash: "Event created." } });
      }
    } catch (err) {
      setSubmitError(apiErrorMessage(err, "Failed to save the event. Please try again."));
      setSubmitting(false);
    }
  }

  async function handleCancelEvent() {
    if (!id) return;
    setCancelError("");
    setCancelling(true);
    try {
      await cancelEvent(id);
      navigate("/events", { state: { flash: "Event cancelled." } });
    } catch (err) {
      setCancelError(apiErrorMessage(err, "Failed to cancel the event."));
      setCancelling(false);
    }
  }

  const organizerName = isEdit
    ? event?.organizer?.profile?.displayName || "campus-hub organizer"
    : user?.profile?.displayName || user?.email || "";

  // Hide the form from people the API would reject anyway
  let blocked = "";
  if (!canOrganizeEvents(user?.role)) {
    blocked = "Only event organizers can manage events.";
  } else if (event && event.organizerId !== user?.id && user?.role !== "ADMINISTRATOR") {
    blocked = "Only the event's organizer can edit it.";
  } else if (event?.status === "CANCELLED") {
    blocked = "This event has been cancelled and can no longer be edited.";
  }

  return (
    <div className="min-h-screen bg-canvas">
      <Nav />
      {leaveGuard}

      <main id="main" className="mx-auto w-full max-w-5xl px-4 py-10 sm:py-14">
        {!notFound && (
          <Link to="/events" className="link text-sm">
            ← Back to events
          </Link>
        )}

        {notFound ? <NotFoundState title="Event not found" message="This event doesn't exist, so there's nothing to edit." backTo="/events" backLabel="Back to events" /> : <h1 className="mt-3 text-2xl font-semibold tracking-tight text-ink">
          {isEdit ? "Edit event" : "Create an event"}
        </h1>}

        {loading && <FormSkeleton label="Loading event..." fields={6} />}

        {(loadError || blocked) && !loading && !notFound && (
          <div role="alert" className="alert-error mt-8">
            {loadError || blocked}
          </div>
        )}

        {!loading && !loadError && !blocked && !notFound && (
          <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
          <div className="rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-8">
            <form onSubmit={handleSubmit} noValidate className="space-y-6">
              {draft.restored && (
                <DraftNotice
                  note="Photos aren't saved, so add it again."
                  onDiscard={() => {
                    draft.clear();
                    setForm((current) => ({ ...emptyForm, imageUrl: current.imageUrl }));
                    setErrors({});
                  }}
                />
              )}

              {submitError && (
                <div role="alert" className="alert-error">
                  {submitError}
                </div>
              )}

              <div>
                <label htmlFor="ev-title" className="field-label">
                  Title *
                </label>
                <input
                  id="ev-title"
                  type="text"
                  maxLength={120}
                  className="field-input"
                  value={form.title}
                  onChange={(e) => update("title", e.target.value)}
                  onBlur={blur("title")}
                  {...errorProps(errors, "ev", "title")}
                />
                <FieldError errors={errors} prefix="ev" field="title" />
              </div>

              <div>
                <label htmlFor="ev-description" className="field-label">
                  Description *
                </label>
                <textarea
                  id="ev-description"
                  rows={5}
                  maxLength={2000}
                  className="field-input resize-none"
                  value={form.description}
                  onChange={(e) => update("description", e.target.value)}
                  onBlur={blur("description")}
                  {...errorProps(errors, "ev", "description")}
                />
                <FieldError errors={errors} prefix="ev" field="description" />
              </div>

              <div className="grid gap-6 sm:grid-cols-2">
                <div>
                  <label htmlFor="ev-date" className="field-label">
                    Date *
                  </label>
                  <input
                    id="ev-date"
                    type="date"
                    // Editing a started event keeps its original day selectable
                    min={[new Date().toLocaleDateString("en-CA"), ...(event ? [new Date(event.startsAt).toLocaleDateString("en-CA")] : [])].sort()[0]}
                    className="field-input"
                    value={form.date}
                    onChange={(e) => update("date", e.target.value)}
                  onBlur={blur("date")}
                    {...errorProps(errors, "ev", "date")}
                  />
                  <FieldError errors={errors} prefix="ev" field="date" />
                </div>
                <div>
                  <label htmlFor="ev-start" className="field-label">
                    Start time *
                  </label>
                  <input
                    id="ev-start"
                    type="time"
                    className="field-input"
                    value={form.startTime}
                    onChange={(e) => update("startTime", e.target.value)}
                  onBlur={blur("startTime")}
                    {...errorProps(errors, "ev", "startTime")}
                  />
                  <FieldError errors={errors} prefix="ev" field="startTime" />
                </div>
                <div>
                  <label htmlFor="ev-endDate" className="field-label">
                    End date (optional)
                  </label>
                  <input id="ev-endDate" type="date" min={form.date || undefined} className="field-input" value={form.endDate} onChange={(e) => update("endDate", e.target.value)} onBlur={blur("endDate")} {...errorProps(errors, "ev", "endDate")} />
                  <FieldError errors={errors} prefix="ev" field="endDate" />
                </div>
                <div>
                  <label htmlFor="ev-end" className="field-label">
                    End time (optional)
                  </label>
                  <input
                    id="ev-end"
                    type="time"
                    className="field-input"
                    value={form.endTime}
                    onChange={(e) => update("endTime", e.target.value)}
                  onBlur={blur("endTime")}
                    {...errorProps(errors, "ev", "endTime")}
                  />
                  <FieldError errors={errors} prefix="ev" field="endTime" />
                </div>
              </div>

              <p className="text-xs text-muted">Leave the end fields blank if the finish is unknown. An end time without an end date uses the start date.</p>

              <div>
                <label htmlFor="ev-photo" className="field-label">Event photo (optional)</label>
                <input id="ev-photo" type="file" accept="image/jpeg,image/png,image/webp" className="field-input" onChange={handlePhoto} disabled={submitting || cancelling} aria-describedby={photoError ? "ev-photo-hint ev-photo-error" : "ev-photo-hint"} aria-invalid={!!photoError} />
                <p id="ev-photo-hint" className="mt-1 text-xs text-muted">JPG, PNG, or WebP, up to 2 MB.</p>
                {uploading && <p role="status" className="mt-2 text-sm text-muted">Reading photo...</p>}
                {photoError && <p id="ev-photo-error" role="alert" className="mt-2 text-sm text-danger">{photoError}</p>}
                {form.imageUrl && <img src={form.imageUrl} alt="Event photo preview" className="mt-3 max-h-64 w-full rounded-xl object-contain" />}
                {(form.imageUrl || photoError) && <button type="button" className="btn-secondary mt-3" onClick={() => { ++photoRequest.current; setForm((current) => ({ ...current, imageUrl: "" })); setPhotoError(""); setUploading(false); }}>Remove photo</button>}
              </div>

              <div>
                <label htmlFor="ev-location" className="field-label">
                  Location *
                </label>
                <input
                  id="ev-location"
                  type="text"
                  maxLength={120}
                  placeholder="e.g. Forwell Hall, Room F2010"
                  className="field-input"
                  value={form.location}
                  onChange={(e) => update("location", e.target.value)}
                  onBlur={blur("location")}
                  {...errorProps(errors, "ev", "location")}
                />
                <FieldError errors={errors} prefix="ev" field="location" />
              </div>

              <div>
                <label htmlFor="ev-organizer" className="field-label">
                  Organizer
                </label>
                <input
                  id="ev-organizer"
                  type="text"
                  className="field-input bg-canvas text-ink-soft"
                  value={organizerName}
                  readOnly
                  aria-describedby="ev-organizer-hint"
                />
                <p id="ev-organizer-hint" className="mt-1 text-xs text-muted">
                  Events are listed under the account that creates them.
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <button type="submit" className="btn-primary px-6" disabled={submitting || cancelling || uploading || !!photoError}>
                  {submitting ? "Saving..." : isEdit ? "Save changes" : "Create event"}
                </button>
                <Link to="/events" className="btn-secondary px-6">
                  Back
                </Link>
                {!isEdit && <span className="sm:ml-auto"><DraftHint active={!isEmptyForm(form)} /></span>}
                {isEdit && (
                  <button
                    type="button"
                    className="btn-secondary border-danger/40 text-danger hover:bg-danger-soft sm:ml-auto"
                    onClick={() => {
                      setCancelError("");
                      setConfirmOpen(true);
                    }}
                    disabled={submitting || cancelling}
                  >
                    Cancel event
                  </button>
                )}
              </div>
            </form>
          </div>

          <PreviewPanel>
            <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
              {form.imageUrl ? (
                <img src={form.imageUrl} alt="" className="aspect-[16/9] w-full object-cover" />
              ) : (
                <div className="flex aspect-[16/9] w-full items-center justify-center bg-canvas text-sm text-muted">Event photo</div>
              )}
              <div className="space-y-2 p-5">
                <p className="text-xs font-semibold text-brand">
                  {form.date && form.startTime
                    ? formatEventDateRange(toIso(form.date, form.startTime), form.endDate || null, form.endTime ? toIso(form.endDate || form.date, form.endTime) : null)
                    : "Date and time"}
                </p>
                <p className={`line-clamp-2 font-semibold ${form.title.trim() ? "text-ink" : "text-muted"}`}>{form.title.trim() || "Event title"}</p>
                <p className="text-xs text-muted">{form.location.trim() || "Location"}{organizerName ? ` · ${organizerName}` : ""}</p>
                {form.description.trim() && <p className="line-clamp-3 text-sm text-ink-soft">{form.description}</p>}
              </div>
            </div>
          </PreviewPanel>
          </div>
        )}

        <ConfirmDialog
          open={confirmOpen}
          title="Cancel this event?"
          confirmLabel="Cancel event"
          cancelLabel="Keep event"
          busyLabel="Cancelling..."
          busy={cancelling}
          error={cancelError}
          onConfirm={handleCancelEvent}
          onCancel={() => setConfirmOpen(false)}
        >
          <strong className="text-ink">{event?.title}</strong> will be removed from the events list.
          This can't be undone.
        </ConfirmDialog>
      </main>
    </div>
  );
}
