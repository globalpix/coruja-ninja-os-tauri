-- Tabelas iniciais do Coruja: quem fala (perfis), o que falou (mensagens),
-- o áudio e o que se descobriu (achados).
--
-- Dono de tudo é o login do Supabase: `perfis.id` é o mesmo id de auth.users,
-- então o RLS compara direto com auth.uid(). RLS ligado desde a primeira linha:
-- a chave anônima não lê nada, nem adivinha nada.

create table public.perfis (
  id uuid primary key references auth.users (id) on delete cascade,
  -- Sem NOT NULL: o gatilho de criação de conta (migração do login) grava
  -- raw_user_meta_data ->> 'nome', que pode vir nulo.
  nome text,
  criado_em timestamptz not null default now()
);

comment on table public.perfis is 'Uma linha por usuário logado; o nome que a Major fala.';

-- Bucket privado: cada áudio mora em <uid>/<arquivo>, e a política de storage
-- usa a primeira pasta como dono.
create table public.audios (
  id uuid primary key default gen_random_uuid(),
  perfil_id uuid not null references public.perfis (id) on delete cascade,
  arquivo text not null,
  duracao_ms integer check (duracao_ms is null or duracao_ms >= 0),
  transcricao text,
  criado_em timestamptz not null default now()
);

comment on table public.audios is 'Notas de voz: arquivo no bucket "audios" e a transcrição do whisper.';

create table public.mensagens (
  id bigint generated always as identity primary key,
  perfil_id uuid not null references public.perfis (id) on delete cascade,
  papel text not null check (papel in ('user', 'assistant')),
  texto text not null,
  audio_id uuid references public.audios (id) on delete set null,
  criado_em timestamptz not null default now()
);

comment on table public.mensagens is 'Turnos da conversa; audio_id quando o turno nasceu de voz.';

create table public.achados (
  id bigint generated always as identity primary key,
  perfil_id uuid not null references public.perfis (id) on delete cascade,
  titulo text not null,
  corpo text not null default '',
  fonte text,
  criado_em timestamptz not null default now()
);

comment on table public.achados is 'O que a investigação descobriu, com a fonte de onde veio.';

create index mensagens_perfil_criado on public.mensagens (perfil_id, criado_em desc);
create index audios_perfil_criado on public.audios (perfil_id, criado_em desc);
create index achados_perfil_criado on public.achados (perfil_id, criado_em desc);

alter table public.perfis enable row level security;
alter table public.audios enable row level security;
alter table public.mensagens enable row level security;
alter table public.achados enable row level security;

-- O login (migração 20261203120000) acrescenta políticas por comando e o
-- gatilho que cria a linha junto com a conta; esta aqui é a base que já vale
-- antes dele e não conflita com as dele.
create policy "dono" on public.perfis for all to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "dono" on public.audios for all to authenticated
  using (perfil_id = (select auth.uid())) with check (perfil_id = (select auth.uid()));

create policy "dono" on public.mensagens for all to authenticated
  using (perfil_id = (select auth.uid())) with check (perfil_id = (select auth.uid()));

create policy "dono" on public.achados for all to authenticated
  using (perfil_id = (select auth.uid())) with check (perfil_id = (select auth.uid()));

insert into storage.buckets (id, name, public) values ('audios', 'audios', false)
  on conflict (id) do nothing;

create policy "dono le" on storage.objects for select to authenticated
  using (bucket_id = 'audios' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "dono envia" on storage.objects for insert to authenticated
  with check (bucket_id = 'audios' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "dono apaga" on storage.objects for delete to authenticated
  using (bucket_id = 'audios' and (storage.foldername(name))[1] = (select auth.uid())::text);
