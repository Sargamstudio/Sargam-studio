alter table public.party_rooms
 add column if not exists room_mode text not null default 'multi'
 check (room_mode in ('solo','multi'));
