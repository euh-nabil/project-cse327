
"use client";

import { useState } from "react";
import { createClient } from "@/utils/supabase/client";


export default function ImageField({ value, onChange, folder, label }) {
  const [mode, setMode] = useState("link"); // "link" | "upload"
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  function shrinkImage(file, maxSize = 512) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          let { width, height } = img;

          if (width > height && width > maxSize) {
            height = Math.round((height * maxSize) / width);
            width = maxSize;
          } else if (height > maxSize) {
            width = Math.round((width * maxSize) / height);
            height = maxSize;
          }

          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, width, height);

          canvas.toBlob(
            (blob) => {
              if (blob) resolve(blob);
              else reject(new Error("Could not process image"));
            },
            "image/jpeg",
            0.85
          );
        };
        img.onerror = () => reject(new Error("Could not read image"));
        img.src = event.target.result;
      };
      reader.onerror = () => reject(new Error("Could not read file"));
      reader.readAsDataURL(file);
    });
  }

  async function handleFileChange(e) {
    const file = e.target.files[0];
    if (!file) return;

    setError("");

    if (file.size > 5 * 1024 * 1024) {
      setError("Please choose an image under 5MB.");
      return;
    }

    setUploading(true);
    const supabase = createClient();

    let uploadBlob;
    try {
      // Shrink first =
      uploadBlob = await shrinkImage(file);
    } catch (err) {
      setError("Something went wrong processing the image. Please try again.");
      setUploading(false);
      return;
    }

    // Always .jpg now, since we re-encode as JPEG above.
    const fileName = `${folder}/${Date.now()}-${Math.random()
      .toString(36)
      .slice(2)}.jpg`;

    const { error: uploadError } = await supabase.storage
      .from("uploads")
      .upload(fileName, uploadBlob, { contentType: "image/jpeg" });

    if (uploadError) {
      setError("Something went wrong uploading the image. Please try again.");
      setUploading(false);
      return;
    }

    const { data } = supabase.storage.from("uploads").getPublicUrl(fileName);
    onChange(data.publicUrl);
    setUploading(false);
  }

  return (
    <div>
      {label && <label className="block text-sm font-medium mb-1">{label}</label>}

      <div className="flex gap-2 mb-2">
        <button
          type="button"
          onClick={() => setMode("link")}
          className={`px-3 py-1 rounded-full text-xs font-semibold transition ${
            mode === "link"
              ? "bg-teal-600 text-white"
              : "bg-white border border-gray-300 text-gray-600 hover:bg-gray-50"
          }`}
        >
          Paste a Link
        </button>
        <button
          type="button"
          onClick={() => setMode("upload")}
          className={`px-3 py-1 rounded-full text-xs font-semibold transition ${
            mode === "upload"
              ? "bg-teal-600 text-white"
              : "bg-white border border-gray-300 text-gray-600 hover:bg-gray-50"
          }`}
        >
          Upload a Photo
        </button>
      </div>

      {mode === "link" ? (
        <input
          type="url"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="https://..."
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
        />
      ) : (
        <div>
          <input
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            disabled={uploading}
            className="w-full text-sm border border-gray-300 rounded-lg px-3 py-2 file:mr-3 file:py-1 file:px-3 file:rounded-full file:border-0 file:bg-teal-50 file:text-teal-700 file:font-semibold file:text-xs"
          />
          {uploading && (
            <p className="text-gray-500 text-xs mt-1">Uploading...</p>
          )}
        </div>
      )}

      {error && <p className="text-red-600 text-xs mt-1">{error}</p>}
    </div>
  );
}