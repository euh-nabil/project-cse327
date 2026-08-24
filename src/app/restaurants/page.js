
"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { createClient } from "@/utils/supabase/client";

const PRICE_TIERS = ["budget", "mid", "luxury"];
const RATING_OPTIONS = [4, 3, 2];

export default function RestaurantsPage() {
  const [restaurants, setRestaurants] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [ratings, setRatings] = useState({});
  const [loading, setLoading] = useState(true);

  const [searchText, setSearchText] = useState("");
  const [destinationFilter, setDestinationFilter] = useState("");
  const [priceFilter, setPriceFilter] = useState("");
  const [ratingFilter, setRatingFilter] = useState("");

  useEffect(() => {
    async function loadData() {
      const supabase = createClient();

      const { data: restaurantRows } = await supabase
        .from("restaurants")
        .select("*, destinations(name)")
        .order("created_at", { ascending: false });
      const loaded = restaurantRows || [];
      setRestaurants(loaded);

      const { data: destRows } = await supabase
        .from("destinations")
        .select("id, name")
        .order("name");
      setDestinations(destRows || []);

      const ids = loaded.map((r) => r.id);
      if (ids.length > 0) {
        const { data: reviewRows } = await supabase
          .from("reviews")
          .select("entity_id, rating")
          .eq("entity_type", "restaurant")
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

  const filteredRestaurants = restaurants.filter((r) => {
    const matchesSearch = r.name
      .toLowerCase()
      .includes(searchText.toLowerCase());
    const matchesDestination =
      !destinationFilter || r.destination_id === Number(destinationFilter);
    const matchesPrice = !priceFilter || r.price_tier === priceFilter;
    const matchesRating =
      !ratingFilter || (ratings[r.id] || 0) >= Number(ratingFilter);
    return matchesSearch && matchesDestination && matchesPrice && matchesRating;
  });

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-6 py-12 text-gray-600">
        Loading restaurants...
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-6 py-12">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-bold mb-1">Restaurants</h1>
          <p className="text-gray-600 text-sm">
            Added by travellers across Bangladesh.
          </p>
        </div>
        <Link
          href="/restaurants/new"
          className="bg-teal-600 hover:bg-teal-700 text-white font-semibold px-5 py-2 rounded-full transition"
        >
          + Add a Restaurant
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-6">
        <input
          type="text"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          placeholder="Search restaurants..."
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
          value={priceFilter}
          onChange={(e) => setPriceFilter(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
        >
          <option value="">Any price</option>
          {PRICE_TIERS.map((tier) => (
            <option key={tier} value={tier}>
              {tier.charAt(0).toUpperCase() + tier.slice(1)}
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
      {filteredRestaurants.length === 0 ? (
        <div className="text-center py-16 text-gray-500">
          <p className="mb-2">No restaurants match your filters yet.</p>
          <Link href="/restaurants/new" className="text-teal-700 font-semibold">
            Be the first to add one →
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredRestaurants.map((r) => (
            <Link
              key={r.id}
              href={`/restaurants/${r.id}`}
              className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition"
            >
              <div className="h-40 bg-gray-100">
                {r.cover_image_url && (
                  <img
                    src={r.cover_image_url}
                    alt={r.name}
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
              <div className="p-4">
                <h3 className="font-bold mb-1">{r.name}</h3>
                <p className="text-gray-500 text-sm mb-2">
                  {r.destinations?.name || "Unknown destination"}
                  {r.cuisine && ` · ${r.cuisine}`}
                </p>
                <div className="flex items-center gap-2 flex-wrap">
                  {r.price_tier && (
                    <span className="inline-block bg-teal-50 text-teal-700 text-xs font-semibold px-2 py-1 rounded-full capitalize">
                      {r.price_tier}
                    </span>
                  )}
                  {ratings[r.id] && (
                    <span className="inline-block text-amber-600 text-xs font-semibold">
                      ★ {ratings[r.id].toFixed(1)}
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