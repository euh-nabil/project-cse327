
"use client";

export default function Avatar({ name, url, size = 32 }) {
  const initial = name ? name.charAt(0).toUpperCase() : "?";

  return (
    <div
      className="rounded-full bg-teal-100 flex items-center justify-center font-bold text-teal-700 overflow-hidden shrink-0"
      style={{
        width: size,
        height: size,
        fontSize: Math.max(10, size * 0.4),
      }}
    >
      {url ? (
        <img
          src={url}
          alt={name}
          className="w-full h-full object-cover"
          onError={(e) => {
            e.target.style.display = "none";
          }}
        />
      ) : (
        initial
      )}
    </div>
  );
}