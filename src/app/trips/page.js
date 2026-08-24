
"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { createClient } from "@/utils/supabase/client";

const STATUS_FILTERS = ["all", "upcoming", "ongoing", "completed"];

const STATUS_LABELS = {
  upcoming: "Upcoming",
  ongoing: "Ongoing",
  completed: "Completed",
};

const STATUS_COLORS = {
  upcoming: "bg-teal-50 text-teal-700",
  ongoing: "bg-amber-50 text-amber-700",
  completed: "bg-gray-100 text-gray-500",
};


function getTripStatus(trip) {
  const today = new Date().toISOString().split("T")[0];
  if (trip.end_date < today) return "completed";
  if (trip.start_date > today) return "upcoming";
  return "ongoing";
}

export default function TripsPage() {
  const [viewMode, setViewMode] = useState("mine");

  const [myId, setMyId] = useState(null);
  const [myTrips, setMyTrips] = useState([]); 
  const [publicTrips, setPublicTrips] = useState([]); 
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");

  useEffect(() => {
    async function loadTrips() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      setMyId(user.id);

      // Trips I own.
      const { data: ownedTrips } = await supabase
        .from("trips")
        .select("*, destinations(name)")
        .eq("user_id", user.id);

      // Trips I've joined as a participant.
      const { data: myParticipation } = await supabase
        .from("trip_participants")
        .select("trip_id")
        .eq("user_id", user.id);

      const joinedTripIds = (myParticipation || []).map((p) => p.trip_id);
      let joinedTrips = [];
      if (joinedTripIds.length > 0) {
        const { data } = await supabase
          .from("trips")
          .select("*, destinations(name)")
          .in("id", joinedTripIds);
        joinedTrips = data || [];
      }

      
      const combined = [
        ...(ownedTrips || []).map((t) => ({ ...t, myRole: "organizer" })),
        ...joinedTrips.map((t) => ({ ...t, myRole: "participant" })),
      ];
      combined.sort((a, b) => (a.start_date < b.start_date ? -1 : 1));
      setMyTrips(combined);

      

      const { data: allPublic } = await supabase
        .from("trips")
        .select("*, destinations(name)")
        .eq("is_public", true)
        .neq("user_id", user.id)
        .order("start_date");

      const publicRows = allPublic || [];

      
      const publicTripIds = publicRows.map((t) => t.id);
      const countByTrip = {};
      if (publicTripIds.length > 0) {
        const { data: allParticipants } = await supabase
          .from("trip_participants")
          .select("trip_id, status")
          .in("trip_id", publicTripIds)
          .eq("status", "joined");
        (allParticipants || []).forEach((p) => {
          countByTrip[p.trip_id] = (countByTrip[p.trip_id] || 0) + 1;
        });
      }

      setPublicTrips(
        publicRows.map((t) => ({ ...t, joinedCount: countByTrip[t.id] || 0 }))
      );

      setLoading(false);
    }
    loadTrips();
  }, []);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-12 text-gray-600">
        Loading your trips...
      </div>
    );
  }

  const filteredMyTrips = myTrips.filter((trip) => {
    if (statusFilter === "all") return true;
    return getTripStatus(trip) === statusFilter;
  });

  return (
    <div className="max-w-4xl mx-auto px-6 py-12">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-bold mb-1">Trips</h1>
          <p className="text-gray-600 text-sm">
            {viewMode === "mine"
              ? "Trips you've created or joined."
              : "Public group trips you could join."}
          </p>
        </div>
        <Link
          href="/trips/new"
          className="bg-teal-600 hover:bg-teal-700 text-white font-semibold px-5 py-2 rounded-full transition"
        >
          + Plan a New Trip
        </Link>
      </div>

      {/* View mode tabs */}
      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setViewMode("mine")}
          className={`px-4 py-1.5 rounded-full text-sm font-semibold transition ${
            viewMode === "mine"
              ? "bg-teal-600 text-white"
              : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"
          }`}
        >
          My Trips
        </button>
        <button
          onClick={() => setViewMode("explore")}
          className={`px-4 py-1.5 rounded-full text-sm font-semibold transition ${
            viewMode === "explore"
              ? "bg-teal-600 text-white"
              : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"
          }`}
        >
          Explore Public Trips
        </button>
      </div>

      {viewMode === "mine" ? (
        <>
          {/* Status filter chips */}
          <div className="flex gap-2 mb-6">
            {STATUS_FILTERS.map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`px-4 py-1.5 rounded-full text-sm font-semibold transition ${
                  statusFilter === status
                    ? "bg-teal-600 text-white"
                    : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"
                }`}
              >
                {status === "all" ? "All" : STATUS_LABELS[status]}
              </button>
            ))}
          </div>

          {filteredMyTrips.length === 0 ? (
            <div className="text-center py-16 text-gray-500">
              <p className="mb-2">No trips here yet.</p>
              <Link href="/trips/new" className="text-teal-700 font-semibold">
                Plan your first trip →
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredMyTrips.map((trip) => {
                const status = getTripStatus(trip);
                return (
                  <Link
                    key={trip.id}
                    href={`/trips/${trip.id}`}
                    className="block bg-white border border-gray-200 rounded-xl p-4 shadow-sm hover:shadow-md transition"
                  >
                    <div className="flex items-center justify-between gap-3 flex-wrap">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-bold">{trip.title}</p>
                          <span className="bg-gray-100 text-gray-500 text-xs font-semibold px-2 py-0.5 rounded-full">
                            {trip.myRole === "organizer" ? "Organizer" : "Joined"}
                          </span>
                        </div>
                        <p className="text-gray-500 text-sm">
                          {trip.destinations?.name || "Unknown destination"} ·{" "}
                          {trip.start_date} → {trip.end_date}
                        </p>
                      </div>
                      <span
                        className={`text-xs font-semibold px-3 py-1 rounded-full ${STATUS_COLORS[status]}`}
                      >
                        {STATUS_LABELS[status]}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </>
      ) : (
        <>
          {publicTrips.length === 0 ? (
            <div className="text-center py-16 text-gray-500">
              <p>No public trips to join right now.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {publicTrips.map((trip) => (
                <Link
                  key={trip.id}
                  href={`/trips/${trip.id}`}
                  className="block bg-white border border-gray-200 rounded-xl p-4 shadow-sm hover:shadow-md transition"
                >
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div>
                      <p className="font-bold">{trip.title}</p>
                      <p className="text-gray-500 text-sm">
                        {trip.destinations?.name || "Unknown destination"} ·{" "}
                        {trip.start_date} → {trip.end_date}
                      </p>
                    </div>
                    <span className="text-teal-700 text-xs font-semibold px-3 py-1 rounded-full bg-teal-50">
                      {trip.joinedCount}
                      {trip.capacity ? ` of ${trip.capacity}` : ""} joined
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}