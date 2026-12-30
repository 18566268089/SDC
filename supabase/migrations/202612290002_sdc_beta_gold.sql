begin;
-- Keep the existing compare-and-swap and retry logic behind versioned
-- entry points. A caller of the original RPC cannot submit a v32 payload.
do $$
begin
  if to_regprocedure('public.sdc_beta_store(bigint,uuid,text)') is null then
    alter function public.sdc_beta_commit(bigint,uuid,text) rename to sdc_beta_store;
  end if;
end $$;
revoke all on function public.sdc_beta_store(bigint,uuid,text) from public, anon, authenticated;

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

-- Same bound as the beta save reader. Reject strings, fractions and null.
create or replace function public.sdc_beta_amount(v jsonb)
returns boolean language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(v)='number'
    then v::numeric>=0 and v::numeric<1000000000000000 and v::numeric=trunc(v::numeric)
    else false end
$$;
revoke all on function public.sdc_beta_amount(jsonb) from public, anon, authenticated;

-- Shape and cash invariants on the shared beta row. The client also verifies
-- content tables, gear rolls, map geometry and generated deposits on load.
create or replace function public.sdc_beta_guard_economy()
returns trigger language plpgsql set search_path = '' as $$
declare
  doc jsonb := new.payload::jsonb;
  prior jsonb;
  prof jsonb := doc->'exProfile';
  offer jsonb := prof->'reforge';
  extra jsonb := prof->'cargo'->'ravenExtra';
  x jsonb := doc->'trip'->'ex';
  g jsonb := x->'ground';
  flow jsonb := x->'cashFlow';
  purse numeric;
  total numeric;
begin
  if tg_op='UPDATE' then
    prior := old.payload::jsonb;
    if new.user_id is distinct from old.user_id then raise exception 'beta owner mismatch'; end if;
  end if;
  if doc->'version'='32'::jsonb then
    if doc->'economyVersion' is distinct from '1'::jsonb or
       jsonb_typeof(prof->'priest') is distinct from 'array' or
       jsonb_typeof(doc->'home') is distinct from 'boolean' or
       jsonb_typeof(doc->'trip') is distinct from 'object' or
       jsonb_typeof(prof->'cargo') is distinct from 'object' then
      raise exception 'invalid beta gold';
    end if;
    select coalesce(sum((item->>'count')::numeric) filter(where bag),0),
           coalesce(sum((item->>'count')::numeric),0)
      into purse,total from (
        select value item,true bag from jsonb_array_elements(doc->'hero'->'bag')
        union all select value,false from jsonb_array_elements(doc->'vault'->'items')
      ) t where item->>'key'='coin' or item->>'kind'='currency';
    if not public.sdc_beta_amount(to_jsonb(total)) or exists (
      select from jsonb_array_elements((doc->'hero'->'bag') || (doc->'vault'->'items')) i
      where (i->>'key'='coin' or i->>'kind'='currency') and
        (i->>'key' is distinct from 'coin' or i->>'kind' is distinct from 'currency' or
         not public.sdc_beta_amount(i->'count') or i->'count'='0'::jsonb)
    ) then raise exception 'invalid beta wallet'; end if;
    if extra is not null and (not public.sdc_beta_amount(extra) or
        prof->'cargo'->'raven'->(extra::text) is distinct from '1'::jsonb) then
      raise exception 'invalid beta refill';
    end if;
    if offer is not null and (doc->'home'<>'true'::jsonb or
        not public.sdc_beta_amount(offer->'op') or not public.sdc_beta_amount(offer->'id') or
        not public.sdc_beta_amount(offer->'gold') or not public.sdc_beta_amount(offer->'dust') or
        offer->'original'->'id' is distinct from offer->'id' or
        jsonb_typeof(offer->'choices') is distinct from 'array' or
        jsonb_array_length(offer->'choices') is distinct from 2) then
      raise exception 'invalid beta reforge';
    end if;
    if doc->'home'='true'::jsonb then
      if x is not null then raise exception 'invalid beta camp'; end if;
    else
      if x->'goldRules' is distinct from '1'::jsonb or x->'ledgerVersion' is distinct from '1'::jsonb or
         x->'riskVersion' is distinct from '1'::jsonb or not public.sdc_beta_amount(g->'owner') or
         g->'owner' is distinct from doc->'trip'->'id' or g->'night' is distinct from doc->'cycle' or
         not public.sdc_beta_amount(g->'night') or not public.sdc_beta_amount(g->'seed') or
         jsonb_typeof(g->'size') is distinct from 'string' or
         jsonb_typeof(g->'remaining') is distinct from 'array' then
        raise exception 'invalid beta field';
      end if;
      if exists (select from jsonb_array_elements(g->'remaining') r where
          jsonb_typeof(r)<>'array' or jsonb_array_length(r)<>3 or
          not public.sdc_beta_amount(r->0) or not public.sdc_beta_amount(r->1) or not public.sdc_beta_amount(r->2)) or
         exists (select from jsonb_array_elements(g->'remaining') r group by r->0,r->1 having count(*)>1) then
        raise exception 'invalid beta deposit';
      end if;
      if exists (select from unnest(array[g->'first',g->'added',g->'picked',g->'bonus',flow->'paid',
          flow->'discarded',flow->'debug',x->'gold',x->'cargo'->'sales',x->'cargo'->'purchases',x->'fees']) n
          where not public.sdc_beta_amount(n)) or
         (g->>'picked')::numeric > (g->>'first')::numeric + (g->>'added')::numeric or
         (flow->>'paid')::numeric < (x->'cargo'->>'purchases')::numeric + (x->>'fees')::numeric or
         purse-(x->>'gold')::numeric <> (g->>'picked')::numeric+(g->>'bonus')::numeric+
          (x->'cargo'->>'sales')::numeric+(flow->>'debug')::numeric-
          (flow->>'paid')::numeric-(flow->>'discarded')::numeric then
        raise exception 'invalid beta cash flow';
      end if;
    end if;
  elsif doc->'version'='31'::jsonb then
    if doc->'economyVersion' is distinct from '1'::jsonb or
       jsonb_typeof(prof->'priest') is distinct from 'array' then
      raise exception 'invalid beta recovery';
    end if;
  elsif doc->'version'='30'::jsonb then
    if (doc->'economyVersion' in ('0'::jsonb,'1'::jsonb)) is not true then
      raise exception 'invalid economy version';
    end if;
  elsif (doc->>'version')::numeric >= 30 or doc ? 'economyVersion' then
    raise exception 'unsupported economy version';
  end if;
  if (prior->>'version')::numeric >= 31 and (doc->>'version')::numeric < (prior->>'version')::numeric then
    raise exception 'beta save downgrade';
  end if;
  if (prior->>'version')::numeric >= 30 and ((doc->>'version')::numeric < (prior->>'version')::numeric or
      (prior->'economyVersion'='1'::jsonb and doc->'economyVersion' is distinct from '1'::jsonb)) then
    raise exception 'beta economy downgrade';
  end if;
  return new;
end $$;
revoke all on function public.sdc_beta_guard_economy() from public, anon, authenticated;
drop trigger if exists sdc_beta_economy_guard on public.sdc_beta_saves;
create trigger sdc_beta_economy_guard before insert or update of payload on public.sdc_beta_saves
for each row execute function public.sdc_beta_guard_economy();

create or replace function public.sdc_beta_commit_v32(p_expected bigint,p_request uuid,p_payload text)
returns table(revision bigint,updated_at timestamptz)
language plpgsql security definer set search_path = '' as $$
begin
  if octet_length(p_payload)>3200000 or p_payload::jsonb->'version' is distinct from '32'::jsonb then
    raise exception 'invalid beta version';
  end if;
  return query select * from public.sdc_beta_store(p_expected,p_request,p_payload);
end $$;
revoke all on function public.sdc_beta_commit_v32(bigint,uuid,text) from public, anon;
grant execute on function public.sdc_beta_commit_v32(bigint,uuid,text) to authenticated;
commit;
