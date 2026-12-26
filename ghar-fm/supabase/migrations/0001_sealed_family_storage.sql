-- Applied to the project "Ghar FM" on 26 December 2026. Never edit it: add a new migration instead.
-- Ghar FM stores only sealed (encrypted) data. The key is made on the family's phones and is never sent here.
create table public.families (
  id uuid primary key,
  -- SHA-256 of the family's access token. The token cannot unlock anything that is stored.
  token_hash bytea not null check (octet_length(token_hash) = 32),
  created_at timestamptz not null default now()
);
create table public.sealed (
  id uuid primary key,
  family_id uuid not null references public.families(id) on delete cascade,
  kind text not null check (kind in ('note', 'member', 'show')),
  -- Base64 of nonce and ciphertext: voice, words and names together.
  body text not null check (length(body) between 40 and 3000000),
  created_at timestamptz not null default now()
);
create index sealed_family_idx on public.sealed (family_id, kind, created_at desc);
comment on table public.sealed is 'Encrypted on the phone. Nobody at Ghar FM can open a row.';

-- Nobody reads or writes the tables directly. The functions below check the token first.
alter table public.families enable row level security;
alter table public.sealed enable row level security;
revoke all on public.families, public.sealed from anon, authenticated;

create function public.family_ok(p_family uuid, p_token text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.families f where f.id = p_family and f.token_hash = sha256(convert_to(p_token, 'UTF8')));
$$;

create function public.family_create(p_family uuid, p_token text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then raise exception 'bad token'; end if;
  insert into public.families (id, token_hash) values (p_family, sha256(convert_to(p_token, 'UTF8')));
end $$;

create function public.sealed_put(p_family uuid, p_token text, p_id uuid, p_kind text, p_body text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.family_ok(p_family, p_token) then raise exception 'not your family' using errcode = '42501'; end if;
  if (select count(*) from public.sealed s where s.family_id = p_family) >= 200 then raise exception 'family is full'; end if;
  insert into public.sealed (id, family_id, kind, body) values (p_id, p_family, p_kind, p_body);
end $$;

create function public.sealed_list(p_family uuid, p_token text, p_kind text)
returns table (id uuid, body text, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.family_ok(p_family, p_token) then raise exception 'not your family' using errcode = '42501'; end if;
  return query select s.id, s.body, s.created_at from public.sealed s
    where s.family_id = p_family and s.kind = p_kind order by s.created_at desc limit 30;
end $$;

create function public.sealed_delete(p_family uuid, p_token text, p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.family_ok(p_family, p_token) then raise exception 'not your family' using errcode = '42501'; end if;
  delete from public.sealed s where s.id = p_id and s.family_id = p_family;
end $$;

revoke all on function public.family_ok(uuid, text), public.family_create(uuid, text), public.sealed_put(uuid, text, uuid, text, text),
  public.sealed_list(uuid, text, text), public.sealed_delete(uuid, text, uuid) from public;
grant execute on function public.family_ok(uuid, text), public.family_create(uuid, text), public.sealed_put(uuid, text, uuid, text, text),
  public.sealed_list(uuid, text, text), public.sealed_delete(uuid, text, uuid) to anon, authenticated;
