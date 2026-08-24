import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

const REFUSAL_MESSAGE = "I don't have any suggestions for that, sorry!";

export async function POST(request) {
  try {
    const { mood } = await request.json();

    if (!mood || !mood.trim()) {
      return NextResponse.json({ reply: REFUSAL_MESSAGE, matches: [] });
    }

    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    
    const { data: destinations } = await supabase
      .from("destinations")
      .select("id, name, category, rating, description")
      .limit(50);

    
    let packagesQuery = supabase
      .from("packages")
      .select("id, title, description, style_tags, is_public, creator_id")
      .limit(50);

    packagesQuery = user
      ? packagesQuery.or(`is_public.eq.true,creator_id.eq.${user.id}`)
      : packagesQuery.eq("is_public", true);

    const { data: packages } = await packagesQuery;

   
    let tripsQuery = supabase
      .from("trips")
      .select("id, title, description, is_public, user_id, start_date, end_date")
      .limit(50);

    tripsQuery = user
      ? tripsQuery.or(`is_public.eq.true,user_id.eq.${user.id}`)
      : tripsQuery.eq("is_public", true);

    const { data: trips } = await tripsQuery;

    const destinationsList = (destinations || [])
      .map(
        (d) =>
          `id:${d.id} | ${d.name} | ${d.category} | ★${d.rating ?? "N/A"} | ${d.description ?? ""}`
      )
      .join("\n");

    const packagesList = (packages || [])
      .map(
        (p) =>
          `id:${p.id} | ${p.title} | tags:${(p.style_tags || []).join(",")} | ${p.description ?? ""}`
      )
      .join("\n");

    const tripsList = (trips || [])
      .map(
        (t) =>
          `id:${t.id} | ${t.title} | ${t.start_date} to ${t.end_date} | ${t.description ?? ""}`
      )
      .join("\n");

    const systemPrompt = `You match a user's described mood/feeling to real items from TripPlannerBD's database.

DESTINATIONS:
${destinationsList || "(none available)"}

PACKAGES (public, or created by this user):
${packagesList || "(none available)"}

TRIPS (public, or belonging to this user):
${tripsList || "(none available)"}

RULES:
- Only suggest items that appear in the lists above. Never invent an id, name, or item that isn't listed.
- If the mood is inappropriate, offensive, or has nothing to do with travel/trip planning, respond with the exact refusal below and an empty matches array.
- If nothing in the lists reasonably matches the mood, also use the exact refusal with an empty matches array — do not force a weak match.
- Respond with ONLY valid JSON, no other text, no markdown fences, in this exact shape:
{"reply": "<one short, friendly sentence>", "matches": [{"type": "destination" | "package" | "trip", "id": <number>, "name": "<name>"}]}
- For a refusal, use exactly: {"reply": "${REFUSAL_MESSAGE}", "matches": []}
- Limit matches to at most 6 items.`;

    const response = await anthropic.messages.create({
      model: "claude-sonnet-5",
      max_tokens: 600,
      system: systemPrompt,
      messages: [{ role: "user", content: mood }],
    });

    const textBlock = response.content.find((block) => block.type === "text");
    let parsed;

    try {
      parsed = JSON.parse(textBlock?.text || "{}");
    } catch {
      parsed = { reply: REFUSAL_MESSAGE, matches: [] };
    }

    if (!parsed.reply || !Array.isArray(parsed.matches)) {
      parsed = { reply: REFUSAL_MESSAGE, matches: [] };
    }

    return NextResponse.json(parsed);
  } catch (error) {
    console.error("Mood match error:", error);
    return NextResponse.json(
      { reply: REFUSAL_MESSAGE, matches: [] },
      { status: 500 }
    );
  }
}