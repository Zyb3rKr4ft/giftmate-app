create extension if not exists pgcrypto;

create type public.event_status as enum ('open', 'paired', 'complete');
create type public.participant_status as enum ('pending', 'approved', 'removed');
create type public.pairing_mode as enum ('secret', 'open');
create type public.join_mode as enum ('auto', 'approval');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (char_length(username) between 3 and 24),
  full_name text not null default '',
  avatar_url text,
  whatsapp text,
  city text,
  wishlist_text jsonb not null default '[]'::jsonb,
  likes text,
  dislikes text,
  family_group text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references public.profiles(id),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  title text not null check (char_length(title) between 4 and 100),
  description text not null default '',
  cover_url text,
  city text,
  budget_min integer not null check (budget_min >= 0),
  budget_max integer not null check (budget_max >= budget_min),
  join_deadline timestamptz not null,
  exchange_date timestamptz not null,
  pairing_mode public.pairing_mode not null default 'secret',
  join_mode public.join_mode not null default 'auto',
  max_participants integer not null default 50 check (max_participants between 4 and 500),
  min_participants integer not null default 4 check (min_participants >= 4),
  allow_wishlist boolean not null default true,
  avoid_family_group boolean not null default false,
  invite_code text not null default upper(substr(encode(gen_random_bytes(6), 'hex'), 1, 8)),
  is_public boolean not null default true,
  status public.event_status not null default 'open',
  created_at timestamptz not null default now(),
  check (exchange_date > join_deadline),
  check (max_participants >= min_participants)
);

create table public.event_participants (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  status public.participant_status not null default 'pending',
  wishlist jsonb not null default '[]'::jsonb,
  joined_at timestamptz not null default now(),
  unique (event_id, user_id)
);

create table public.pairs (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  user1_id uuid not null references public.profiles(id) on delete cascade,
  user2_id uuid not null references public.profiles(id) on delete cascade,
  pair_group uuid not null default gen_random_uuid(),
  created_at timestamptz not null default now(),
  check (user1_id <> user2_id),
  unique (event_id, user1_id, user2_id)
);

create table public.pair_chats (
  id uuid primary key default gen_random_uuid(),
  pair_id uuid not null unique references public.pairs(id) on delete cascade,
  event_id uuid not null references public.events(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.pair_messages (
  id uuid primary key default gen_random_uuid(),
  pair_id uuid not null references public.pairs(id) on delete cascade,
  sender_id uuid references public.profiles(id) on delete set null,
  content_text text not null default '',
  image_url text,
  is_system boolean not null default false,
  created_at timestamptz not null default now(),
  check (char_length(content_text) <= 4000),
  check (content_text <> '' or image_url is not null)
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  event_id uuid references public.events(id) on delete cascade,
  title text not null,
  message text not null,
  type text not null default 'general',
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.gift_status (
  id uuid primary key default gen_random_uuid(),
  pair_id uuid not null references public.pairs(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'not_bought'
    check (status in ('not_bought', 'bought', 'sent', 'received')),
  updated_at timestamptz not null default now(),
  unique (pair_id, user_id)
);

create index event_participants_event_status_idx
  on public.event_participants(event_id, status);
create index pairs_event_group_idx on public.pairs(event_id, pair_group);
create index pair_messages_pair_created_idx on public.pair_messages(pair_id, created_at);
create index notifications_user_created_idx on public.notifications(user_id, created_at desc);

create function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  base_name text;
  safe_username text;
begin
  base_name := coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1), 'giftmate');
  safe_username := lower(regexp_replace(coalesce(new.raw_user_meta_data ->> 'username', base_name), '[^a-zA-Z0-9_]', '', 'g'));
  if char_length(safe_username) < 3 then
    safe_username := 'gift' || substr(replace(new.id::text, '-', ''), 1, 8);
  end if;
  begin
    insert into public.profiles(id, username, full_name, avatar_url)
    values (new.id, left(safe_username, 24), base_name, new.raw_user_meta_data ->> 'avatar_url');
  exception when unique_violation then
    insert into public.profiles(id, username, full_name, avatar_url)
    values (
      new.id,
      left(safe_username, 16) || '_' || substr(replace(new.id::text, '-', ''), 1, 6),
      base_name,
      new.raw_user_meta_data ->> 'avatar_url'
    );
  end;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.create_profile_for_new_user();

alter table public.profiles enable row level security;
alter table public.events enable row level security;
alter table public.event_participants enable row level security;
alter table public.pairs enable row level security;
alter table public.pair_chats enable row level security;
alter table public.pair_messages enable row level security;
alter table public.notifications enable row level security;
alter table public.gift_status enable row level security;

create policy "Users see their own profile"
on public.profiles for select to authenticated
using (id = (select auth.uid()));
create policy "Users manage their own profile"
on public.profiles for update to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

create policy "Public events are visible to everyone"
on public.events for select
using (is_public or host_id = (select auth.uid()));
create policy "Signed-in users create events"
on public.events for insert to authenticated
with check (host_id = (select auth.uid()));
create policy "Hosts update their events"
on public.events for update to authenticated
using (host_id = (select auth.uid()))
with check (host_id = (select auth.uid()));
create policy "Hosts delete their events"
on public.events for delete to authenticated
using (host_id = (select auth.uid()));

create policy "Participants and hosts view event memberships"
on public.event_participants for select to authenticated
using (
  user_id = (select auth.uid())
  or exists (select 1 from public.events e where e.id = event_id and e.host_id = (select auth.uid()))
);
create policy "Users join open events"
on public.event_participants for insert to authenticated
with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.events e
    where e.id = event_id and e.status = 'open' and e.join_deadline > now()
  )
);
create policy "Hosts manage event participants"
on public.event_participants for update to authenticated
using (exists (select 1 from public.events e where e.id = event_id and e.host_id = (select auth.uid())))
with check (exists (select 1 from public.events e where e.id = event_id and e.host_id = (select auth.uid())));
create policy "Hosts remove event participants"
on public.event_participants for delete to authenticated
using (exists (select 1 from public.events e where e.id = event_id and e.host_id = (select auth.uid())));

create policy "Only paired users view their pairing"
on public.pairs for select to authenticated
using (user1_id = (select auth.uid()) or user2_id = (select auth.uid()));

create policy "Paired users view their private chat"
on public.pair_chats for select to authenticated
using (
  exists (
    select 1 from public.pairs p
    where p.id = pair_id and ((p.user1_id = (select auth.uid())) or (p.user2_id = (select auth.uid())))
  )
);
create policy "Paired users read chat messages"
on public.pair_messages for select to authenticated
using (
  exists (
    select 1 from public.pairs p
    where p.id = pair_id and ((p.user1_id = (select auth.uid())) or (p.user2_id = (select auth.uid())))
  )
);
create policy "Paired users send chat messages"
on public.pair_messages for insert to authenticated
with check (
  sender_id = (select auth.uid())
  and exists (
    select 1 from public.pairs p
    where p.id = pair_id and ((p.user1_id = (select auth.uid())) or (p.user2_id = (select auth.uid())))
  )
);
create policy "Users read their notifications"
on public.notifications for select to authenticated
using (user_id = (select auth.uid()));
create policy "Users update their notifications"
on public.notifications for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));
create policy "Users read their gift status"
on public.gift_status for select to authenticated
using (user_id = (select auth.uid()));
create policy "Users update their gift status"
on public.gift_status for update to authenticated
using (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.pairs p where p.id = pair_id
      and (p.user1_id = (select auth.uid()) or p.user2_id = (select auth.uid()))
  )
)
with check (user_id = (select auth.uid()));

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('giftmate-media', 'giftmate-media', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('giftmate-chat', 'giftmate-chat', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
create policy "Public event media is readable"
on storage.objects for select using (bucket_id = 'giftmate-media');
create policy "Signed-in users upload giftmate media"
on storage.objects for insert to authenticated
with check (bucket_id = 'giftmate-media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Paired users can read their chat photos"
on storage.objects for select to authenticated
using (
  bucket_id = 'giftmate-chat'
  and exists (
    select 1 from public.pairs p
    where p.id::text = (storage.foldername(name))[1]
      and ((p.user1_id = (select auth.uid())) or (p.user2_id = (select auth.uid())))
  )
);
create policy "Paired users can upload their chat photos"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'giftmate-chat'
  and (storage.foldername(name))[2] = (select auth.uid())::text
  and exists (
    select 1 from public.pairs p
    where p.id::text = (storage.foldername(name))[1]
      and ((p.user1_id = (select auth.uid())) or (p.user2_id = (select auth.uid())))
  )
);
