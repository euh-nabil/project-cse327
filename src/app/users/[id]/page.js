
"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/utils/supabase/client";
import { createNotification } from "@/lib/notifications";
import Avatar from "@/components/Avatar";

export default function PublicProfilePage() {
  const { id } = useParams(); 
  const [profile, setProfile] = useState(null);
  const [packages, setPackages] = useState([]);
  const [myId, setMyId] = useState(null);
  const [myName, setMyName] = useState("Someone");
  const [friendship, setFriendship] = useState(null); 
  const [mutualFriends, setMutualFriends] = useState([]);
  const [loading, setLoading] = useState(true);

  async function loadProfile() {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    setMyId(user ? user.id : null);

    if (user) {
      const { data: myProfile } = await supabase
        .from("profiles")
        .select("first_name, last_name")
        .eq("id", user.id)
        .maybeSingle();
      if (myProfile) {
        setMyName(
          `${myProfile.first_name || ""} ${myProfile.last_name || ""}`.trim()
        );
      }
    }

    const { data: profileRow } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    setProfile(profileRow);

    
    const { data: pkgRows } = await supabase
      .from("packages")
      .select("id, title, cover_image_url")
      .eq("creator_id", id)
      .eq("is_public", true)
      .order("created_at", { ascending: false });
    setPackages(pkgRows || []);

    if (user && user.id !== id) {
      const { data: myFriendships } = await supabase
        .from("friendships")
        .select("*")
        .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`);
      const existing = (myFriendships || []).find(
        (f) => f.requester_id === id || f.addressee_id === id
      );
      setFriendship(existing || null);

      
      const myFriendIds = (myFriendships || [])
        .filter((f) => f.status === "accepted")
        .map((f) =>
          f.requester_id === user.id ? f.addressee_id : f.requester_id
        );

      const { data: theirFriendships } = await supabase
        .from("friendships")
        .select("*")
        .or(`requester_id.eq.${id},addressee_id.eq.${id}`)
        .eq("status", "accepted");

      const theirFriendIds = (theirFriendships || []).map((f) =>
        f.requester_id === id ? f.addressee_id : f.requester_id
      );

      const mutualIds = myFriendIds.filter((fid) =>
        theirFriendIds.includes(fid)
      );

      if (mutualIds.length > 0) {
        const { data: mutualProfiles } = await supabase
          .from("profiles")
          .select("id, first_name, last_name")
          .in("id", mutualIds);
        setMutualFriends(mutualProfiles || []);
      } else {
        setMutualFriends([]);
      }
    }

    setLoading(false);
  }

  useEffect(() => {
    loadProfile();
  }, [id]);

  async function handleSendRequest() {
    const supabase = createClient();
    const { data: newFriendship } = await supabase
      .from("friendships")
      .insert({
        requester_id: myId,
        addressee_id: id,
        status: "pending",
      })
      .select()
      .single();

    if (newFriendship) {
      await createNotification(
        supabase,
        id,
        "friend_request",
        newFriendship.id,
        `${myName || "Someone"} sent you a friend request`
      );
    }

    loadProfile();
  }

  async function handleAccept() {
    const supabase = createClient();
    await supabase
      .from("friendships")
      .update({ status: "accepted" })
      .eq("id", friendship.id);

    await createNotification(
      supabase,
      friendship.requester_id,
      "friend_accepted",
      friendship.id,
      `${myName || "Someone"} accepted your friend request`
    );

    loadProfile();
  }

  async function handleRemove() {
    const supabase = createClient();
    await supabase.from("friendships").delete().eq("id", friendship.id);
    loadProfile();
  }

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-12 text-gray-600">
        Loading...
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-12">
        <p className="text-gray-600">This profile couldn't be found.</p>
      </div>
    );
  }

  const isMe = myId === id;
  const fullName =
    `${profile.first_name || ""} ${profile.last_name || ""}`.trim() ||
    "A traveller";

  return (
    <div className="max-w-3xl mx-auto px-6 py-12">
      <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm mb-6">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-4">
            <Avatar name={fullName} url={profile.avatar_url} size={48} />
            <div>
              <h1 className="text-2xl font-bold">{fullName}</h1>
              {profile.username && (
                <p className="text-teal-600 text-sm font-semibold">
                  @{profile.username}
                </p>
              )}
              <p className="text-gray-500 text-sm">
                {profile.home_district}
                {profile.hometown && ` · ${profile.hometown}`}
              </p>
            </div>
          </div>

          {/* Friend action — only shown when viewing someone else's profile */}
          {!isMe && myId && (
            <div>
              {!friendship && (
                <button
                  type="button"
                  onClick={handleSendRequest}
                  className="bg-teal-600 hover:bg-teal-700 text-white font-semibold px-4 py-1.5 rounded-full text-sm transition"
                >
                  + Add Friend
                </button>
              )}
              {friendship &&
                friendship.status === "pending" &&
                friendship.requester_id === myId && (
                  <span className="text-gray-400 text-sm">Request sent</span>
                )}
              {friendship &&
                friendship.status === "pending" &&
                friendship.addressee_id === myId && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleAccept}
                      className="bg-teal-600 hover:bg-teal-700 text-white font-semibold px-4 py-1.5 rounded-full text-sm transition"
                    >
                      Accept Request
                    </button>
                    <button
                      type="button"
                      onClick={handleRemove}
                      className="text-gray-500 text-sm px-2"
                    >
                      Decline
                    </button>
                  </div>
                )}
              {friendship && friendship.status === "accepted" && (
                <div className="flex items-center gap-2">
                  <span className="bg-teal-50 text-teal-700 text-xs font-semibold px-3 py-1 rounded-full">
                    ✓ Friends
                  </span>
                  <button
                    type="button"
                    onClick={handleRemove}
                    className="text-gray-400 hover:text-red-600 text-xs"
                  >
                    Unfriend
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {profile.bio && <p className="text-gray-700 mt-4">{profile.bio}</p>}

        {mutualFriends.length > 0 && (
          <p className="text-gray-500 text-sm mt-3">
            👥 {mutualFriends.length} mutual friend
            {mutualFriends.length === 1 ? "" : "s"}:{" "}
            {mutualFriends.map((f, index) => (
              <span key={f.id}>
                <Link
                  href={`/users/${f.id}`}
                  className="text-teal-700 hover:underline"
                >
                  {`${f.first_name || ""} ${f.last_name || ""}`.trim() || "A traveller"}
                </Link>
                {index < mutualFriends.length - 1 ? ", " : ""}
              </span>
            ))}
          </p>
        )}
      </div>

      {/* Their public packages */}
      <div>
        <h2 className="text-xl font-bold mb-3">Public Packages</h2>
        {packages.length === 0 ? (
          <p className="text-gray-400 text-sm">No public packages yet.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {packages.map((pkg) => (
              <Link
                key={pkg.id}
                href={`/packages/${pkg.id}`}
                className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition"
              >
                <div className="h-32 bg-gray-100">
                  {pkg.cover_image_url && (
                    <img
                      src={pkg.cover_image_url}
                      alt={pkg.title}
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
                <div className="p-3">
                  <p className="font-semibold text-sm">{pkg.title}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}