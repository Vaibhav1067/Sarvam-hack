-- Private bucket for recordings and generated speech. Listeners only ever get
-- short-lived signed links made by the server.
insert into storage.buckets (id, name, public, file_size_limit)
values ('ghar-audio', 'ghar-audio', false, 5242880)
on conflict (id) do nothing;
