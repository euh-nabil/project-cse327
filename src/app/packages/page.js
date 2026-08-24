"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { createClient } from "@/utils/supabase/client";
import { STYLE_TAGS } from "@/lib/packageTags";

export default function PackagesPage() {
  const [packages, setPackages] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [myId, setMyId] = useState(null);
  const [loading, setLoading] = useState(true);

  const [searchText, setSearchText] = useState("");
  const [destinationFilter, setDestinationFilter] = useState("");
  const [tagFilter, setTagFilter] = useState("");
  const [onlyMine, setOnlyMine] = useState(false);

  useEffect(() => {
    async function loadData() {
      const supabase = createClient();

      const {
        data: { user },
      } = await supabase.auth.getUser();
      setMyId(user ? user.id : null);

      const { data: pkgRows } = await supabase
        .from("packages")
        .select("*, destinations(name)")
        .eq("is_public", true)
        .order("created_at", { ascending: false });
      setPackages(pkgRows || []);

      const { data: destRows } = await supabase
        .from("destinations")
        .select("id, name")
        .order("name");
      setDestinations(destRows || []);

      setLoading(false);
    }
    loadData();
  }, []);

  const filteredPackages = packages.filter((pkg) => {
    const matchesSearch = pkg.title
      .toLowerCase()
      .includes(searchText.toLowerCase());
    const matchesDestination =
      !destinationFilter || pkg.destination_id === Number(destinationFilter);
    const matchesTag = !tagFilter || (pkg.style_tags || []).includes(tagFilter);
    const matchesMine = !onlyMine || pkg.creator_id === myId;
    return matchesSearch && matchesDestination && matchesTag && matchesMine;
  });

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-6 py-12 text-gray-600">
        Loading packages...
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-6 py-12">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-bold mb-1">Packages</h1>
          <p className="text-gray-600 text-sm">
            Ready-made plans from other travellers — clone one to make it your
            own trip.
          </p>
        </div>
        <Link
          href="/packages/new"
          className="bg-teal-600 hover:bg-teal-700 text-white font-semibold px-5 py-2 rounded-full transition"
        >
          + Create a Package
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-3 mb-6">
        <input
          type="text"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          placeholder="Search packages..."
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
          value={tagFilter}
          onChange={(e) => setTagFilter(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
        >
          <option value="">Any style</option>
          {STYLE_TAGS.map((tag) => (
            <option key={tag} value={tag}>
              {tag.charAt(0).toUpperCase() + tag.slice(1)}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-sm text-gray-700">
          <input
            type="checkbox"
            checked={onlyMine}
            onChange={(e) => setOnlyMine(e.target.checked)}
            className="rounded border-gray-300 text-teal-600 focus:ring-teal-500"
          />
          Only my packages
        </label>
      </div>

      {filteredPackages.length === 0 ? (
        <div className="text-center py-16 text-gray-500">
          <p className="mb-2">No public packages match your filters yet.</p>
          <Link href="/packages/new" className="text-teal-700 font-semibold">
            Create the first one →
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredPackages.map((pkg) => (
            <Link
              key={pkg.id}
              href={`/packages/${pkg.id}`}
              className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition"
            >
              <div className="h-40 bg-gray-100">
                {pkg.cover_image_url && (
                  <img
                    src={pkg.cover_image_url}
                    alt={pkg.title}
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
              <div className="p-4">
                <h3 className="font-bold mb-1">{pkg.title}</h3>
                <p className="text-gray-500 text-sm mb-2">
                  {pkg.destinations?.name || "Unknown destination"}
                </p>
                {pkg.style_tags && pkg.style_tags.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {pkg.style_tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="inline-block bg-teal-50 text-teal-700 text-xs font-semibold px-2 py-1 rounded-full capitalize"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}