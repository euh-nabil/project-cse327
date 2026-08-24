
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import { DISTRICTS } from "@/lib/districts";
import ImageField from "@/components/ImageField";
import Avatar from "@/components/Avatar";


export default function ProfilePage() {
  const router = useRouter();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [username, setUsername] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [nationality, setNationality] = useState("");
  const [homeDistrict, setHomeDistrict] = useState("");
  const [hometown, setHometown] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [email, setEmail] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState(false);

  
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const today = new Date().toISOString().split("T")[0];

  useEffect(() => {
    async function loadProfile() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }
      setEmail(user.email || "");

      const { data: profile } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

      
      if (!profile) {
        router.push("/complete-profile");
        return;
      }

      setFirstName(profile.first_name || "");
      setLastName(profile.last_name || "");
      setUsername(profile.username || "");
      setBirthDate(profile.birth_date || "");
      setNationality(profile.nationality || "");
      setHomeDistrict(profile.home_district || "");
      setHometown(profile.hometown || "");
      setBio(profile.bio || "");
      setAvatarUrl(profile.avatar_url || "");

      setLoading(false);
    }
    loadProfile();
  }, []);

  async function handleSave(e) {
    e.preventDefault();
    setError("");
    setSaved(false);

    
    const cleanUsername = username.trim().toLowerCase();
    if (cleanUsername && !/^[a-z0-9_]{3,20}$/.test(cleanUsername)) {
      setError(
        "Usernames can only use lowercase letters, numbers, and underscores (3-20 characters)."
      );
      return;
    }

    setSaving(true);

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { error: updateError } = await supabase
      .from("profiles")
      .update({
        first_name: firstName,
        last_name: lastName,
        username: cleanUsername || null,
        birth_date: birthDate || null,
        nationality: nationality || null,
        home_district: homeDistrict || null,
        hometown: hometown || null,
        bio: bio || null,
        avatar_url: avatarUrl || null,
      })
      .eq("id", user.id);

    setSaving(false);

    if (updateError) {
      
      if (updateError.code === "23505") {
        setError("That username is already taken. Please try another.");
      } else {
        setError("Something went wrong saving your profile. Please try again.");
      }
      return;
    }

    setSaved(true);
  }

  
  async function handlePasswordChange(e) {
    e.preventDefault();
    setPasswordError("");
    setPasswordSuccess(false);

    if (newPassword.length < 6) {
      setPasswordError("Your new password needs to be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("New password and confirmation don't match.");
      return;
    }

    setPasswordSaving(true);
    const supabase = createClient();

    const { error: verifyError } = await supabase.auth.signInWithPassword({
      email,
      password: currentPassword,
    });

    if (verifyError) {
      setPasswordError("Your current password is incorrect.");
      setPasswordSaving(false);
      return;
    }

    const { error: updateError } = await supabase.auth.updateUser({
      password: newPassword,
    });

    setPasswordSaving(false);

    if (updateError) {
      setPasswordError("Something went wrong changing your password. Please try again.");
      return;
    }

    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setPasswordSuccess(true);
  }

  
  async function handleDeleteAccount() {
    setDeleteError("");
    setDeleting(true);

    const response = await fetch("/api/delete-account", { method: "POST" });
    const result = await response.json();

    if (!response.ok) {
      setDeleteError(result.error || "Something went wrong. Please try again.");
      setDeleting(false);
      return;
    }

    
    router.push("/");
  }

  if (loading) {
    return (
      <div className="max-w-xl mx-auto px-6 py-12 text-gray-600">
        Loading...
      </div>
    );
  }

  const fullName = `${firstName} ${lastName}`.trim() || "Your Name";

  return (
    <div className="max-w-xl mx-auto px-6 py-12">
      <div className="bg-white border border-gray-200 rounded-xl p-8 shadow-sm">
        <h1 className="text-2xl font-bold mb-1">My Profile</h1>
        <p className="text-gray-600 text-sm mb-6">
          This is what other people see on your public profile.
        </p>

        {error && (
          <p className="bg-red-50 text-red-700 text-sm rounded-lg px-4 py-2 mb-4">
            {error}
          </p>
        )}
        {saved && (
          <p className="bg-teal-50 text-teal-700 text-sm rounded-lg px-4 py-2 mb-4">
            Profile saved.
          </p>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          {/* Avatar preview + URL field */}
          <div className="flex items-center gap-4 mb-2">
            <Avatar name={fullName} url={avatarUrl} size={48} />
            <div className="flex-1">
              <ImageField
                value={avatarUrl}
                onChange={setAvatarUrl}
                folder="avatars"
                label="Profile picture"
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
            <label className="block text-sm font-medium mb-1">
              Username{" "}
              <span className="text-gray-400 font-normal">(optional)</span>
            </label>
            <div className="flex items-center border border-gray-300 rounded-lg focus-within:ring-2 focus-within:ring-teal-500">
              <span className="pl-3 text-gray-400 text-sm">@</span>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="yourname"
                className="w-full px-2 py-2 text-sm focus:outline-none rounded-lg"
              />
            </div>
            <p className="text-gray-400 text-xs mt-1">
              Lowercase letters, numbers, and underscores only — this is what
              other people can search for and see on your profile.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Bio <span className="text-gray-400 font-normal">(optional)</span>
            </label>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={3}
              placeholder="A short line about yourself"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Birth date</label>
            <input
              type="date"
              value={birthDate}
              max={today}
              onChange={(e) => setBirthDate(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Nationality</label>
            <input
              type="text"
              value={nationality}
              onChange={(e) => setNationality(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Home district</label>
            <select
              value={homeDistrict}
              onChange={(e) => setHomeDistrict(e.target.value)}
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
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full bg-teal-600 hover:bg-teal-700 disabled:bg-teal-300 text-white font-semibold px-4 py-2.5 rounded-full transition"
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </form>
      </div>

      
      <div className="bg-white border border-gray-200 rounded-xl p-8 shadow-sm mt-6">
        <h2 className="text-lg font-bold mb-1">Account & Security</h2>
        <p className="text-gray-600 text-sm mb-6">
          Your login email and password.
        </p>

        <div className="mb-6">
          <label className="block text-sm font-medium mb-1">Email</label>
          <p className="text-gray-700 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm">
            {email}
          </p>
        </div>

        <form onSubmit={handlePasswordChange} className="space-y-4">
          <h3 className="text-sm font-semibold text-gray-700">
            Change Password
          </h3>

          {passwordError && (
            <p className="bg-red-50 text-red-700 text-sm rounded-lg px-4 py-2">
              {passwordError}
            </p>
          )}
          {passwordSuccess && (
            <p className="bg-teal-50 text-teal-700 text-sm rounded-lg px-4 py-2">
              Password changed successfully.
            </p>
          )}

          <div>
            <label className="block text-sm font-medium mb-1">
              Current password
            </label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">
                New password
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                minLength={6}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">
                Confirm new password
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                minLength={6}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={passwordSaving}
            className="bg-teal-600 hover:bg-teal-700 disabled:bg-teal-300 text-white font-semibold px-4 py-2 rounded-full text-sm transition"
          >
            {passwordSaving ? "Changing..." : "Change Password"}
          </button>
        </form>
      </div>

      
      <div className="bg-white border border-red-200 rounded-xl p-8 shadow-sm mt-6">
        <h2 className="text-lg font-bold text-red-700 mb-1">Danger Zone</h2>
        <p className="text-gray-600 text-sm mb-4">
          Permanently deletes your account and everything tied to it — your
          trips, packages, reviews, friendships, all of it. This cannot be
          undone.
        </p>

        {deleteError && (
          <p className="bg-red-50 text-red-700 text-sm rounded-lg px-4 py-2 mb-4">
            {deleteError}
          </p>
        )}

        <label className="block text-sm font-medium mb-1">
          Type <span className="font-mono font-bold">DELETE</span> to confirm
        </label>
        <input
          type="text"
          value={deleteConfirmText}
          onChange={(e) => setDeleteConfirmText(e.target.value)}
          className="w-full border border-red-300 rounded-lg px-3 py-2 mb-3 focus:outline-none focus:ring-2 focus:ring-red-500"
        />

        <button
          type="button"
          onClick={handleDeleteAccount}
          disabled={deleteConfirmText !== "DELETE" || deleting}
          className="w-full bg-red-600 hover:bg-red-700 disabled:bg-gray-200 disabled:text-gray-400 text-white font-semibold px-4 py-2.5 rounded-full transition"
        >
          {deleting ? "Deleting..." : "Delete My Account Permanently"}
        </button>
      </div>
    </div>
  );
}