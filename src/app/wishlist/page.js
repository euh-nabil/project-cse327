
"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { createClient } from "@/utils/supabase/client";

const SECTIONS = [
  { entityType: "hotel", table: "hotels", label: "Hotels", path: "/hotels" },
  { entityType: "restaurant", table: "restaurants", label: "Restaurants", path: "/restaurants" },
  { entityType: "place", table: "places", label: "Places", path: "/places" },
  { entityType: "package", table: "packages", label: "Packages", path: "/packages" },
  { entityType: "destination", table: "destinations", label: "Destinations", path: "/destinations" },
];

export default function WishlistPage() {
  const [loading, setLoading] = useState(true);
  const [sections, setSections] = useState({}); 

  async function loadWishlist() {
    setLoading(true);
    const supabase = createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setLoading(false);
      return;
    }

    const { data: wishlistRows } = await supabase
      .from("wishlist")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    const rows = wishlistRows || [];
    const result = {};

    
    for (const section of SECTIONS) {
      const ids = rows
        .filter((r) => r.entity_type === section.entityType)
        .map((r) => r.entity_id);

      if (ids.length === 0) {
        result[section.entityType] = [];
        continue;
      }

      const selectColumns =
        section.entityType === "destination"
          ? "id, name, image_url, category"
          : section.entityType === "package"
          ? "id, title, cover_image_url, style_tags"
          : "id, name, cover_image_url";

      const { data: items } = await supabase
        .from(section.table)
        .select(selectColumns)
        .in("id", ids);

      result[section.entityType] = items || [];
    }

    setSections(result);
    setLoading(false);
  }

  useEffect(() => {
    loadWishlist();
  }, []);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-12 text-gray-600">
        Loading your wishlist...
      </div>
    );
  }

  const totalCount = SECTIONS.reduce(
    (sum, s) => sum + (sections[s.entityType]?.length || 0),
    0
  );

  return (
    <div className="max-w-4xl mx-auto px-6 py-12">
      <h1 className="text-3xl font-bold mb-1">My Wishlist</h1>
      <p className="text-gray-600 text-sm mb-8">
        Everything you've saved with the ♥ button, in one place.
      </p>

      {totalCount === 0 ? (
        <div className="bg-white border border-gray-200 rounded-xl p-8 text-center">
          <p className="text-gray-500 mb-3">
            Nothing saved yet. Browse hotels, restaurants, places, packages, or
            destinations and tap "Save to wishlist" on anything you like.
          </p>
          <Link href="/hotels" className="text-teal-700 font-semibold text-sm">
            Start browsing →
          </Link>
        </div>
      ) : (
        SECTIONS.map((section) => {
          const items = sections[section.entityType] || [];
          if (items.length === 0) return null;

          return (
            <div key={section.entityType} className="mb-8">
              <h2 className="text-lg font-bold mb-3">
                {section.label}{" "}
                <span className="text-gray-400 font-normal text-sm">
                  ({items.length})
                </span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {items.map((item) => {
                  const name = item.name || item.title;
                  const image = item.cover_image_url || item.image_url;
                  return (
                    <Link
                      key={item.id}
                      href={`${section.path}/${item.id}`}
                      className="flex items-center gap-3 bg-white border border-gray-200 rounded-xl p-3 shadow-sm hover:border-teal-300 transition"
                    >
                      <div className="w-14 h-14 rounded-lg bg-teal-50 overflow-hidden shrink-0 flex items-center justify-center text-teal-400 text-xs">
                        {image ? (
                          <img
                            src={image}
                            alt={name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          "No image"
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-sm truncate">{name}</p>
                        {item.category && (
                          <p className="text-gray-400 text-xs capitalize">
                            {item.category}
                          </p>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}