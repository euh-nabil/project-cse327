
"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/utils/supabase/client";

const ITEM_TYPES = ["place", "hotel", "restaurant", "transport", "custom"];
const CATEGORIES = ["transport", "stay", "food", "activity", "other"];


function defaultCategoryFor(type) {
  if (type === "hotel") return "stay";
  if (type === "restaurant") return "food";
  if (type === "transport") return "transport";
  if (type === "place") return "activity";
  return "other";
}


export default function TripBuilder({ destinationId, days, setDays }) {
  const [hotels, setHotels] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [places, setPlaces] = useState([]);

  // Which day currently has its "add item" form open (null = none open).
  const [addingToDayIndex, setAddingToDayIndex] = useState(null);

  
  const [draftType, setDraftType] = useState("place");
  const [draftSearch, setDraftSearch] = useState("");
  const [draftReferenceId, setDraftReferenceId] = useState(null);
  const [draftLabel, setDraftLabel] = useState("");
  const [draftTime, setDraftTime] = useState("");
  const [draftCost, setDraftCost] = useState("");
  const [draftCategory, setDraftCategory] = useState("activity");
  const [draftNote, setDraftNote] = useState("");

  useEffect(() => {
    if (!destinationId) return;

    async function loadEntities() {
      const supabase = createClient();

      const { data: hotelRows } = await supabase
        .from("hotels")
        .select("id, name")
        .eq("destination_id", destinationId);
      setHotels(hotelRows || []);

      const { data: restaurantRows } = await supabase
        .from("restaurants")
        .select("id, name")
        .eq("destination_id", destinationId);
      setRestaurants(restaurantRows || []);

      const { data: placeRows } = await supabase
        .from("places")
        .select("id, name")
        .eq("destination_id", destinationId);
      setPlaces(placeRows || []);
    }
    loadEntities();
  }, [destinationId]);

  function resetDraft() {
    setDraftType("place");
    setDraftSearch("");
    setDraftReferenceId(null);
    setDraftLabel("");
    setDraftTime("");
    setDraftCost("");
    setDraftCategory("activity");
    setDraftNote("");
  }

  function handleTypeChange(newType) {
    setDraftType(newType);
    setDraftCategory(defaultCategoryFor(newType));
    setDraftSearch("");
    setDraftReferenceId(null);
    setDraftLabel("");
  }

  
  const searchableList =
    draftType === "hotel"
      ? hotels
      : draftType === "restaurant"
      ? restaurants
      : draftType === "place"
      ? places
      : [];
  const isSearchable =
    draftType === "hotel" || draftType === "restaurant" || draftType === "place";

  const searchMatches =
    isSearchable && draftSearch.trim().length >= 2
      ? searchableList.filter((e) =>
          e.name.toLowerCase().includes(draftSearch.trim().toLowerCase())
        )
      : [];

  function pickMatch(match) {
    setDraftReferenceId(match.id);
    setDraftLabel(match.name);
    setDraftSearch(match.name);
  }


  function handleAddDay() {
    const newDay = {
      day_number: days.length + 1,
      title: `Day ${days.length + 1}`,
      note: "",
      items: [],
    };
    setDays([...days, newDay]);
  }

  function handleRemoveDay(dayIndex) {
    const remaining = days.filter((_, index) => index !== dayIndex);
    // Renumber so "Day 1, Day 2, ..." always matches the real order.
    const renumbered = remaining.map((day, index) => ({
      ...day,
      day_number: index + 1,
    }));
    setDays(renumbered);
  }

  function handleMoveDay(dayIndex, direction) {
    const newIndex = dayIndex + direction; // direction is -1 (up) or 1 (down)
    if (newIndex < 0 || newIndex >= days.length) return;

    const newDays = [...days];
    const temp = newDays[dayIndex];
    newDays[dayIndex] = newDays[newIndex];
    newDays[newIndex] = temp;

    const renumbered = newDays.map((day, index) => ({
      ...day,
      day_number: index + 1,
    }));
    setDays(renumbered);
  }

  function handleDayFieldChange(dayIndex, field, value) {
    const updatedDays = days.map((day, index) =>
      index === dayIndex ? { ...day, [field]: value } : day
    );
    setDays(updatedDays);
  }


  function handleAddItem(dayIndex) {
    if (!draftLabel.trim()) return; // need at least a name

    const newItem = {
      item_type: draftType,
      reference_id: draftReferenceId,
      label: draftLabel.trim(),
      start_time: draftTime,
      cost: draftCost ? Number(draftCost) : null,
      category: draftCategory,
      note: draftNote,
    };

    
    const updatedDays = days.map((day, index) => {
      if (index !== dayIndex) return day;
      return { ...day, items: [...day.items, newItem] };
    });

    setDays(updatedDays);
    resetDraft();
    setAddingToDayIndex(null);
  }

  function handleRemoveItem(dayIndex, itemIndex) {
    const updatedDays = days.map((day, index) => {
      if (index !== dayIndex) return day;
      return { ...day, items: day.items.filter((_, i) => i !== itemIndex) };
    });
    setDays(updatedDays);
  }

  function handleMoveItem(dayIndex, itemIndex, direction) {
    const day = days[dayIndex];
    const newIndex = itemIndex + direction;
    if (newIndex < 0 || newIndex >= day.items.length) return;

    const newItems = [...day.items];
    const temp = newItems[itemIndex];
    newItems[itemIndex] = newItems[newIndex];
    newItems[newIndex] = temp;

    const updatedDays = days.map((d, index) =>
      index === dayIndex ? { ...d, items: newItems } : d
    );
    setDays(updatedDays);
  }


  const allItems = [];
  days.forEach((day) => {
    day.items.forEach((item) => allItems.push(item));
  });

  const totalCost = allItems.reduce((sum, item) => sum + (item.cost || 0), 0);

  const costByCategory = {};
  allItems.forEach((item) => {
    const cat = item.category || "other";
    costByCategory[cat] = (costByCategory[cat] || 0) + (item.cost || 0);
  });

  return (
    <div>
      {/* Live budget summary */}
      <div className="bg-teal-50 border border-teal-200 rounded-xl p-4 mb-6">
        <p className="text-sm text-teal-800 font-semibold mb-2">
          Estimated total: ৳{totalCost.toLocaleString()} per person
        </p>
        <div className="flex flex-wrap gap-3 text-xs text-teal-700">
          {Object.entries(costByCategory).map(([cat, amount]) => (
            <span key={cat} className="capitalize">
              {cat}: ৳{amount.toLocaleString()}
            </span>
          ))}
        </div>
      </div>

      {/* Days */}
      <div className="space-y-4">
        {days.map((day, dayIndex) => (
          <div
            key={dayIndex}
            className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm"
          >
            <div className="flex items-center justify-between mb-2 gap-2">
              <input
                type="text"
                value={day.title}
                onChange={(e) =>
                  handleDayFieldChange(dayIndex, "title", e.target.value)
                }
                className="font-bold text-lg border-b border-transparent hover:border-gray-300 focus:border-teal-500 focus:outline-none flex-1"
              />
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => handleMoveDay(dayIndex, -1)}
                  disabled={dayIndex === 0}
                  className="text-gray-400 hover:text-teal-700 disabled:opacity-30 px-1"
                >
                  ↑
                </button>
                <button
                  type="button"
                  onClick={() => handleMoveDay(dayIndex, 1)}
                  disabled={dayIndex === days.length - 1}
                  className="text-gray-400 hover:text-teal-700 disabled:opacity-30 px-1"
                >
                  ↓
                </button>
                <button
                  type="button"
                  onClick={() => handleRemoveDay(dayIndex)}
                  className="text-red-400 hover:text-red-600 px-1"
                >
                  ✕
                </button>
              </div>
            </div>

            <textarea
              value={day.note}
              onChange={(e) =>
                handleDayFieldChange(dayIndex, "note", e.target.value)
              }
              placeholder="Notes for this day (optional)"
              rows={1}
              className="w-full text-sm text-gray-600 border border-gray-200 rounded-lg px-2 py-1 mb-3 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />

            {/* Items */}
            <div className="space-y-2 mb-3">
              {day.items.map((item, itemIndex) => (
                <div
                  key={itemIndex}
                  className="flex items-center justify-between bg-gray-50 border border-gray-200 rounded-lg px-3 py-2"
                >
                  <div>
                    <p className="text-sm font-semibold">
                      {item.start_time && (
                        <span className="text-gray-400 font-normal mr-2">
                          {item.start_time}
                        </span>
                      )}
                      {item.label}
                    </p>
                    <p className="text-xs text-gray-500 capitalize">
                      {item.category}
                      {item.cost ? ` · ৳${Number(item.cost).toLocaleString()}` : ""}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => handleMoveItem(dayIndex, itemIndex, -1)}
                      disabled={itemIndex === 0}
                      className="text-gray-400 hover:text-teal-700 disabled:opacity-30 px-1 text-sm"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveItem(dayIndex, itemIndex, 1)}
                      disabled={itemIndex === day.items.length - 1}
                      className="text-gray-400 hover:text-teal-700 disabled:opacity-30 px-1 text-sm"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(dayIndex, itemIndex)}
                      className="text-red-400 hover:text-red-600 px-1 text-sm"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Add item */}
            {addingToDayIndex === dayIndex ? (
              <div className="border border-teal-200 rounded-lg p-3 bg-teal-50">
                <div className="grid grid-cols-2 gap-2 mb-2">
                  <select
                    value={draftType}
                    onChange={(e) => handleTypeChange(e.target.value)}
                    className="border border-gray-300 rounded-lg px-2 py-1.5 text-sm bg-white"
                  >
                    {ITEM_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type.charAt(0).toUpperCase() + type.slice(1)}
                      </option>
                    ))}
                  </select>
                  <select
                    value={draftCategory}
                    onChange={(e) => setDraftCategory(e.target.value)}
                    className="border border-gray-300 rounded-lg px-2 py-1.5 text-sm bg-white"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat.charAt(0).toUpperCase() + cat.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>

                {isSearchable ? (
                  
                  <div className="mb-2 relative">
                    <input
                      type="text"
                      value={draftSearch}
                      onChange={(e) => {
                        setDraftSearch(e.target.value);
                        setDraftReferenceId(null);
                        setDraftLabel(e.target.value);
                      }}
                      placeholder={`Search ${draftType}s...`}
                      className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                    {searchMatches.length > 0 && !draftReferenceId && (
                      <div className="border border-gray-200 rounded-lg mt-1 bg-white shadow-sm">
                        {searchMatches.map((match) => (
                          <button
                            type="button"
                            key={match.id}
                            onClick={() => pickMatch(match)}
                            className="block w-full text-left px-3 py-1.5 text-sm hover:bg-teal-50"
                          >
                            {match.name}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <input
                    type="text"
                    value={draftLabel}
                    onChange={(e) => setDraftLabel(e.target.value)}
                    placeholder="What is it? (e.g. Bus from Dhaka)"
                    className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm mb-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                )}

                <div className="grid grid-cols-2 gap-2 mb-2">
                  <input
                    type="text"
                    value={draftTime}
                    onChange={(e) => setDraftTime(e.target.value)}
                    placeholder="Time (e.g. 9:00 AM)"
                    className="border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                  <input
                    type="number"
                    value={draftCost}
                    onChange={(e) => setDraftCost(e.target.value)}
                    placeholder="Cost per person (৳)"
                    className="border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>

                <textarea
                  value={draftNote}
                  onChange={(e) => setDraftNote(e.target.value)}
                  placeholder="Note (optional)"
                  rows={1}
                  className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm mb-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleAddItem(dayIndex)}
                    className="bg-teal-600 hover:bg-teal-700 text-white font-semibold px-3 py-1.5 rounded-full text-sm transition"
                  >
                    Add
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      resetDraft();
                      setAddingToDayIndex(null);
                    }}
                    className="text-gray-500 text-sm px-3 py-1.5"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAddingToDayIndex(dayIndex)}
                className="text-teal-700 font-semibold text-sm"
              >
                + Add Item
              </button>
            )}
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={handleAddDay}
        className="mt-4 w-full border border-dashed border-teal-300 text-teal-700 font-semibold py-2 rounded-xl hover:bg-teal-50 transition"
      >
        + Add Day
      </button>
    </div>
  );
}