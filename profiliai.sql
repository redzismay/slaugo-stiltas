-- Run once in a new Supabase project.
begin;
create table public.tilto_profiliai (
 id uuid primary key references auth.users(id) on delete cascade,
 role text not null check (role in ('provider','recipient')),
 name text not null check (char_length(name) between 1 and 100),
 city text not null check (char_length(city) between 1 and 120),
 category text not null check (category in ('prof','buitis')),
 description text not null default '' check (char_length(description)<=1000),
 contact text not null default '' check (char_length(contact)<=254),
 car boolean not null default false,
 visible boolean not null default false,
 approved boolean not null default false
);
alter table public.tilto_profiliai enable row level security;
revoke all on public.tilto_profiliai from anon, authenticated;
grant select, delete on public.tilto_profiliai to authenticated;
grant insert (id,role,name,city,category,description,contact,car,visible), update (role,name,city,category,description,contact,car,visible) on public.tilto_profiliai to authenticated;
create policy read_profiles on public.tilto_profiliai for select to authenticated using (id=(select auth.uid()) or (visible and approved));
create policy insert_own on public.tilto_profiliai for insert to authenticated with check (id=(select auth.uid()) and not approved);
create policy update_own on public.tilto_profiliai for update to authenticated using (id=(select auth.uid())) with check (id=(select auth.uid()));
create policy delete_own on public.tilto_profiliai for delete to authenticated using (id=(select auth.uid()));
create function public.tilto_reset_approval() returns trigger language plpgsql set search_path='' as $$ begin
 if current_user in ('authenticated','anon') then new.approved := false; end if;
 return new;
end; $$;
create trigger tilto_review_changes before update on public.tilto_profiliai for each row execute function public.tilto_reset_approval();
commit;
