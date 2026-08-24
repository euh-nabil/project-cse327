
"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/utils/supabase/client";
import WishlistButton from "@/components/WishlistButton";
import ReviewSection from "@/components/ReviewSection";

export default function PlaceDetailPage() {
  const { id } = useParams();
  const [place, setPlace] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadPlace() {
      const supabase = createClient();

      const { data: placeRow } = await supabase
        .from("places")
        .select("*, destinations(name)")
        .eq("id", id)
        .maybeSingle();

      setPlace(placeRow);
      setLoading(false);
    }
    loadPlace();
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-12 text-gray-600">
        Loading...
      </div>
    );
  }

  if (!place) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-12">
        <p className="text-gray-600 mb-3">This place couldn't be found.</p>
        <Link href="/places" className="text-teal-700 font-semibold">
          ← Back to Places
        </Link>
      </div>
    );
  }

  const hasLocation = place.latitude && place.longitude;

  return (
    <div className="max-w-4xl mx-auto px-6 py-12">
      <Link href="/places" className="text-teal-700 text-sm font-semibold">
        ← Back to Places
      </Link>

      {/* Cover image */}
      <div className="h-64 bg-gray-100 rounded-xl mt-4 mb-6 overflow-hidden">
        {place.cover_image_url && (
          <img
            src={place.cover_image_url}
            alt={place.name}
            className="w-full h-full object-cover"
          />
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Main info */}
        <div className="md:col-span-2">
          <div className="flex items-start justify-between mb-2 gap-3">
            <div>
              <h1 className="text-3xl font-bold">{place.name}</h1>
              <p className="text-gray-500 text-sm">
                {place.destinations?.name || "Unknown destination"}
                {place.address && ` · ${place.address}`}
              </p>
            </div>
            {place.category && (
              <span className="bg-teal-50 text-teal-700 text-xs font-semibold px-3 py-1 rounded-full capitalize whitespace-nowrap">
                {place.category}
              </span>
            )}
          </div>

          {place.description && (
            <p className="text-gray-700 mt-4 leading-relaxed">
              {place.description}
            </p>
          )}

          {hasLocation && (
            // A plain link — no Google Maps API key needed or set up.
            <a
              href={`https://www.google.com/maps?q=${place.latitude},${place.longitude}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block mt-4 text-teal-700 font-semibold text-sm"
            >
              📍 Open in Google Maps
            </a>
          )}

          {/* Reviews */}
          <div className="mt-8 pt-6 border-t border-gray-200">
            <h2 className="text-xl font-bold mb-4">Reviews</h2>
            <ReviewSection entityType="place" entityId={place.id} />
          </div>
        </div>

        {/* Side action panel */}
        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm h-fit">
          <WishlistButton entityType="place" entityId={place.id} />
        </div>
      </div>
    </div>
  );
}