-- Steps that must be atomic, because several serverless functions can run them at once.

-- Takes the next piece of audio work for an episode. The listener's language goes first.
-- "skip locked" means two callers never get the same segment. A segment whose worker
-- vanished is handed out again after p_stale_seconds.
create function claim_segment(
  p_episode uuid, p_language text, p_stale_seconds integer, p_max_attempts integer
) returns setof episode_segments
language sql set search_path = public as $$
  update episode_segments s
  set status = 'working', claimed_at = now(), attempts = s.attempts + 1, error = null
  where s.id = (
    select c.id from episode_segments c
    where c.episode_id = p_episode
      and c.attempts < p_max_attempts
      and (
        c.status in ('pending', 'failed')
        or (c.status = 'working' and c.claimed_at < now() - make_interval(secs => p_stale_seconds))
      )
    order by (c.language = p_language) desc, c.language, c.position
    limit 1
    for update skip locked
  )
  returning s.*;
$$;

-- Lets one request at a time write the script of an episode.
create function claim_script(p_episode uuid, p_stale_seconds integer)
returns setof episodes
language sql set search_path = public as $$
  update episodes
  set claimed_at = now()
  where id = p_episode
    and status = 'scripting'
    and (claimed_at is null or claimed_at < now() - make_interval(secs => p_stale_seconds))
  returning *;
$$;

-- Counts one hit in a fixed window. Returns false once the limit is passed.
create function hit_rate_limit(p_key text, p_window_seconds integer, p_limit integer)
returns boolean
language sql set search_path = public as $$
  insert into rate_counters as c (key, window_start)
  values (p_key, to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds))
  on conflict (key, window_start) do update set hits = c.hits + 1
  returning c.hits <= p_limit;
$$;

create function credits_used_since(p_since timestamptz)
returns numeric
language sql stable set search_path = public as $$
  select coalesce(sum(estimated_credits), 0) from usage_log where created_at >= p_since;
$$;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on all functions in schema public to service_role;
