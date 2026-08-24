"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/utils/supabase/client";
import WishlistButton from "@/components/WishlistButton";
import styles from "./detail.module.css";

const tabs = ["Overview", "Reviews", "Getting There", "Local Tips"];

export default function DestinationDetail() {
  const { id } = useParams();
  const router = useRouter();
  const [destination, setDestination] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState("Overview");

  
  const [transportRoutes, setTransportRoutes] = useState([]);
  const [routesLoading, setRoutesLoading] = useState(true);
  const [destinationNames, setDestinationNames] = useState({});

  
  const [newRating, setNewRating] = useState(0);
  const [newComment, setNewComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  const supabase = createClient();

  const fetchReviews = async () => {
    const { data, error } = await supabase
      .from("destination_review")
      .select("*")
      .eq("destination_id", id)
      .order("created_at", { ascending: false });

    if (!error) {
      setReviews(data);
    }
    setReviewsLoading(false);
  };

 
  const fetchTransportRoutes = async () => {
    const { data: routes } = await supabase
      .from("transport_options")
      .select("*")
      .or(`from_destination_id.eq.${id},to_destination_id.eq.${id}`);
    setTransportRoutes(routes || []);

    const { data: allDestinations } = await supabase
      .from("destinations")
      .select("id, name");
    const map = {};
    (allDestinations || []).forEach((d) => {
      map[d.id] = d.name;
    });
    setDestinationNames(map);

    setRoutesLoading(false);
  };

  useEffect(() => {
    const fetchDestination = async () => {
      const { data, error } = await supabase
        .from("destinations")
        .select("*")
        .eq("id", id)
        .single();

      if (error) {
        setError(error.message);
      } else {
        setDestination(data);
      }
      setLoading(false);
    };

    fetchDestination();
    fetchReviews();
    fetchTransportRoutes();
  }, [id]);

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    setSubmitError(null);

    if (newRating === 0) {
      setSubmitError("Please select a star rating.");
      return;
    }

    setSubmitting(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setSubmitError("You must be logged in to leave a review.");
      setSubmitting(false);
      return;
    }

    const { error } = await supabase.from("destination_review").insert({
      destination_id: id,
      user_id: user.id,
      rating: newRating,
      comment: newComment || null,
    });

    setSubmitting(false);

    if (error) {
      setSubmitError(error.message);
      return;
    }

    // Reset form and refresh the list
    setNewRating(0);
    setNewComment("");
    fetchReviews();
  };

  if (loading) return <div className={styles.page}>Loading...</div>;
  if (error) return <div className={styles.page}>Error: {error}</div>;
  if (!destination) return <div className={styles.page}>Destination not found.</div>;

  return (
    <div className={styles.page}>
      <div className={styles.content}>
        <Link href="/destinations" className={styles.backLink}>
          ← Back to Destinations
        </Link>

        <div className={styles.heroSection}>
          <div
            className={styles.heroImage}
            style={{ backgroundImage: `url('${destination.image_url}')` }}
          >
            <h1>{destination.name}</h1>
            <div className={styles.rating}>★ {destination.rating}</div>
          </div>

          <div className={styles.infoCard}>
            <h2>{destination.name}</h2>
            <p className={styles.muted}>{destination.description}</p>
            <div className={styles.quickFacts}>
              <div className={styles.fact}>
                <span className={styles.label}>Category</span>
                <div className={styles.value}>{destination.category}</div>
              </div>
              <div className={styles.fact}>
                <span className={styles.label}>Rating</span>
                <div className={styles.value}>{destination.rating} / 5</div>
              </div>
              {/* These four columns already existed in the table but were
                  never shown anywhere — this is a pure UI addition, no
                  schema change. Each only renders if it's actually filled in. */}
              {destination.best_season && (
                <div className={styles.fact}>
                  <span className={styles.label}>Best Season</span>
                  <div className={styles.value}>{destination.best_season}</div>
                </div>
              )}
              {destination.daily_cost && (
                <div className={styles.fact}>
                  <span className={styles.label}>Daily Cost</span>
                  <div className={styles.value}>৳{destination.daily_cost}</div>
                </div>
              )}
              {destination.stay_days && (
                <div className={styles.fact}>
                  <span className={styles.label}>Suggested Stay</span>
                  <div className={styles.value}>{destination.stay_days}</div>
                </div>
              )}
              {destination.style && (
                <div className={styles.fact}>
                  <span className={styles.label}>Style</span>
                  <div className={styles.value}>{destination.style}</div>
                </div>
              )}
            </div>
            <div className={styles.actionRow}>
              <WishlistButton entityType="destination" entityId={destination.id} />
              <button
                type="button"
                onClick={() => router.push(`/trips/new?destination=${destination.id}`)}
                className={`${styles.btn} ${styles.btnPrimary}`}
              >
                Plan Trip
              </button>
            </div>
          </div>
        </div>

        <div className={styles.detailTabs}>
          {tabs.map((tab) => (
            <div
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`${styles.tab} ${tab === activeTab ? styles.tabActive : ""}`}
            >
              {tab}
              {tab === "Reviews" && reviews.length > 0 && ` (${reviews.length})`}
            </div>
          ))}
        </div>

        <div className={styles.detailBody}>
          <div className={styles.panel}>
            {activeTab === "Overview" && (
              <>
                <h2>Overview</h2>
                <p className={styles.muted}>{destination.description}</p>
              </>
            )}

            {activeTab === "Reviews" && (
              <>
                <h2>Reviews</h2>

                {reviewsLoading ? (
                  <p className={styles.muted}>Loading reviews...</p>
                ) : reviews.length === 0 ? (
                  <p className={styles.muted}>
                    No reviews yet. Be the first to share your experience!
                  </p>
                ) : (
                  <div className={styles.reviewList}>
                    {reviews.map((review) => (
                      <div key={review.id} className={styles.reviewItem}>
                        <div className={styles.reviewHeader}>
                          <span className={styles.reviewRating}>★ {review.rating}</span>
                          <span className={styles.reviewDate}>
                            {new Date(review.created_at).toLocaleDateString()}
                          </span>
                        </div>
                        {review.comment && (
                          <p className={styles.reviewComment}>{review.comment}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Add review form */}
                <form onSubmit={handleSubmitReview} className={styles.reviewForm}>
                  <h3 className={styles.reviewFormTitle}>Leave a Review</h3>

                  <div className={styles.starPicker}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <span
                        key={star}
                        onClick={() => setNewRating(star)}
                        className={`${styles.star} ${
                          star <= newRating ? styles.starFilled : ""
                        }`}
                      >
                        ★
                      </span>
                    ))}
                  </div>

                  <textarea
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Share your experience (optional)"
                    className={styles.reviewTextarea}
                    rows={3}
                  />

                  {submitError && (
                    <p className={styles.submitError}>{submitError}</p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className={`${styles.btn} ${styles.btnPrimary}`}
                  >
                    {submitting ? "Submitting..." : "Submit Review"}
                  </button>
                </form>
              </>
            )}

            {activeTab === "Getting There" && (
              <>
                <h2>Getting There</h2>
                {routesLoading ? (
                  <p className={styles.muted}>Loading routes...</p>
                ) : transportRoutes.length === 0 ? (
                  <p className={styles.muted}>
                    No transport routes added for this destination yet.
                  </p>
                ) : (
                  <div className={styles.reviewList}>
                    {transportRoutes.map((route) => {
                      const isFrom = route.from_destination_id === Number(id);
                      const otherId = isFrom
                        ? route.to_destination_id
                        : route.from_destination_id;
                      const otherName = destinationNames[otherId] || "Unknown";
                      const direction = isFrom ? `To ${otherName}` : `From ${otherName}`;
                      return (
                        <div key={route.id} className={styles.reviewItem}>
                          <div className={styles.reviewHeader}>
                            <span className={styles.reviewRating}>{direction}</span>
                            <span className={styles.reviewDate}>{route.mode}</span>
                          </div>
                          <p className={styles.reviewComment}>
                            {route.operator_name}
                            {route.duration_text && ` · ${route.duration_text}`}
                            {(route.price_min || route.price_max) &&
                              ` · ৳${route.price_min}–${route.price_max}`}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {activeTab === "Local Tips" && (
              <>
                <h2>Local Tips</h2>
                {destination.local_tips ? (
                  <p className={styles.muted}>{destination.local_tips}</p>
                ) : (
                  <p className={styles.muted}>No local tips added yet.</p>
                )}
              </>
            )}
          </div>

          {destination.latitude && destination.longitude && (
            <div className={styles.mapPanel}>
              <a
                href={`https://www.google.com/maps?q=${destination.latitude},${destination.longitude}`}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.mapLink}
              >
                📍 Open in Google Maps ↗
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}