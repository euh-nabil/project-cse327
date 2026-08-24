
"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/utils/supabase/client";
import Landing from "@/components/Landing";
import Dashboard from "@/components/Dashboard";


export default function HomePage() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function checkUser() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      setUser(user);
      setLoading(false);
    }
    checkUser();
  }, []);

  
  if (loading) {
    return null;
  }

  return user ? <Dashboard /> : <Landing />;
}
