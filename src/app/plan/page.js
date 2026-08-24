
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import TripBuilder from "@/components/TripBuilder";

export default function PlanTripPage() {
  const router = useRouter();

  const [step, setStep] = useState("describe");

  const [destinations, setDestinations] = useState([]);
  const [title, setTitle] = useState("");
  const [destinationId, setDestinationId] = useState("");
  const [numberOfDays, setNumberOfDays] = useState(3);
  const [startDate, setStartDate] = useState("");
  const [description, setDescription] = useState("");

  const [days, setDays] = useState([]);

  const [generating, setGenerating] = useState(false);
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

  function handleDestinationChange(newId) {
    setDestinationId(newId);
    if (!title) {
      const dest = destinations.find((d) => d.id === Number(newId));
      if (dest) setTitle(`${dest.name} Trip`);
    }
  }

  async function handleGenerate(e) {
    e.preventDefault();
    setError("");

    if (!destinationId || !description.trim() || !startDate) {
      setError("Please fill in the destination, start date, and description.");
      return;
    }

    setGenerating(true);
    const dest = destinations.find((d) => d.id === Number(destinationId));

    try {
      const response = await fetch("/api/plan-trip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          destinationId: Number(destinationId),
          destinationName: dest?.name || "",
          numberOfDays: Number(numberOfDays),
          description: description.trim(),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        setError(result.error || "Something went wrong generating your plan.");
        setGenerating(false);
        return;
      }

      setDays(result.days || []);
      setStep("review");
    } catch {
      setError("Something went wrong generating your plan. Please try again.");
    }

    setGenerating(false);
  }

  async function handleSaveTrip() {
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

    const start = new Date(startDate);
    const end = new Date(start);
    end.setDate(end.getDate() + (days.length - 1));
    const endDateStr = end.toISOString().split("T")[0];

    
    const { data: newTrip, error: tripError } = await supabase
      .from("trips")
      .insert({
        user_id: user.id,
        title,
        description: `AI-planned trip. ${description}`,
        destination_id: Number(destinationId),
        start_date: startDate,
        end_date: endDateStr,
      })
      .select()
      .single();

    if (tripError) {
      setError("Something went wrong saving the trip. Please try again.");
      setSaving(false);
      return;
    }

    const dayRows = days.map((day) => ({
      trip_id: newTrip.id,
      day_number: day.day_number,
      title: day.title,
      note: day.note,
    }));

    const { data: newDays, error: daysError } = await supabase
      .from("trip_days")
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
          trip_day_id: savedDay.id,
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
        .from("trip_day_items")
        .insert(itemRows);

      if (itemsError) {
        setError("Something went wrong saving the itinerary. Please try again.");
        setSaving(false);
        return;
      }
    }

    setSaving(false);
    router.push(`/trips/${newTrip.id}`);
  }

  return (
    <div className="max-w-3xl mx-auto px-6 py-12">
      {step === "describe" ? (
        <div className="bg-white border border-gray-200 rounded-xl p-8 shadow-sm max-w-xl mx-auto">
          <h1 className="text-2xl font-bold mb-1">Plan with AI</h1>
          <p className="text-gray-600 text-sm mb-6">
            Describe the trip you want. We'll put together a starting plan
            using real hotels, restaurants, and places from our database —
            you can edit anything before saving it.
          </p>

          {error && (
            <p className="bg-red-50 text-red-700 text-sm rounded-lg px-4 py-2 mb-4">
              {error}
            </p>
          )}

          <form onSubmit={handleGenerate} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Trip name</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Destination</label>
              <select
                value={destinationId}
                onChange={(e) => handleDestinationChange(e.target.value)}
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

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">
                  Number of days
                </label>
                <input
                  type="number"
                  min="1"
                  max="7"
                  value={numberOfDays}
                  onChange={(e) => setNumberOfDays(e.target.value)}
                  required
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Start date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  required
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                What kind of trip do you want?
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. A relaxed trip for a couple, mid budget, love beaches and seafood, not too much walking"
                rows={4}
                required
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <button
              type="submit"
              disabled={generating}
              className="w-full bg-teal-600 hover:bg-teal-700 disabled:bg-teal-300 text-white font-semibold px-4 py-2.5 rounded-full transition"
            >
              {generating ? "Thinking... this can take a few seconds" : "Generate Plan"}
            </button>
          </form>
        </div>
      ) : (
        <div>
          <div className="mb-6">
            <h1 className="text-2xl font-bold mb-1">{title}</h1>
            <p className="text-gray-600 text-sm">
              Here's a starting plan — review it, tweak anything, then save it
              as your trip.
            </p>
          </div>

          {error && (
            <p className="bg-red-50 text-red-700 text-sm rounded-lg px-4 py-2 mb-4">
              {error}
            </p>
          )}

          <TripBuilder destinationId={destinationId} days={days} setDays={setDays} />

          <div className="flex gap-3 mt-6">
            <button
              type="button"
              onClick={handleSaveTrip}
              disabled={saving}
              className="flex-1 bg-teal-600 hover:bg-teal-700 disabled:bg-teal-300 text-white font-semibold px-4 py-2.5 rounded-full transition"
            >
              {saving ? "Saving..." : "Save as Trip"}
            </button>
            <button
              type="button"
              onClick={() => setStep("describe")}
              className="text-gray-500 font-semibold px-4 py-2.5 text-sm"
            >
              Start Over
            </button>
          </div>
        </div>
      )}
    </div>
  );
}