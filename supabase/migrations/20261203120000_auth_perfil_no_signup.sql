-- Login do painel: o perfil nasce junto com a conta.
--
-- As tabelas e as políticas de RLS (política "dono" = auth.uid()) vivem em
-- 20261203115535_coruja_inicial.sql, do card das tabelas. Aqui fica só o que
-- falta para o login funcionar de ponta a ponta: uma linha em public.perfis
-- para cada conta criada, senão o painel entra e não tem onde se apoiar.

create or replace function public.cria_perfil()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.perfis (id, nome)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'nome', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists ao_criar_usuario on auth.users;
create trigger ao_criar_usuario
  after insert on auth.users
  for each row execute function public.cria_perfil();
