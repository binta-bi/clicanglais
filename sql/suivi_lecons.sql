-- ClicAnglais : suivi des leçons par le professeur (à exécuter UNE fois dans Supabase > SQL Editor)
-- Ne modifie aucune fonction existante et ne supprime aucune donnée.

-- 1. Deux dates en plus dans la table de progression
alter table public.progress add column if not exists vu_le timestamptz;
alter table public.progress add column if not exists termine_le timestamptz;
alter table public.progress alter column vu_le set default now();   -- ne touche pas aux anciennes lignes

-- 2. Liste du suivi pour le professeur
create or replace function public.prof_suivi_lecons()
returns table (
  student_id uuid, nom text, email text,
  course_id uuid, cours text, niveau text, mois integer,
  lesson_id uuid, lecon text, ordre integer,
  termine boolean, vu_le timestamptz, termine_le timestamptz, nb_lecons integer
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_professeur() then raise exception 'Réservé au professeur.'; end if;
  return query
    select pr.student_id,
           coalesce(nullif(btrim(p.full_name), ''), 'Élève'),
           u.email::text,
           c.id, c.title::text, c.niveau::text, c.mois::integer,
           l.id, l.title::text, l.position::integer,
           coalesce(pr.completed, false), pr.vu_le, pr.termine_le,
           (select count(*)::integer from public.lessons x where x.course_id = c.id)
    from public.progress pr
      join public.lessons l on l.id = pr.lesson_id
      join public.courses c on c.id = l.course_id
      join public.profiles p on p.id = pr.student_id
      join auth.users u on u.id = pr.student_id
    order by coalesce(pr.termine_le, pr.vu_le) desc nulls last;
end;
$$;

revoke all on function public.prof_suivi_lecons() from public, anon;
grant execute on function public.prof_suivi_lecons() to authenticated;
