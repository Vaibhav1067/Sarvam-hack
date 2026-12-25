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

-- Writes a story call down before it is placed, unless this member was called lately. The
-- lock makes two taps at the same moment take turns, so only one of them can ring.
create function claim_call(p_family uuid, p_member uuid, p_requested_by uuid, p_gap_seconds integer)
returns setof calls
language plpgsql set search_path = public as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('call:' || p_member::text, 0));
  return query
    insert into calls (family_id, member_id, requested_by)
    select p_family, p_member, p_requested_by
    where not exists (
      select 1 from calls c
      where c.member_id = p_member
        and c.created_at > now() - make_interval(secs => p_gap_seconds)
        -- A call that failed before Sarvam accepted it never rang anyone.
        and not (c.status = 'failed' and c.attempt_id is null)
    )
    returning calls.*;
end;
$$;

revoke execute on function claim_call(uuid, uuid, uuid, integer) from public, anon, authenticated;
grant execute on function claim_call(uuid, uuid, uuid, integer) to service_role;

-- Sarvam may deliver one call result more than once, even twice at the same moment.
alter table calls
  -- Set while one delivery is working on the result, and cleared if it fails.
  add column result_claimed_at timestamptz,
  -- Set once. Every later delivery is ignored.
  add column result_saved_at timestamptz;

-- A claim left by a function that died is handed out again after p_stale_seconds.
create function claim_call_result(p_call uuid, p_stale_seconds integer)
returns setof calls
language sql set search_path = public as $$
  update calls
  set result_claimed_at = now()
  where id = p_call
    and result_saved_at is null
    and (result_claimed_at is null or result_claimed_at < now() - make_interval(secs => p_stale_seconds))
  returning *;
$$;

revoke execute on function claim_call_result(uuid, integer) from public, anon, authenticated;
grant execute on function claim_call_result(uuid, integer) to service_role;
