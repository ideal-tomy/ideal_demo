create policy "self profile update"
  on profiles for update
  using (id = auth.uid())
  with check (id = auth.uid());
