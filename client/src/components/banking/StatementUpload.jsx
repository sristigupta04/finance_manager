
import { useRef, useState } from "react";
import {
  Upload,
  FileSpreadsheet,
  FileText,
  X,
  CheckCircle2,
  AlertCircle,
  CloudUpload,
  ShieldCheck,
  RefreshCw,
  FileCheck2,
} from "lucide-react";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const formatFileSize = (size) => {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;

  return `${(size / (1024 * 1024)).toFixed(2)} MB`;
};

export default function StatementUpload({
  onFileSelect,
  onUpload,
  loading = false,
  acceptedFormats = ".csv",
  maxSizeMB = 10,
  title = "Upload Bank Statement",
  description = "Upload your bank statement to preview and import transactions.",
}) {
  const inputRef = useRef(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const safeMaxSizeMB = Number.isFinite(Number(maxSizeMB))
    ? Math.max(0.1, Math.min(Number(maxSizeMB), 10))
    : 10;

  const maxAllowedSize = Math.min(
    safeMaxSizeMB * 1024 * 1024,
    MAX_FILE_SIZE
  );

  const acceptedExtensions = String(acceptedFormats)
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter((item) => item.startsWith("."));

  const validateFile = (file) => {
    if (!file) return "Please select a file.";

    const extension = `.${file.name.split(".").pop().toLowerCase()}`;

    if (!acceptedExtensions.includes(extension)) {
      return `Please upload a supported file: ${acceptedExtensions.join(", ")}.`;
    }

    if (file.size === 0) {
      return "The selected file is empty.";
    }

    if (file.size > maxAllowedSize) {
      return `File size must be less than ${formatFileSize(maxAllowedSize)}.`;
    }

    return "";
  };

  const handleFile = (file) => {
    if (loading) return;

    setError("");
    setSuccessMessage("");

    const validationError = validateFile(file);

    if (validationError) {
      setSelectedFile(null);
      setError(validationError);
      onFileSelect?.(null);

      if (inputRef.current) {
        inputRef.current.value = "";
      }

      return;
    }

    setSelectedFile(file);
    onFileSelect?.(file);
  };

  const handleInputChange = (event) => {
    const file = event.target.files?.[0];

    if (file) {
      handleFile(file);
    }

    // Allows selecting the same file again.
    event.target.value = "";
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragging(false);

    if (loading) return;

    const file = event.dataTransfer.files?.[0];

    if (!file) return;

    handleFile(file);
  };

  const removeFile = () => {
    if (loading) return;

    setSelectedFile(null);
    setError("");
    setSuccessMessage("");
    onFileSelect?.(null);

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setError("Please select a CSV file first.");
      return;
    }

    if (!onUpload) {
      setError("Upload handler is not configured.");
      return;
    }

    setError("");
    setSuccessMessage("");

    try {
      await onUpload(selectedFile);
      setSuccessMessage("File submitted successfully.");
    } catch (uploadError) {
      setError(
        uploadError?.message ||
          "Unable to process the file. Please try again."
      );
    }
  };

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_4px_24px_rgba(15,23,42,0.04)]">
      {/* Header */}
      <div className="flex items-start gap-3 border-b border-slate-100 p-5 sm:p-6">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
          <FileSpreadsheet size={23} />
        </div>

        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-bold tracking-tight text-slate-900">
            {title}
          </h2>

          <p className="mt-1 text-sm leading-6 text-slate-500">
            {description}
          </p>

          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
              <ShieldCheck size={12} />
              Secure upload
            </span>

            <span className="text-xs text-slate-400">
              Maximum {safeMaxSizeMB} MB
            </span>
          </div>
        </div>
      </div>

      <div className="space-y-5 p-5 sm:p-6">
        {/* Dropzone */}
        <div
          onDragOver={(event) => {
            event.preventDefault();
            if (!loading) setDragging(true);
          }}
          onDragLeave={(event) => {
            event.preventDefault();
            setDragging(false);
          }}
          onDrop={handleDrop}
          className={`relative overflow-hidden rounded-2xl border-2 border-dashed p-6 text-center transition-all duration-200 sm:p-10 ${
            dragging
              ? "border-violet-500 bg-violet-50 shadow-inner"
              : "border-slate-200 bg-slate-50/70 hover:border-violet-300 hover:bg-violet-50/40"
          } ${loading ? "pointer-events-none opacity-60" : ""}`}
        >
          <div className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-violet-100/50 blur-3xl" />

          <div className="relative">
            <div
              className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl shadow-sm ring-1 transition ${
                dragging
                  ? "bg-violet-100 text-violet-700 ring-violet-200"
                  : "bg-white text-violet-700 ring-slate-100"
              }`}
            >
              <CloudUpload size={30} />
            </div>

            <h3 className="mt-5 text-base font-bold text-slate-900">
              {dragging
                ? "Drop your statement here"
                : "Drag and drop your statement"}
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              or browse files from your computer
            </p>

            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={loading}
              className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-violet-700 px-5 py-3 text-sm font-bold text-white shadow-sm shadow-violet-200 transition hover:bg-violet-800 focus:outline-none focus:ring-4 focus:ring-violet-500/20 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Upload size={17} />
              Choose File
            </button>

            <input
              ref={inputRef}
              type="file"
              accept={acceptedExtensions.join(",")}
              onChange={handleInputChange}
              disabled={loading}
              className="hidden"
              aria-label="Choose bank statement file"
            />

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              {acceptedExtensions.map((extension) => (
                <span
                  key={extension}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold uppercase text-slate-500"
                >
                  {extension.replace(".", "")}
                </span>
              ))}

              <span className="text-xs text-slate-400">
                Up to {safeMaxSizeMB} MB
              </span>
            </div>
          </div>
        </div>

        {/* Selected file */}
        {selectedFile && (
          <div className="rounded-2xl border border-violet-100 bg-violet-50/40 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-100 bg-white text-violet-700 shadow-sm">
                  <FileText size={23} />
                </div>

                <div className="min-w-0">
                  <p className="break-all text-sm font-bold text-slate-800">
                    {selectedFile.name}
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    {formatFileSize(selectedFile.size)} · Statement file
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-700">
                  <CheckCircle2 size={14} />
                  Valid file
                </span>

                <button
                  type="button"
                  onClick={removeFile}
                  disabled={loading}
                  aria-label="Remove selected file"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                >
                  <X size={17} />
                </button>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2 border-t border-violet-100 pt-3 text-xs text-emerald-700">
              <FileCheck2 size={14} />
              File passed basic format and size validation.
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-rose-100">
              <AlertCircle size={17} />
            </div>

            <div className="min-w-0 flex-1">
              <p className="font-bold">Upload issue</p>
              <p className="mt-1 leading-5">{error}</p>
            </div>
          </div>
        )}

        {/* Success */}
        {successMessage && (
          <div
            role="status"
            className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-100">
              <CheckCircle2 size={17} />
            </div>

            <div>
              <p className="font-bold">Upload successful</p>
              <p className="mt-1 leading-5">{successMessage}</p>
            </div>
          </div>
        )}

        {/* Privacy note */}
        <div className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/80 p-4">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-slate-600 shadow-sm">
            <ShieldCheck size={19} />
          </div>

          <div>
            <p className="text-sm font-bold text-slate-800">
              Keep your financial data safe
            </p>

            <p className="mt-1 text-xs leading-5 text-slate-500">
              Remove unnecessary personal details before uploading. Never
              include your bank PIN, password or OTP in the statement file.
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={removeFile}
            disabled={!selectedFile || loading}
            className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Clear File
          </button>

          <button
            type="button"
            onClick={handleUpload}
            disabled={!selectedFile || loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-700 px-6 py-3 text-sm font-bold text-white shadow-sm shadow-violet-200 transition hover:bg-violet-800 focus:outline-none focus:ring-4 focus:ring-violet-500/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <>
                <RefreshCw size={17} className="animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <Upload size={17} />
                Upload Statement
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
