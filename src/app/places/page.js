
"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { createClient } from "@/utils/supabase/client";

const CATEGORIES = [
  "beach",
  "waterfall",
  "historical",
  "nature",
  "religious",
  "market",
  "viewpoint",
  "activity",
];
const RATING_OPTIONS = [4, 3, 2];

export default function PlacesPage() {
  const [places, setPlaces] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [ratings, setRatings] = useState({});
  const [loading, setLoading] = useState(true);

  const [searchText, setSearchText] = useState("");
  const [destinationFilter, setDestinationFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [ratingFilter, setRatingFilter] = useState("");

  useEffect(() => {
    async function loadData() {
      const supabase = createClient();

      const { data: placeRows } = await supabase
        .from("places")
        .select("*, destinations(name)")
        .order("name");
      const loaded = placeRows || [];
      setPlaces(loaded);

      const { data: destRows } = await supabase
        .from("destinations")
        .select("id, name")
        .order("name");
      setDestinations(destRows || []);

      const ids = loaded.map((p) => p.id);
      if (ids.length > 0) {
        const { data: reviewRows } = await supabase
          .from("reviews")
          .select("entity_id, rating")
          .eq("entity_type", "place")
          .in("entity_id", ids);

        const sums = {};
        const counts = {};
        (reviewRows || []).forEach((rev) => {
          sums[rev.entity_id] = (sums[rev.entity_id] || 0) + rev.rating;
          counts[rev.entity_id] = (counts[rev.entity_id] || 0) + 1;
        });
        const avgMap = {};
        Object.keys(sums).forEach((id) => {
          avgMap[id] = sums[id] / counts[id];
        });
        setRatings(avgMap);
      }

      setLoading(false);
    }
    loadData();
  }, []);

  const filteredPlaces = places.filter((p) => {
    const matchesSearch = p.name
      .toLowerCase()
      .includes(searchText.toLowerCase());
    const matchesDestination =
      !destinationFilter || p.destination_id === Number(destinationFilter);
    const matchesCategory = !categoryFilter || p.category === categoryFilter;
    const matchesRating =
      !ratingFilter || (ratings[p.id] || 0) >= Number(ratingFilter);
    return matchesSearch && matchesDestination && matchesCategory && matchesRating;
  });

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-6 py-12 text-gray-600">
        Loading places...
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-6 py-12">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-1">Places</h1>
        
        <p className="text-gray-600 text-sm">
          Sights and activities across Bangladesh, curated by our team.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-6">
        <input
          type="text"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          placeholder="Search places..."
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm flex-1 min-w-[180px] focus:outline-none focus:ring-2 focus:ring-teal-500"
        />
        <select
          value={destinationFilter}
          onChange={(e) => setDestinationFilter(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
        >
          <option value="">All destinations</option>
          {destinations.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
        >
          <option value="">All categories</option>
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat.charAt(0).toUpperCase() + cat.slice(1)}
            </option>
          ))}
        </select>
        <select
          value={ratingFilter}
          onChange={(e) => setRatingFilter(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
        >
          <option value="">Any rating</option>
          {RATING_OPTIONS.map((r) => (
            <option key={r} value={r}>
              {r}★ & up
            </option>
          ))}
        </select>
      </div>

      {/* Results */}
      {filteredPlaces.length === 0 ? (
        <div className="text-center py-16 text-gray-500">
          <p>No places match your filters yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredPlaces.map((place) => (
            <Link
              key={place.id}
              href={`/places/${place.id}`}
              className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition"
            >
              <div className="h-40 bg-gray-100">
                {place.cover_image_url && (
                  <img
                    src={place.cover_image_url}
                    alt={place.name}
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
              <div className="p-4">
                <h3 className="font-bold mb-1">{place.name}</h3>
                <p className="text-gray-500 text-sm mb-2">
                  {place.destinations?.name || "Unknown destination"}
                </p>
                <div className="flex items-center gap-2 flex-wrap">
                  {place.category && (
                    <span className="inline-block bg-teal-50 text-teal-700 text-xs font-semibold px-2 py-1 rounded-full capitalize">
                      {place.category}
                    </span>
                  )}
                  {ratings[place.id] && (
                    <span className="inline-block text-amber-600 text-xs font-semibold">
                      ★ {ratings[place.id].toFixed(1)}
                    </span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}