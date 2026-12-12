-- Liste des accès (cours/mois) de chaque élève, pour classer et filtrer la page Élèves
create or replace function public.prof_eleves_acces()
returns table (student_id uuid, course_id uuid)
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_professeur() then
    raise exception 'Accès réservé au professeur';
  end if;
  return query
    select distinct
      coalesce(to_jsonb(p)->>'student_id', to_jsonb(p)->>'user_id')::uuid,
      p.course_id
    from public.purchases p
    where p.status = 'valide';
end;
$$;

revoke execute on function public.prof_eleves_acces() from public, anon;
grant execute on function public.prof_eleves_acces() to authenticated;
