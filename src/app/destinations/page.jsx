"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { createClient } from "@/utils/supabase/client";
import styles from "./destinations.module.css";

const chips = ["All", "Beach", "Hill", "Heritage", "River", "Nature", "Adventure"];

export default function DestinationsExplorer() {
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeChip, setActiveChip] = useState("All");

  const supabase = createClient();

  useEffect(() => {
    const fetchDestinations = async () => {
      const { data, error } = await supabase
        .from("destinations")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        setError(error.message);
      } else {
        setDestinations(data);
      }
      setLoading(false);
    };

    fetchDestinations();
  }, []); 

  const filteredDestinations = destinations.filter((dest) => {
    const matchesSearch =
      dest.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (dest.description || "").toLowerCase().includes(searchTerm.toLowerCase());

    const matchesChip = activeChip === "All" || dest.category === activeChip;

    return matchesSearch && matchesChip;
  });

  return (
    <div className={styles.page}>
      <div className={styles.content}>
        <div className={styles.pageHeader}>
          <h1>Destinations Explorer</h1>
          <p>Search, filter, and compare Bangladesh destinations by category, rating, cost, and region.</p>
        </div>

        <div className={styles.searchBar}>
          <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            placeholder="Search destinations..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <div className={styles.filterChips}>
            {chips.map((chip) => (
              <div
                key={chip}
                onClick={() => setActiveChip(chip)}
                className={`${styles.chip} ${chip === activeChip ? styles.chipActive : ""}`}
              >
                {chip}
              </div>
            ))}
          </div>
        </div>

        <div className={styles.exploreGrid}>
          <div className={styles.destinationGrid}>
            {loading ? (
              <p style={{ color: "var(--muted)", fontSize: "14px" }}>Loading destinations...</p>
            ) : error ? (
              <p style={{ color: "red", fontSize: "14px" }}>Error: {error}</p>
            ) : filteredDestinations.length > 0 ? (
              filteredDestinations.map((dest) => (
                // <div key={dest.id} className={styles.destCard}>
                //   <div
                //     className={styles.destThumb}
                //     style={{ backgroundImage: `url('${dest.image_url}')` }}
                //   />
                //   <div className={styles.destBody}>
                //     <h3>{dest.name}</h3>
                //     <p>{dest.description}</p>
                //     <div className={styles.rating}>★ {dest.rating}</div>
                //   </div>
                // </div>
                <Link key={dest.id} href={`/destinations/${dest.id}`} className={styles.destCard}>
                  <div
                    className={styles.destThumb}
                    style={{ backgroundImage: `url('${dest.image_url}')` }}
                  />
                  <div className={styles.destBody}>
                    <h3>{dest.name}</h3>
                    <p>{dest.description}</p>
                    <div className={styles.rating}>★ {dest.rating}</div>
                  </div>
                </Link>
              ))
            ) : (
              <p style={{ color: "var(--muted)", fontSize: "14px" }}>
                No destinations match your search.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}