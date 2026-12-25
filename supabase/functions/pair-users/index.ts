import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

type Participant = {
  user_id: string;
  profile: { family_group: string | null } | { family_group: string | null }[] | null;
};

type ExistingPair = { user1_id: string; user2_id: string };
type Group = { members: Participant[]; id: string };

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function randomInt(max: number): number {
  const range = 0x1_0000_0000;
  const limit = range - (range % max);
  const random = new Uint32Array(1);
  let value: number;
  do {
    crypto.getRandomValues(random);
    value = random[0];
  } while (value >= limit);
  return value % max;
}

function shuffle<T>(values: T[]): T[] {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function makeGroups(people: Participant[]): Group[] {
  const shuffled = shuffle(people);
  const groups: Group[] = [];
  if (shuffled.length % 2 === 1) {
    groups.push({ id: crypto.randomUUID(), members: shuffled.splice(0, 3) });
  }
  while (shuffled.length > 0) {
    groups.push({ id: crypto.randomUUID(), members: shuffled.splice(0, 2) });
  }
  return groups;
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") {
    return Response.json({ error: "Method not allowed." }, { status: 405, headers: corsHeaders });
  }

  try {
    const authorization = request.headers.get("Authorization");
    const token = authorization?.replace(/^Bearer\s+/i, "");
    if (!token) return Response.json({ error: "Sign in to pair this event." }, { status: 401, headers: corsHeaders });

    const url = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !anonKey || !serviceKey) throw new Error("Pairing function environment is incomplete.");

    const authClient = createClient(url, anonKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false },
    });
    const { data: { user }, error: authError } = await authClient.auth.getUser(token);
    if (authError || !user) return Response.json({ error: "Your session is invalid." }, { status: 401, headers: corsHeaders });

    const admin = createClient(url, serviceKey, { auth: { persistSession: false } });
    const body = await request.json().catch(() => null);
    const eventId = body?.event_id;
    if (typeof eventId !== "string") {
      return Response.json({ error: "A valid event_id is required." }, { status: 400, headers: corsHeaders });
    }

    const { data: event, error: eventError } = await admin
      .from("events")
      .select("id, host_id, status, join_deadline, min_participants, avoid_family_group")
      .eq("id", eventId)
      .single();
    if (eventError || !event) return Response.json({ error: "Event not found." }, { status: 404, headers: corsHeaders });
    if (event.host_id !== user.id) return Response.json({ error: "Only the event host can pair participants." }, { status: 403, headers: corsHeaders });
    if (event.status !== "open") return Response.json({ error: "This event has already been paired." }, { status: 409, headers: corsHeaders });
    if (new Date(event.join_deadline).getTime() > Date.now()) {
      return Response.json({ error: "Pairing is available after the join deadline." }, { status: 409, headers: corsHeaders });
    }

    const { data: people, error: peopleError } = await admin
      .from("event_participants")
      .select("user_id, profile:profiles(family_group)")
      .eq("event_id", eventId)
      .eq("status", "approved");
    if (peopleError) throw peopleError;
    if (!people || people.length < event.min_participants) {
      return Response.json({ error: `At least ${event.min_participants} approved participants are required.` }, { status: 409, headers: corsHeaders });
    }

    const { data: history, error: historyError } = await admin
      .from("pairs")
      .select("user1_id, user2_id")
      .neq("event_id", eventId);
    if (historyError) throw historyError;
    const previous = new Set((history as ExistingPair[]).map((pair) => [pair.user1_id, pair.user2_id].sort().join(":")));

    const scoreGroups = (groups: Group[]) => groups.reduce((score, group) => {
      const familyNames = group.members
        .map((person) => Array.isArray(person.profile) ? person.profile[0]?.family_group : person.profile?.family_group)
        .filter((name): name is string => Boolean(name));
      if (event.avoid_family_group) score += (familyNames.length - new Set(familyNames).size) * 100;
      for (let i = 0; i < group.members.length; i++) {
        for (let j = i + 1; j < group.members.length; j++) {
          const key = [group.members[i].user_id, group.members[j].user_id].sort().join(":");
          if (previous.has(key)) score++;
        }
      }
      return score;
    }, 0);

    let groups: Group[] | null = null;
    let bestScore = Number.POSITIVE_INFINITY;
    for (let attempt = 0; attempt < 400; attempt++) {
      const candidate = makeGroups(people as Participant[]);
      const score = scoreGroups(candidate);
      if (score < bestScore) {
        groups = candidate;
        bestScore = score;
        if (score === 0) break;
      }
    }
    if (!groups) throw new Error("Unable to form participant groups.");

    const { data: result, error: commitError } = await admin.rpc("commit_event_pairing", {
      p_event_id: eventId,
      p_host_id: user.id,
      p_groups: groups.map((group) => ({
        pair_group: group.id,
        members: group.members.map((person) => person.user_id),
      })),
    });
    if (commitError) throw commitError;

    return Response.json({
      success: true,
      paired: result.paired,
      groups: result.groups,
      note: "Every participant is included and no one is paired with themselves.",
    }, { headers: corsHeaders });
  } catch (error) {
    console.error("pair-users failed", error);
    return Response.json(
      { error: error instanceof Error ? error.message : "Pairing could not be completed." },
      { status: 500, headers: corsHeaders },
    );
  }
});
