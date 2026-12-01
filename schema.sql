-- Banco do Planner 2027 (rodar uma vez no SQL editor do Supabase)
create table if not exists public.planner (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  data jsonb not null,
  version int not null default 1,
  updated_at timestamptz not null default now()
);
alter table public.planner enable row level security;
grant select, insert, update, delete on public.planner to authenticated;
drop policy if exists "dono" on public.planner;
create policy "dono" on public.planner for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

create or replace function public.save_planner(p_data jsonb, p_version int)
returns int language plpgsql security invoker set search_path = public as $$
declare v int;
begin
  if auth.uid() is null then raise exception 'not logged in'; end if;
  if coalesce(p_version, 0) = 0 then
    insert into planner(user_id, data, version) values (auth.uid(), p_data, 1)
      on conflict (user_id) do nothing returning version into v;
  else
    update planner set data = p_data, version = version + 1, updated_at = now()
      where user_id = auth.uid() and version = p_version returning version into v;
  end if;
  if v is null then raise exception 'conflict'; end if;
  return v;
end $$;
grant execute on function public.save_planner(jsonb, int) to authenticated;
