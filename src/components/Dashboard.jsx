
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/utils/supabase/client";
import { DISTRICTS } from "@/lib/districts";
import Avatar from "@/components/Avatar";

const quickActions = [
  { label: "Plan with AI", href: "/plan" },
  { label: "Mood Matcher", href: "/mood" },
  { label: "Plan a New Trip", href: "/trips/new" },
  { label: "My Trips", href: "/trips" },
  { label: "Wishlist", href: "/wishlist" },
  { label: "Browse Packages", href: "/packages" },
  { label: "Create a Package", href: "/packages/new" },
  { label: "Explore Destinations", href: "/destinations" },
  { label: "Browse Hotels", href: "/hotels" },
  { label: "Browse Restaurants", href: "/restaurants" },
  { label: "Explore Places", href: "/places" },
  { label: "Friends", href: "/friends" },
  { label: "My Profile", href: "/profile" },
];

export default function Dashboard() {
  const router = useRouter();
  const [firstName, setFirstName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [tripCount, setTripCount] = useState(0);
  const [wishlistCount, setWishlistCount] = useState(0);
  const [loading, setLoading] = useState(true);

  // Location — district (dropdown) + area (free text within that district).
  const [currentDistrict, setCurrentDistrict] = useState("");
  const [currentArea, setCurrentArea] = useState("");
  const [editingLocation, setEditingLocation] = useState(false);
  const [districtInput, setDistrictInput] = useState("");
  const [areaInput, setAreaInput] = useState("");
  const [savingLocation, setSavingLocation] = useState(false);

  useEffect(() => {
    async function loadDashboard() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from("profiles")
        .select("first_name, current_district, current_area, avatar_url")
        .eq("id", user.id)
        .maybeSingle();

      if (!profile) {
        router.push("/complete-profile");
        return;
      }
      setFirstName(profile.first_name || "");
      setCurrentDistrict(profile.current_district || "");
      setCurrentArea(profile.current_area || "");
      setAvatarUrl(profile.avatar_url || "");

      const { data: trips } = await supabase
        .from("trips")
        .select("id")
        .eq("user_id", user.id);
      setTripCount(trips ? trips.length : 0);

      const { data: saved } = await supabase
        .from("wishlist")
        .select("id")
        .eq("user_id", user.id);
      setWishlistCount(saved ? saved.length : 0);

      setLoading(false);
    }
    loadDashboard();
  }, []);

  function startEditingLocation() {
    setDistrictInput(currentDistrict);
    setAreaInput(currentArea);
    setEditingLocation(true);
  }

  async function handleSaveLocation() {
    setSavingLocation(true);

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    await supabase
      .from("profiles")
      .update({
        current_district: districtInput || null,
        current_area: areaInput.trim() || null,
      })
      .eq("id", user.id);

    setCurrentDistrict(districtInput);
    setCurrentArea(areaInput.trim());
    setSavingLocation(false);
    setEditingLocation(false);
  }

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-6 py-12 text-gray-600">
        Loading your dashboard...
      </div>
    );
  }

  const hasLocation = currentDistrict !== "";
  const locationDisplay = currentArea
    ? `${currentArea}, ${currentDistrict}`
    : currentDistrict;

  return (
    <div className="max-w-6xl mx-auto px-6 py-12">
      {/* Greeting + location */}
      <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm mb-6">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            {avatarUrl && <Avatar name={firstName} url={avatarUrl} size={40} />}
            <h1 className="text-3xl font-bold">
              Welcome back{firstName ? `, ${firstName}` : ""}!
            </h1>
          </div>
          <Link
            href="/profile"
            className="text-teal-700 font-semibold text-sm"
          >
            Edit Profile
          </Link>
        </div>

        {editingLocation ? (
          <div className="flex items-center gap-2 flex-wrap mt-2">
            <select
              value={districtInput}
              onChange={(e) => setDistrictInput(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              <option value="">Select a district</option>
              {DISTRICTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={areaInput}
              onChange={(e) => setAreaInput(e.target.value)}
              placeholder="Specific area, e.g. Bashundhara"
              className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm flex-1 min-w-[160px] focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
            <button
              type="button"
              onClick={handleSaveLocation}
              disabled={savingLocation || !districtInput}
              className="bg-teal-600 hover:bg-teal-700 disabled:bg-gray-200 disabled:text-gray-400 text-white font-semibold px-4 py-1.5 rounded-full text-sm transition"
            >
              {savingLocation ? "Saving..." : "Save"}
            </button>
            <button
              type="button"
              onClick={() => setEditingLocation(false)}
              className="text-gray-500 text-sm px-2"
            >
              Cancel
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between flex-wrap gap-2">
            <p className="text-gray-600 text-sm">
              {hasLocation ? `📍 ${locationDisplay}` : "📍 Your location isn't set yet."}
            </p>
            <button
              type="button"
              onClick={startEditingLocation}
              className="text-teal-700 font-semibold text-sm"
            >
              {hasLocation ? "Update location" : "Set location"}
            </button>
          </div>
        )}
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
          <p className="text-gray-600 text-sm mb-1">My Trips</p>
          <p className="text-3xl font-bold text-teal-700">{tripCount}</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
          <p className="text-gray-600 text-sm mb-1">Saved Items</p>
          <p className="text-3xl font-bold text-teal-700">{wishlistCount}</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
          <p className="text-gray-600 text-sm mb-1">Not sure where to start?</p>
          <Link
            href="/mood"
            className="inline-block mt-1 bg-teal-600 hover:bg-teal-700 text-white font-semibold px-4 py-2 rounded-full transition text-sm"
          >
            Try Mood Matcher
          </Link>
        </div>
      </div>

      {/* Quick actions */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
        <h2 className="text-xl font-bold mb-3">Quick actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {quickActions.map((a) => (
            <Link
              key={a.href}
              href={a.href}
              className="block text-center bg-white hover:bg-teal-50 text-teal-700 font-semibold px-4 py-3 rounded-lg border border-teal-200 transition"
            >
              {a.label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}