import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

const SITE_GUIDE = `
TripPlannerBD site map — use these to direct users to the right page:

- / — Home page, overview of features
- /destinations — Browse and search all destinations, filter by category
- /destinations/[id] — Destination detail page: info, reviews, ratings
- /packages — Browse trip packages other users have shared
- /packages/new — Create a new trip package
- /packages/[id] — View a specific package's details
- /trips — View your own trips
- /trips/new — Start planning a new trip
- /trips/[id] — View details of a specific trip (itinerary, days, discussion)
- /hotels — Browse hotel listings
- /hotels/new — Add a new hotel listing
- /hotels/[id] — View a specific hotel
- /restaurants — Browse restaurant listings
- /restaurants/new — Add a new restaurant listing
- /restaurants/[id] — View a specific restaurant
- /places — Browse general points of interest
- /places/[id] — View a specific place
- /transport — Transport options between locations
- /friends — Manage friends/connections
- /profile — View/edit your profile
- /notifications — View notifications
- /mood — Mood-based recommendations
- /login, /signup — Authentication
`;

export async function POST(request) {
  try {
    const { messages } = await request.json();
    const supabase = await createClient();

    // Public data: real destinations to ground answers
    const { data: destinations } = await supabase
      .from("destinations")
      .select("name, category, rating")
      .order("rating", { ascending: false })
      .limit(30);

    const destinationsContext = destinations
      ? destinations
          .map((d) => `${d.name} (${d.category}, ★${d.rating ?? "N/A"})`)
          .join("\n")
      : "No destination data available.";

    // Public data: packages
    const { data: packages } = await supabase
      .from("packages")
      .select("title")
      .limit(20);

    const packagesContext = packages
      ? packages.map((p) => p.title).join(", ")
      : "No package data available.";

    // Private data: ONLY the current logged-in user's own info
    const {
      data: { user },
    } = await supabase.auth.getUser();

    let userContext = "The visitor is not logged in.";

    if (user) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("display_name")
        .eq("id", user.id)
        .single();

      const { data: myTrips } = await supabase
        .from("trips")
        .select("title")
        .eq("user_id", user.id)
        .limit(10);

      const tripsList = myTrips?.length
        ? myTrips.map((t) => t.title).join(", ")
        : "no trips yet";

      userContext = `The visitor is logged in as "${
        profile?.display_name || "a user"
      }". Their own trips: ${tripsList}.`;
    }

    const systemPrompt = `You are Shohayok AI, the assistant for TripPlannerBD, a Bangladesh travel planning app.

${SITE_GUIDE}

Real destinations currently on the site:
${destinationsContext}

Trip packages currently on the site:
${packagesContext}

About the current visitor:
${userContext}

RULES:
- Only answer questions related to TripPlannerBD, Bangladesh travel, or the features/pages listed above.
- When relevant, tell the user which page to visit (e.g. "You can find that on the /destinations page").
- Never reveal or discuss other users' private data — you only have access to the current visitor's own info.
- For ANY question unrelated to this website or Bangladesh travel (e.g. politics, personal opinions, unrelated topics), reply with EXACTLY this and nothing else: "Sorry, can't help you with that"
- Be concise and friendly.`;

    const response = await anthropic.messages.create({
      model: "claude-sonnet-5",
      max_tokens: 1024,
      system: systemPrompt,
      messages: messages,
    });

    const textBlock = response.content.find((block) => block.type === "text");
    const reply = textBlock?.text || "Sorry, I couldn't generate a response.";

    return NextResponse.json({ reply });
  } catch (error) {
    console.error("Anthropic API error:", error);
    return NextResponse.json(
      { error: "Failed to get a response" },
      { status: 500 }
    );
  }
}
// import Anthropic from "@anthropic-ai/sdk";
// import { NextResponse } from "next/server";

// const anthropic = new Anthropic({
//   apiKey: process.env.ANTHROPIC_API_KEY,
// });

// export async function POST(request) {
//   try {
//     const { messages } = await request.json();

//     const response = await anthropic.messages.create({
//       model: "claude-sonnet-5",
//       max_tokens: 1024,
//       system:
//         "You are Shohayok AI, a helpful assistant for TripPlannerBD, a Bangladesh travel planning app. Answer questions about destinations, trip planning, and travel in Bangladesh. Be concise and friendly.",
//       messages: messages,
//     });

//     const textBlock = response.content.find((block) => block.type === "text");
//     const reply = textBlock?.text || "Sorry, I couldn't generate a response.";

//     return NextResponse.json({ reply });
//   } catch (error) {
//     console.error("Anthropic API error:", error);
//     return NextResponse.json(
//       { error: "Failed to get a response" },
//       { status: 500 }
//     );
//   }
// }


// import Anthropic from "@anthropic-ai/sdk";
// import { NextResponse } from "next/server";

// const anthropic = new Anthropic({
//   apiKey: process.env.ANTHROPIC_API_KEY,
// });

// export async function POST(request) {
//   try {
//     const { messages } = await request.json();

//     const response = await anthropic.messages.create({
//       model: "claude-sonnet-4-5",
//       max_tokens: 1024,
//       system:
//         "You are Shohayok AI, a helpful assistant for TripPlannerBD, a Bangladesh travel planning app. Answer questions about destinations, trip planning, and travel in Bangladesh. Be concise and friendly.",
//       messages: messages,
//     });

//     const reply = response.content[0].text;

//     return NextResponse.json({ reply });
//   } catch (error) {
//     console.error("Anthropic API error:", error);
//     return NextResponse.json(
//       { error: "Failed to get a response" },
//       { status: 500 }
//     );
//   }
// }

// src/app/api/chat/route.js
// import Anthropic from "@anthropic-ai/sdk";
// import { NextResponse } from "next/server";

// const anthropic = new Anthropic({
//   apiKey: process.env.ANTHROPIC_API_KEY,
// });

// export async function POST(request) {
//   try {
//     const { messages } = await request.json();

//     const response = await anthropic.messages.create({
//       model: "claude-sonnet-5",
//       max_tokens: 1024,
//       system:
//         "You are Shohayok AI, a helpful assistant for TripPlannerBD, a Bangladesh travel planning app. Answer questions about destinations, trip planning, and travel in Bangladesh. Be concise and friendly.",
//       messages: messages,
//     });

//     const reply = response.content[0].text;

//     return NextResponse.json({ reply });
//   } catch (error) {
//     console.error("Anthropic API error:", error);
//     return NextResponse.json(
//       { error: "Failed to get a response" },
//       { status: 500 }
//     );
//   }
// }