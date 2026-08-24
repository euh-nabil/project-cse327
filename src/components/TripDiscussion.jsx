
"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/utils/supabase/client";


export default function TripDiscussion({ tripId, isOwner }) {
  const [comments, setComments] = useState([]);
  const [myId, setMyId] = useState(null);
  const [loading, setLoading] = useState(true);

  const [newMessage, setNewMessage] = useState("");
  const [posting, setPosting] = useState(false);


  async function loadComments() {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    setMyId(user ? user.id : null);

    const { data } = await supabase
      .from("trip_discussions")
      .select("*")
      .eq("trip_id", tripId)
      .order("created_at", { ascending: true });

    const rows = data || [];

    const userIds = [...new Set(rows.map((c) => c.user_id))];
    let profileMap = {};
    if (userIds.length > 0) {
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, first_name, last_name")
        .in("id", userIds);
      (profiles || []).forEach((p) => {
        profileMap[p.id] = `${p.first_name || ""} ${p.last_name || ""}`.trim();
      });
    }

    setComments(
      rows.map((c) => ({
        ...c,
        authorName: profileMap[c.user_id] || "A traveller",
      }))
    );
    setLoading(false);
  }

  useEffect(() => {
    loadComments();
  }, [tripId]);


  
  async function handlePost(e) {
    e.preventDefault();
    if (!newMessage.trim()) return;
    setPosting(true);

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setPosting(false);
      return;
    }

    await supabase.from("trip_discussions").insert({
      trip_id: tripId,
      user_id: user.id,
      message: newMessage.trim(),
    });

    setNewMessage("");
    setPosting(false);
    loadComments();
  }

  async function handleDelete(commentId) {
    const supabase = createClient();
    await supabase.from("trip_discussions").delete().eq("id", commentId);
    loadComments();
  }

  if (loading) {
    return <p className="text-gray-500 text-sm">Loading discussion...</p>;
  }

  return (
    <div>
      {comments.length === 0 ? (
        <p className="text-gray-400 text-sm mb-4">
          No messages yet — start the discussion.
        </p>
      ) : (
        <div className="space-y-3 mb-4">
          {comments.map((c) => (
            <div key={c.id} className="border border-gray-200 rounded-lg p-3">
              <div className="flex items-center justify-between mb-1">
                <span className="font-semibold text-sm">{c.authorName}</span>
                {(c.user_id === myId || isOwner) && (
                  <button
                    type="button"
                    onClick={() => handleDelete(c.id)}
                    className="text-gray-400 hover:text-red-600 text-xs"
                  >
                    Delete
                  </button>
                )}
              </div>
              <p className="text-gray-600 text-sm">{c.message}</p>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={handlePost} className="flex gap-2">
        <input
          type="text"
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          placeholder="Say something..."
          className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
        />
        <button
          type="submit"
          disabled={posting}
          className="bg-teal-600 hover:bg-teal-700 disabled:bg-teal-300 text-white font-semibold px-4 py-2 rounded-full text-sm transition"
        >
          Post
        </button>
      </form>
    </div>
  );
}