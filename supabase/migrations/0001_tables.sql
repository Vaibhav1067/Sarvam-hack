-- Ghar FM tables. Every row belongs to a family, directly or through a parent.

create table families (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  invite_code text not null unique,
  created_at timestamptz not null default now()
);

create table members (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  relation text not null check (char_length(relation) between 1 and 40),
  language text not null check (language in
    ('hi-IN','en-IN','ta-IN','te-IN','kn-IN','mr-IN','bn-IN','gu-IN','pa-IN')),
  voice_gender text not null check (voice_gender in ('female', 'male')),
  phone text check (phone ~ '^\+91[6-9][0-9]{9}$'),
  -- Set only when this person agreed to be phoned by the voice agent.
  phone_consent_at timestamptz,
  created_at timestamptz not null default now(),
  -- Lets other tables prove that a member and a family belong together.
  unique (id, family_id)
);
create index members_family on members (family_id, created_at);

create table notes (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families (id) on delete cascade,
  member_id uuid not null,
  source text not null check (source in ('recording', 'phone')),
  -- Null for phone notes, where we only keep the words.
  audio_path text,
  duration_ms integer not null default 0 check (duration_ms >= 0),
  transcript text,
  transcript_en text,
  -- What Saaras heard, which can differ from the member's chosen language.
  language_code text,
  status text not null check (status in ('uploaded', 'transcribing', 'ready', 'failed')),
  error text,
  created_at timestamptz not null default now(),
  foreign key (member_id, family_id) references members (id, family_id) on delete cascade
);
create index notes_family on notes (family_id, created_at desc);

create table episodes (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families (id) on delete cascade,
  title text,
  status text not null default 'scripting'
    check (status in ('scripting', 'voicing', 'ready', 'failed')),
  script jsonb,
  call_member_id uuid references members (id) on delete set null,
  call_reason text,
  -- When a request started writing the script, so that two requests never both do it.
  claimed_at timestamptz,
  created_at timestamptz not null default now()
);
create index episodes_family on episodes (family_id, created_at desc);
-- Two people pressing the button together get the same episode.
create unique index episodes_one_unfinished on episodes (family_id)
  where status in ('scripting', 'voicing');

create table episode_notes (
  episode_id uuid not null references episodes (id) on delete cascade,
  note_id uuid not null references notes (id) on delete cascade,
  primary key (episode_id, note_id)
);
create index episode_notes_note on episode_notes (note_id);

create table episode_segments (
  id uuid primary key default gen_random_uuid(),
  episode_id uuid not null references episodes (id) on delete cascade,
  -- The listener's language, not the speaker's.
  language text not null,
  position integer not null,
  kind text not null check (kind in ('host', 'original_voice', 'translated_voice', 'outro')),
  member_id uuid references members (id) on delete set null,
  note_id uuid references notes (id) on delete cascade,
  -- What to translate and speak, and the language it is written in.
  source_text text,
  source_language text,
  -- What the listener reads: the translation once it exists.
  text text not null default '',
  audio_path text,
  -- Where to stop the real recording. Null plays it to the end.
  end_ms integer,
  status text not null default 'pending'
    check (status in ('pending', 'working', 'ready', 'failed')),
  attempts integer not null default 0,
  claimed_at timestamptz,
  error text,
  unique (episode_id, language, position)
);

create table calls (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families (id) on delete cascade,
  member_id uuid not null,
  requested_by uuid references members (id) on delete set null,
  attempt_id text unique,
  interaction_id text,
  status text not null default 'placing' check (status in
    ('placing', 'ringing', 'completed', 'declined', 'no_answer', 'busy', 'failed')),
  -- Only the family member's own words, and only after they agreed to share them.
  transcript jsonb,
  needs_family_call boolean not null default false,
  created_at timestamptz not null default now(),
  foreign key (member_id, family_id) references members (id, family_id) on delete cascade
);
create index calls_member on calls (member_id, created_at desc);

-- Results of paid Sarvam calls. The key is a hash of product, model, settings and input.
create table ai_cache (
  key text primary key,
  kind text not null,
  result jsonb,
  audio_path text,
  family_id uuid references families (id) on delete cascade,
  -- What the result was made from, so deleting a note can remove everything made from it.
  note_id uuid references notes (id) on delete cascade,
  episode_id uuid references episodes (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index ai_cache_note on ai_cache (note_id);
create index ai_cache_episode on ai_cache (episode_id);

create table usage_log (
  id uuid primary key default gen_random_uuid(),
  family_id uuid references families (id) on delete set null,
  product text not null,
  units numeric not null,
  estimated_credits numeric not null,
  created_at timestamptz not null default now()
);
create index usage_log_time on usage_log (created_at);

-- Counters live here because serverless functions do not share memory.
create table rate_counters (
  key text not null,
  window_start timestamptz not null,
  hits integer not null default 1,
  primary key (key, window_start)
);
