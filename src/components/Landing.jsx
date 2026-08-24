import Link from "next/link";
import FeatureCard from "@/components/FeatureCard";

const features = [
  {
    icon: "🗺️",
    title: "Plan every detail",
    text: "Build day-by-day trips with real hotels, restaurants, and stops, and watch the budget add up by category as you go.",
  },
  {
    icon: "⭐",
    title: "Explore and review",
    text: "Browse destinations and places across Bangladesh, read reviews, and save your favourites to plan later.",
  },
  {
    icon: "👥",
    title: "Travel together",
    text: "Make a trip public, invite friends, or join someone else's group trip whenever there's a seat open.",
  },
  {
    icon: "✨",
    title: "Get AI help",
    text: "Describe the trip you want and let the assistant put together a starting plan from real places.",
  },
];


export default function Landing() {
  return (
    <div className="max-w-5xl mx-auto px-6 py-16">
      {/* Hero */}
      <div className="text-center max-w-2xl mx-auto">
        <p className="inline-block bg-teal-100 text-teal-700 text-sm font-semibold px-4 py-1 rounded-full mb-5">
          Trip planning for Bangladesh
        </p>
        <h1 className="text-4xl md:text-5xl font-bold leading-tight mb-4">
          Plan trips across <span className="text-teal-600">Bangladesh</span>,
          down to the detail.
        </h1>
        <p className="text-gray-600 text-lg mb-8">
          Discover real destinations, build detailed day-by-day plans with clear
          budgets, and travel together, all in one place.
        </p>

        <div className="flex gap-3 justify-center">
          <Link
            href="/signup"
            className="bg-teal-600 hover:bg-teal-700 text-white font-semibold px-6 py-3 rounded-full transition"
          >
            Get started
          </Link>
          <Link
            href="/login"
            className="bg-white hover:bg-teal-50 text-teal-700 font-semibold px-6 py-3 rounded-full border border-teal-200 transition"
          >
            Log in
          </Link>
        </div>

        <p className="text-gray-500 text-sm mt-4">
          You'll need an account to explore and start planning.
        </p>
      </div>

      {/* Features */}
      <div className="mt-20">
        <h2 className="text-2xl font-bold text-center mb-2">
          Everything you need to plan a trip
        </h2>
        <p className="text-gray-600 text-sm text-center mb-8">
          From first idea to a full day-by-day plan.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {features.map((f) => (
            <FeatureCard
              key={f.title}
              icon={f.icon}
              title={f.title}
              text={f.text}
            />
          ))}
        </div>
      </div>
    </div>
  );
}