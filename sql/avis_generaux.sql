-- ClicAnglais : avis généraux (à exécuter UNE fois dans Supabase > SQL Editor)
-- Les anciens avis par cours sont conservés.

-- 1. Un avis peut ne pas être lié à un cours
alter table public.reviews alter column course_id drop not null;

-- 2. Un seul avis général par élève
create unique index if not exists reviews_un_avis_general
  on public.reviews (student_id) where course_id is null;

-- 3. L'élève peut publier un avis général (ou un avis sur un cours publié, comme avant)
drop policy if exists "Un élève publie son avis" on public.reviews;
create policy "Un élève publie son avis" on public.reviews
  for insert to authenticated
  with check (
    auth.uid() = student_id
    and (course_id is null
         or exists (select 1 from public.courses c where c.id = reviews.course_id and c.is_published = true))
  );

-- 4. L'élève peut modifier son avis général
drop policy if exists "Un élève modifie son avis général" on public.reviews;
create policy "Un élève modifie son avis général" on public.reviews
  for update to authenticated
  using (auth.uid() = student_id and course_id is null)
  with check (auth.uid() = student_id and course_id is null);

-- 5. La vue publique montre aussi les avis généraux
create or replace view public.reviews_public as
 select r.id,
    r.course_id,
    r.student_id,
    coalesce(nullif(split_part(btrim(p.full_name), ' ', 1), ''), 'Élève') as auteur,
    r.rating,
    r.content,
    r.created_at
   from public.reviews r
     join public.profiles p on p.id = r.student_id
     left join public.courses c on c.id = r.course_id
  where r.course_id is null or c.is_published = true;
