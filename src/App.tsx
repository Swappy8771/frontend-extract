import React, { useState } from "react";
import axios from "axios";

// ---------------- TYPES ----------------

interface NamedFields {
  Name?: string | null;
  Address?: string | null;
  Amount?: string | number | null;
  Date?: string | null;
  SignaturePresent?: string | null;
  ID_Number?: string | null;
  Phone?: string | null;
  Email?: string | null;
}

interface OCRResult {
  page_or_image: string;
  extracted_text: string;
  classifications?: string[];
  named_fields?: NamedFields;
  preview_base64?: string;
}

// ---------------------------------------

export default function App() {
  const [files, setFiles] = useState<File[]>([]);
  const [results, setResults] = useState<OCRResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // ------------ File Handling ------------

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles((prev) => [...prev, ...Array.from(e.target.files)]);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const dt = e.dataTransfer;
    if (dt.files && dt.files.length > 0) {
      setFiles((prev) => [...prev, ...Array.from(dt.files)]);
    }
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const clearFiles = () => {
    setFiles([]);
    setResults([]);
  };

  // ------------ Upload to Backend ------------

  const uploadFiles = async () => {
    if (files.length === 0) {
      setError("Please select files first");
      return;
    }

    setLoading(true);
    setError("");

    const formData = new FormData();
    files.forEach((file) => formData.append("files", file));

    try {
      const response = await axios.post(
        "http://localhost:8000/extract",
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
          timeout: 120000,
        }
      );

      setResults(response.data.results || []);
    } catch (err) {
      console.error(err);
      setError("Extraction failed. Check backend logs.");
    } finally {
      setLoading(false);
    }
  };

  // ------------ Download Handlers ------------

  const downloadAllJSON = () => {
    const blob = new Blob([JSON.stringify(results, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = "ocr_results.json";
    a.click();

    URL.revokeObjectURL(url);
  };

  const downloadText = (text: string, filename: string) => {
    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = `${filename}.txt`;
    a.click();

    URL.revokeObjectURL(url);
  };

  // ---------------- UI ----------------

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-5xl mx-auto">

        {/* HEADER */}
        <h1 className="text-3xl font-bold text-gray-800 mb-3">
          📝 AI PDF + Image Handwritten OCR
        </h1>
        <p className="text-gray-600 mb-6">
          Upload PDFs or Images → Extract Text, Classifications, Named Fields
        </p>

        {/* UPLOAD DRAG-&-DROP */}
        <div
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
          className="border-2 border-dashed border-gray-300 bg-white rounded-lg p-10 text-center hover:bg-gray-100 transition-all"
        >
          <p className="text-gray-700 mb-2">Drag and Drop Files Here</p>
          <p className="text-sm text-gray-500 mb-4">
            Supports PDF, PNG, JPG, JPEG
          </p>

          <input
            type="file"
            multiple
            onChange={handleFileSelect}
            accept="application/pdf,image/*"
            className="mx-auto"
          />
        </div>

        {/* FILE LIST */}
        <div className="mt-4">
          <h2 className="font-semibold text-gray-700">Selected Files</h2>

          {files.length === 0 && (
            <p className="text-gray-500 text-sm mt-1">
              No files selected yet.
            </p>
          )}

          <ul className="space-y-2 mt-2">
            {files.map((f, i) => (
              <li
                key={i}
                className="flex justify-between items-center bg-white p-3 rounded shadow"
              >
                <span>
                  {f.name}{" "}
                  <span className="text-xs text-gray-500">
                    ({Math.round(f.size / 1024)} KB)
                  </span>
                </span>
                <button
                  onClick={() => removeFile(i)}
                  className="text-red-600 hover:underline text-sm"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* ACTION BUTTONS */}
        <div className="mt-6 flex gap-3">
          <button
            onClick={uploadFiles}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            {loading ? "Extracting..." : "Upload & Extract"}
          </button>

          <button
            onClick={clearFiles}
            className="px-4 py-2 border rounded hover:bg-gray-100"
          >
            Clear Files
          </button>

          {results.length > 0 && (
            <button
              onClick={downloadAllJSON}
              className="px-4 py-2 border rounded hover:bg-gray-100"
            >
              Download JSON
            </button>
          )}
        </div>

        {error && <p className="text-red-600 mt-3">{error}</p>}

        {/* OCR RESULTS */}
        <div className="mt-10">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">
            Extracted Results
          </h2>

          {results.length === 0 && (
            <p className="text-gray-500">No results yet.</p>
          )}

          <div className="space-y-6">
            {results.map((r, i) => (
              <div
                key={i}
                className="bg-white p-6 rounded-lg shadow flex gap-6"
              >
                {/* Thumbnail Preview */}
                <div>
                  {r.preview_base64 ? (
                    <img
                      src={`data:image/png;base64,${r.preview_base64}`}
                      alt="preview"
                      className="w-40 rounded shadow"
                    />
                  ) : (
                    <div className="w-40 h-40 bg-gray-200 flex items-center justify-center text-sm text-gray-500">
                      No Preview
                    </div>
                  )}

                  <p className="text-xs mt-2 text-gray-500">
                    {r.page_or_image}
                  </p>
                </div>

                {/* Extracted Text */}
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-700 mb-2">
                    Extracted Text
                  </h3>

                  <pre className="whitespace-pre-wrap bg-gray-50 p-3 rounded text-sm">
                    {r.extracted_text}
                  </pre>

                  <button
                    onClick={() => downloadText(r.extracted_text, r.page_or_image)}
                    className="text-blue-600 text-sm mt-2 hover:underline"
                  >
                    Download Text
                  </button>

                  {/* Classifications */}
                  <div className="mt-4">
                    <h4 className="font-semibold text-gray-700 text-sm">
                      Classifications
                    </h4>
                    <p className="text-sm text-gray-600">
                      {r.classifications?.join(", ") || "None"}
                    </p>
                  </div>

                  {/* Named Fields */}
                  <div className="mt-4">
                    <h4 className="font-semibold text-gray-700 text-sm">
                      Named Fields
                    </h4>
                    {r.named_fields ? (
                      <ul className="text-sm text-gray-600">
                        {Object.entries(r.named_fields).map(([key, value]) => (
                          <li key={key}>
                            <strong>{key}:</strong> {value || "—"}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-gray-600">None</p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

        </div>
      </div>
    </div>
  );
}
