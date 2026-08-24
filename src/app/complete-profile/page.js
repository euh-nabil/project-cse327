
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import { DISTRICTS } from "@/lib/districts";
import Avatar from "@/components/Avatar";


export default function CompleteProfilePage() {
  const router = useRouter();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [nationality, setNationality] = useState("Bangladeshi");
  const [homeDistrict, setHomeDistrict] = useState("");
  const [hometown, setHometown] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");

  const [isEditing, setIsEditing] = useState(false); // true = profile already existed
  const [checking, setChecking] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const today = new Date().toISOString().split("T")[0];

  useEffect(() => {
    async function loadExisting() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

      if (profile) {
        setIsEditing(true);
        setFirstName(profile.first_name || "");
        setLastName(profile.last_name || "");
        setBirthDate(profile.birth_date || "");
        setNationality(profile.nationality || "Bangladeshi");
        setHomeDistrict(profile.home_district || "");
        setHometown(profile.hometown || "");
        setBio(profile.bio || "");
        setAvatarUrl(profile.avatar_url || "");
      }
      

      setChecking(false);
    }
    loadExisting();
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSaving(true);

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      return;
    }

    const fields = {
      first_name: firstName,
      last_name: lastName,
      birth_date: birthDate,
      nationality: nationality,
      home_district: homeDistrict,
      hometown: hometown,
      bio: bio || null,
      avatar_url: avatarUrl || null,
    };

    
    const { error } = isEditing
      ? await supabase.from("profiles").update(fields).eq("id", user.id)
      : await supabase.from("profiles").insert({ id: user.id, ...fields });

    if (error) {
      setError("Something went wrong saving your profile. Please try again.");
      setSaving(false);
      return;
    }

    router.push("/");
  }

  if (checking) {
    return (
      <div className="max-w-6xl mx-auto px-6 py-12 text-gray-600">
        Loading...
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto px-6 py-12">
      <div className="bg-white border border-gray-200 rounded-xl p-8 shadow-sm">
        <h1 className="text-2xl font-bold mb-1">
          {isEditing ? "Edit Profile" : "Complete your profile"}
        </h1>
        <p className="text-gray-600 text-sm mb-6">
          {isEditing
            ? "Update your details below."
            : "Tell us a little about yourself. You can change any of this later."}
        </p>

        {error && (
          <p className="bg-red-50 text-red-700 text-sm rounded-lg px-4 py-2 mb-4">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          
          <div className="flex items-center gap-4">
            <Avatar name={firstName || "?"} url={avatarUrl} size={48} />
            <div className="flex-1">
              <label className="block text-sm font-medium mb-1">
                Profile picture URL{" "}
                <span className="text-gray-400 font-normal">(optional)</span>
              </label>
              <input
                type="url"
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                placeholder="https://..."
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">First name</label>
              <input
                type="text"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                required
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Last name</label>
              <input
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                required
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          
          <div>
            <label className="block text-sm font-medium mb-1">Birth date</label>
            <input
              type="date"
              value={birthDate}
              max={today}
              onChange={(e) => setBirthDate(e.target.value)}
              required
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          
          <div>
            <label className="block text-sm font-medium mb-1">Nationality</label>
            <input
              type="text"
              value={nationality}
              onChange={(e) => setNationality(e.target.value)}
              required
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          
          <div>
            <label className="block text-sm font-medium mb-1">Home district</label>
            <select
              value={homeDistrict}
              onChange={(e) => setHomeDistrict(e.target.value)}
              required
              className="w-full border border-gray-300 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              <option value="">Select a district</option>
              {DISTRICTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          
          <div>
            <label className="block text-sm font-medium mb-1">
              Hometown{" "}
              <span className="text-gray-400 font-normal">(optional)</span>
            </label>
            <input
              type="text"
              value={hometown}
              onChange={(e) => setHometown(e.target.value)}
              placeholder="e.g. your town or area"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          
          <div>
            <label className="block text-sm font-medium mb-1">
              Bio <span className="text-gray-400 font-normal">(optional)</span>
            </label>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="A short line about yourself — shown on your public profile"
              rows={3}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full bg-teal-600 hover:bg-teal-700 disabled:bg-teal-300 text-white font-semibold px-4 py-2.5 rounded-full transition"
          >
            {saving
              ? "Saving..."
              : isEditing
              ? "Save Changes"
              : "Save and continue"}
          </button>
        </form>
      </div>
    </div>
  );
}