
"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/utils/supabase/client";
import WishlistButton from "@/components/WishlistButton";
import ReviewSection from "@/components/ReviewSection";

export default function HotelDetailPage() {
  const { id } = useParams();
  const [hotel, setHotel] = useState(null);
  const [addedByName, setAddedByName] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadHotel() {
      const supabase = createClient();

      const { data: hotelRow } = await supabase
        .from("hotels")
        .select("*, destinations(name)")
        .eq("id", id)
        .maybeSingle();

      setHotel(hotelRow);

      
      if (hotelRow?.added_by_user_id) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("first_name, last_name")
          .eq("id", hotelRow.added_by_user_id)
          .maybeSingle();

        if (profile) {
          setAddedByName(
            `${profile.first_name || ""} ${profile.last_name || ""}`.trim()
          );
        }
      }

      setLoading(false);
    }
    loadHotel();
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-12 text-gray-600">
        Loading...
      </div>
    );
  }

  if (!hotel) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-12">
        <p className="text-gray-600 mb-3">This hotel couldn't be found.</p>
        <Link href="/hotels" className="text-teal-700 font-semibold">
          ← Back to Hotels
        </Link>
      </div>
    );
  }

  const hasLocation = hotel.latitude && hotel.longitude;

  return (
    <div className="max-w-4xl mx-auto px-6 py-12">
      <Link href="/hotels" className="text-teal-700 text-sm font-semibold">
        ← Back to Hotels
      </Link>

      {/* Cover image */}
      <div className="h-64 bg-gray-100 rounded-xl mt-4 mb-6 overflow-hidden">
        {hotel.cover_image_url && (
          <img
            src={hotel.cover_image_url}
            alt={hotel.name}
            className="w-full h-full object-cover"
          />
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Main info */}
        <div className="md:col-span-2">
          <div className="flex items-start justify-between mb-2 gap-3">
            <div>
              <h1 className="text-3xl font-bold">{hotel.name}</h1>
              <p className="text-gray-500 text-sm">
                {hotel.destinations?.name || "Unknown destination"}
                {hotel.address && ` · ${hotel.address}`}
              </p>
            </div>
            {hotel.price_tier && (
              <span className="bg-teal-50 text-teal-700 text-xs font-semibold px-3 py-1 rounded-full capitalize whitespace-nowrap">
                {hotel.price_tier}
              </span>
            )}
          </div>

          {hotel.description && (
            <p className="text-gray-700 mt-4 leading-relaxed">
              {hotel.description}
            </p>
          )}

          {hasLocation && (
            
            <a
              href={`https://www.google.com/maps?q=${hotel.latitude},${hotel.longitude}`}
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
            <ReviewSection entityType="hotel" entityId={hotel.id} />
          </div>
        </div>

        {/* Side action panel */}
        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm h-fit">
          <WishlistButton entityType="hotel" entityId={hotel.id} />
        </div>
      </div>
    </div>
  );
}