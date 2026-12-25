import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const demoPassword = process.env.DEMO_USER_PASSWORD;

if (!supabaseUrl || !serviceRoleKey || !demoPassword || demoPassword.length < 12) {
  throw new Error(
    "Set NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and a private DEMO_USER_PASSWORD (at least 12 characters) before seeding.",
  );
}

const admin = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const guests = [
  { name: "Amara Okafor", username: "amara_okafor", city: "Lagos" },
  { name: "Tobi Adebayo", username: "tobi_adebayo", city: "Lagos" },
  { name: "Zara Bello", username: "zara_bello", city: "Abuja" },
  { name: "Chidi Nwosu", username: "chidi_nwosu", city: "Enugu" },
  { name: "Nneka Eze", username: "nneka_eze", city: "Lagos" },
  { name: "Ibrahim Musa", username: "ibrahim_musa", city: "Kaduna" },
  { name: "Adaeze Obi", username: "adaeze_obi", city: "Enugu" },
  { name: "Kemi Johnson", username: "kemi_johnson", city: "Ibadan" },
  { name: "Femi Balogun", username: "femi_balogun", city: "Lagos" },
  { name: "Seyi Adeyemi", username: "seyi_adeyemi", city: "Abuja" },
];

const demoWishlist = [
  [{ name: "A cozy journal", price: 5000 }, { name: "Herbal tea", price: 3500 }],
  [{ name: "A good novel", price: 6000 }, { name: "Coffee beans", price: 5000 }],
  [{ name: "Handmade earrings", price: 7000 }, { name: "Scented candle", price: 5000 }],
  [{ name: "A desk plant", price: 4000 }, { name: "Sketchbook", price: 4500 }],
  [{ name: "Soft scarf", price: 8000 }, { name: "Dark chocolate", price: 3000 }],
  [{ name: "A travel mug", price: 7000 }, { name: "Puzzle book", price: 4000 }],
  [{ name: "Watercolor set", price: 9000 }, { name: "Bookmark", price: 2500 }],
  [{ name: "A silk headwrap", price: 8000 }, { name: "Tea infuser", price: 3500 }],
  [{ name: "Wireless stand", price: 9500 }, { name: "Notebook", price: 3000 }],
  [{ name: "A warm beanie", price: 6000 }, { name: "Art print", price: 5000 }],
];

const { data: userPage, error: listError } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
if (listError) throw listError;
const existingUsers = new Map((userPage.users ?? []).map((user) => [user.email, user]));

const userIds: string[] = [];
for (const [index, guest] of guests.entries()) {
  const email = `demo.giftmate.${String(index + 1).padStart(2, "0")}@example.com`;
  let user = existingUsers.get(email);
  if (!user) {
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password: demoPassword,
      email_confirm: true,
      user_metadata: { full_name: guest.name, username: guest.username },
    });
    if (error) throw error;
    user = data.user;
  } else {
    const { data, error } = await admin.auth.admin.updateUserById(user.id, {
      password: demoPassword,
      user_metadata: { full_name: guest.name, username: guest.username },
    });
    if (error) throw error;
    user = data.user;
  }
  userIds.push(user.id);
  const { error: profileError } = await admin.from("profiles").upsert({
    id: user.id,
    username: guest.username,
    full_name: guest.name,
    city: guest.city,
    likes: ["books", "plants", "coffee", "art"][index % 4],
    dislikes: index % 3 === 0 ? "Strong fragrances" : null,
    wishlist_text: demoWishlist[index],
  });
  if (profileError) throw profileError;
}

const now = new Date();
const futureDeadline = new Date(now.getTime() + 24 * 60 * 60 * 1000);
const pastDeadline = new Date(now.getTime() - 60 * 60 * 1000);
const exchangeDate = new Date(Math.max(
  new Date("2026-12-31T18:00:00+01:00").getTime(),
  now.getTime() + 7 * 24 * 60 * 60 * 1000,
));

const eventValues = {
  host_id: userIds[0],
  slug: "community-christmas-2026",
  title: "Community Christmas Gift Exchange 2026",
  description: "A little joy, a thoughtful surprise, and a lovely reason to bring our community together. Join our festive gift exchange!",
  cover_url: "christmas",
  city: "Lagos, Nigeria",
  budget_min: 5000,
  budget_max: 10000,
  join_deadline: futureDeadline.toISOString(),
  exchange_date: exchangeDate.toISOString(),
  pairing_mode: "secret",
  join_mode: "auto",
  max_participants: 20,
  min_participants: 4,
  allow_wishlist: true,
  status: "open",
  is_public: true,
};

const { data: existingEvent, error: eventLookupError } = await admin
  .from("events").select("id").eq("slug", eventValues.slug).maybeSingle();
if (eventLookupError) throw eventLookupError;

let eventId: string;
if (existingEvent) {
  eventId = existingEvent.id;
  const { error } = await admin.from("pairs").delete().eq("event_id", eventId);
  if (error) throw error;
  const { error: updateError } = await admin.from("events").update(eventValues).eq("id", eventId);
  if (updateError) throw updateError;
} else {
  const { data, error } = await admin.from("events").insert(eventValues).select("id").single();
  if (error) throw error;
  eventId = data.id;
}

const { error: participantError } = await admin.from("event_participants").upsert(
  userIds.map((userId) => ({ event_id: eventId, user_id: userId, status: "approved" })),
  { onConflict: "event_id,user_id" },
);
if (participantError) throw participantError;

const { error: deadlineError } = await admin.from("events").update({
  join_deadline: pastDeadline.toISOString(),
  exchange_date: exchangeDate.toISOString(),
}).eq("id", eventId);
if (deadlineError) throw deadlineError;

console.log(`Seeded ${guests.length} demo participants into /event/${eventValues.slug}.`);
console.log("The join deadline is in the past so the event host can test Shuffle & Pair Now.");
console.log("Use the first guest email and the temporary password you set in DEMO_USER_PASSWORD to sign in.");
