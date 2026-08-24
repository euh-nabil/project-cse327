
"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/utils/supabase/client";
import WishlistButton from "@/components/WishlistButton";
import ReviewSection from "@/components/ReviewSection";

export default function RestaurantDetailPage() {
  const { id } = useParams();
  const [restaurant, setRestaurant] = useState(null);
  const [addedByName, setAddedByName] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadRestaurant() {
      const supabase = createClient();

      const { data: restaurantRow } = await supabase
        .from("restaurants")
        .select("*, destinations(name)")
        .eq("id", id)
        .maybeSingle();

      setRestaurant(restaurantRow);

      if (restaurantRow?.added_by_user_id) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("first_name, last_name")
          .eq("id", restaurantRow.added_by_user_id)
          .maybeSingle();

        if (profile) {
          setAddedByName(
            `${profile.first_name || ""} ${profile.last_name || ""}`.trim()
          );
        }
      }

      setLoading(false);
    }
    loadRestaurant();
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-12 text-gray-600">
        Loading...
      </div>
    );
  }

  if (!restaurant) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-12">
        <p className="text-gray-600 mb-3">This restaurant couldn't be found.</p>
        <Link href="/restaurants" className="text-teal-700 font-semibold">
          ← Back to Restaurants
        </Link>
      </div>
    );
  }

  const hasLocation = restaurant.latitude && restaurant.longitude;

  return (
    <div className="max-w-4xl mx-auto px-6 py-12">
      <Link href="/restaurants" className="text-teal-700 text-sm font-semibold">
        ← Back to Restaurants
      </Link>

      {/* Cover image */}
      <div className="h-64 bg-gray-100 rounded-xl mt-4 mb-6 overflow-hidden">
        {restaurant.cover_image_url && (
          <img
            src={restaurant.cover_image_url}
            alt={restaurant.name}
            className="w-full h-full object-cover"
          />
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Main info */}
        <div className="md:col-span-2">
          <div className="flex items-start justify-between mb-2 gap-3">
            <div>
              <h1 className="text-3xl font-bold">{restaurant.name}</h1>
              <p className="text-gray-500 text-sm">
                {restaurant.destinations?.name || "Unknown destination"}
                {restaurant.cuisine && ` · ${restaurant.cuisine}`}
                {restaurant.address && ` · ${restaurant.address}`}
              </p>
            </div>
            {restaurant.price_tier && (
              <span className="bg-teal-50 text-teal-700 text-xs font-semibold px-3 py-1 rounded-full capitalize whitespace-nowrap">
                {restaurant.price_tier}
              </span>
            )}
          </div>

          {restaurant.description && (
            <p className="text-gray-700 mt-4 leading-relaxed">
              {restaurant.description}
            </p>
          )}

          {hasLocation && (
            <a
              href={`https://www.google.com/maps?q=${restaurant.latitude},${restaurant.longitude}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block mt-4 text-teal-700 font-semibold text-sm"
            >
              📍 Open in Google Maps
            </a>
          )}

          {addedByName && (
            <p className="text-gray-400 text-xs mt-6">Added by {addedByName}</p>
          )}

          {/* Reviews */}
          <div className="mt-8 pt-6 border-t border-gray-200">
            <h2 className="text-xl font-bold mb-4">Reviews</h2>
            <ReviewSection entityType="restaurant" entityId={restaurant.id} />
          </div>
        </div>

        {/* Side action panel */}
        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm h-fit">
          <WishlistButton entityType="restaurant" entityId={restaurant.id} />
        </div>
      </div>
    </div>
  );
}