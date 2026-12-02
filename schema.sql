-- Run this entire file in Supabase Dashboard > SQL Editor.
create table if not exists public.birthday_events (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  subtitle text default '',
  created_at timestamptz not null default now()
);

create table if not exists public.birthday_messages (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.birthday_events(id) on delete cascade,
  nickname text not null default '匿名' check (char_length(nickname) <= 20),
  message text not null check (char_length(message) between 1 and 140),
  created_at timestamptz not null default now()
);

alter table public.birthday_events enable row level security;
alter table public.birthday_messages enable row level security;

-- Anyone can view event pages and public messages.
create policy "events are publicly readable"
on public.birthday_events for select to anon, authenticated using (true);

create policy "messages are publicly readable"
on public.birthday_messages for select to anon, authenticated using (true);

-- Anyone can post a message to an existing event.
create policy "anyone can send birthday messages"
on public.birthday_messages for insert to anon, authenticated
with check (
  exists (select 1 from public.birthday_events e where e.id = event_id)
  and char_length(message) between 1 and 140
  and char_length(nickname) <= 20
);

-- Enable realtime updates for new messages.
alter publication supabase_realtime add table public.birthday_messages;

-- Create your first event. Change slug/title/subtitle as desired.
insert into public.birthday_events (slug, title, subtitle)
values ('my-favorite', 'Happy Birthday ♡', '生まれてきてくれてありがとう。たくさんの愛を空いっぱいに。')
on conflict (slug) do nothing;

-- Add more events by running another INSERT with a different slug.
-- Example:
-- insert into public.birthday_events (slug, title, subtitle)
-- values ('another-star', 'Happy Birthday ♡', 'あなたに出会えてよかった。');
