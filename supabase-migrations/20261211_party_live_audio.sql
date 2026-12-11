drop policy if exists "party members can receive live audio signaling" on realtime.messages;
create policy "party members can receive live audio signaling" on realtime.messages for select to authenticated
using (realtime.messages.extension in ('broadcast','presence') and exists(select 1 from public.party_room_members m where m.user_id=(select auth.uid()) and m.room_id::text=split_part(realtime.topic(),':',2)));
drop policy if exists "party members can send live audio signaling" on realtime.messages;
create policy "party members can send live audio signaling" on realtime.messages for insert to authenticated
with check (realtime.messages.extension in ('broadcast','presence') and exists(select 1 from public.party_room_members m where m.user_id=(select auth.uid()) and m.room_id::text=split_part(realtime.topic(),':',2)));