
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import { DISTRICTS } from "@/lib/districts";
import { STYLE_TAGS } from "@/lib/packageTags";
import TripBuilder from "@/components/TripBuilder";
import ImageField from "@/components/ImageField";

export default function NewPackagePage() {
  const router = useRouter();

  const [step, setStep] = useState("basics");

  const [destinations, setDestinations] = useState([]);
  const [title, setTitle] = useState("");
  const [destinationId, setDestinationId] = useState("");
  const [startingPoint, setStartingPoint] = useState("");
  const [description, setDescription] = useState("");
  const [coverImageUrl, setCoverImageUrl] = useState("");
  const [selectedTags, setSelectedTags] = useState([]);
  const [isPublic, setIsPublic] = useState(false);

  const [days, setDays] = useState([]);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadDestinations() {
      const supabase = createClient();
      const { data } = await supabase
        .from("destinations")
        .select("id, name")
        .order("name");
      setDestinations(data || []);
    }
    loadDestinations();
  }, []);

  function toggleTag(tag) {
    if (selectedTags.includes(tag)) {
      setSelectedTags(selectedTags.filter((t) => t !== tag));
    } else {
      setSelectedTags([...selectedTags, tag]);
    }
  }

  function handleContinue(e) {
    e.preventDefault();
    setError("");

    if (!title || !destinationId) {
      setError("Please fill in the package name and destination.");
      return;
    }

    
    setDays([{ day_number: 1, title: "Day 1", note: "", items: [] }]);
    setStep("builder");
  }

  async function handleSavePackage() {
    setSaving(true);
    setError("");

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.push("/login");
      return;
    }

    const { data: newPackage, error: pkgError } = await supabase
      .from("packages")
      .insert({
        creator_id: user.id,
        title,
        description,
        destination_id: Number(destinationId),
        starting_point: startingPoint || null,
        style_tags: selectedTags,
        is_public: isPublic,
        cover_image_url: coverImageUrl || null,
      })
      .select()
      .single();

    if (pkgError) {
      setError("Something went wrong saving the package. Please try again.");
      setSaving(false);
      return;
    }

    const dayRows = days.map((day) => ({
      package_id: newPackage.id,
      day_number: day.day_number,
      title: day.title,
      note: day.note,
    }));

    const { data: newDays, error: daysError } = await supabase
      .from("package_days")
      .insert(dayRows)
      .select();

    if (daysError) {
      setError("Something went wrong saving the day plan. Please try again.");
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
        setError("Something went wrong saving the itinerary. Please try again.");
        setSaving(false);
        return;
      }
    }

    setSaving(false);
    router.push(`/packages/${newPackage.id}`);
  }

  return (
    <div className="max-w-3xl mx-auto px-6 py-12">
      {step === "basics" ? (
        <div className="bg-white border border-gray-200 rounded-xl p-8 shadow-sm max-w-xl mx-auto">
          <h1 className="text-2xl font-bold mb-1">Create a Package</h1>
          <p className="text-gray-600 text-sm mb-6">
            A reusable plan template — no dates yet. Anyone can clone it into
            their own dated trip later.
          </p>

          {error && (
            <p className="bg-red-50 text-red-700 text-sm rounded-lg px-4 py-2 mb-4">
              {error}
            </p>
          )}

          <form onSubmit={handleContinue} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">
                Package name
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Cox's Bazar Classic — 3 Days"
                required
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Destination</label>
              <select
                value={destinationId}
                onChange={(e) => setDestinationId(e.target.value)}
                required
                className="w-full border border-gray-300 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                <option value="">Select a destination</option>
                {destinations.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                Starting point{" "}
                <span className="text-gray-400 font-normal">(optional)</span>
              </label>
              <select
                value={startingPoint}
                onChange={(e) => setStartingPoint(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                <option value="">Select a district</option>
                {DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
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
                Style tags{" "}
                <span className="text-gray-400 font-normal">(optional)</span>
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

            <button
              type="submit"
              className="w-full bg-teal-600 hover:bg-teal-700 text-white font-semibold px-4 py-2.5 rounded-full transition"
            >
              Continue to Day-by-Day Plan →
            </button>
          </form>
        </div>
      ) : (
        <div>
          <div className="mb-6">
            <h1 className="text-2xl font-bold mb-1">{title}</h1>
            <p className="text-gray-600 text-sm">
              {days.length} day{days.length === 1 ? "" : "s"} ·{" "}
              {isPublic ? "Public" : "Private"}
            </p>
          </div>

          {error && (
            <p className="bg-red-50 text-red-700 text-sm rounded-lg px-4 py-2 mb-4">
              {error}
            </p>
          )}

          <TripBuilder destinationId={destinationId} days={days} setDays={setDays} />

          <button
            type="button"
            onClick={handleSavePackage}
            disabled={saving}
            className="mt-6 w-full bg-teal-600 hover:bg-teal-700 disabled:bg-teal-300 text-white font-semibold px-4 py-2.5 rounded-full transition"
          >
            {saving ? "Saving..." : "Save Package"}
          </button>
        </div>
      )}
    </div>
  );
}