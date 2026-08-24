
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

const TYPE_PATHS = {
  destination: "/destinations",
  package: "/packages",
  trip: "/trips",
};

export default function MoodMatcherPage() {
  const [allDestinations, setAllDestinations] = useState([]);
  const [selectedMood, setSelectedMood] = useState(null);
  const [loading, setLoading] = useState(true);

  const [aiInput, setAiInput] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiReply, setAiReply] = useState(null);
  const [aiMatches, setAiMatches] = useState([]);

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

  const handleAiSubmit = async (e) => {
    e.preventDefault();
    if (!aiInput.trim() || aiLoading) return;

    setAiLoading(true);
    setAiReply(null);
    setAiMatches([]);

    try {
      const res = await fetch("/api/mood-match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mood: aiInput }),
      });
      const data = await res.json();
      setAiReply(data.reply || "I don't have any suggestions for that, sorry!");
      setAiMatches(Array.isArray(data.matches) ? data.matches : []);
    } catch {
      setAiReply("I don't have any suggestions for that, sorry!");
      setAiMatches([]);
    } finally {
      setAiLoading(false);
    }
  };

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

      <div className="bg-white border border-gray-200 rounded-xl p-5 mb-8">
        <h2 className="font-bold text-sm mb-1">✨ Describe your mood instead</h2>
        <p className="text-gray-500 text-xs mb-3">
          Not feeling any of the above? Tell us in a few words and AI will match you with real trips, packages, and destinations from the site.
        </p>
        <form onSubmit={handleAiSubmit} className="flex gap-2">
          <input
            type="text"
            value={aiInput}
            onChange={(e) => setAiInput(e.target.value)}
            placeholder="e.g. tired and need to relax somewhere quiet"
            className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-teal-500"
          />
          <button
            type="submit"
            disabled={aiLoading}
            className="bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white text-sm font-semibold px-4 py-2 rounded-lg transition"
          >
            {aiLoading ? "Matching..." : "Match"}
          </button>
        </form>

        {aiReply && (
          <div className="mt-4">
            <p className="text-sm text-gray-700 mb-3">{aiReply}</p>
            {aiMatches.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {aiMatches.map((m) => (
                  <Link
                    key={`${m.type}-${m.id}`}
                    href={`${TYPE_PATHS[m.type] || "/"}/${m.id}`}
                    className="border border-gray-200 rounded-lg p-3 hover:border-teal-300 transition"
                  >
                    <span className="text-[10px] uppercase font-bold text-teal-600">
                      {m.type}
                    </span>
                    <p className="font-semibold text-sm">{m.name}</p>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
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




// "use client";

// import { useState, useEffect } from "react";
// import Link from "next/link";
// import { createClient } from "@/utils/supabase/client";

// // Each mood maps directly onto one of the destination categories that
// // already exist in the destinations table (the same "All, Beach, Hill,
// // Heritage, River, Nature, Adventure" chips on the destinations explorer).
// // Reusing that exact taxonomy — rather than inventing new labels — is what
// // guarantees these moods actually match real data instead of matching
// // nothing.
// const MOODS = [
//   { key: "Beach", emoji: "🏖️", label: "Sun & Sand", description: "Beaches and coastal calm" },
//   { key: "Hill", emoji: "⛰️", label: "Up in the Hills", description: "Hill tracts and cool air" },
//   { key: "Heritage", emoji: "🏛️", label: "Steeped in History", description: "Heritage and historical sites" },
//   { key: "River", emoji: "🚤", label: "On the Water", description: "Rivers, boats, and waterways" },
//   { key: "Nature", emoji: "🌿", label: "Into the Wild", description: "Forests and natural landscapes" },
//   { key: "Adventure", emoji: "🧗", label: "Thrill Seeker", description: "Adventure activities and treks" },
// ];

// export default function MoodMatcherPage() {
//   const [allDestinations, setAllDestinations] = useState([]);
//   const [selectedMood, setSelectedMood] = useState(null);
//   const [loading, setLoading] = useState(true);

//   useEffect(() => {
//     async function loadDestinations() {
//       const supabase = createClient();
//       const { data } = await supabase.from("destinations").select("*");
//       setAllDestinations(data || []);
//       setLoading(false);
//     }
//     loadDestinations();
//   }, []);

//   // No extra database call per click — we already have every destination,
//   // so picking a mood just filters and sorts the list we already loaded.
//   const matches = selectedMood
//     ? allDestinations
//         .filter((d) => d.category === selectedMood)
//         .sort((a, b) => (b.rating || 0) - (a.rating || 0))
//     : [];

//   if (loading) {
//     return (
//       <div className="max-w-4xl mx-auto px-6 py-12 text-gray-600">
//         Loading...
//       </div>
//     );
//   }

//   return (
//     <div className="max-w-4xl mx-auto px-6 py-12">
//       <h1 className="text-3xl font-bold mb-1">Mood Matcher</h1>
//       <p className="text-gray-600 text-sm mb-6">
//         What kind of trip are you in the mood for?
//       </p>

//       <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-8">
//         {MOODS.map((mood) => (
//           <button
//             key={mood.key}
//             type="button"
//             onClick={() => setSelectedMood(mood.key)}
//             className={`text-left border rounded-xl p-4 transition ${
//               selectedMood === mood.key
//                 ? "bg-teal-600 border-teal-600 text-white"
//                 : "bg-white border-gray-200 hover:border-teal-300"
//             }`}
//           >
//             <p className="text-2xl mb-1">{mood.emoji}</p>
//             <p className="font-bold text-sm">{mood.label}</p>
//             <p
//               className={`text-xs ${
//                 selectedMood === mood.key ? "text-teal-100" : "text-gray-500"
//               }`}
//             >
//               {mood.description}
//             </p>
//           </button>
//         ))}
//       </div>

//       {selectedMood && (
//         <div>
//           <h2 className="text-xl font-bold mb-3">
//             Destinations for "{MOODS.find((m) => m.key === selectedMood)?.label}"
//           </h2>
//           {matches.length === 0 ? (
//             <p className="text-gray-400 text-sm">No matching destinations yet.</p>
//           ) : (
//             <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
//               {matches.map((dest) => (
//                 <Link
//                   key={dest.id}
//                   href={`/destinations/${dest.id}`}
//                   className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition"
//                 >
//                   <div className="h-32 bg-gray-100">
//                     {dest.image_url && (
//                       <img
//                         src={dest.image_url}
//                         alt={dest.name}
//                         className="w-full h-full object-cover"
//                       />
//                     )}
//                   </div>
//                   <div className="p-3">
//                     <p className="font-bold text-sm">{dest.name}</p>
//                     {dest.rating && (
//                       <p className="text-amber-500 text-xs">★ {dest.rating}</p>
//                     )}
//                   </div>
//                 </Link>
//               ))}
//             </div>
//           )}
//         </div>
//       )}
//     </div>
//   );
// }