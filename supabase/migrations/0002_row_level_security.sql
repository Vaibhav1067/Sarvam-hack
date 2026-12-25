-- The browser never talks to Supabase. Row level security is on with no policies,
-- so only the server, which uses the service role key, can read or write.

alter table families enable row level security;
alter table members enable row level security;
alter table notes enable row level security;
alter table episodes enable row level security;
alter table episode_notes enable row level security;
alter table episode_segments enable row level security;
alter table calls enable row level security;
alter table ai_cache enable row level security;
alter table usage_log enable row level security;
alter table rate_counters enable row level security;

-- Second lock on the same door: the public roles hold no table rights at all.
revoke all on all tables in schema public from anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
