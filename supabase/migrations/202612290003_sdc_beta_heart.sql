begin;
-- Keep the v32 experimental guard in place for all non-v33 rows.
do $$
begin
  if to_regprocedure('public.sdc_beta_store(bigint,uuid,text)') is null then
    alter function public.sdc_beta_commit(bigint,uuid,text) rename to sdc_beta_store;
  end if;
end $$;
revoke all on function public.sdc_beta_store(bigint,uuid,text) from public, anon, authenticated;

-- Keep the original owner, revision compare-and-swap and retry acknowledgement
-- in one private function. Existing v30/v31 wrappers still call this public RPC.
create or replace function public.sdc_beta_commit(p_expected bigint,p_request uuid,p_payload text)
returns table(revision bigint,updated_at timestamptz)
language plpgsql security definer set search_path = '' as $$
begin
  if octet_length(p_payload)>3200000 or (p_payload::jsonb->>'version')::numeric >= 32 then
    raise exception 'unsupported economy version';
  end if;
  return query select * from public.sdc_beta_store(p_expected,p_request,p_payload);
end $$;
revoke all on function public.sdc_beta_commit(bigint,uuid,text) from public, anon;
grant execute on function public.sdc_beta_commit(bigint,uuid,text) to authenticated;

-- The client also validates the expedition ledger, item provenance and map.
-- A v33 row must have a permanent return even after its last copy was sold.
create or replace function public.sdc_beta_guard_heart()
returns trigger language plpgsql set search_path = '' as $$
declare
  doc jsonb := new.payload::jsonb;
  profile jsonb := doc->'exProfile';
  h jsonb := profile->'emberHeart';
  day text := h->>'firstDay';
  trips numeric;
  last_id numeric;
  report_id numeric;
begin
  if tg_op='UPDATE' and old.payload::jsonb->'version'='32'::jsonb then
    raise exception 'isolated gold save';
  end if;
  if doc->'economyVersion' is distinct from '1'::jsonb or
     jsonb_typeof(profile->'priest') is distinct from 'array' or
     jsonb_typeof(profile->'returned') is distinct from 'array' or
     h->'v' is distinct from '1'::jsonb or
     jsonb_typeof(h->'legacy') is distinct from 'boolean' or
     jsonb_typeof(h->'returnTrips') is distinct from 'number' then
    raise exception 'invalid beta heart';
  end if;
  if (select count(*) from jsonb_array_elements(profile->'returned') r
      where r = '"exUltimateCurio"'::jsonb) <> 1 then
    raise exception 'invalid beta heart return';
  end if;

  trips := (h->>'returnTrips')::numeric;
  if trips < 0 or trips > 9007199254740991 or trips <> trunc(trips) then
    raise exception 'invalid beta heart count';
  end if;
  if h->'legacy' = 'true'::jsonb then
    if h->'firstDay' is distinct from 'null'::jsonb or h->'firstZone' is distinct from 'null'::jsonb then
      raise exception 'invalid beta heart legacy';
    end if;
  else
    if trips = 0 or day is null or day !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' or
       (h->'firstZone' is distinct from 'null'::jsonb and
        (jsonb_typeof(h->'firstZone') is distinct from 'number' or
         (h->>'firstZone') !~ '^[0-8]$')) then
      raise exception 'invalid beta heart origin';
    end if;
    begin
      perform day::date;
    exception when datetime_field_overflow or invalid_datetime_format then
      raise exception 'invalid beta heart date';
    end;
  end if;

  if trips = 0 then
    if h->'lastTripId' is distinct from 'null'::jsonb then raise exception 'invalid beta heart trip'; end if;
  else
    if jsonb_typeof(h->'lastTripId') is distinct from 'number' or
       jsonb_typeof(profile->'last'->'id') is distinct from 'number' then
      raise exception 'invalid beta heart trip';
    end if;
    last_id := (h->>'lastTripId')::numeric;
    report_id := (profile->'last'->>'id')::numeric;
    if last_id <> trunc(last_id) or report_id <> trunc(report_id) or
       last_id < trips or last_id > report_id or report_id > 9007199254740991 then
      raise exception 'invalid beta heart trip';
    end if;
  end if;
  return new;
end $$;
revoke all on function public.sdc_beta_guard_heart() from public, anon, authenticated;

-- For every attempted older write, keep 202612290001's original comparison
-- against OLD.payload, including its refusal to replace a v33 row with v31.
drop trigger if exists sdc_beta_economy_guard on public.sdc_beta_saves;
create trigger sdc_beta_economy_guard before insert or update of payload on public.sdc_beta_saves
for each row when (new.payload::jsonb->'version' is distinct from '33'::jsonb)
execute function public.sdc_beta_guard_economy();
drop trigger if exists sdc_beta_heart_guard on public.sdc_beta_saves;
create trigger sdc_beta_heart_guard before insert or update of payload on public.sdc_beta_saves
for each row when (new.payload::jsonb->'version' = '33'::jsonb)
execute function public.sdc_beta_guard_heart();

create or replace function public.sdc_beta_commit_v33(p_expected bigint,p_request uuid,p_payload text)
returns table(revision bigint,updated_at timestamptz)
language plpgsql security definer set search_path = '' as $$
begin
  if octet_length(p_payload)>3200000 or p_payload::jsonb->'version' is distinct from '33'::jsonb then
    raise exception 'invalid beta version';
  end if;
  return query select * from public.sdc_beta_store(p_expected,p_request,p_payload);
end $$;
revoke all on function public.sdc_beta_commit_v33(bigint,uuid,text) from public, anon;
grant execute on function public.sdc_beta_commit_v33(bigint,uuid,text) to authenticated;
commit;
