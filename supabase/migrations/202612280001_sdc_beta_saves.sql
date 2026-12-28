begin;
-- The public client can see only its own row. Each accepted save advances the server revision once.
create table if not exists public.sdc_beta_saves (
  user_id uuid primary key references auth.users(id) on delete cascade,
  revision bigint not null check (revision > 0),
  request_id uuid not null,
  payload text not null check (octet_length(payload) between 1 and 3200000),
  updated_at timestamptz not null default now()
);
alter table public.sdc_beta_saves enable row level security;
revoke all on public.sdc_beta_saves from public, anon, authenticated;
grant select on public.sdc_beta_saves to authenticated, service_role;
drop policy if exists sdc_beta_read_own on public.sdc_beta_saves;
create policy sdc_beta_read_own on public.sdc_beta_saves for select to authenticated
  using ((select auth.uid()) = user_id);

-- Do not accept a caller-supplied owner, version number or server time.
create or replace function public.sdc_beta_commit(p_expected bigint,p_request uuid,p_payload text)
returns table(revision bigint,updated_at timestamptz)
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  data jsonb;
begin
  if uid is null then raise exception 'authentication required' using errcode='42501'; end if;
  if p_expected is null or p_expected < 0 or p_request is null or p_payload is null
    or octet_length(p_payload) > 3200000 then raise exception 'invalid save input'; end if;
  data := p_payload::jsonb;
  if (data->>'game') is distinct from 'ember-watch'
     or (data->>'channel') is distinct from 'beta'
     or jsonb_typeof(data->'version') is distinct from 'number'
     or jsonb_typeof(data->'hero'->'bag') is distinct from 'array'
     or jsonb_typeof(data->'vault'->'items') is distinct from 'array'
  then raise exception 'invalid save format'; end if;
  if p_expected=0 then
    insert into public.sdc_beta_saves(user_id,revision,request_id,payload)
    values(uid,1,p_request,p_payload) on conflict (user_id) do nothing;
  else
    update public.sdc_beta_saves s set revision=s.revision+1,request_id=p_request,payload=p_payload,updated_at=now()
      where s.user_id=uid and s.revision=p_expected and s.request_id<>p_request;
  end if;
  -- A retry after a lost response returns the same acknowledgement. A stale write returns no rows.
  return query select s.revision,s.updated_at from public.sdc_beta_saves s
    where s.user_id=uid and s.request_id=p_request and s.revision=p_expected+1 and s.payload=p_payload;
end $$;
revoke all on function public.sdc_beta_commit(bigint,uuid,text) from public, anon;
grant execute on function public.sdc_beta_commit(bigint,uuid,text) to authenticated;
commit;
