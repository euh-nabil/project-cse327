
"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/utils/supabase/client";
import TripBuilder from "@/components/TripBuilder";

export default function EditTripPage() {
  const { id } = useParams();
  const router = useRouter();

  const [trip, setTrip] = useState(null);
  const [days, setDays] = useState([]);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startingPoint, setStartingPoint] = useState("");
  const [targetBudget, setTargetBudget] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [capacity, setCapacity] = useState("");
  const [contactDetails, setContactDetails] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadTrip() {
      const supabase = createClient();

      const { data: tripRow } = await supabase
        .from("trips")
        .select("*, destinations(name)")
        .eq("id", id)
        .maybeSingle();

      if (!tripRow) {
        setLoading(false);
        return;
      }

      setTrip(tripRow);
      setTitle(tripRow.title || "");
      setDescription(tripRow.description || "");
      setStartingPoint(tripRow.starting_point || "");
      setTargetBudget(
        tripRow.target_budget ? String(tripRow.target_budget) : ""
      );
      setIsPublic(tripRow.is_public || false);
      setCapacity(tripRow.capacity ? String(tripRow.capacity) : "");
      setContactDetails(tripRow.contact_details || "");

      
      const { data: dayRows } = await supabase
        .from("trip_days")
        .select("*")
        .eq("trip_id", tripRow.id)
        .order("day_number");

      const dayIds = (dayRows || []).map((d) => d.id);
      let itemRows = [];
      if (dayIds.length > 0) {
        const { data } = await supabase
          .from("trip_day_items")
          .select("*")
          .in("trip_day_id", dayIds)
          .order("position");
        itemRows = data || [];
      }

      const loadedDays = (dayRows || []).map((day) => ({
        day_number: day.day_number,
        title: day.title,
        note: day.note,
        items: itemRows
          .filter((item) => item.trip_day_id === day.id)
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
    loadTrip();
  }, [id]);

  async function handleSaveChanges() {
    setSaving(true);
    setError("");

    const supabase = createClient();

    
    const { error: updateError } = await supabase
      .from("trips")
      .update({
        title,
        description,
        starting_point: startingPoint || null,
        target_budget: targetBudget ? Number(targetBudget) : null,
        is_public: isPublic,
        capacity: capacity ? Number(capacity) : null,
        contact_details: contactDetails || null,
      })
      .eq("id", trip.id);

    if (updateError) {
      setError("Something went wrong saving your changes. Please try again.");
      setSaving(false);
      return;
    }

    
    const { error: deleteError } = await supabase
      .from("trip_days")
      .delete()
      .eq("trip_id", trip.id);

    if (deleteError) {
      setError("Something went wrong saving your changes. Please try again.");
      setSaving(false);
      return;
    }

    
    const dayRows = days.map((day) => ({
      trip_id: trip.id,
      day_number: day.day_number,
      title: day.title,
      note: day.note,
    }));

    const { data: newDays, error: daysError } = await supabase
      .from("trip_days")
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
        setError("Something went wrong saving your changes. Please try again.");
        setSaving(false);
        return;
      }
    }

    setSaving(false);
    router.push(`/trips/${trip.id}`);
  }

  async function handleDeleteTrip() {
    const confirmed = window.confirm("Delete this trip? This can't be undone.");
    if (!confirmed) return;

    const supabase = createClient();
    
    await supabase.from("trips").delete().eq("id", trip.id);
    router.push("/trips");
  }

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-12 text-gray-600">
        Loading...
      </div>
    );
  }

  if (!trip) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-12">
        <p className="text-gray-600 mb-3">This trip couldn't be found.</p>
        <Link href="/trips" className="text-teal-700 font-semibold">
          ← Back to My Trips
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-6 py-12">
      <Link
        href={`/trips/${trip.id}`}
        className="text-teal-700 text-sm font-semibold"
      >
        ← Back to Trip
      </Link>

      <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm mt-4 mb-6">
        <h1 className="text-2xl font-bold mb-1">Edit Trip</h1>
        <p className="text-gray-500 text-sm mb-4">
          {trip.destinations?.name || "Unknown destination"} · {trip.start_date}{" "}
          → {trip.end_date}
          <br />
          <span className="text-gray-400">
            Destination and dates can't be changed here — plan a new trip if
            those need to change.
          </span>
        </p>

        {error && (
          <p className="bg-red-50 text-red-700 text-sm rounded-lg px-4 py-2 mb-4">
            {error}
          </p>
        )}

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Trip name</label>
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

          <div className="border-t border-gray-200 pt-4">
            <label className="flex items-center gap-2 text-sm mb-3">
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
                className="w-4 h-4"
              />
              Make this a public group trip (others can find it and join)
            </label>

            {isPublic && (
              <div className="space-y-4 pl-6">
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Capacity{" "}
                    <span className="text-gray-400 font-normal">
                      (how many other people can join — leave blank for
                      unlimited)
                    </span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={capacity}
                    onChange={(e) => setCapacity(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Contact details{" "}
                    <span className="text-gray-400 font-normal">(optional)</span>
                  </label>
                  <input
                    type="text"
                    value={contactDetails}
                    onChange={(e) => setContactDetails(e.target.value)}
                    placeholder="Phone, WhatsApp, or email"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <TripBuilder
        destinationId={trip.destination_id}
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
          onClick={handleDeleteTrip}
          className="text-red-600 hover:text-red-700 font-semibold px-4 py-2.5 text-sm"
        >
          Delete Trip
        </button>
      </div>
    </div>
  );
}