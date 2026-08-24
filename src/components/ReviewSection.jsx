
"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/utils/supabase/client";


export default function ReviewSection({ entityType, entityId }) {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState(null);
  const [sortBy, setSortBy] = useState("newest"); 

  // The "leave a review" form fields.
  const [newRating, setNewRating] = useState(0);
  const [newComment, setNewComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  
  async function loadReviews() {
    const supabase = createClient();
    setLoading(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();
    const myId = user ? user.id : null;
    setCurrentUserId(myId);

    const { data: reviewRows } = await supabase
      .from("reviews")
      .select("*")
      .eq("entity_type", entityType)
      .eq("entity_id", entityId)
      .order("created_at", { ascending: false });

    const rows = reviewRows || [];
    
    const userIds = [...new Set(rows.map((r) => r.user_id))]; 
    let profileMap = {};
    if (userIds.length > 0) {
      const { data: profileRows } = await supabase
        .from("profiles")
        .select("id, first_name, last_name")
        .in("id", userIds);

      (profileRows || []).forEach((p) => {
        profileMap[p.id] = `${p.first_name || ""} ${p.last_name || ""}`.trim();
      });
    }

    
    const reviewIds = rows.map((r) => r.id);
    let voteRows = [];
    if (reviewIds.length > 0) {
      const { data: votes } = await supabase
        .from("review_votes")
        .select("*")
        .in("review_id", reviewIds);
      voteRows = votes || [];
    }

    const withExtras = rows.map((r) => {
      const votesForThis = voteRows.filter((v) => v.review_id === r.id);
      return {
        ...r,
        reviewerName: profileMap[r.user_id] || "A traveller",
        helpfulCount: votesForThis.length,
        iVoted: myId ? votesForThis.some((v) => v.user_id === myId) : false,
      };
    });

    setReviews(withExtras);
    setLoading(false);
  }

  useEffect(() => {
    loadReviews();
  }, [entityType, entityId]);

  
  const reviewCount = reviews.length;
  const averageRating =
    reviewCount === 0
      ? 0
      : reviews.reduce((total, r) => total + r.rating, 0) / reviewCount;

  const alreadyReviewed = reviews.some((r) => r.user_id === currentUserId);

  const sortedReviews =
    sortBy === "helpful"
      ? [...reviews].sort((a, b) => b.helpfulCount - a.helpfulCount)
      : reviews;

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitError(null);

    if (newRating === 0) {
      setSubmitError("Please select a star rating.");
      return;
    }

    setSubmitting(true);
    const supabase = createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setSubmitError("You must be logged in to leave a review.");
      setSubmitting(false);
      return;
    }

    const { error: insertError } = await supabase.from("reviews").insert({
      entity_type: entityType,
      entity_id: entityId,
      user_id: user.id,
      rating: newRating,
      comment: newComment || null,
    });

    setSubmitting(false);

    if (insertError) {
      setSubmitError("Something went wrong submitting your review.");
      return;
    }

    setNewRating(0);
    setNewComment("");
    loadReviews(); 
  }
  async function handleToggleHelpful(review) {
    if (!currentUserId) return;

    const supabase = createClient();

    if (review.iVoted) {
      await supabase
        .from("review_votes")
        .delete()
        .eq("review_id", review.id)
        .eq("user_id", currentUserId);
    } else {
      await supabase
        .from("review_votes")
        .insert({ review_id: review.id, user_id: currentUserId });
    }

    loadReviews(); 
  }

  if (loading) {
    return <p className="text-gray-500 text-sm">Loading reviews...</p>;
  }

  return (
    <div>
      {/* Summary */}
      <div className="flex items-center gap-2 mb-4">
        <span className="text-2xl font-bold text-teal-700">
          {reviewCount === 0 ? "—" : averageRating.toFixed(1)}
        </span>
        <div>
          <div className="text-amber-500 text-sm">
            {"★".repeat(Math.round(averageRating))}
            {"☆".repeat(5 - Math.round(averageRating))}
          </div>
          <p className="text-gray-500 text-xs">
            {reviewCount === 0
              ? "No reviews yet"
              : `${reviewCount} review${reviewCount === 1 ? "" : "s"}`}
          </p>
        </div>
      </div>

      {reviewCount > 1 && (
        <div className="flex gap-2 mb-3">
          <button
            type="button"
            onClick={() => setSortBy("newest")}
            className={`px-3 py-1 rounded-full text-xs font-semibold transition ${
              sortBy === "newest"
                ? "bg-teal-600 text-white"
                : "bg-white border border-gray-300 text-gray-600 hover:bg-gray-50"
            }`}
          >
            Newest
          </button>
          <button
            type="button"
            onClick={() => setSortBy("helpful")}
            className={`px-3 py-1 rounded-full text-xs font-semibold transition ${
              sortBy === "helpful"
                ? "bg-teal-600 text-white"
                : "bg-white border border-gray-300 text-gray-600 hover:bg-gray-50"
            }`}
          >
            Most Helpful
          </button>
        </div>
      )}

      {/* List of reviews */}
      <div className="space-y-3 mb-6">
        {sortedReviews.map((r) => (
          <div key={r.id} className="border border-gray-200 rounded-lg p-3">
            <div className="flex items-center justify-between mb-1">
              <span className="font-semibold text-sm">{r.reviewerName}</span>
              <span className="text-amber-500 text-sm">
                {"★".repeat(r.rating)}
                {"☆".repeat(5 - r.rating)}
              </span>
            </div>
            {r.comment && <p className="text-gray-600 text-sm mb-2">{r.comment}</p>}
            <button
              type="button"
              onClick={() => handleToggleHelpful(r)}
              disabled={!currentUserId}
              className={`text-xs font-semibold px-2 py-1 rounded-full transition ${
                r.iVoted
                  ? "bg-teal-100 text-teal-700"
                  : "bg-gray-100 text-gray-500 hover:bg-gray-200"
              }`}
            >
              👍 Helpful{r.helpfulCount > 0 ? ` (${r.helpfulCount})` : ""}
            </button>
          </div>
        ))}
      </div>

      {/* Review form (only if logged in and hasn't reviewed yet) */}
      {alreadyReviewed ? (
        <p className="text-gray-500 text-sm italic">
          You've already reviewed this.
        </p>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="border border-gray-200 rounded-lg p-4 bg-gray-50"
        >
          <p className="font-semibold text-sm mb-2">Leave a review</p>

          <div className="flex gap-1 mb-3">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setNewRating(star)}
                className={`text-2xl leading-none ${
                  star <= newRating ? "text-amber-500" : "text-gray-300"
                }`}
              >
                ★
              </button>
            ))}
          </div>

          <textarea
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Share your experience (optional)"
            rows={3}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm mb-3 focus:outline-none focus:ring-2 focus:ring-teal-500"
          />

          {submitError && (
            <p className="text-red-600 text-sm mb-2">{submitError}</p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="bg-teal-600 hover:bg-teal-700 disabled:bg-teal-300 text-white font-semibold px-4 py-2 rounded-full text-sm transition"
          >
            {submitting ? "Submitting..." : "Submit Review"}
          </button>
        </form>
      )}
    </div>
  );
}