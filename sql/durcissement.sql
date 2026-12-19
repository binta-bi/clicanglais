-- ClicAnglais : retire l'accès public à deux fonctions internes (déclencheurs).
-- Les déclencheurs continuent de fonctionner. La règle d'inscription (role <> 'professeur') existe déjà.
do $$
begin
  begin
    revoke execute on function public.handle_new_user() from public, anon, authenticated;
  exception when undefined_function then null;
  end;
  begin
    revoke execute on function public.niveau_debutant_par_defaut() from public, anon, authenticated;
  exception when undefined_function then null;
  end;
end $$;
