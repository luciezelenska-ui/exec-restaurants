import { useEffect, useMemo, useState } from "react";
import { Search, Plus, Pencil, Trash2, Download, Upload, Star, Building2, MapPin, CalendarDays, Filter } from "lucide-react";

const defaultRestaurants = [
  {
    id: "1",
    name: "CottoCrudo",
    city: "Praha",
    date: "2026-03-12",
    rating: 5,
    recommendation: "Preferred",
    tags: ["VIP", "Business Lunch", "Parking", "Private Room"],
    capacity: "6–10",
    cuisine: "Italian",
    priceLevel: "High",
    note: "Silný servis, reprezentativní prostředí, vhodné pro vedení i externí partnery.",
    createdBy: "Lucie"
  },
  {
    id: "2",
    name: "Field",
    city: "Praha",
    date: "2026-02-20",
    rating: 4,
    recommendation: "Approved",
    tags: ["Dinner", "VIP"],
    capacity: "2–6",
    cuisine: "Fine Dining",
    priceLevel: "High",
    note: "Výborná gastronomie, vhodné spíše pro menší skupiny a speciální příležitosti.",
    createdBy: "Lucie"
  },
  {
    id: "3",
    name: "Bistro No. 19",
    city: "Brno",
    date: "2026-01-18",
    rating: 2,
    recommendation: "Avoid",
    tags: ["Business Lunch"],
    capacity: "6–10",
    cuisine: "Czech",
    priceLevel: "Medium",
    note: "Průměrný servis, nižší úroveň celkového dojmu, pro vedení spíše nevhodné.",
    createdBy: "Tým"
  }
];

const tagOptions = ["VIP", "Business Lunch", "Dinner", "Parking", "Private Room", "Terrace", "Fast Service"];
const recommendationOptions = ["Preferred", "Approved", "Avoid"];
const priceLevels = ["Low", "Medium", "High"];
const capacityOptions = ["2–6", "6–10", "10+"];

const emptyForm = {
  id: "",
  name: "",
  city: "",
  date: "",
  rating: 4,
  recommendation: "Approved",
  tags: [],
  capacity: "6–10",
  cuisine: "",
  priceLevel: "Medium",
  note: "",
  createdBy: ""
};

export default function RestaurantTrackerPage() {
  const [restaurants, setRestaurants] = useState(defaultRestaurants);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState("");
  const [search, setSearch] = useState("");
  const [cityFilter, setCityFilter] = useState("All");
  const [recommendationFilter, setRecommendationFilter] = useState("All");
  const [tagFilter, setTagFilter] = useState("All");
  const [sortBy, setSortBy] = useState("dateDesc");
  const [showForm, setShowForm] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem("executive-restaurant-tracker");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setRestaurants(parsed);
        }
      } catch {
        // ignore invalid local data
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("executive-restaurant-tracker", JSON.stringify(restaurants));
  }, [restaurants]);

  const cityOptions = useMemo(() => {
    return ["All", ...Array.from(new Set(restaurants.map((r) => r.city))).filter(Boolean).sort()];
  }, [restaurants]);

  const filteredRestaurants = useMemo(() => {
    const lower = search.toLowerCase().trim();

    const filtered = restaurants.filter((restaurant) => {
      const matchesSearch =
        !lower ||
        [
          restaurant.name,
          restaurant.city,
          restaurant.note,
          restaurant.cuisine,
          restaurant.createdBy,
          restaurant.recommendation,
          ...(restaurant.tags || [])
        ]
          .join(" ")
          .toLowerCase()
          .includes(lower);

      const matchesCity = cityFilter === "All" || restaurant.city === cityFilter;
      const matchesRecommendation =
        recommendationFilter === "All" || restaurant.recommendation === recommendationFilter;
      const matchesTag = tagFilter === "All" || restaurant.tags.includes(tagFilter);

      return matchesSearch && matchesCity && matchesRecommendation && matchesTag;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "dateDesc") return new Date(b.date).getTime() - new Date(a.date).getTime();
      if (sortBy === "dateAsc") return new Date(a.date).getTime() - new Date(b.date).getTime();
      if (sortBy === "ratingDesc") return b.rating - a.rating;
      if (sortBy === "ratingAsc") return a.rating - b.rating;
      if (sortBy === "nameAsc") return a.name.localeCompare(b.name);
      return 0;
    });
  }, [restaurants, search, cityFilter, recommendationFilter, tagFilter, sortBy]);

  const summary = useMemo(() => {
    return {
      total: restaurants.length,
      preferred: restaurants.filter((r) => r.recommendation === "Preferred").length,
      vipReady: restaurants.filter((r) => r.tags.includes("VIP")).length,
      avoid: restaurants.filter((r) => r.recommendation === "Avoid").length
    };
  }, [restaurants]);

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId("");
  };

  const toggleTag = (tag) => {
    setForm((prev) => ({
      ...prev,
      tags: prev.tags.includes(tag) ? prev.tags.filter((item) => item !== tag) : [...prev.tags, tag]
    }));
  };

  const handleSubmit = () => {
    if (!form.name.trim() || !form.city.trim() || !form.date || !form.createdBy.trim()) return;

    const payload = {
      ...form,
      id: editingId || `${Date.now()}`,
      name: form.name.trim(),
      city: form.city.trim(),
      cuisine: form.cuisine.trim(),
      note: form.note.trim(),
      createdBy: form.createdBy.trim()
    };

    if (editingId) {
      setRestaurants((prev) => prev.map((item) => (item.id === editingId ? payload : item)));
    } else {
      setRestaurants((prev) => [payload, ...prev]);
    }

    resetForm();
  };

  const handleEdit = (restaurant) => {
    setForm(restaurant);
    setEditingId(restaurant.id);
    setShowForm(true);
  };

  const handleDelete = (id) => {
    setRestaurants((prev) => prev.filter((item) => item.id !== id));
    if (editingId === id) resetForm();
  };

  const exportData = () => {
    const blob = new Blob([JSON.stringify(restaurants, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "restaurant-tracker-data.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const importData = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(String(e.target?.result || "[]"));
        if (Array.isArray(parsed)) {
          setRestaurants(parsed);
          resetForm();
        }
      } catch {
        // ignore invalid import
      }
    };
    reader.readAsText(file);
  };

  const ratingDots = (rating) => "★".repeat(rating) + "☆".repeat(5 - rating);

  const recommendationBadge = (value) => {
    const styles = {
      Preferred: "bg-emerald-50 text-emerald-700 ring-emerald-200",
      Approved: "bg-slate-100 text-slate-700 ring-slate-200",
      Avoid: "bg-rose-50 text-rose-700 ring-rose-200"
    };

    return (
      <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${styles[value]}`}>
        {value}
      </span>
    );
  };

  const StatCard = ({ label, value }) => (
    <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
      <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</div>
      <div className="mt-2 text-3xl font-semibold">{value}</div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-white to-stone-100 p-6 text-slate-900 md:p-10">
      <div className="mx-auto max-w-7xl space-y-8">
        <header className="overflow-hidden rounded-[28px] border border-slate-200/70 bg-white shadow-[0_20px_60px_rgba(15,23,42,0.06)]">
          <div className="grid gap-6 p-7 md:grid-cols-[1.45fr_0.95fr] md:p-9">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
                <Building2 className="h-3.5 w-3.5" /> Executive Dining Log
              </div>
              <div className="space-y-2">
                <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
                  Restaurant tracker for management lunches and dinners
                </h1>
                <p className="max-w-3xl text-sm leading-6 text-slate-600 md:text-base">
                  Funkční sdílitelná evidence pro tým. Umožňuje přidávání, úpravy, mazání, filtrování,
                  vyhledávání i export dat. Data se v této verzi ukládají lokálně v prohlížeči.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 self-start">
              <StatCard label="Total venues" value={summary.total} />
              <StatCard label="Preferred" value={summary.preferred} />
              <StatCard label="VIP ready" value={summary.vipReady} />
              <StatCard label="Avoid list" value={summary.avoid} />
            </div>
          </div>
        </header>

        <section className="grid gap-6 xl:grid-cols-[420px_1fr]">
          <div className="rounded-[28px] border border-slate-200/70 bg-white p-5 shadow-[0_16px_50px_rgba(15,23,42,0.05)] md:p-6">
            <div className="mb-4 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold">{editingId ? "Edit entry" : "New entry"}</h2>
                <p className="text-sm text-slate-500">Sdílený interní záznam restaurace.</p>
              </div>
              <button
                onClick={() => setShowForm((prev) => !prev)}
                className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600"
              >
                {showForm ? "Hide" : "Show"}
              </button>
            </div>

            {showForm && (
              <div className="space-y-4">
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-1">
                  <input
                    value={form.name}
                    onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                    placeholder="Restaurant"
                    className="h-11 rounded-2xl border border-slate-200 px-4 text-sm outline-none transition focus:border-slate-400"
                  />
                  <input
                    value={form.city}
                    onChange={(e) => setForm((prev) => ({ ...prev, city: e.target.value }))}
                    placeholder="City"
                    className="h-11 rounded-2xl border border-slate-200 px-4 text-sm outline-none transition focus:border-slate-400"
                  />
                  <input
                    value={form.date}
                    onChange={(e) => setForm((prev) => ({ ...prev, date: e.target.value }))}
                    type="date"
                    className="h-11 rounded-2xl border border-slate-200 px-4 text-sm outline-none transition focus:border-slate-400"
                  />
                  <input
                    value={form.createdBy}
                    onChange={(e) => setForm((prev) => ({ ...prev, createdBy: e.target.value }))}
                    placeholder="Recorded by"
                    className="h-11 rounded-2xl border border-slate-200 px-4 text-sm outline-none transition focus:border-slate-400"
                  />
                </div>

                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-1">
                  <select
                    value={form.rating}
                    onChange={(e) => setForm((prev) => ({ ...prev, rating: Number(e.target.value) }))}
                    className="h-11 rounded-2xl border border-slate-200 px-4 text-sm outline-none transition focus:border-slate-400"
                  >
                    {[5, 4, 3, 2, 1].map((value) => (
                      <option key={value} value={value}>
                        {value}/5
                      </option>
                    ))}
                  </select>

                  <select
                    value={form.recommendation}
                    onChange={(e) => setForm((prev) => ({ ...prev, recommendation: e.target.value }))}
                    className="h-11 rounded-2xl border border-slate-200 px-4 text-sm outline-none transition focus:border-slate-400"
                  >
                    {recommendationOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>

                  <select
                    value={form.capacity}
                    onChange={(e) => setForm((prev) => ({ ...prev, capacity: e.target.value }))}
                    className="h-11 rounded-2xl border border-slate-200 px-4 text-sm outline-none transition focus:border-slate-400"
                  >
                    {capacityOptions.map((option) => (
                      <option key={option} value={option}>
                        Capacity {option}
                      </option>
                    ))}
                  </select>

                  <select
                    value={form.priceLevel}
                    onChange={(e) => setForm((prev) => ({ ...prev, priceLevel: e.target.value }))}
                    className="h-11 rounded-2xl border border-slate-200 px-4 text-sm outline-none transition focus:border-slate-400"
                  >
                    {priceLevels.map((option) => (
                      <option key={option} value={option}>
                        {option} price level
                      </option>
                    ))}
                  </select>
                </div>

                <input
                  value={form.cuisine}
                  onChange={(e) => setForm((prev) => ({ ...prev, cuisine: e.target.value }))}
                  placeholder="Cuisine"
                  className="h-11 w-full rounded-2xl border border-slate-200 px-4 text-sm outline-none transition focus:border-slate-400"
                />

                <div className="rounded-3xl border border-slate-200 p-4">
                  <div className="mb-3 text-sm font-medium text-slate-700">Tags</div>
                  <div className="flex flex-wrap gap-2">
                    {tagOptions.map((tag) => {
                      const active = form.tags.includes(tag);
                      return (
                        <button
                          type="button"
                          key={tag}
                          onClick={() => toggleTag(tag)}
                          className={`rounded-full border px-3 py-1.5 text-sm transition ${
                            active
                              ? "border-slate-900 bg-slate-900 text-white"
                              : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                          }`}
                        >
                          {tag}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <textarea
                  value={form.note}
                  onChange={(e) => setForm((prev) => ({ ...prev, note: e.target.value }))}
                  placeholder="Notes: service level, privacy, atmosphere, speed, parking, suitability for board members or external guests..."
                  className="min-h-[120px] w-full rounded-3xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-slate-400"
                />

                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={handleSubmit}
                    className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-90"
                  >
                    <Plus className="h-4 w-4" />
                    {editingId ? "Update entry" : "Save entry"}
                  </button>
                  <button
                    onClick={resetForm}
                    className="rounded-2xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700"
                  >
                    Clear
                  </button>
                </div>

                <p className="text-xs leading-5 text-slate-500">
                  Povinné pro uložení: restaurant, city, date a recorded by.
                </p>
              </div>
            )}
          </div>

          <div className="space-y-6">
            <section className="rounded-[28px] border border-slate-200/70 bg-white p-5 shadow-[0_16px_50px_rgba(15,23,42,0.05)] md:p-6">
              <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                <div>
                  <h2 className="text-lg font-semibold">Filters and search</h2>
                  <p className="text-sm text-slate-500">Rychlé vyhledání vhodného místa podle města, tagu nebo doporučení.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={exportData}
                    className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700"
                  >
                    <Download className="h-4 w-4" /> Export JSON
                  </button>
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700">
                    <Upload className="h-4 w-4" /> Import JSON
                    <input type="file" accept="application/json" onChange={importData} className="hidden" />
                  </label>
                </div>
              </div>

              <div className="mt-5 grid gap-3 lg:grid-cols-2 2xl:grid-cols-5">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search restaurant, city, notes, tags..."
                    className="h-11 w-full rounded-2xl border border-slate-200 pl-10 pr-4 text-sm outline-none transition focus:border-slate-400"
                  />
                </div>

                <select
                  value={cityFilter}
                  onChange={(e) => setCityFilter(e.target.value)}
                  className="h-11 rounded-2xl border border-slate-200 px-4 text-sm outline-none transition focus:border-slate-400"
                >
                  {cityOptions.map((option) => (
                    <option key={option} value={option}>
                      {option === "All" ? "All cities" : option}
                    </option>
                  ))}
                </select>

                <select
                  value={recommendationFilter}
                  onChange={(e) => setRecommendationFilter(e.target.value)}
                  className="h-11 rounded-2xl border border-slate-200 px-4 text-sm outline-none transition focus:border-slate-400"
                >
                  <option value="All">All decisions</option>
                  {recommendationOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>

                <select
                  value={tagFilter}
                  onChange={(e) => setTagFilter(e.target.value)}
                  className="h-11 rounded-2xl border border-slate-200 px-4 text-sm outline-none transition focus:border-slate-400"
                >
                  <option value="All">All tags</option>
                  {tagOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="h-11 rounded-2xl border border-slate-200 px-4 text-sm outline-none transition focus:border-slate-400"
                >
                  <option value="dateDesc">Newest first</option>
                  <option value="dateAsc">Oldest first</option>
                  <option value="ratingDesc">Highest rating</option>
                  <option value="ratingAsc">Lowest rating</option>
                  <option value="nameAsc">Name A–Z</option>
                </select>
              </div>
            </section>

            <section className="overflow-hidden rounded-[28px] border border-slate-200/70 bg-white shadow-[0_16px_50px_rgba(15,23,42,0.05)]">
              <div className="flex flex-col gap-3 border-b border-slate-100 px-6 py-5 md:flex-row md:items-center md:justify-between">
                <div>
                  <h2 className="text-lg font-semibold">Review overview</h2>
                  <p className="text-sm text-slate-500">{filteredRestaurants.length} záznamů podle aktuálních filtrů.</p>
                </div>
                <div className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600">
                  <Filter className="h-3.5 w-3.5" /> Shared team view
                </div>
              </div>

              <div className="divide-y divide-slate-100">
                {filteredRestaurants.length === 0 && (
                  <div className="px-6 py-12 text-center text-sm text-slate-500">
                    Žádné výsledky. Zkus upravit filtry nebo přidat nový záznam.
                  </div>
                )}

                {filteredRestaurants.map((restaurant) => (
                  <div key={restaurant.id} className="grid gap-4 px-6 py-5 xl:grid-cols-[1.2fr_0.8fr_0.8fr_0.9fr_0.9fr_1fr_1.6fr_auto] xl:items-start">
                    <div>
                      <div className="font-semibold text-slate-900">{restaurant.name}</div>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {restaurant.tags.map((tag) => (
                          <span key={tag} className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="text-sm text-slate-600">
                      <div className="inline-flex items-center gap-2"><MapPin className="h-4 w-4" /> {restaurant.city}</div>
                    </div>

                    <div className="text-sm text-slate-600">
                      <div className="inline-flex items-center gap-2"><CalendarDays className="h-4 w-4" /> {restaurant.date}</div>
                    </div>

                    <div>
                      <div className="inline-flex items-center gap-2 text-sm font-medium text-slate-900">
                        <Star className="h-4 w-4" /> {ratingDots(restaurant.rating)}
                      </div>
                      <div className="mt-1 text-xs text-slate-500">{restaurant.rating}/5</div>
                    </div>

                    <div>{recommendationBadge(restaurant.recommendation)}</div>

                    <div className="space-y-1 text-xs text-slate-500">
                      <div><span className="font-medium text-slate-700">Capacity:</span> {restaurant.capacity}</div>
                      <div><span className="font-medium text-slate-700">Cuisine:</span> {restaurant.cuisine || "—"}</div>
                      <div><span className="font-medium text-slate-700">Price:</span> {restaurant.priceLevel}</div>
                      <div><span className="font-medium text-slate-700">By:</span> {restaurant.createdBy}</div>
                    </div>

                    <div className="text-sm leading-6 text-slate-600">{restaurant.note || "—"}</div>

                    <div className="flex gap-2 xl:justify-end">
                      <button
                        onClick={() => handleEdit(restaurant)}
                        className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700"
                      >
                        <Pencil className="h-4 w-4" />
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(restaurant.id)}
                        className="inline-flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700"
                      >
                        <Trash2 className="h-4 w-4" />
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </section>
      </div>
    </div>
  );
}
