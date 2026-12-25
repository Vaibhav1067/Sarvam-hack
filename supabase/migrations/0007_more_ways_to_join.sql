-- Two more languages, letters read from a photo, worried notes, search by meaning, video wishes.

alter table members drop constraint members_language_check;
alter table members add constraint members_language_check check (language in
  ('hi-IN','en-IN','ta-IN','te-IN','kn-IN','mr-IN','bn-IN','gu-IN','pa-IN','ml-IN','od-IN'));

alter table notes drop constraint notes_source_check;
alter table notes add constraint notes_source_check check (source in ('recording', 'phone', 'letter'));
alter table notes
  -- Letters only: the photo, and the Document AI job that is reading it.
  add column photo_path text,
  add column job_id text,
  -- The person sounded unwell, upset or in danger, so the family should call.
  add column needs_call boolean not null default false,
  -- What the note is about, as numbers. A family has few notes, so no index is needed.
  add column embedding real[];

create table wishes (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families (id) on delete cascade,
  member_id uuid not null,
  video_path text not null,
  duration_ms integer not null check (duration_ms > 0),
  -- The languages asked for, so that a person who joins later is not promised a dub.
  languages text[] not null default '{}',
  job_id text,
  status text not null check (status in ('uploaded', 'dubbing', 'ready', 'failed')),
  error text,
  -- One request at a time looks after a wish.
  claimed_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (member_id, family_id) references members (id, family_id) on delete cascade
);
create index wishes_family on wishes (family_id, created_at desc);

create table wish_dubs (
  wish_id uuid not null references wishes (id) on delete cascade,
  language text not null,
  video_path text not null,
  primary key (wish_id, language)
);

alter table wishes enable row level security;
alter table wish_dubs enable row level security;
revoke all on wishes, wish_dubs from anon, authenticated;

-- A dubbed video is larger than any voice note.
update storage.buckets set file_size_limit = 26214400 where id = 'ghar-audio';
