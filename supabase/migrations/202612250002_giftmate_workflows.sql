create function public.guard_event_participant()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  event_row record;
  current_count integer;
begin
  select id, status, join_mode, join_deadline, max_participants
    into event_row
    from public.events
    where id = new.event_id
    for update;
  if not found or event_row.status <> 'open' or event_row.join_deadline <= now() then
    raise exception 'This event is no longer accepting participants.';
  end if;
  select count(*) into current_count
    from public.event_participants
    where event_id = new.event_id and status <> 'removed';
  if current_count >= event_row.max_participants then
    raise exception 'This event has reached its participant limit.';
  end if;
  if event_row.join_mode = 'auto' and new.status <> 'approved' then
    raise exception 'This event uses auto-join.';
  elsif event_row.join_mode = 'approval' and new.status <> 'pending' then
    raise exception 'This event requires host approval.';
  end if;
  return new;
end;
$$;

create trigger guard_event_participant_before_insert
  before insert on public.event_participants
  for each row execute procedure public.guard_event_participant();

create function public.public_event_counts(p_event_ids uuid[])
returns table(event_id uuid, approved_count bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select e.id, count(ep.id)
  from public.events e
  left join public.event_participants ep
    on ep.event_id = e.id and ep.status = 'approved'
  where e.id = any(p_event_ids) and e.is_public
  group by e.id;
$$;
grant execute on function public.public_event_counts(uuid[]) to anon, authenticated;

create function public.public_event_list()
returns table(
  id uuid,
  slug text,
  title text,
  description text,
  cover_url text,
  host text,
  city text,
  participants bigint,
  budget_min integer,
  budget_max integer,
  join_deadline timestamptz,
  exchange_date timestamptz,
  pairing_mode text,
  join_mode text,
  status text
)
language sql
stable
security definer
set search_path = ''
as $$
  select e.id, e.slug, e.title, e.description, e.cover_url,
    coalesce(p.full_name, 'GiftMate host'), coalesce(e.city, p.city, 'Online'),
    count(ep.id)::bigint, e.budget_min, e.budget_max, e.join_deadline,
    e.exchange_date, e.pairing_mode::text, e.join_mode::text, e.status::text
  from public.events e
  left join public.profiles p on p.id = e.host_id
  left join public.event_participants ep
    on ep.event_id = e.id and ep.status = 'approved'
  where e.is_public
  group by e.id, p.full_name, p.city
  order by e.created_at desc;
$$;
grant execute on function public.public_event_list() to anon, authenticated;

create function public.public_event_info(p_slug text)
returns table(
  id uuid,
  slug text,
  title text,
  description text,
  cover_url text,
  host text,
  city text,
  participants bigint,
  budget_min integer,
  budget_max integer,
  join_deadline timestamptz,
  exchange_date timestamptz,
  pairing_mode text,
  join_mode text,
  status text
)
language sql
stable
security definer
set search_path = ''
as $$
  select * from public.public_event_list() info
  where info.slug = p_slug
  limit 1;
$$;
grant execute on function public.public_event_info(text) to anon, authenticated;

create function public.paired_profile(p_pair_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  pair_row record;
  event_row record;
  profile_row record;
  reveal_identity boolean;
begin
  select id, event_id, user1_id, user2_id into pair_row
    from public.pairs where id = p_pair_id;
  if not found or (pair_row.user1_id <> (select auth.uid()) and pair_row.user2_id <> (select auth.uid())) then
    raise exception 'This profile is only available to a matched participant.';
  end if;
  select pairing_mode, exchange_date, allow_wishlist, status into event_row
    from public.events where id = pair_row.event_id;
  if event_row.status not in ('paired', 'complete') then raise exception 'This event does not have an active pairing.'; end if;
  reveal_identity := event_row.pairing_mode = 'open' or event_row.exchange_date <= now();
  select id, full_name, avatar_url, whatsapp, wishlist_text, likes, dislikes into profile_row
    from public.profiles
    where id = case when pair_row.user1_id = (select auth.uid()) then pair_row.user2_id else pair_row.user1_id end;
  return jsonb_build_object(
    'id', profile_row.id,
    'full_name', case when reveal_identity then profile_row.full_name else 'Your GiftMate' end,
    'avatar_url', case when reveal_identity then profile_row.avatar_url else null end,
    'whatsapp', case when reveal_identity then profile_row.whatsapp else null end,
    'wishlist_text', case when event_row.allow_wishlist then profile_row.wishlist_text else '[]'::jsonb end,
    'likes', profile_row.likes,
    'dislikes', profile_row.dislikes,
    'revealed', reveal_identity
  );
end;
$$;
revoke all on function public.paired_profile(uuid) from public, anon;
grant execute on function public.paired_profile(uuid) to authenticated;

create function public.host_participant_cards(p_event_id uuid)
returns table(
  id uuid,
  user_id uuid,
  status public.participant_status,
  full_name text,
  username text,
  avatar_url text,
  joined_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.events e
    where e.id = p_event_id and e.host_id = (select auth.uid())
  ) then
    raise exception 'Only the event host can view this guest list.';
  end if;
  return query
    select ep.id, ep.user_id, ep.status, p.full_name, p.username, p.avatar_url, ep.joined_at
    from public.event_participants ep
    join public.profiles p on p.id = ep.user_id
    where ep.event_id = p_event_id
    order by ep.joined_at;
end;
$$;
grant execute on function public.host_participant_cards(uuid) to authenticated;
revoke all on function public.host_participant_cards(uuid) from public, anon;

create function public.host_send_reminders(p_event_id uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  inserted_count integer;
begin
  if not exists (
    select 1 from public.events e
    where e.id = p_event_id and e.host_id = (select auth.uid())
  ) then
    raise exception 'Only the event host can send reminders.';
  end if;
  insert into public.notifications(user_id, event_id, title, message, type)
  select ep.user_id, e.id, 'A little GiftMate reminder 🎁',
    'Your gift exchange is coming up. Check your event page for all the lovely details.',
    'reminder'
  from public.event_participants ep
  join public.events e on e.id = ep.event_id
  where ep.event_id = p_event_id and ep.status = 'approved';
  get diagnostics inserted_count = row_count;
  return inserted_count;
end;
$$;
grant execute on function public.host_send_reminders(uuid) to authenticated;
revoke all on function public.host_send_reminders(uuid) from public, anon;

create function public.host_remove_from_pairing(p_event_id uuid, p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  event_row record;
begin
  select id, host_id, status into event_row
  from public.events where id = p_event_id for update;
  if not found or event_row.host_id <> (select auth.uid()) then
    raise exception 'Only the event host can remove a guest.';
  end if;
  if event_row.status <> 'paired' then
    raise exception 'This event does not have pairings to reset.';
  end if;
  update public.event_participants
    set status = 'removed'
    where event_id = p_event_id and user_id = p_user_id and status <> 'removed';
  if not found then raise exception 'Participant not found.'; end if;
  delete from public.pairs where event_id = p_event_id;
  update public.events set status = 'open' where id = p_event_id;
end;
$$;
grant execute on function public.host_remove_from_pairing(uuid, uuid) to authenticated;
revoke all on function public.host_remove_from_pairing(uuid, uuid) from public, anon;

create function public.host_event_metrics(p_event_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  metrics jsonb;
begin
  if not exists (
    select 1 from public.events e
    where e.id = p_event_id and e.host_id = (select auth.uid())
  ) then
    raise exception 'Only the event host can view event metrics.';
  end if;
  select jsonb_build_object(
    'joined', (select count(*) from public.event_participants where event_id = p_event_id and status = 'approved'),
    'pending', (select count(*) from public.event_participants where event_id = p_event_id and status = 'pending'),
    'paired', (select count(distinct user_id) from (
      select p.user1_id as user_id from public.pairs p where p.event_id = p_event_id
      union all
      select p.user2_id as user_id from public.pairs p where p.event_id = p_event_id
    ) participants),
    'gifts_sent', (select count(*) from public.gift_status gs join public.pairs p on p.id = gs.pair_id where p.event_id = p_event_id and gs.status = 'sent'),
    'gifts_received', (select count(*) from public.gift_status gs join public.pairs p on p.id = gs.pair_id where p.event_id = p_event_id and gs.status = 'received')
  ) into metrics;
  return metrics;
end;
$$;
grant execute on function public.host_event_metrics(uuid) to authenticated;
revoke all on function public.host_event_metrics(uuid) from public, anon;

create function public.complete_event_after_all_gifts()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  affected_event uuid;
begin
  if new.status <> 'received' then return new; end if;
  select p.event_id into affected_event from public.pairs p where p.id = new.pair_id;
  if affected_event is not null and not exists (
    select 1 from public.pairs p
    join public.gift_status gs on gs.pair_id = p.id
    where p.event_id = affected_event and gs.status <> 'received'
  ) then
    update public.events set status = 'complete' where id = affected_event and status = 'paired';
  end if;
  return new;
end;
$$;
create trigger complete_event_after_all_gifts_trigger
  after insert or update of status on public.gift_status
  for each row execute procedure public.complete_event_after_all_gifts();

create function public.commit_event_pairing(p_event_id uuid, p_host_id uuid, p_groups jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  event_row record;
  group_item jsonb;
  member_ids uuid[];
  approved_ids uuid[];
  all_ids uuid[] := array[]::uuid[];
  group_uuid uuid;
  pair_uuid uuid;
  i integer;
  j integer;
  person_id uuid;
  recipient_count integer;
  group_count integer;
begin
  select id, host_id, status, join_deadline, min_participants
    into event_row
    from public.events
    where id = p_event_id
    for update;
  if not found then raise exception 'Event not found.'; end if;
  if event_row.host_id <> p_host_id then raise exception 'Only the event host can pair participants.'; end if;
  if event_row.status <> 'open' then raise exception 'This event has already been paired.'; end if;
  if event_row.join_deadline > now() then raise exception 'Pairing is available after the join deadline.'; end if;
  if jsonb_typeof(p_groups) <> 'array' then raise exception 'Pair groups must be an array.'; end if;

  select coalesce(array_agg(user_id order by user_id), array[]::uuid[])
    into approved_ids
    from public.event_participants
    where event_id = p_event_id and status = 'approved';
  recipient_count := coalesce(array_length(approved_ids, 1), 0);
  if recipient_count < event_row.min_participants then
    raise exception 'At least % approved participants are required.', event_row.min_participants;
  end if;

  for group_item in select value from jsonb_array_elements(p_groups)
  loop
    if jsonb_typeof(group_item -> 'members') <> 'array'
      or jsonb_array_length(group_item -> 'members') not in (2, 3) then
      raise exception 'Every gift group must contain two or three participants.';
    end if;
    group_uuid := (group_item ->> 'pair_group')::uuid;
    select array_agg(value::uuid) into member_ids
      from jsonb_array_elements_text(group_item -> 'members');
    if cardinality(member_ids) <> cardinality(array(select distinct unnest(member_ids))) then
      raise exception 'A participant cannot appear twice in a gift group.';
    end if;
    if all_ids && member_ids then
      raise exception 'A participant cannot be assigned to more than one group.';
    end if;
    all_ids := all_ids || member_ids;
    for i in 1..cardinality(member_ids) loop
      for j in (i + 1)..cardinality(member_ids) loop
        insert into public.pairs(event_id, user1_id, user2_id, pair_group)
        values (p_event_id, member_ids[i], member_ids[j], group_uuid)
        returning id into pair_uuid;
        insert into public.pair_chats(pair_id, event_id) values (pair_uuid, p_event_id);
        insert into public.pair_messages(pair_id, content_text, is_system)
        values (pair_uuid, 'You found your GiftMate! 🎁 Say hello and start planning a thoughtful surprise.', true);
        insert into public.gift_status(pair_id, user_id)
        values (pair_uuid, member_ids[i]), (pair_uuid, member_ids[j]);
      end loop;
    end loop;
  end loop;

  if cardinality(all_ids) <> recipient_count
    or array(select distinct member from unnest(all_ids) member order by member)
      <> approved_ids
    or cardinality(all_ids) <> cardinality(array(select distinct unnest(all_ids))) then
    raise exception 'The pair groups must include every approved participant exactly once.';
  end if;

  insert into public.notifications(user_id, event_id, title, message, type)
  select p.user_id, p_event_id, 'You found your GiftMate! 🎁',
    'Your exchange group is ready. Head to your dashboard to meet your GiftMate.',
    'pairing'
  from public.event_participants p
  where p.event_id = p_event_id and p.status = 'approved';
  update public.events set status = 'paired' where id = p_event_id;
  select count(*) into group_count from jsonb_array_elements(p_groups);
  return jsonb_build_object('success', true, 'paired', recipient_count, 'groups', group_count);
end;
$$;
revoke all on function public.commit_event_pairing(uuid, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.commit_event_pairing(uuid, uuid, jsonb) to service_role;

create policy "Users create their own gift status"
on public.gift_status for insert to authenticated
with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.pairs p where p.id = pair_id
      and (p.user1_id = (select auth.uid()) or p.user2_id = (select auth.uid()))
  )
);

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'pair_messages'
  ) then
    alter publication supabase_realtime add table public.pair_messages;
  end if;
end;
$$;
