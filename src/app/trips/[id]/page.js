
"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/utils/supabase/client";
import { createNotification } from "@/lib/notifications";
import TripDiscussion from "@/components/TripDiscussion";

export default function TripDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [trip, setTrip] = useState(null);
  const [days, setDays] = useState([]); 
  const [myId, setMyId] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [participantNames, setParticipantNames] = useState({});
  const [friends, setFriends] = useState([]); 
  const [selectedFriendId, setSelectedFriendId] = useState("");
  const [groups, setGroups] = useState([]);
  const [newGroupName, setNewGroupName] = useState("");
  const [loading, setLoading] = useState(true);
  const [converting, setConverting] = useState(false);
  const [joining, setJoining] = useState(false);
  const [inviting, setInviting] = useState(false);

  
  async function loadTrip() {
    const supabase = createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();
    setMyId(user ? user.id : null);

    const { data: tripRow } = await supabase
      .from("trips")
      .select("*, destinations(name)")
      .eq("id", id)
      .maybeSingle();
    setTrip(tripRow);

    if (tripRow) {
      const { data: dayRows } = await supabase
        .from("trip_days")
        .select("*")
        .eq("trip_id", tripRow.id)
        .order("day_number");

      const dayIds = (dayRows || []).map((d) => d.id);
      let itemRows = [];
      if (dayIds.length > 0) {
        const { data } = await supabase
          .from("trip_day_items")
          .select("*")
          .in("trip_day_id", dayIds)
          .order("position");
        itemRows = data || [];
      }

      const daysWithItems = (dayRows || []).map((day) => ({
        ...day,
        items: itemRows.filter((item) => item.trip_day_id === day.id),
      }));
      setDays(daysWithItems);

      const { data: participantRows } = await supabase
        .from("trip_participants")
        .select("*")
        .eq("trip_id", tripRow.id);
      const rows = participantRows || [];
      setParticipants(rows);

      const participantIds = rows.map((p) => p.user_id);
      if (participantIds.length > 0) {
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, first_name, last_name")
          .in("id", participantIds);
        const map = {};
        (profiles || []).forEach((p) => {
          map[p.id] = `${p.first_name || ""} ${p.last_name || ""}`.trim();
        });
        setParticipantNames(map);
      }

      
      const { data: groupRows } = await supabase
        .from("trip_groups")
        .select("*")
        .eq("trip_id", tripRow.id)
        .order("created_at");
      setGroups(groupRows || []);

      
      if (user) {
        const { data: myFriendships } = await supabase
          .from("friendships")
          .select("*")
          .eq("status", "accepted")
          .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`);

        const friendIds = (myFriendships || []).map((f) =>
          f.requester_id === user.id ? f.addressee_id : f.requester_id
        );
        let friendProfiles = [];
        if (friendIds.length > 0) {
          const { data } = await supabase
            .from("profiles")
            .select("id, first_name, last_name")
            .in("id", friendIds);
          friendProfiles = data || [];
        }
        setFriends(friendProfiles);
      }
    }

    setLoading(false);
  }

  useEffect(() => {
    loadTrip();
  }, [id]);

  
  async function handleConvertToPackage() {
    const confirmed = window.confirm(
      "Create a package template from this trip? You can edit it and publish it afterward."
    );
    if (!confirmed) return;

    setConverting(true);

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      return;
    }

    const { data: newPackage, error: pkgError } = await supabase
      .from("packages")
      .insert({
        creator_id: user.id,
        title: trip.title,
        description: trip.description,
        destination_id: trip.destination_id,
        starting_point: trip.starting_point,
        style_tags: [],
        is_public: false,
      })
      .select()
      .single();

    if (pkgError) {
      alert("Something went wrong converting this trip. Please try again.");
      setConverting(false);
      return;
    }

    const dayRows = days.map((day) => ({
      package_id: newPackage.id,
      day_number: day.day_number,
      title: day.title,
      note: day.note,
    }));

    const { data: newDays, error: daysError } = await supabase
      .from("package_days")
      .insert(dayRows)
      .select();

    if (daysError) {
      alert("Something went wrong converting this trip. Please try again.");
      setConverting(false);
      return;
    }

    const itemRows = [];
    days.forEach((day) => {
      const savedDay = newDays.find((d) => d.day_number === day.day_number);
      day.items.forEach((item, index) => {
        itemRows.push({
          package_day_id: savedDay.id,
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
        .from("package_day_items")
        .insert(itemRows);

      if (itemsError) {
        alert("Something went wrong converting this trip. Please try again.");
        setConverting(false);
        return;
      }
    }

    setConverting(false);
    router.push(`/packages/${newPackage.id}`);
  }

  
  async function handleJoin() {
    setJoining(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      return;
    }

    const { error } = await supabase.from("trip_participants").insert({
      trip_id: trip.id,
      user_id: user.id,
      status: "joined",
    });

    if (!error) {
      const { data: myProfile } = await supabase
        .from("profiles")
        .select("first_name, last_name")
        .eq("id", user.id)
        .maybeSingle();
      const myName = myProfile
        ? `${myProfile.first_name || ""} ${myProfile.last_name || ""}`.trim()
        : "Someone";

      await createNotification(
        supabase,
        trip.user_id,
        "trip_joined",
        trip.id,
        `${myName} joined your trip "${trip.title}"`
      );
    }

    setJoining(false);
    loadTrip();
  }

  async function handleLeave() {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    await supabase
      .from("trip_participants")
      .delete()
      .eq("trip_id", trip.id)
      .eq("user_id", user.id);
    loadTrip();
  }

  
  async function handleRemoveParticipant(userId) {
    const supabase = createClient();
    await supabase
      .from("trip_participants")
      .delete()
      .eq("trip_id", trip.id)
      .eq("user_id", userId);
    loadTrip();
  }

  
  async function handleAddGroup() {
    if (!newGroupName.trim()) return;
    const supabase = createClient();
    await supabase
      .from("trip_groups")
      .insert({ trip_id: trip.id, name: newGroupName.trim() });
    setNewGroupName("");
    loadTrip();
  }

  
  async function handleRemoveGroup(groupId) {
    const supabase = createClient();
    await supabase.from("trip_groups").delete().eq("id", groupId);
    loadTrip();
  }

  
  async function handleAssignGroup(participantUserId, groupId) {
    const supabase = createClient();
    await supabase
      .from("trip_participants")
      .update({ group_id: groupId || null })
      .eq("trip_id", trip.id)
      .eq("user_id", participantUserId);
    loadTrip();
  }

  
  async function handleAcceptInvite(participationId) {
    const supabase = createClient();
    await supabase
      .from("trip_participants")
      .update({ status: "joined" })
      .eq("id", participationId);
    loadTrip();
  }

  
  async function handleDeclineInvite(participationId) {
    const supabase = createClient();
    await supabase.from("trip_participants").delete().eq("id", participationId);
    loadTrip();
  }

  
  async function handleInvite() {
    if (!selectedFriendId) return;
    setInviting(true);

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { data: newParticipant, error } = await supabase
      .from("trip_participants")
      .insert({ trip_id: trip.id, user_id: selectedFriendId, status: "invited" })
      .select()
      .single();

    if (!error && newParticipant) {
      const { data: myProfile } = await supabase
        .from("profiles")
        .select("first_name, last_name")
        .eq("id", user.id)
        .maybeSingle();
      const myName = myProfile
        ? `${myProfile.first_name || ""} ${myProfile.last_name || ""}`.trim()
        : "Someone";

      await createNotification(
        supabase,
        selectedFriendId,
        "trip_invite",
        trip.id,
        `${myName} invited you to "${trip.title}"`
      );
    }

    setSelectedFriendId("");
    setInviting(false);
    loadTrip();
  }

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-12 text-gray-600">
        Loading...
      </div>
    );
  }

  if (!trip) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-12">
        <p className="text-gray-600 mb-3">This trip couldn't be found.</p>
        <Link href="/" className="text-teal-700 font-semibold">
          ← Back to Dashboard
        </Link>
      </div>
    );
  }

  const isOwner = myId === trip.user_id;
  const myParticipation = participants.find((p) => p.user_id === myId);
  const isJoined = myParticipation?.status === "joined";
  const isInvited = myParticipation?.status === "invited";

  
  const joinedParticipants = participants.filter((p) => p.status === "joined");
  const isFull =
    trip.capacity !== null &&
    trip.capacity !== undefined &&
    joinedParticipants.length >= trip.capacity;
  const seatsRemaining = trip.capacity
    ? trip.capacity - joinedParticipants.length
    : null;
  const canJoin = trip.is_public && !isOwner && !myParticipation && !isFull;

  
  const inviteCandidates = friends.filter(
    (f) => !participants.some((p) => p.user_id === f.id)
  );

  
  const allItems = [];
  days.forEach((day) => day.items.forEach((item) => allItems.push(item)));
  const totalCost = allItems.reduce(
    (sum, item) => sum + (Number(item.cost) || 0),
    0
  );
  const costByCategory = {};
  allItems.forEach((item) => {
    const cat = item.category || "other";
    costByCategory[cat] = (costByCategory[cat] || 0) + (Number(item.cost) || 0);
  });

  
  const headcount = joinedParticipants.length + 1; // +1 for the organizer
  const groupTotal = totalCost * headcount;

  return (
    <div className="max-w-3xl mx-auto px-6 py-12">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <Link href="/trips" className="text-teal-700 text-sm font-semibold">
          ← Back to My Trips
        </Link>
        {isOwner && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleConvertToPackage}
              disabled={converting}
              className="bg-white border border-teal-200 text-teal-700 font-semibold px-4 py-1.5 rounded-full text-sm hover:bg-teal-50 transition disabled:opacity-50"
            >
              {converting ? "Converting..." : "Convert to Package"}
            </button>
            <Link
              href={`/trips/${trip.id}/edit`}
              className="bg-teal-600 hover:bg-teal-700 text-white font-semibold px-4 py-1.5 rounded-full text-sm transition"
            >
              Edit Trip
            </Link>
          </div>
        )}
      </div>

      <div className="mt-4 mb-6">
        <div className="flex items-center gap-2 flex-wrap">
          <h1 className="text-3xl font-bold">{trip.title}</h1>
          {trip.is_public && (
            <span className="bg-teal-50 text-teal-700 text-xs font-semibold px-3 py-1 rounded-full">
              Public Trip
            </span>
          )}
        </div>
        <p className="text-gray-600 text-sm">
          {trip.destinations?.name || "Unknown destination"} · {trip.start_date} →{" "}
          {trip.end_date}
          {trip.starting_point && ` · from ${trip.starting_point}`}
        </p>
        {trip.description && (
          <p className="text-gray-700 mt-3">{trip.description}</p>
        )}
      </div>

      {/* An invite waiting for me to respond to */}
      {isInvited && (
        <div className="bg-teal-50 border border-teal-200 rounded-xl p-4 mb-6 flex items-center justify-between flex-wrap gap-3">
          <p className="text-sm text-teal-800 font-semibold">
            You've been invited to this trip.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => handleAcceptInvite(myParticipation.id)}
              className="bg-teal-600 hover:bg-teal-700 text-white font-semibold px-4 py-1.5 rounded-full text-sm transition"
            >
              Accept
            </button>
            <button
              type="button"
              onClick={() => handleDeclineInvite(myParticipation.id)}
              className="text-gray-500 text-sm px-2"
            >
              Decline
            </button>
          </div>
        </div>
      )}

      {/* Group trip: participants + joining + inviting */}
      {(trip.is_public || isOwner) && (
        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm mb-6">
          <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
            <div>
              <p className="font-bold">
                {joinedParticipants.length}
                {trip.capacity ? ` of ${trip.capacity}` : ""} joined
              </p>
              {trip.capacity && (
                <p className="text-gray-500 text-sm">
                  {isFull
                    ? "Full"
                    : `${seatsRemaining} seat${seatsRemaining === 1 ? "" : "s"} left`}
                </p>
              )}
            </div>

            {canJoin && (
              <button
                type="button"
                onClick={handleJoin}
                disabled={joining}
                className="bg-teal-600 hover:bg-teal-700 disabled:bg-teal-300 text-white font-semibold px-4 py-2 rounded-full text-sm transition"
              >
                {joining ? "Joining..." : "Count Me In"}
              </button>
            )}
            {isJoined && (
              <button
                type="button"
                onClick={handleLeave}
                className="text-red-600 hover:text-red-700 font-semibold text-sm"
              >
                Leave Trip
              </button>
            )}
            {isFull && !myParticipation && !isOwner && (
              <span className="bg-gray-100 text-gray-500 text-xs font-semibold px-3 py-1 rounded-full">
                Full
              </span>
            )}
          </div>

          {trip.contact_details && (
            <p className="text-gray-600 text-sm mb-3">
              📞 Contact: {trip.contact_details}
            </p>
          )}

          
          {isOwner && (
            <div className="pt-3 border-t border-gray-200 mb-3">
              <p className="text-xs font-semibold text-gray-500 mb-2">
                Groups{" "}
                <span className="font-normal text-gray-400">
                  (for large trips — e.g. cars, rooms)
                </span>
              </p>
              {groups.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-2">
                  {groups.map((g) => (
                    <span
                      key={g.id}
                      className="bg-teal-50 border border-teal-200 rounded-full pl-3 pr-2 py-1 text-xs flex items-center gap-1"
                    >
                      {g.name}
                      <button
                        type="button"
                        onClick={() => handleRemoveGroup(g.id)}
                        className="text-teal-400 hover:text-red-600"
                      >
                        ✕
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  placeholder="e.g. Car 1, Room A"
                  className="flex-1 border border-gray-300 rounded-lg px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
                <button
                  type="button"
                  onClick={handleAddGroup}
                  className="bg-teal-600 hover:bg-teal-700 text-white font-semibold px-3 py-1 rounded-full text-xs transition"
                >
                  + Add Group
                </button>
              </div>
            </div>
          )}

          {participants.length > 0 && (
            <div className="space-y-1 mb-3">
              {participants.map((p) => (
                <div key={p.id} className="flex items-center gap-2 flex-wrap">
                  <span className="bg-gray-50 border border-gray-200 rounded-full pl-3 pr-2 py-1 text-xs flex items-center gap-1">
                    {participantNames[p.user_id] || "A traveller"}
                    {p.status === "invited" && (
                      <span className="text-gray-400">(invited)</span>
                    )}
                    {isOwner && (
                      <button
                        type="button"
                        onClick={() => handleRemoveParticipant(p.user_id)}
                        className="text-gray-400 hover:text-red-600"
                      >
                        ✕
                      </button>
                    )}
                  </span>
                  {isOwner && groups.length > 0 ? (
                    <select
                      value={p.group_id || ""}
                      onChange={(e) => handleAssignGroup(p.user_id, e.target.value)}
                      className="border border-gray-300 rounded-full px-2 py-0.5 text-xs bg-white"
                    >
                      <option value="">No group</option>
                      {groups.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    p.group_id && (
                      <span className="text-gray-400 text-xs">
                        {groups.find((g) => g.id === p.group_id)?.name}
                      </span>
                    )
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Invite a friend — organizer only, works for public or private trips */}
          {isOwner && (
            <div className="flex gap-2 pt-3 border-t border-gray-200">
              <select
                value={selectedFriendId}
                onChange={(e) => setSelectedFriendId(e.target.value)}
                className="flex-1 border border-gray-300 rounded-lg px-3 py-1.5 text-sm bg-white"
              >
                <option value="">
                  {inviteCandidates.length === 0
                    ? "No friends left to invite"
                    : "Invite a friend..."}
                </option>
                {inviteCandidates.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.first_name} {f.last_name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleInvite}
                disabled={!selectedFriendId || inviting}
                className="bg-teal-600 hover:bg-teal-700 disabled:bg-gray-200 disabled:text-gray-400 text-white font-semibold px-4 py-1.5 rounded-full text-sm transition"
              >
                {inviting ? "Inviting..." : "Invite"}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Budget */}
      <div className="bg-teal-50 border border-teal-200 rounded-xl p-4 mb-6">
        <p className="text-sm text-teal-800 font-semibold mb-2">
          Estimated total: ৳{totalCost.toLocaleString()} per person
        </p>
        <div className="flex flex-wrap gap-3 text-xs text-teal-700 mb-2">
          {Object.entries(costByCategory).map(([cat, amount]) => (
            <span key={cat} className="capitalize">
              {cat}: ৳{amount.toLocaleString()}
            </span>
          ))}
        </div>
        {trip.target_budget && (
          <p className="text-xs text-teal-700">
            Target budget: ৳{Number(trip.target_budget).toLocaleString()} per
            person
            {totalCost > trip.target_budget
              ? ` — over by ৳${(totalCost - trip.target_budget).toLocaleString()}`
              : ` — ৳${(trip.target_budget - totalCost).toLocaleString()} under`}
          </p>
        )}

        {/* Cost-split — only meaningful once at least one other person has
            joined, otherwise it's identical to the per-person total. */}
        {joinedParticipants.length > 0 && (
          <div className="mt-2 pt-2 border-t border-teal-200">
            <p className="text-xs text-teal-800 font-semibold">
              Group total ({headcount} {headcount === 1 ? "person" : "people"}):
              ৳{groupTotal.toLocaleString()}
            </p>
            <p className="text-xs text-teal-700">
              That's ৳{totalCost.toLocaleString()} each, if the cost is split
              evenly.
            </p>
          </div>
        )}
      </div>

      {/* Day by day */}
      <div className="space-y-4">
        {days.map((day) => (
          <div
            key={day.id}
            className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm"
          >
            <h3 className="font-bold text-lg mb-1">{day.title}</h3>
            {day.note && <p className="text-gray-500 text-sm mb-2">{day.note}</p>}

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
                      {item.cost ? ` · ৳${Number(item.cost).toLocaleString()}` : ""}
                      {item.note ? ` · ${item.note}` : ""}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Discussion */}
      <div className="mt-8 pt-6 border-t border-gray-200">
        <h2 className="text-xl font-bold mb-4">Discussion</h2>
        <TripDiscussion tripId={trip.id} isOwner={isOwner} />
      </div>
    </div>
  );
}