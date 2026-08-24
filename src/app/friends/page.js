
"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { createClient } from "@/utils/supabase/client";
import { createNotification } from "@/lib/notifications";
import Avatar from "@/components/Avatar";

export default function FriendsPage() {
  const [myId, setMyId] = useState(null);
  const [myName, setMyName] = useState("Someone");
  const [friendships, setFriendships] = useState([]); 
  const [profileMap, setProfileMap] = useState({}); 
  const [loading, setLoading] = useState(true);

  const [searchText, setSearchText] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);

  async function loadFriendships() {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    setMyId(user.id);

    
    const { data: myProfile } = await supabase
      .from("profiles")
      .select("first_name, last_name")
      .eq("id", user.id)
      .maybeSingle();
    if (myProfile) {
      setMyName(`${myProfile.first_name || ""} ${myProfile.last_name || ""}`.trim());
    }

    
    const { data } = await supabase
      .from("friendships")
      .select("*")
      .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`);

    const rows = data || [];
    setFriendships(rows);

    
    const otherIds = [
      ...new Set(
        rows.map((f) => (f.requester_id === user.id ? f.addressee_id : f.requester_id))
      ),
    ];
    if (otherIds.length > 0) {
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, first_name, last_name, avatar_url")
        .in("id", otherIds);
      const map = {};
      (profiles || []).forEach((p) => {
        map[p.id] = {
          name: `${p.first_name || ""} ${p.last_name || ""}`.trim(),
          avatarUrl: p.avatar_url || "",
        };
      });
      setProfileMap(map);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadFriendships();
  }, []);

  async function handleSearch(e) {
    e.preventDefault();
    if (searchText.trim().length < 2) return;
    setSearching(true);

   
    const safeSearch = searchText.trim().replace(/[,()]/g, "");

    const supabase = createClient();
    const { data } = await supabase
      .from("profiles")
      .select("id, first_name, last_name, username, home_district, avatar_url")
      .or(
        `first_name.ilike.%${safeSearch}%,last_name.ilike.%${safeSearch}%,username.ilike.%${safeSearch}%`
      )
      .neq("id", myId)
      .limit(10);

    setSearchResults(data || []);
    setSearching(false);
  }

  async function handleSendRequest(theirId) {
    const supabase = createClient();
    const { data: newFriendship } = await supabase
      .from("friendships")
      .insert({
        requester_id: myId,
        addressee_id: theirId,
        status: "pending",
      })
      .select()
      .single();

    if (newFriendship) {
      await createNotification(
        supabase,
        theirId,
        "friend_request",
        newFriendship.id,
        `${myName || "Someone"} sent you a friend request`
      );
    }

    loadFriendships();
  }

  async function handleAccept(friendshipId) {
    const supabase = createClient();
    await supabase
      .from("friendships")
      .update({ status: "accepted" })
      .eq("id", friendshipId);

    const accepted = friendships.find((f) => f.id === friendshipId);
    if (accepted) {
      await createNotification(
        supabase,
        accepted.requester_id,
        "friend_accepted",
        accepted.id,
        `${myName || "Someone"} accepted your friend request`
      );
    }

    loadFriendships();
  }

  async function handleRemove(friendshipId) {
    const supabase = createClient();
    await supabase.from("friendships").delete().eq("id", friendshipId);
    loadFriendships();
  }

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-12 text-gray-600">
        Loading...
      </div>
    );
  }

  const accepted = friendships.filter((f) => f.status === "accepted");
  const incoming = friendships.filter(
    (f) => f.status === "pending" && f.addressee_id === myId
  );
  const outgoing = friendships.filter(
    (f) => f.status === "pending" && f.requester_id === myId
  );

  
  const relatedIds = friendships.map((f) =>
    f.requester_id === myId ? f.addressee_id : f.requester_id
  );

  return (
    <div className="max-w-3xl mx-auto px-6 py-12">
      <h1 className="text-3xl font-bold mb-1">Friends</h1>
      <p className="text-gray-600 text-sm mb-6">Connect with other travellers.</p>

      {/* Search */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm mb-6">
        <h2 className="font-bold mb-3">Find people</h2>
        <form onSubmit={handleSearch} className="flex gap-2 mb-3">
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search by name..."
            className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
          <button
            type="submit"
            className="bg-teal-600 hover:bg-teal-700 text-white font-semibold px-4 py-2 rounded-full text-sm transition"
          >
            {searching ? "Searching..." : "Search"}
          </button>
        </form>

        {searchResults.length > 0 && (
          <div className="space-y-2">
            {searchResults.map((person) => (
              <div
                key={person.id}
                className="flex items-center justify-between bg-gray-50 border border-gray-200 rounded-lg px-3 py-2"
              >
                <Link
                  href={`/users/${person.id}`}
                  className="flex items-center gap-2 text-sm font-semibold hover:text-teal-700"
                >
                  <Avatar
                    name={`${person.first_name} ${person.last_name}`}
                    url={person.avatar_url}
                  />
                  <span>
                    {person.first_name} {person.last_name}
                    {person.username && (
                      <span className="text-teal-600 font-normal">
                        {" "}
                        · @{person.username}
                      </span>
                    )}
                    {person.home_district && (
                      <span className="text-gray-400 font-normal">
                        {" "}
                        · {person.home_district}
                      </span>
                    )}
                  </span>
                </Link>
                {relatedIds.includes(person.id) ? (
                  <span className="text-xs text-gray-400">Already connected</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleSendRequest(person.id)}
                    className="bg-teal-600 hover:bg-teal-700 text-white font-semibold px-3 py-1 rounded-full text-xs transition"
                  >
                    + Add Friend
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Incoming requests */}
      {incoming.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm mb-6">
          <h2 className="font-bold mb-3">Friend requests ({incoming.length})</h2>
          <div className="space-y-2">
            {incoming.map((f) => (
              <div
                key={f.id}
                className="flex items-center justify-between bg-gray-50 border border-gray-200 rounded-lg px-3 py-2"
              >
                <Link
                  href={`/users/${f.requester_id}`}
                  className="flex items-center gap-2 text-sm font-semibold hover:text-teal-700"
                >
                  <Avatar
                    name={profileMap[f.requester_id]?.name}
                    url={profileMap[f.requester_id]?.avatarUrl}
                  />
                  <span>{profileMap[f.requester_id]?.name || "Someone"}</span>
                </Link>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleAccept(f.id)}
                    className="bg-teal-600 hover:bg-teal-700 text-white font-semibold px-3 py-1 rounded-full text-xs transition"
                  >
                    Accept
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemove(f.id)}
                    className="text-gray-500 text-xs px-2"
                  >
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* My friends */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm mb-6">
        <h2 className="font-bold mb-3">My Friends ({accepted.length})</h2>
        {accepted.length === 0 ? (
          <p className="text-gray-400 text-sm">
            No friends yet — search above to connect with someone.
          </p>
        ) : (
          <div className="space-y-2">
            {accepted.map((f) => {
              const otherId = f.requester_id === myId ? f.addressee_id : f.requester_id;
              return (
                <div
                  key={f.id}
                  className="flex items-center justify-between bg-gray-50 border border-gray-200 rounded-lg px-3 py-2"
                >
                  <Link
                    href={`/users/${otherId}`}
                    className="flex items-center gap-2 text-sm font-semibold hover:text-teal-700"
                  >
                    <Avatar
                      name={profileMap[otherId]?.name}
                      url={profileMap[otherId]?.avatarUrl}
                    />
                    <span>{profileMap[otherId]?.name || "A traveller"}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleRemove(f.id)}
                    className="text-gray-400 hover:text-red-600 text-xs"
                  >
                    Unfriend
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Outgoing requests */}
      {outgoing.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
          <h2 className="font-bold mb-3">Requests Sent ({outgoing.length})</h2>
          <div className="space-y-2">
            {outgoing.map((f) => (
              <div
                key={f.id}
                className="flex items-center justify-between bg-gray-50 border border-gray-200 rounded-lg px-3 py-2"
              >
                <Link
                  href={`/users/${f.addressee_id}`}
                  className="flex items-center gap-2 text-sm font-semibold hover:text-teal-700"
                >
                  <Avatar
                    name={profileMap[f.addressee_id]?.name}
                    url={profileMap[f.addressee_id]?.avatarUrl}
                  />
                  <span>{profileMap[f.addressee_id]?.name || "Someone"}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => handleRemove(f.id)}
                  className="text-gray-500 text-xs px-2"
                >
                  Cancel
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}