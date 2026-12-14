-- A transient exchange for the browser game. Only this function is exposed.
-- No stored profiles, room registry or public table access. A mailbox address is
-- SHA-256 of a capability. The game encrypts envelopes before they leave the page.
create schema grab_private;
revoke all on schema grab_private from public, anon, authenticated;
grant usage on schema grab_private to anon;

create unlogged table grab_private.frames (
  address text not null check (address ~ '^[0-9a-f]{64}$'),
  nonce text not null check (nonce ~ '^[0-9a-f]{32}$'),
  payload text not null check (octet_length(payload) between 40 and 2048),
  posted timestamptz not null default clock_timestamp(),
  primary key (address,nonce)
);
create index frames_by_time on grab_private.frames(posted);
alter table grab_private.frames enable row level security;
revoke all on table grab_private.frames from public, anon, authenticated;
grant select, delete on table grab_private.frames to anon;
grant insert (address,nonce,payload) on table grab_private.frames to anon;

create policy receive on grab_private.frames for select to anon
  using (address=(select current_setting('grab.rx',true)));
create policy acknowledge on grab_private.frames for delete to anon
  using (address=(select current_setting('grab.rx',true)));
create policy send on grab_private.frames for insert to anon
  with check (address=(select current_setting('grab.tx',true)));

create function public.grab_exchange(inbox text, receipts jsonb, packets jsonb)
returns jsonb language plpgsql volatile security invoker
set search_path = ''
as $$
declare
  destination text;
  frame jsonb;
  result jsonb;
begin
  if inbox is null or inbox !~ '^[0-9a-f]{64}$'
     or jsonb_typeof(receipts) is distinct from 'array'
     or jsonb_typeof(packets) is distinct from 'array'
     or jsonb_array_length(receipts)>64 or jsonb_array_length(packets)>16
     or octet_length(packets::text)>36000 then
    raise exception 'invalid request' using errcode='22023';
  end if;
  destination := encode(sha256(convert_to(inbox,'UTF8')),'hex');
  perform set_config('grab.rx',destination,true);
  if jsonb_array_length(receipts)>0 then
    delete from grab_private.frames as f where f.address=destination
      and f.nonce in (select jsonb_array_elements_text(receipts));
  end if;
  for frame in select jsonb_array_elements(packets) loop
    if (frame->>'b') is null or (frame->>'b') !~ '^[A-Za-z0-9+/]+={0,2}$' then
      raise exception 'bad frame' using errcode='22023';
    end if;
    perform set_config('grab.tx',frame->>'to',true);
    insert into grab_private.frames(address,nonce,payload)
      values (frame->>'to',frame->>'n',frame->>'b') on conflict do nothing;
  end loop;
  select coalesce(jsonb_agg(jsonb_build_array(f.nonce,f.payload) order by f.posted),'[]'::jsonb) into result
    from (select nonce,payload,posted from grab_private.frames
         where address=destination and posted>statement_timestamp()-interval '16 seconds'
         order by posted limit 64) f;
  return result;
end;
$$;
revoke all on function public.grab_exchange(text,jsonb,jsonb) from public, anon, authenticated;
grant execute on function public.grab_exchange(text,jsonb,jsonb) to anon;

-- Rows expire even if all players leave. Run as the table owner.
create extension if not exists pg_cron;
select cron.schedule('grab-expire','* * * * *',
  $job$delete from grab_private.frames where posted<now()-interval '20 seconds'$job$);
notify pgrst, 'reload schema';
