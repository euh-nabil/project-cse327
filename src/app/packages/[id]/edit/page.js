
"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/utils/supabase/client";
import { STYLE_TAGS } from "@/lib/packageTags";
import TripBuilder from "@/components/TripBuilder";
import ImageField from "@/components/ImageField";

export default function EditPackagePage() {
  const { id } = useParams();
  const router = useRouter();

  const [pkg, setPkg] = useState(null);
  const [days, setDays] = useState([]);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startingPoint, setStartingPoint] = useState("");
  const [coverImageUrl, setCoverImageUrl] = useState("");
  const [selectedTags, setSelectedTags] = useState([]);
  const [isPublic, setIsPublic] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadPackage() {
      const supabase = createClient();

      const { data: pkgRow } = await supabase
        .from("packages")
        .select("*, destinations(name)")
        .eq("id", id)
        .maybeSingle();

      if (!pkgRow) {
        setLoading(false);
        return;
      }

      setPkg(pkgRow);
      setTitle(pkgRow.title || "");
      setDescription(pkgRow.description || "");
      setStartingPoint(pkgRow.starting_point || "");
      setCoverImageUrl(pkgRow.cover_image_url || "");
      setSelectedTags(pkgRow.style_tags || []);
      setIsPublic(pkgRow.is_public || false);

      const { data: dayRows } = await supabase
        .from("package_days")
        .select("*")
        .eq("package_id", pkgRow.id)
        .order("day_number");

      const dayIds = (dayRows || []).map((d) => d.id);
      let itemRows = [];
      if (dayIds.length > 0) {
        const { data } = await supabase
          .from("package_day_items")
          .select("*")
          .in("package_day_id", dayIds)
          .order("position");
        itemRows = data || [];
      }

      const loadedDays = (dayRows || []).map((day) => ({
        day_number: day.day_number,
        title: day.title,
        note: day.note,
        items: itemRows
          .filter((item) => item.package_day_id === day.id)
          .map((item) => ({
            item_type: item.item_type,
            reference_id: item.reference_id,
            label: item.label,
            start_time: item.start_time,
            cost: item.cost,
            category: item.category,
            note: item.note,
          })),
      }));

      setDays(loadedDays);
      setLoading(false);
    }
    loadPackage();
  }, [id]);

  function toggleTag(tag) {
    if (selectedTags.includes(tag)) {
      setSelectedTags(selectedTags.filter((t) => t !== tag));
    } else {
      setSelectedTags([...selectedTags, tag]);
    }
  }

  async function handleSaveChanges() {
    setSaving(true);
    setError("");

    const supabase = createClient();

    const { error: updateError } = await supabase
      .from("packages")
      .update({
        title,
        description,
        starting_point: startingPoint || null,
        cover_image_url: coverImageUrl || null,
        style_tags: selectedTags,
        is_public: isPublic,
      })
      .eq("id", pkg.id);

    if (updateError) {
      setError("Something went wrong saving your changes. Please try again.");
      setSaving(false);
      return;
    }

    const { error: deleteError } = await supabase
      .from("package_days")
      .delete()
      .eq("package_id", pkg.id);

    if (deleteError) {
      setError("Something went wrong saving your changes. Please try again.");
      setSaving(false);
      return;
    }

    const dayRows = days.map((day) => ({
      package_id: pkg.id,
      day_number: day.day_number,
      title: day.title,
      note: day.note,
    }));

    const { data: newDays, error: daysError } = await supabase
      .from("package_days")
      .insert(dayRows)
      .select();

    if (daysError) {
      setError("Something went wrong saving your changes. Please try again.");
      setSaving(false);
      return;
    }

    const itemRows = [];
    days.forEach((day) => {
      const savedDay = newDays.find((d) => d.day_number === day.day_number);
      day.items.forEach((item, index) => {
        itemRows.push({
          package_day_id: savedDay.id,
          position: index,
          item_type: item.item_type,
          reference_id: item.reference_id,
          label: item.label,
          start_time: item.start_time || null,
          cost: item.cost,
          category: item.category,
          note: item.note || null,
        });
      });
    });

    if (itemRows.length > 0) {
      const { error: itemsError } = await supabase
        .from("package_day_items")
        .insert(itemRows);

      if (itemsError) {
        setError("Something went wrong saving your changes. Please try again.");
        setSaving(false);
        return;
      }
    }

    setSaving(false);
    router.push(`/packages/${pkg.id}`);
  }

  async function handleDeletePackage() {
    const confirmed = window.confirm(
      "Delete this package? This can't be undone."
    );
    if (!confirmed) return;

    const supabase = createClient();
    await supabase.from("packages").delete().eq("id", pkg.id);
    router.push("/packages");
  }

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-12 text-gray-600">
        Loading...
      </div>
    );
  }

  if (!pkg) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-12">
        <p className="text-gray-600 mb-3">This package couldn't be found.</p>
        <Link href="/packages" className="text-teal-700 font-semibold">
          ← Back to Packages
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-6 py-12">
      <Link
        href={`/packages/${pkg.id}`}
        className="text-teal-700 text-sm font-semibold"
      >
        ← Back to Package
      </Link>

      <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm mt-4 mb-6">
        <h1 className="text-2xl font-bold mb-1">Edit Package</h1>
        <p className="text-gray-500 text-sm mb-4">
          {pkg.destinations?.name || "Unknown destination"}{" "}
          <span className="text-gray-400">
            (destination can't be changed here — create a new package if that
            needs to change)
          </span>
        </p>

        {error && (
          <p className="bg-red-50 text-red-700 text-sm rounded-lg px-4 py-2 mb-4">
            {error}
          </p>
        )}

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">
              Package name
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Description{" "}
              <span className="text-gray-400 font-normal">(optional)</span>
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div>
            <ImageField
              value={coverImageUrl}
              onChange={setCoverImageUrl}
              folder="packages"
              label="Cover image (optional)"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              Style tags
            </label>
            <div className="flex flex-wrap gap-2">
              {STYLE_TAGS.map((tag) => (
                <button
                  type="button"
                  key={tag}
                  onClick={() => toggleTag(tag)}
                  className={`px-3 py-1 rounded-full text-sm font-semibold capitalize transition ${
                    selectedTags.includes(tag)
                      ? "bg-teal-600 text-white"
                      : "bg-white border border-gray-300 text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              className="w-4 h-4"
            />
            Make this package public (others can explore and clone it)
          </label>
        </div>
      </div>

      <TripBuilder
        destinationId={pkg.destination_id}
        days={days}
        setDays={setDays}
      />

      <div className="flex gap-3 mt-6">
        <button
          type="button"
          onClick={handleSaveChanges}
          disabled={saving}
          className="flex-1 bg-teal-600 hover:bg-teal-700 disabled:bg-teal-300 text-white font-semibold px-4 py-2.5 rounded-full transition"
        >
          {saving ? "Saving..." : "Save Changes"}
        </button>
        <button
          type="button"
          onClick={handleDeletePackage}
          className="text-red-600 hover:text-red-700 font-semibold px-4 py-2.5 text-sm"
        >
          Delete Package
        </button>
      </div>
    </div>
  );
}