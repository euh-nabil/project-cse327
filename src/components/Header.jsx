
"use client"; // uses onClick + hooks, so this must be a client component

import Link from "next/link";
import { useState, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import styles from "./Header.module.css";

const navItems = [
  { label: "Home", href: "/" },
  { label: "Plan with AI", href: "/plan" },
  { label: "Mood Matcher", href: "/mood" },
  { label: "Destinations", href: "/destinations" },
  { label: "Packages", href: "/packages" },
  { label: "Hotels", href: "/hotels" },
  { label: "Restaurants", href: "/restaurants" },
  { label: "Places", href: "/places" },
  { label: "Transport", href: "/transport" },
  { label: "My Trips", href: "/trips" },
  { label: "Wishlist", href: "/wishlist" },
  { label: "Friends", href: "/friends" },
  { label: "Notifications", href: "/notifications" },
  { label: "My Profile", href: "/profile" },
];

const badgeStyle = {
  marginLeft: "4px",
  display: "inline-block",
  background: "#ef4444",
  color: "white",
  fontSize: "11px",
  fontWeight: "bold",
  borderRadius: "9999px",
  padding: "1px 6px",
  verticalAlign: "top",
};

export default function Header() {
  const pathname = usePathname(); 
  const router = useRouter();

  const [user, setUser] = useState(null);
  const [checked, setChecked] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  async function loadUnreadCount(supabase, userId) {
    const { data } = await supabase
      .from("notifications")
      .select("id")
      .eq("user_id", userId)
      .eq("is_read", false);
    setUnreadCount(data ? data.length : 0);
  }

  useEffect(() => {
    const supabase = createClient();

    async function checkUser() {
      const { data } = await supabase.auth.getUser();
      setUser(data.user);
      setChecked(true);
      if (data.user) {
        loadUnreadCount(supabase, data.user.id);
      }
    }
    checkUser();

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session ? session.user : null);
        setChecked(true);
        if (session) {
          loadUnreadCount(supabase, session.user.id);
        } else {
          setUnreadCount(0);
        }
      }
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (user) {
      const supabase = createClient();
      loadUnreadCount(supabase, user.id);
    }
  }, [pathname]);

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  if (!checked || !user) return null;

  return (
    <div className={styles.navbar}>
      <Link href="/" className={styles.brand}>
        <div className={styles.logoIcon}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
          </svg>
        </div>
        TripPlannerBD
      </Link>

      <div className={styles.navLinks}>
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={pathname === item.href ? styles.active : ""}
          >
            {item.label}
            {item.href === "/notifications" && unreadCount > 0 && (
              <span style={badgeStyle}>{unreadCount}</span>
            )}
          </Link>
        ))}
      </div>

      <div className={styles.actions}>
        <button
          onClick={handleLogout}
          className={`${styles.btn} ${styles.btnPrimary}`}
        >
          Log Out
        </button>
      </div>
    </div>
  );
}