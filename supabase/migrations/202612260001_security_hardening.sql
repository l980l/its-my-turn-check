-- The browser roles only read the rankings. The first migrations revoked insert, update and
-- delete but left truncate, references and trigger from the platform defaults.
revoke all on public.leaderboard, public.coop_leaderboard from anon, authenticated;
grant select on public.leaderboard, public.coop_leaderboard to anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;

-- rls_auto_enable runs from the ensure_rls event trigger, which needs no execute grant.
do $$
begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated, service_role;
  end if;
end $$;

-- The leaderboard function counts the last minute's runs before it hands out a ticket.
create index if not exists game_runs_created_at_idx on public.game_runs (created_at);
