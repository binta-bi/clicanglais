-- ClicAnglais : donner une 2e chance à un élève pour une évaluation
-- (à exécuter UNE fois dans Supabase > SQL Editor). Ne modifie aucune fonction existante.

-- 1. Historique : l'ancienne tentative est conservée ici (visible seulement par les fonctions du professeur)
create table if not exists public.eval_attempts_historique (like public.eval_attempts);
alter table public.eval_attempts_historique add column if not exists archivee_le timestamptz not null default now();
alter table public.eval_attempts_historique enable row level security;

-- 2. Résultats avec l'identifiant de l'élève (nécessaire pour le bouton)
create or replace function public.prof_eval_tentatives(p_code text)
returns table (student_id uuid, email text, statut text, score integer, total integer, submitted_at timestamptz)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_professeur() then raise exception 'Réservé au professeur.'; end if;
  return query
    select a.student_id, u.email::text, a.status, a.score, a.total, a.submitted_at
    from eval_attempts a join auth.users u on u.id = a.student_id
    where a.eval_code = p_code and a.status <> 'en_cours'
    order by a.submitted_at desc;
end;
$$;

-- 3. Donner une 2e chance : archive la tentative terminée puis la retire
create or replace function public.prof_eval_redonner(p_code text, p_student uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare a eval_attempts%rowtype;
begin
  if not public.is_professeur() then raise exception 'Réservé au professeur.'; end if;
  select * into a from eval_attempts where student_id = p_student and eval_code = p_code;
  if not found then raise exception 'Aucune tentative pour cet élève.'; end if;
  if a.status = 'en_cours' then raise exception 'Cet élève est en train de passer l''évaluation.'; end if;
  insert into eval_attempts_historique select a.*, now();
  perform public._eval_nettoyer(p_student, p_code);
  delete from eval_attempts where id = a.id;
end;
$$;

revoke all on function public.prof_eval_tentatives(text) from public, anon;
revoke all on function public.prof_eval_redonner(text, uuid) from public, anon;
grant execute on function public.prof_eval_tentatives(text) to authenticated;
grant execute on function public.prof_eval_redonner(text, uuid) to authenticated;
