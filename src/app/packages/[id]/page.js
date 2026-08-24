
"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/utils/supabase/client";
import WishlistButton from "@/components/WishlistButton";
import ReviewSection from "@/components/ReviewSection";

export default function PackageDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [pkg, setPkg] = useState(null);
  const [days, setDays] = useState([]);
  const [creatorName, setCreatorName] = useState("");
  const [currentUserId, setCurrentUserId] = useState(null);
  const [loading, setLoading] = useState(true);

  // Clone-to-trip form
  const [showCloneForm, setShowCloneForm] = useState(false);
  const [cloneStartDate, setCloneStartDate] = useState("");
  const [cloning, setCloning] = useState(false);
  const [cloneError, setCloneError] = useState("");

  useEffect(() => {
    async function loadPackage() {
      const supabase = createClient();

      const {
        data: { user },
      } = await supabase.auth.getUser();
      setCurrentUserId(user ? user.id : null);

      const { data: pkgRow } = await supabase
        .from("packages")
        .select("*, destinations(name)")
        .eq("id", id)
        .maybeSingle();
      setPkg(pkgRow);

      if (pkgRow) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("first_name, last_name")
          .eq("id", pkgRow.creator_id)
          .maybeSingle();
        if (profile) {
          setCreatorName(
            `${profile.first_name || ""} ${profile.last_name || ""}`.trim()
          );
        }

        const { data: dayRows } = await supabase
          .from("package_days")
          .select("*")
          .eq("package_id", pkgRow.id)
          .order("day_number");

        const dayIds = (dayRows || []).map((d) => d.id);
        let itemRows = [];
        if (dayIds.length > 0) {
          const { data } = await supabase
            .from("package_day_items")
            .select("*")
            .in("package_day_id", dayIds)
            .order("position");
          itemRows = data || [];
        }

        const daysWithItems = (dayRows || []).map((day) => ({
          ...day,
          items: itemRows.filter((item) => item.package_day_id === day.id),
        }));

        setDays(daysWithItems);
      }

      setLoading(false);
    }
    loadPackage();
  }, [id]);

  
  async function handleClone() {
    if (!cloneStartDate) {
      setCloneError("Please choose a start date.");
      return;
    }
    setCloneError("");
    setCloning(true);

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      return;
    }

    const start = new Date(cloneStartDate);
    const end = new Date(start);
    end.setDate(end.getDate() + (days.length - 1));
    const endDateStr = end.toISOString().split("T")[0];

    const { data: newTrip, error: tripError } = await supabase
      .from("trips")
      .insert({
        user_id: user.id,
        title: pkg.title,
        description: pkg.description,
        destination_id: pkg.destination_id,
        starting_point: pkg.starting_point,
        start_date: cloneStartDate,
        end_date: endDateStr,
      })
      .select()
      .single();

    if (tripError) {
      console.error("Clone failed at step 1 (creating trip):", tripError);
      setCloneError("Something went wrong cloning this package. Please try again.");
      setCloning(false);
      return;
    }

    // 2) Copy every day...
    const dayRows = days.map((day) => ({
      trip_id: newTrip.id,
      day_number: day.day_number,
      title: day.title,
      note: day.note,
    }));

    const { data: newDays, error: daysError } = await supabase
      .from("trip_days")
      .insert(dayRows)
      .select();

    if (daysError) {
      console.error("Clone failed at step 2 (creating days):", daysError);
      setCloneError("Something went wrong cloning this package. Please try again.");
      setCloning(false);
      return;
    }

    const itemRows = [];
    days.forEach((day) => {
      const savedDay = newDays.find((d) => d.day_number === day.day_number);
      day.items.forEach((item, index) => {
        itemRows.push({
          trip_day_id: savedDay.id,
          position: index,
          item_type: item.item_type,
          reference_id: item.reference_id,
          label: item.label,
          start_time: item.start_time,
          cost: item.cost,
          category: item.category,
          note: item.note,
        });
      });
    });

    if (itemRows.length > 0) {
      const { error: itemsError } = await supabase
        .from("trip_day_items")
        .insert(itemRows);

      if (itemsError) {
        console.error("Clone failed at step 3 (creating items):", itemsError);
        setCloneError("Something went wrong cloning this package. Please try again.");
        setCloning(false);
        return;
      }
    }

    setCloning(false);
    router.push(`/trips/${newTrip.id}`);
  }

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-12 text-gray-600">
        Loading...
      </div>
    );
  }

  if (!pkg) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-12">
        <p className="text-gray-600 mb-3">This package couldn't be found.</p>
        <Link href="/packages" className="text-teal-700 font-semibold">
          ← Back to Packages
        </Link>
      </div>
    );
  }

  const isOwner = currentUserId === pkg.creator_id;

  const allItems = [];
  days.forEach((day) => day.items.forEach((item) => allItems.push(item)));
  const totalCost = allItems.reduce(
    (sum, item) => sum + (Number(item.cost) || 0),
    0
  );

  return (
    <div className="max-w-3xl mx-auto px-6 py-12">
      <Link href="/packages" className="text-teal-700 text-sm font-semibold">
        ← Back to Packages
      </Link>

      {/* Cover image */}
      {pkg.cover_image_url && (
        <div className="h-56 bg-gray-100 rounded-xl mt-4 mb-6 overflow-hidden">
          <img
            src={pkg.cover_image_url}
            alt={pkg.title}
            className="w-full h-full object-cover"
          />
        </div>
      )}

      <div className="mt-4 mb-6">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <h1 className="text-3xl font-bold mb-1">{pkg.title}</h1>
            <p className="text-gray-600 text-sm">
              {pkg.destinations?.name || "Unknown destination"} · {days.length}{" "}
              day{days.length === 1 ? "" : "s"}
              {creatorName && (
                <>
                  {" · by "}
                  <Link
                    href={`/users/${pkg.creator_id}`}
                    className="hover:text-teal-700 font-semibold"
                  >
                    {creatorName}
                  </Link>
                </>
              )}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {!pkg.is_public && (
              <span className="bg-gray-100 text-gray-500 text-xs font-semibold px-3 py-1 rounded-full">
                Private
              </span>
            )}
            {/* Edit is only shown to the package's own creator. */}
            {isOwner && (
              <Link
                href={`/packages/${pkg.id}/edit`}
                className="bg-teal-600 hover:bg-teal-700 text-white font-semibold px-4 py-1.5 rounded-full text-sm transition"
              >
                Edit
              </Link>
            )}
          </div>
        </div>

        {pkg.style_tags && pkg.style_tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-3">
            {pkg.style_tags.map((tag) => (
              <span
                key={tag}
                className="bg-teal-50 text-teal-700 text-xs font-semibold px-3 py-1 rounded-full capitalize"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        {pkg.description && (
          <p className="text-gray-700 mt-4 leading-relaxed">{pkg.description}</p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-2">
          {/* Budget */}
          <div className="bg-teal-50 border border-teal-200 rounded-xl p-4 mb-6">
            <p className="text-sm text-teal-800 font-semibold">
              Estimated total: ৳{totalCost.toLocaleString()} per person
            </p>
          </div>

          <div className="space-y-4">
            {days.map((day) => (
              <div
                key={day.id}
                className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm"
              >
                <h3 className="font-bold text-lg mb-1">{day.title}</h3>
                {day.note && (
                  <p className="text-gray-500 text-sm mb-2">{day.note}</p>
                )}

                {day.items.length === 0 ? (
                  <p className="text-gray-400 text-sm italic">
                    No items planned yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {day.items.map((item) => (
                      <div
                        key={item.id}
                        className="bg-gray-50 border border-gray-200 rounded-lg px-3 py-2"
                      >
                        <p className="text-sm font-semibold">
                          {item.start_time && (
                            <span className="text-gray-400 font-normal mr-2">
                              {item.start_time}
                            </span>
                          )}
                          {item.label}
                        </p>
                        <p className="text-xs text-gray-500 capitalize">
                          {item.category}
                          {item.cost
                            ? ` · ৳${Number(item.cost).toLocaleString()}`
                            : ""}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="mt-8 pt-6 border-t border-gray-200">
            <h2 className="text-xl font-bold mb-4">Reviews</h2>
            <ReviewSection entityType="package" entityId={pkg.id} />
          </div>
        </div>

        {/* Side action panel */}
        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm h-fit space-y-3">
          <WishlistButton entityType="package" entityId={pkg.id} />

          {showCloneForm ? (
            <div className="border border-teal-200 rounded-lg p-3 bg-teal-50">
              <p className="text-sm font-semibold mb-2">Choose a start date</p>
              <input
                type="date"
                value={cloneStartDate}
                onChange={(e) => setCloneStartDate(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm mb-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
              {cloneError && (
                <p className="text-red-600 text-xs mb-2">{cloneError}</p>
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleClone}
                  disabled={cloning}
                  className="flex-1 bg-teal-600 hover:bg-teal-700 disabled:bg-teal-300 text-white font-semibold px-3 py-1.5 rounded-full text-sm transition"
                >
                  {cloning ? "Cloning..." : "Confirm & Clone"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowCloneForm(false)}
                  className="text-gray-500 text-sm px-3 py-1.5"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowCloneForm(true)}
              className="w-full bg-white border border-teal-200 text-teal-700 font-semibold px-4 py-2 rounded-full text-sm hover:bg-teal-50 transition"
            >
              Clone to a Trip
            </button>
          )}
        </div>
      </div>
    </div>
  );
}