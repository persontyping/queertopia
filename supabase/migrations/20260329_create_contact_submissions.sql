create extension if not exists pgcrypto;

create table if not exists public.contact_submissions (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default timezone('utc', now()),
  intent text not null,
  name text not null,
  email text not null,
  message text not null,
  ip_address text,
  user_agent text,
  attachment_bucket text,
  attachment_path text,
  attachment_name text,
  attachment_mime text,
  attachment_size_bytes bigint
);

alter table public.contact_submissions
  add column if not exists created_at timestamptz not null default timezone('utc', now()),
  add column if not exists intent text,
  add column if not exists name text,
  add column if not exists email text,
  add column if not exists message text,
  add column if not exists ip_address text,
  add column if not exists user_agent text,
  add column if not exists attachment_bucket text,
  add column if not exists attachment_path text,
  add column if not exists attachment_name text,
  add column if not exists attachment_mime text,
  add column if not exists attachment_size_bytes bigint;

alter table public.contact_submissions
  alter column intent set not null,
  alter column name set not null,
  alter column email set not null,
  alter column message set not null;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'contact_submissions_intent_check'
      and conrelid = 'public.contact_submissions'::regclass
  ) then
    alter table public.contact_submissions
      add constraint contact_submissions_intent_check
      check (intent in ('say-hi', 'ask-a-question', 'spill-the-tea'));
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'contact_submissions_name_length_check'
      and conrelid = 'public.contact_submissions'::regclass
  ) then
    alter table public.contact_submissions
      add constraint contact_submissions_name_length_check
      check (char_length(name) <= 120);
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'contact_submissions_email_length_check'
      and conrelid = 'public.contact_submissions'::regclass
  ) then
    alter table public.contact_submissions
      add constraint contact_submissions_email_length_check
      check (char_length(email) <= 320);
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'contact_submissions_message_length_check'
      and conrelid = 'public.contact_submissions'::regclass
  ) then
    alter table public.contact_submissions
      add constraint contact_submissions_message_length_check
      check (char_length(message) between 1 and 5000);
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'contact_submissions_attachment_size_check'
      and conrelid = 'public.contact_submissions'::regclass
  ) then
    alter table public.contact_submissions
      add constraint contact_submissions_attachment_size_check
      check (
        attachment_size_bytes is null
        or attachment_size_bytes between 0 and 52428800
      );
  end if;
end
$$;

create index if not exists contact_submissions_created_at_idx
  on public.contact_submissions (created_at desc);

create index if not exists contact_submissions_email_idx
  on public.contact_submissions (email);

alter table public.contact_submissions enable row level security;

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit
)
values (
  'contact-attachments',
  'contact-attachments',
  false,
  52428800
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit;