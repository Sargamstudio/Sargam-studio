-- Avoid querying party_room_members from its own INSERT policy.
-- Capacity is enforced by party_room_capacity_guard trigger instead.
DROP POLICY IF EXISTS "users join open party rooms" ON public.party_room_members;

CREATE POLICY "users join open party rooms"
ON public.party_room_members
FOR INSERT
TO authenticated
WITH CHECK (
  user_id = (SELECT auth.uid())
  AND EXISTS (
    SELECT 1
    FROM public.party_rooms AS r
    WHERE r.id = party_room_members.room_id
      AND r.status = 'open'
  )
);
