-- "Did you talk?": who rang whom in the family.

create table family_talks (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families (id) on delete cascade,
  -- The person who made the call.
  member_id uuid not null,
  called_member_id uuid not null,
  episode_id uuid references episodes (id) on delete set null,
  created_at timestamptz not null default now(),
  foreign key (member_id, family_id) references members (id, family_id) on delete cascade,
  foreign key (called_member_id, family_id) references members (id, family_id) on delete cascade
);
create index family_talks_family on family_talks (family_id, created_at desc);
create index family_talks_called on family_talks (called_member_id, created_at desc);

alter table family_talks enable row level security;
revoke all on family_talks from anon, authenticated;
