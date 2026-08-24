
"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/utils/supabase/client";

const MODES = ["bus", "train", "launch", "flight"];

export default function TransportPage() {
  const [routes, setRoutes] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);

  const [fromFilter, setFromFilter] = useState("");
  const [toFilter, setToFilter] = useState("");
  const [modeFilter, setModeFilter] = useState("");

  useEffect(() => {
    async function loadData() {
      const supabase = createClient();

      const { data: destRows } = await supabase
        .from("destinations")
        .select("id, name")
        .order("name");
      setDestinations(destRows || []);

      const { data: routeRows } = await supabase
        .from("transport_options")
        .select("*");
      setRoutes(routeRows || []);

      setLoading(false);
    }
    loadData();
  }, []);

  
  function nameFor(destinationId) {
    return destinations.find((d) => d.id === destinationId)?.name || "Unknown";
  }

  const filteredRoutes = routes.filter((r) => {
    const matchesFrom =
      !fromFilter || r.from_destination_id === Number(fromFilter);
    const matchesTo = !toFilter || r.to_destination_id === Number(toFilter);
    const matchesMode = !modeFilter || r.mode === modeFilter;
    return matchesFrom && matchesTo && matchesMode;
  });

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-12 text-gray-600">
        Loading transport options...
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-6 py-12">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-1">Transport</h1>
        
        <p className="text-gray-600 text-sm">
          Ways to get between destinations, curated by our team.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-6">
        <select
          value={fromFilter}
          onChange={(e) => setFromFilter(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
        >
          <option value="">From anywhere</option>
          {destinations.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
        <select
          value={toFilter}
          onChange={(e) => setToFilter(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
        >
          <option value="">To anywhere</option>
          {destinations.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
        <select
          value={modeFilter}
          onChange={(e) => setModeFilter(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
        >
          <option value="">Any mode</option>
          {MODES.map((mode) => (
            <option key={mode} value={mode}>
              {mode.charAt(0).toUpperCase() + mode.slice(1)}
            </option>
          ))}
        </select>
      </div>

      
      {filteredRoutes.length === 0 ? (
        <div className="text-center py-16 text-gray-500">
          <p>No transport options match your filters yet.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredRoutes.map((r) => (
            <div
              key={r.id}
              className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm flex items-center justify-between flex-wrap gap-3"
            >
              <div>
                <p className="font-bold">
                  {nameFor(r.from_destination_id)} → {nameFor(r.to_destination_id)}
                </p>
                <p className="text-gray-500 text-sm">
                  {r.operator_name}
                  {r.duration_text && ` · ${r.duration_text}`}
                </p>
              </div>
              <div className="flex items-center gap-3">
                {r.mode && (
                  <span className="bg-teal-50 text-teal-700 text-xs font-semibold px-3 py-1 rounded-full capitalize">
                    {r.mode}
                  </span>
                )}
                {(r.price_min || r.price_max) && (
                  <span className="text-sm font-semibold text-gray-700">
                    ৳{r.price_min}–{r.price_max}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}