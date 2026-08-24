
import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { createClient } from "@/utils/supabase/server";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export async function POST(request) {
  try {
    
    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "You must be logged in." }, { status: 401 });
    }

    const { destinationId, destinationName, numberOfDays, description } =
      await request.json();

    if (!destinationId || !destinationName || !description) {
      return NextResponse.json(
        { error: "Missing destination or description." },
        { status: 400 }
      );
    }

    
    const days = Math.min(Math.max(Number(numberOfDays) || 1, 1), 7);

    
    const { data: hotels } = await supabase
      .from("hotels")
      .select("id, name, price_tier")
      .eq("destination_id", destinationId);

    const { data: restaurants } = await supabase
      .from("restaurants")
      .select("id, name, cuisine, price_tier")
      .eq("destination_id", destinationId);

    const { data: places } = await supabase
      .from("places")
      .select("id, name, category")
      .eq("destination_id", destinationId);

    const hotelList = (hotels || [])
      .map((h) => `- id:${h.id} "${h.name}" (${h.price_tier || "price unknown"})`)
      .join("\n");
    const restaurantList = (restaurants || [])
      .map(
        (r) =>
          `- id:${r.id} "${r.name}" (${r.cuisine || "cuisine unknown"}, ${r.price_tier || "price unknown"})`
      )
      .join("\n");
    const placeList = (places || [])
      .map((p) => `- id:${p.id} "${p.name}" (${p.category || "activity"})`)
      .join("\n");

    const prompt = `Plan a ${days}-day trip to ${destinationName}.
The traveller described what they want like this: "${description}"

Only use the REAL options listed below — do not invent hotels, restaurants, or places. If nothing available fits well for a slot, add a "custom" item instead, with just a text label (good for things like "Free morning to relax" or a transport leg).

Available hotels:
${hotelList || "(none in our database yet)"}

Available restaurants:
${restaurantList || "(none in our database yet)"}

Available places/activities:
${placeList || "(none in our database yet)"}

Respond with ONLY this exact JSON shape, nothing else:
{
  "days": [
    {
      "day_number": 1,
      "title": "short day title",
      "note": "",
      "items": [
        {
          "item_type": "hotel" | "restaurant" | "place" | "custom",
          "reference_id": <the real id number from a list above, or null for custom>,
          "label": "the name to display",
          "start_time": "e.g. 9:00 AM",
          "cost": <a reasonable estimate in BDT, or null>,
          "category": "transport" | "stay" | "food" | "activity" | "other",
          "note": ""
        }
      ]
    }
  ]
}
Create exactly ${days} days.`;

    const message = await anthropic.messages.create({
      model: "claude-sonnet-5",
      max_tokens: 4096,
      system:
        "You are a trip-planning assistant for TripPlannerBD, a travel app for Bangladesh. You respond ONLY with valid JSON matching the exact shape requested in the message — no markdown formatting, no code fences, no explanation text before or after the JSON.",
      messages: [{ role: "user", content: prompt }],
    });

    const textBlock = message.content.find((block) => block.type === "text");
    const rawText = textBlock ? textBlock.text : "";

    
    const cleaned = rawText.replace(/```json|```/g, "").trim();

    let parsed;
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      return NextResponse.json(
        { error: "Couldn't generate a valid plan. Please try again." },
        { status: 500 }
      );
    }

    
    const validHotelIds = new Set((hotels || []).map((h) => h.id));
    const validRestaurantIds = new Set((restaurants || []).map((r) => r.id));
    const validPlaceIds = new Set((places || []).map((p) => p.id));

    function validateItem(item) {
      const refId = item.reference_id != null ? Number(item.reference_id) : null;

      if (item.item_type === "hotel" && validHotelIds.has(refId)) {
        return { ...item, reference_id: refId };
      }
      if (item.item_type === "restaurant" && validRestaurantIds.has(refId)) {
        return { ...item, reference_id: refId };
      }
      if (item.item_type === "place" && validPlaceIds.has(refId)) {
        return { ...item, reference_id: refId };
      }
      
      return { ...item, item_type: "custom", reference_id: null };
    }

    const validatedDays = (parsed.days || []).map((day) => ({
      day_number: day.day_number,
      title: day.title || `Day ${day.day_number}`,
      note: day.note || "",
      items: (day.items || []).map(validateItem),
    }));

    return NextResponse.json({ days: validatedDays });
  } catch (err) {
    console.error("plan-trip error:", err);
    return NextResponse.json(
      { error: "Something went wrong generating your plan." },
      { status: 500 }
    );
  }
}