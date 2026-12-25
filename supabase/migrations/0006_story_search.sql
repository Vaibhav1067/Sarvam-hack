-- Finds the notes that may answer a question about the family.
-- Notes are searched in English, because every ready note has an English translation.

create index notes_words on notes using gin (to_tsvector('english', coalesce(transcript_en, '')));

-- Ready notes of one family that share any important word with the question, best first.
-- plainto_tsquery drops words such as "the" and asks for all the others. We only need one.
create function search_notes(p_family uuid, p_query text, p_limit integer)
returns setof notes
language sql stable set search_path = public as $$
  select n.*
  from notes n,
    lateral (select replace(plainto_tsquery('english', p_query)::text, '&', '|')::tsquery as words) q
  where n.family_id = p_family
    and n.status = 'ready'
    and to_tsvector('english', coalesce(n.transcript_en, '')) @@ q.words
  order by ts_rank(to_tsvector('english', coalesce(n.transcript_en, '')), q.words) desc, n.created_at desc
  limit p_limit;
$$;

revoke execute on function search_notes(uuid, text, integer) from public, anon, authenticated;
grant execute on function search_notes(uuid, text, integer) to service_role;
