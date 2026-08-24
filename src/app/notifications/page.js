
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";


function timeAgo(dateString) {
  const seconds = Math.floor((new Date() - new Date(dateString)) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export default function NotificationsPage() {
  const router = useRouter();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  async function loadNotifications() {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const { data } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    setNotifications(data || []);
    setLoading(false);
  }

  useEffect(() => {
    loadNotifications();
  }, []);

  async function handleOpen(notification) {
    const supabase = createClient();
    if (!notification.is_read) {
      await supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("id", notification.id);
    }

    // Where a notification takes you depends on what it's about.
    if (notification.type === "friend_request" || notification.type === "friend_accepted") {
      router.push("/friends");
    } else if (
      notification.type === "trip_joined" ||
      notification.type === "trip_invite" ||
      notification.type === "trip_join_request" ||
      notification.type === "trip_join_approved"
    ) {
      router.push(`/trips/${notification.reference_id}`);
    } else {
      loadNotifications(); // stay put, just refresh the read state
    }
  }

  async function handleMarkAllRead() {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      console.error("Mark all read: no logged-in user found.");
      return;
    }

    const { error, count } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", user.id)
      .eq("is_read", false);

    if (error) {
      console.error("Mark all read failed:", error);
      return;
    }

    loadNotifications();
  }

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-12 text-gray-600">
        Loading...
      </div>
    );
  }

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <div className="max-w-2xl mx-auto px-6 py-12">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold">Notifications</h1>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={handleMarkAllRead}
            className="text-teal-700 font-semibold text-sm"
          >
            Mark all read
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <p className="text-gray-400 text-sm text-center py-16">
          Nothing here yet.
        </p>
      ) : (
        <div className="space-y-2">
          {notifications.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => handleOpen(n)}
              className={`block w-full text-left border rounded-xl px-4 py-3 transition ${
                n.is_read
                  ? "bg-white border-gray-200"
                  : "bg-teal-50 border-teal-200"
              }`}
            >
              <p className="text-sm">{n.message}</p>
              <p className="text-gray-400 text-xs mt-1">
                {timeAgo(n.created_at)}
              </p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}