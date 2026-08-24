
"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { createClient } from "@/utils/supabase/client";


const MOODS = [
  { key: "Beach", emoji: "🏖️", label: "Sun & Sand", description: "Beaches and coastal calm" },
  { key: "Hill", emoji: "⛰️", label: "Up in the Hills", description: "Hill tracts and cool air" },
  { key: "Heritage", emoji: "🏛️", label: "Steeped in History", description: "Heritage and historical sites" },
  { key: "River", emoji: "🚤", label: "On the Water", description: "Rivers, boats, and waterways" },
  { key: "Nature", emoji: "🌿", label: "Into the Wild", description: "Forests and natural landscapes" },
  { key: "Adventure", emoji: "🧗", label: "Thrill Seeker", description: "Adventure activities and treks" },
];

export default function MoodMatcherPage() {
  const [allDestinations, setAllDestinations] = useState([]);
  const [selectedMood, setSelectedMood] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDestinations() {
      const supabase = createClient();
      const { data } = await supabase.from("destinations").select("*");
      setAllDestinations(data || []);
      setLoading(false);
    }
    loadDestinations();
  }, []);

  const matches = selectedMood
    ? allDestinations
        .filter((d) => d.category === selectedMood)
        .sort((a, b) => (b.rating || 0) - (a.rating || 0))
    : [];

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-12 text-gray-600">
        Loading...
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-6 py-12">
      <h1 className="text-3xl font-bold mb-1">Mood Matcher</h1>
      <p className="text-gray-600 text-sm mb-6">
        What kind of trip are you in the mood for?
      </p>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-8">
        {MOODS.map((mood) => (
          <button
            key={mood.key}
            type="button"
            onClick={() => setSelectedMood(mood.key)}
            className={`text-left border rounded-xl p-4 transition ${
              selectedMood === mood.key
                ? "bg-teal-600 border-teal-600 text-white"
                : "bg-white border-gray-200 hover:border-teal-300"
            }`}
          >
            <p className="text-2xl mb-1">{mood.emoji}</p>
            <p className="font-bold text-sm">{mood.label}</p>
            <p
              className={`text-xs ${
                selectedMood === mood.key ? "text-teal-100" : "text-gray-500"
              }`}
            >
              {mood.description}
            </p>
          </button>
        ))}
      </div>

      {selectedMood && (
        <div>
          <h2 className="text-xl font-bold mb-3">
            Destinations for "{MOODS.find((m) => m.key === selectedMood)?.label}"
          </h2>
          {matches.length === 0 ? (
            <p className="text-gray-400 text-sm">No matching destinations yet.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {matches.map((dest) => (
                <Link
                  key={dest.id}
                  href={`/destinations/${dest.id}`}
                  className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition"
                >
                  <div className="h-32 bg-gray-100">
                    {dest.image_url && (
                      <img
                        src={dest.image_url}
                        alt={dest.name}
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                  <div className="p-3">
                    <p className="font-bold text-sm">{dest.name}</p>
                    {dest.rating && (
                      <p className="text-amber-500 text-xs">★ {dest.rating}</p>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}