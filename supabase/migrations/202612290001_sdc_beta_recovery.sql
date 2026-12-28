begin;
-- v30 and v31 both use economy 1. Guard the shared row for every RPC,
-- including clients that still know only the pre-economy endpoint.
create or replace function public.sdc_beta_guard_economy()
returns trigger language plpgsql set search_path = '' as $$
declare
  doc jsonb := new.payload::jsonb;
  prior jsonb;
begin
  if tg_op='UPDATE' then prior := old.payload::jsonb; end if;
  if doc->'version'='31'::jsonb then
    if doc->'economyVersion' is distinct from '1'::jsonb or
       jsonb_typeof(doc->'exProfile'->'priest') is distinct from 'array' then
      raise exception 'invalid beta recovery';
    end if;
  elsif doc->'version'='30'::jsonb then
    if (doc->'economyVersion' in ('0'::jsonb,'1'::jsonb)) is not true then
      raise exception 'invalid economy version';
    end if;
  elsif (doc->>'version')::numeric >= 30 or doc ? 'economyVersion' then
    raise exception 'unsupported economy version';
  end if;
  if (prior->>'version')::numeric >= 31 and
     (doc->>'version')::numeric < (prior->>'version')::numeric then
    raise exception 'beta save downgrade';
  end if;
  if (prior->>'version')::numeric >= 30 and
     ((doc->>'version')::numeric < (prior->>'version')::numeric or
      (prior->'economyVersion'='1'::jsonb and doc->'economyVersion' is distinct from '1'::jsonb)) then
    raise exception 'beta economy downgrade';
  end if;
  return new;
end $$;
revoke all on function public.sdc_beta_guard_economy() from public, anon, authenticated;
drop trigger if exists sdc_beta_economy_guard on public.sdc_beta_saves;
create trigger sdc_beta_economy_guard before insert or update of payload on public.sdc_beta_saves
for each row execute function public.sdc_beta_guard_economy();

-- This endpoint becomes available only together with the row protection.
create or replace function public.sdc_beta_commit_v31(p_expected bigint,p_request uuid,p_payload text)
returns table(revision bigint,updated_at timestamptz)
language plpgsql security invoker set search_path = '' as $$
begin
  if octet_length(p_payload)>3200000 or p_payload::jsonb->'version' is distinct from '31'::jsonb then
    raise exception 'invalid beta version';
  end if;
  return query select * from public.sdc_beta_commit(p_expected,p_request,p_payload);
end $$;
revoke all on function public.sdc_beta_commit_v31(bigint,uuid,text) from public, anon;
grant execute on function public.sdc_beta_commit_v31(bigint,uuid,text) to authenticated;
commit;
