
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Camera,
  UserRound,
  Mail,
  Phone,
  MapPin,
  CalendarDays,
  Save,
  RotateCcw,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  Trash2,
  Info,
} from "lucide-react";

import { useAuth } from "../../context/Authcontext";
import api from "../../services/api";

const PROFILE_UPDATE_ENDPOINT = "/auth/profile";
const AVATAR_STORAGE_KEY = "expenseTrackerProfileAvatar";
const MAX_IMAGE_SIZE = 2 * 1024 * 1024;

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-violet-500 focus:ring-4 focus:ring-violet-50";

function readAvatar() {
  try {
    return localStorage.getItem(AVATAR_STORAGE_KEY) || "";
  } catch {
    return "";
  }
}

function getInitials(name = "") {
  return (
    String(name)
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || "")
      .join("") || "U"
  );
}

function getProfileFromUser(user) {
  return {
    name: user?.name || user?.fullName || "",
    email: user?.email || "",
    phone: user?.phone || user?.phoneNumber || "",
    location: user?.location || "",
    dateOfBirth: user?.dateOfBirth
      ? String(user.dateOfBirth).slice(0, 10)
      : "",
  };
}

function Field({
  label,
  icon: Icon,
  error,
  hint,
  className = "",
  ...inputProps
}) {
  const describedBy = error
    ? `${inputProps.id}-error`
    : hint
      ? `${inputProps.id}-hint`
      : undefined;

  return (
    <div className={className}>
      <label
        htmlFor={inputProps.id}
        className="mb-2 block text-sm font-semibold text-slate-700"
      >
        {label}
      </label>

      <div className="relative">
        {Icon && (
          <Icon
            size={18}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
        )}

        <input
          {...inputProps}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={`${inputClass} ${Icon ? "pl-11" : ""} ${
            error
              ? "border-red-400 focus:border-red-500 focus:ring-red-50"
              : ""
          }`}
        />
      </div>

      {error && (
        <p
          id={`${inputProps.id}-error`}
          className="mt-1.5 text-xs text-red-600"
        >
          {error}
        </p>
      )}

      {!error && hint && (
        <p
          id={`${inputProps.id}-hint`}
          className="mt-1.5 text-xs text-slate-500"
        >
          {hint}
        </p>
      )}
    </div>
  );
}

function ProfileAvatar({ src, name, size = "large" }) {
  const dimensions =
    size === "small"
      ? "h-16 w-16 rounded-xl text-xl"
      : "h-20 w-20 rounded-2xl text-2xl";

  return (
    <div
      className={`flex shrink-0 items-center justify-center overflow-hidden bg-violet-100 font-bold text-violet-800 ${dimensions}`}
    >
      {src ? (
        <img
          src={src}
          alt={`${name || "User"} profile`}
          className="h-full w-full object-cover"
        />
      ) : (
        getInitials(name)
      )}
    </div>
  );
}

export default function ProfileSettings() {
  const navigate = useNavigate();
  const { user, updateUser } = useAuth();

  const fileInputRef = useRef(null);
  const objectUrlRef = useRef(null);
  const originalAvatarRef = useRef(readAvatar());

  const [form, setForm] = useState(() => getProfileFromUser(user));
  const [originalForm, setOriginalForm] = useState(() =>
    getProfileFromUser(user)
  );

  const [avatar, setAvatar] = useState(originalAvatarRef.current);
  const [selectedPhoto, setSelectedPhoto] = useState(null);

  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({
    type: "",
    text: "",
  });

  const [saving, setSaving] = useState(false);
  const [photoError, setPhotoError] = useState("");

  const isDirty =
    JSON.stringify(form) !== JSON.stringify(originalForm);

  const hasAvatarChanged =
    Boolean(selectedPhoto) || avatar !== originalAvatarRef.current;

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const profile = getProfileFromUser(user);

    setForm(profile);
    setOriginalForm(profile);
  }, [user]);

  function clearObjectUrl() {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  }

  function updateField(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));

    setErrors((current) => ({
      ...current,
      [name]: "",
    }));

    setStatus({ type: "", text: "" });
  }

  function validateForm() {
    const nextErrors = {};
    const name = form.name.trim();
    const email = form.email.trim();

    if (!name) {
      nextErrors.name = "Please enter your full name.";
    } else if (name.length < 2) {
      nextErrors.name = "Name must contain at least 2 characters.";
    } else if (name.length > 80) {
      nextErrors.name = "Name cannot exceed 80 characters.";
    }

    if (!email) {
      nextErrors.email = "Email address is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      nextErrors.email = "Enter a valid email address.";
    }

    const digits = form.phone.replace(/\D/g, "");

    if (
      form.phone.trim() &&
      (digits.length < 10 || digits.length > 15)
    ) {
      nextErrors.phone = "Enter a valid phone number.";
    }

    if (form.dateOfBirth) {
      const selectedDate = new Date(
        `${form.dateOfBirth}T00:00:00`
      );

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (
        Number.isNaN(selectedDate.getTime()) ||
        selectedDate > today
      ) {
        nextErrors.dateOfBirth =
          "Date of birth cannot be in the future.";
      }
    }

    setErrors(nextErrors);

    return Object.keys(nextErrors).length === 0;
  }

  async function validateImage(file) {
    if (!file.type.startsWith("image/")) {
      throw new Error("Please select a valid image file.");
    }

    if (file.size > MAX_IMAGE_SIZE) {
      throw new Error("Image must be smaller than 2 MB.");
    }

    const previewUrl = URL.createObjectURL(file);

    try {
      await new Promise((resolve, reject) => {
        const image = new Image();

        image.onload = resolve;
        image.onerror = () =>
          reject(new Error("Selected image could not be opened."));

        image.src = previewUrl;
      });

      return previewUrl;
    } catch (error) {
      URL.revokeObjectURL(previewUrl);
      throw error;
    }
  }

  async function handlePhotoChange(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    setPhotoError("");
    setStatus({ type: "", text: "" });

    try {
      const previewUrl = await validateImage(file);

      clearObjectUrl();

      objectUrlRef.current = previewUrl;

      setSelectedPhoto(file);
      setAvatar(previewUrl);

      setStatus({
        type: "info",
        text: "Photo preview updated. Save changes to keep it in this browser.",
      });
    } catch (error) {
      setPhotoError(error.message);
    } finally {
      event.target.value = "";
    }
  }

  function removePhoto() {
    clearObjectUrl();

    setSelectedPhoto(null);
    setAvatar("");
    setPhotoError("");

    setStatus({
      type: "info",
      text: "Photo removed from preview. Save changes to apply it.",
    });
  }

  function handleCancel() {
    setForm({ ...originalForm });
    setAvatar(originalAvatarRef.current);
    setSelectedPhoto(null);
    setErrors({});
    setPhotoError("");
    setStatus({ type: "", text: "" });

    clearObjectUrl();

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  async function persistAvatar() {
    if (selectedPhoto) {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = () => {
          if (typeof reader.result === "string") {
            resolve(reader.result);
          } else {
            reject(new Error("Photo could not be read."));
          }
        };

        reader.onerror = () => {
          reject(new Error("Photo could not be read."));
        };

        reader.readAsDataURL(selectedPhoto);
      });

      localStorage.setItem(AVATAR_STORAGE_KEY, dataUrl);

      originalAvatarRef.current = dataUrl;
      setAvatar(dataUrl);
      setSelectedPhoto(null);

      clearObjectUrl();
      return;
    }

    if (!avatar) {
      localStorage.removeItem(AVATAR_STORAGE_KEY);
      originalAvatarRef.current = "";
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setStatus({ type: "", text: "" });

    if (!validateForm()) {
      setStatus({
        type: "error",
        text: "Please fix the highlighted fields.",
      });
      return;
    }

    if (!isDirty && !hasAvatarChanged) return;

    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      location: form.location.trim(),
      dateOfBirth: form.dateOfBirth || null,
    };

    setSaving(true);

    let profileSaved = false;

    try {
      let updatedUser = user || {};

      if (isDirty) {
        const response = await api.patch(
          PROFILE_UPDATE_ENDPOINT,
          payload
        );

        updatedUser =
          response?.data?.user ||
          response?.data?.data?.user ||
          response?.data?.data ||
          response?.data ||
          payload;

        if (
          !updatedUser ||
          typeof updatedUser !== "object"
        ) {
          updatedUser = payload;
        }

        profileSaved = true;

        if (typeof updateUser === "function") {
          updateUser(updatedUser);
        }
      }

      const nextProfile = {
        ...payload,
        name: updatedUser.name ?? updatedUser.fullName ?? payload.name,
        email: updatedUser.email ?? payload.email,
        phone:
          updatedUser.phone ??
          updatedUser.phoneNumber ??
          payload.phone,
        location: updatedUser.location ?? payload.location,
        dateOfBirth: updatedUser.dateOfBirth
          ? String(updatedUser.dateOfBirth).slice(0, 10)
          : payload.dateOfBirth || "",
      };

      try {
        await persistAvatar();
      } catch {
        setForm(nextProfile);

        if (profileSaved) {
          setOriginalForm(nextProfile);
        }

        setStatus({
          type: "error",
          text: profileSaved
            ? "Profile was updated on the server, but the photo could not be saved in this browser."
            : "Photo could not be saved in this browser. Your profile details were not changed.",
        });

        return;
      }

      setForm(nextProfile);
      setOriginalForm(nextProfile);
      setErrors({});
      setPhotoError("");

      setStatus({
        type: "success",
        text: "Your profile has been updated successfully.",
      });
    } catch (error) {
      const message =
        error?.response?.data?.message ||
        (error?.response?.status === 404
          ? "Profile update API was not found. Check your backend auth routes."
          : error?.response?.status === 401
            ? "Your session has expired. Please sign in again."
            : error?.message ||
              "Unable to update your profile. Please try again.");

      setStatus({
        type: "error",
        text: message,
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 text-slate-900 sm:px-6 sm:py-8 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <button
          type="button"
          onClick={() => navigate("/settings")}
          className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-violet-700"
        >
          <ArrowLeft size={18} />
          Back to Settings
        </button>

        <header className="mb-7">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-violet-100 bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-800">
            <UserRound size={15} />
            PROFILE SETTINGS
          </div>

          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Profile settings
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">
            Manage your personal information and keep your account details up
            to date.
          </p>
        </header>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
          <aside className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="h-24 bg-gradient-to-r from-slate-900 to-violet-800" />

            <div className="px-5 pb-5">
              <div className="-mt-10 flex items-end justify-between gap-3">
                <div className="rounded-2xl border-4 border-white">
                  <ProfileAvatar
                    src={avatar}
                    name={form.name}
                  />
                </div>

                <span className="mb-1 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                  <ShieldCheck size={14} />
                  Account
                </span>
              </div>

              <h2 className="mt-4 break-words text-lg font-bold">
                {form.name || "Your name"}
              </h2>

              <p className="mt-1 break-all text-sm text-slate-500">
                {form.email || "Add your email address"}
              </p>

              <div className="mt-5 space-y-3 border-t border-slate-100 pt-5">
                <div className="flex items-center gap-3 text-sm text-slate-600">
                  <Mail size={16} className="shrink-0 text-slate-400" />
                  <span className="break-all">
                    {form.email || "Email not added"}
                  </span>
                </div>

                <div className="flex items-center gap-3 text-sm text-slate-600">
                  <Phone size={16} className="shrink-0 text-slate-400" />
                  <span>{form.phone || "Phone not added"}</span>
                </div>

                <div className="flex items-center gap-3 text-sm text-slate-600">
                  <MapPin size={16} className="shrink-0 text-slate-400" />
                  <span>{form.location || "Location not added"}</span>
                </div>
              </div>

              <div className="mt-5 rounded-xl border border-violet-100 bg-violet-50 p-3.5">
                <p className="text-sm font-semibold text-violet-900">
                  Keep your profile updated
                </p>

                <p className="mt-1 text-xs leading-5 text-violet-800">
                  Accurate details help you manage your account more easily.
                </p>
              </div>
            </div>
          </aside>

          <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-5 sm:px-7">
              <h2 className="text-lg font-bold">
                Personal information
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Update the details associated with your account.
              </p>
            </div>

            <form onSubmit={handleSubmit} noValidate>
              <div className="space-y-5 px-5 py-6 sm:px-7">
                {status.text && (
                  <div
                    role="status"
                    aria-live="polite"
                    className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-sm ${
                      status.type === "success"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : status.type === "error"
                          ? "border-red-200 bg-red-50 text-red-800"
                          : "border-violet-200 bg-violet-50 text-violet-800"
                    }`}
                  >
                    {status.type === "success" ? (
                      <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
                    ) : status.type === "error" ? (
                      <AlertCircle size={18} className="mt-0.5 shrink-0" />
                    ) : (
                      <Info size={18} className="mt-0.5 shrink-0" />
                    )}

                    <span>{status.text}</span>
                  </div>
                )}

                <div className="flex flex-col gap-4 rounded-xl border border-slate-100 bg-slate-50/70 p-4 sm:flex-row sm:items-center">
                  <ProfileAvatar
                    src={avatar}
                    name={form.name}
                    size="small"
                  />

                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-slate-800">
                      Profile photo
                    </p>

                    <p className="mt-1 text-xs leading-5 text-slate-500">
                      JPG, PNG, WebP or another browser-supported image.
                      Maximum size 2 MB.
                    </p>

                    {photoError && (
                      <p className="mt-2 text-xs text-red-600">
                        {photoError}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoChange}
                      className="hidden"
                      id="profile-photo"
                    />

                    <label
                      htmlFor="profile-photo"
                      className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-violet-300 hover:bg-violet-50"
                    >
                      <Camera size={16} />
                      Upload
                    </label>

                    {avatar && (
                      <button
                        type="button"
                        onClick={removePhoto}
                        className="inline-flex items-center gap-2 rounded-xl border border-red-100 px-3 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50"
                      >
                        <Trash2 size={15} />
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <Field
                    id="profile-name"
                    name="name"
                    label="Full name *"
                    icon={UserRound}
                    value={form.name}
                    onChange={updateField}
                    placeholder="Enter your full name"
                    autoComplete="name"
                    maxLength={80}
                    error={errors.name}
                    required
                  />

                  <Field
                    id="profile-email"
                    name="email"
                    label="Email address *"
                    icon={Mail}
                    type="email"
                    value={form.email}
                    onChange={updateField}
                    placeholder="you@example.com"
                    autoComplete="email"
                    error={errors.email}
                    required
                  />

                  <Field
                    id="profile-phone"
                    name="phone"
                    label="Phone number"
                    icon={Phone}
                    type="tel"
                    value={form.phone}
                    onChange={updateField}
                    placeholder="Enter phone number"
                    autoComplete="tel"
                    error={errors.phone}
                  />

                  <Field
                    id="profile-location"
                    name="location"
                    label="Location"
                    icon={MapPin}
                    value={form.location}
                    onChange={updateField}
                    placeholder="City, country"
                    autoComplete="address-level2"
                  />

                  <Field
                    id="profile-date-of-birth"
                    name="dateOfBirth"
                    label="Date of birth"
                    icon={CalendarDays}
                    type="date"
                    value={form.dateOfBirth}
                    onChange={updateField}
                    error={errors.dateOfBirth}
                  />
                </div>

                <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <Info
                    size={17}
                    className="mt-0.5 shrink-0 text-slate-500"
                  />

                  <p className="text-xs leading-5 text-slate-600">
                    Profile details are updated through your authenticated
                    API. Profile photos are currently stored only in this
                    browser; they are not uploaded to your account or synced
                    across devices.
                  </p>
                </div>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
                <button
                  type="button"
                  onClick={handleCancel}
                  disabled={saving || (!isDirty && !hasAvatarChanged)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <RotateCcw size={16} />
                  Cancel changes
                </button>

                <button
                  type="submit"
                  disabled={saving || (!isDirty && !hasAvatarChanged)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-800 focus:outline-none focus:ring-4 focus:ring-violet-100 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? (
                    <LoaderCircle size={17} className="animate-spin" />
                  ) : (
                    <Save size={17} />
                  )}

                  {saving ? "Saving..." : "Save changes"}
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>
    </main>
  );
}
