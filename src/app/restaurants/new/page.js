
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/utils/supabase/client";
import ImageField from "@/components/ImageField";

const PRICE_TIERS = ["budget", "mid", "luxury"];

export default function AddRestaurantPage() {
  const router = useRouter();

  const [destinations, setDestinations] = useState([]);
  const [allRestaurants, setAllRestaurants] = useState([]); 

  const [step, setStep] = useState("search");

  const [destinationId, setDestinationId] = useState("");
  const [searchName, setSearchName] = useState("");

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [address, setAddress] = useState("");
  const [cuisine, setCuisine] = useState("");
  const [priceTier, setPriceTier] = useState("mid");
  const [coverImageUrl, setCoverImageUrl] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadData() {
      const supabase = createClient();

      const { data: destRows } = await supabase
        .from("destinations")
        .select("id, name")
        .order("name");
      setDestinations(destRows || []);

      const { data: restaurantRows } = await supabase
        .from("restaurants")
        .select("id, name, destination_id");
      setAllRestaurants(restaurantRows || []);
    }
    loadData();
  }, []);

  const possibleMatches =
    destinationId && searchName.trim().length >= 2
      ? allRestaurants.filter(
          (r) =>
            r.destination_id === Number(destinationId) &&
            r.name.toLowerCase().includes(searchName.trim().toLowerCase())
        )
      : [];

  function goToForm() {
    setName(searchName.trim());
    setStep("form");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSaving(true);

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.push("/login");
      return;
    }

    const { data: newRestaurant, error: insertError } = await supabase
      .from("restaurants")
      .insert({
        name,
        destination_id: Number(destinationId),
        description,
        address,
        cuisine,
        price_tier: priceTier,
        cover_image_url: coverImageUrl || null,
        latitude: latitude ? Number(latitude) : null,
        longitude: longitude ? Number(longitude) : null,
        added_by_user_id: user.id,
      })
      .select()
      .single();

    setSaving(false);

    if (insertError) {
      setError("Something went wrong saving this restaurant. Please try again.");
      return;
    }

    router.push(`/restaurants/${newRestaurant.id}`);
  }

  const selectedDestinationName =
    destinations.find((d) => d.id === Number(destinationId))?.name || "";

  return (
    <div className="max-w-xl mx-auto px-6 py-12">
      <div className="bg-white border border-gray-200 rounded-xl p-8 shadow-sm">
        {step === "search" ? (
          <>
            <h1 className="text-2xl font-bold mb-1">Add a Restaurant</h1>
            <p className="text-gray-600 text-sm mb-6">
              Let's first make sure it's not already in our database.
            </p>

            <div className="mb-4">
              <label className="block text-sm font-medium mb-1">
                Destination
              </label>
              <select
                value={destinationId}
                onChange={(e) => setDestinationId(e.target.value)}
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

            {destinationId && (
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">
                  What's the restaurant called?
                </label>
                <input
                  type="text"
                  value={searchName}
                  onChange={(e) => setSearchName(e.target.value)}
                  placeholder="Start typing..."
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
            )}

            {possibleMatches.length > 0 && (
              <div className="mb-4">
                <p className="text-sm font-semibold text-gray-700 mb-2">
                  Already in our database — is this it?
                </p>
                <div className="space-y-2">
                  {possibleMatches.map((r) => (
                    <Link
                      key={r.id}
                      href={`/restaurants/${r.id}`}
                      className="block border border-gray-200 rounded-lg px-3 py-2 hover:bg-teal-50 transition text-sm"
                    >
                      {r.name}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={goToForm}
              disabled={!destinationId || searchName.trim().length === 0}
              className="w-full bg-teal-600 hover:bg-teal-700 disabled:bg-gray-200 disabled:text-gray-400 text-white font-semibold px-4 py-2.5 rounded-full transition"
            >
              Can't find it? Add "{searchName || "..."}" as new
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => setStep("search")}
              className="text-teal-700 text-sm font-semibold mb-4"
            >
              ← Back to search
            </button>

            <h1 className="text-2xl font-bold mb-1">Add a Restaurant</h1>
            <p className="text-gray-600 text-sm mb-6">
              Adding to <span className="font-semibold">{selectedDestinationName}</span>.
            </p>

            {error && (
              <p className="bg-red-50 text-red-700 text-sm rounded-lg px-4 py-2 mb-4">
                {error}
              </p>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">
                  Restaurant name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Cuisine{" "}
                  <span className="text-gray-400 font-normal">
                    (e.g. Bengali, Chinese, Fast Food)
                  </span>
                </label>
                <input
                  type="text"
                  value={cuisine}
                  onChange={(e) => setCuisine(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Address</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Price tier</label>
                <select
                  value={priceTier}
                  onChange={(e) => setPriceTier(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  {PRICE_TIERS.map((tier) => (
                    <option key={tier} value={tier}>
                      {tier.charAt(0).toUpperCase() + tier.slice(1)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <ImageField
                  value={coverImageUrl}
                  onChange={setCoverImageUrl}
                  folder="restaurants"
                  label="Cover image (optional)"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Latitude{" "}
                    <span className="text-gray-400 font-normal">(optional)</span>
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={latitude}
                    onChange={(e) => setLatitude(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Longitude{" "}
                    <span className="text-gray-400 font-normal">(optional)</span>
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={longitude}
                    onChange={(e) => setLongitude(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full bg-teal-600 hover:bg-teal-700 disabled:bg-teal-300 text-white font-semibold px-4 py-2.5 rounded-full transition"
              >
                {saving ? "Saving..." : "Add Restaurant"}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}