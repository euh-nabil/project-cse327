// src/app/trips/new/page.js
"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import { DISTRICTS } from "@/lib/districts";
import TripBuilder from "@/components/TripBuilder";


export default function NewTripPage() {
  return (
    <Suspense fallback={null}>
      <NewTripForm />
    </Suspense>
  );
}

function NewTripForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const prefillDestinationId = searchParams.get("destination");

 
  const [step, setStep] = useState("basics");

  const [destinations, setDestinations] = useState([]);
  const [title, setTitle] = useState("");
  const [destinationId, setDestinationId] = useState("");
  const [startingPoint, setStartingPoint] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [description, setDescription] = useState("");
  const [targetBudget, setTargetBudget] = useState("");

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

      
      if (prefillDestinationId) {
        setDestinationId(prefillDestinationId);
      }
    }
    loadDestinations();
  }, [prefillDestinationId]);

  function handleContinue(e) {
    e.preventDefault();
    setError("");

    if (!title || !destinationId || !startDate || !endDate) {
      setError("Please fill in the trip name, destination, and dates.");
      return;
    }

    
    const numberOfDays =
      Math.round(
        (new Date(endDate) - new Date(startDate)) / (1000 * 60 * 60 * 24)
      ) + 1;

    if (numberOfDays < 1) {
      setError("The end date must be on or after the start date.");
      return;
    }
    if (numberOfDays > 30) {
      setError("Trips longer than 30 days aren't supported yet.");
      return;
    }

    
    const initialDays = [];
    for (let i = 1; i <= numberOfDays; i++) {
      initialDays.push({ day_number: i, title: `Day ${i}`, note: "", items: [] });
    }
    setDays(initialDays);
    setStep("builder");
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

    // 1) Create the trip itself.
    const { data: newTrip, error: tripError } = await supabase
      .from("trips")
      .insert({
        user_id: user.id,
        title,
        description,
        destination_id: Number(destinationId),
        starting_point: startingPoint || null,
        start_date: startDate,
        end_date: endDate,
        target_budget: targetBudget ? Number(targetBudget) : null,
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
      {step === "basics" ? (
        <div className="bg-white border border-gray-200 rounded-xl p-8 shadow-sm max-w-xl mx-auto">
          <h1 className="text-2xl font-bold mb-1">Plan a New Trip</h1>
          <p className="text-gray-600 text-sm mb-6">
            Start with the basics — you'll build the day-by-day plan next.
          </p>

          {error && (
            <p className="bg-red-50 text-red-700 text-sm rounded-lg px-4 py-2 mb-4">
              {error}
            </p>
          )}

          <form onSubmit={handleContinue} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Trip name</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Cox's Bazar with friends"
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

            <div className="grid grid-cols-2 gap-4">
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
              <div>
                <label className="block text-sm font-medium mb-1">End date</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  min={startDate || undefined}
                  required
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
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
              <label className="block text-sm font-medium mb-1">
                Target budget per person (৳){" "}
                <span className="text-gray-400 font-normal">(optional)</span>
              </label>
              <input
                type="number"
                value={targetBudget}
                onChange={(e) => setTargetBudget(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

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
              {startDate} → {endDate} · {days.length} day
              {days.length === 1 ? "" : "s"}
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
            onClick={handleSaveTrip}
            disabled={saving}
            className="mt-6 w-full bg-teal-600 hover:bg-teal-700 disabled:bg-teal-300 text-white font-semibold px-4 py-2.5 rounded-full transition"
          >
            {saving ? "Saving..." : "Save Trip"}
          </button>
        </div>
      )}
    </div>
  );
}