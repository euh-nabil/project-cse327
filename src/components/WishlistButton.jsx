
"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/utils/supabase/client";

export default function WishlistButton({ entityType, entityId }) {
  const [saved, setSaved] = useState(false);

  const [checked, setChecked] = useState(false);

  useEffect(() => {
    async function checkSaved() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setChecked(true);
        return; 
      }

      const { data } = await supabase
        .from("wishlist")
        .select("id")
        .eq("user_id", user.id)
        .eq("entity_type", entityType)
        .eq("entity_id", entityId)
        .maybeSingle();

      setSaved(!!data);
      setChecked(true);
    }
    checkSaved();
  }, [entityType, entityId]);

  async function handleToggle() {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return; 

    if (saved) {
      await supabase
        .from("wishlist")
        .delete()
        .eq("user_id", user.id)
        .eq("entity_type", entityType)
        .eq("entity_id", entityId);
      setSaved(false);
    } else {
      await supabase.from("wishlist").insert({
        user_id: user.id,
        entity_type: entityType,
        entity_id: entityId,
      });
      setSaved(true);
    }
  }

  if (!checked) return null; 

  return (
    <button
      onClick={handleToggle}
      className={`w-full font-semibold px-4 py-2 rounded-full text-sm border transition ${
        saved
          ? "bg-teal-600 text-white border-teal-600"
          : "bg-white text-teal-700 border-teal-200 hover:bg-teal-50"
      }`}
    >
      {saved ? "♥ Saved" : "♡ Save to wishlist"}
    </button>
  );
}