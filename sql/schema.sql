-- =========================================================
-- Lista de Fim de Ano 2026 – Igreja de Deus MPE
-- Rode este arquivo inteiro no Supabase: SQL Editor > New query > Run.
--
-- IDEMPOTENTE: pode rodar quantas vezes quiser, em banco vazio ou já existente.
-- Nunca apaga escolhas. Toda mudança futura entra AQUI, sempre em forma que
-- possa ser repetida ("if not exists", "on conflict do nothing", "or replace"...).
-- =========================================================

-- ---------- Tabelas ----------
-- "create table if not exists" NÃO adiciona colunas a uma tabela que já existe.
-- Por isso cada coluna nova também aparece num "alter table ... add column if not exists".

create table if not exists categorias (
  id     text primary key,                 -- ex.: 'salgados' (sem espaço/acento)
  nome   text not null,
  emoji  text,
  ordem  int  not null default 0
);
-- Quais categorias perguntam "quantos?" (a regra é DADO, não um if no código).
alter table categorias add column if not exists pede_quantidade boolean not null default false;
-- Unidade padrão da categoria (para pratos digitados em "outro"). Singular: o site põe o plural.
alter table categorias add column if not exists unidade text;

create table if not exists itens (
  id            bigint generated always as identity primary key,
  categoria_id  text not null references categorias(id) on delete cascade,
  nome          text not null,
  ordem         int  not null default 0,
  unique (categoria_id, nome)
);
-- Unidade específica do item (sobrepõe a da categoria). Ex.: 'garrafa de 2L'.
alter table itens add column if not exists unidade text;

create table if not exists escolhas (
  id            uuid primary key default gen_random_uuid(),
  categoria_id  text   not null references categorias(id),
  item_id       bigint references itens(id) on delete set null,  -- null = "outro prato" digitado
  prato         text   not null check (char_length(prato) between 2 and 60),
  pessoa        text   not null check (char_length(pessoa) between 2 and 60),
  criado_em     timestamptz not null default now()
);
-- Escolhas que já existiam ficam com 1.
alter table escolhas add column if not exists quantidade int not null default 1
  check (quantidade between 1 and 20);
create index if not exists escolhas_categoria_idx on escolhas (categoria_id);

-- Token de quem criou a escolha. Tabela separada e SEM nenhum grant para o público:
-- assim o SELECT aberto em "escolhas" nunca vaza o token.
create table if not exists escolhas_tokens (
  escolha_id  uuid primary key references escolhas(id) on delete cascade,
  token       uuid not null default gen_random_uuid()
);

-- ---------- Permissões (RLS + grants) ----------
-- A chave anon do Supabase é pública. Quem protege os dados é o banco:
-- visitante só LÊ; escrever/remover só pelas funções abaixo.
alter table categorias      enable row level security;
alter table itens           enable row level security;
alter table escolhas        enable row level security;
alter table escolhas_tokens enable row level security;

revoke all on categorias, itens, escolhas, escolhas_tokens from anon, authenticated;
grant select on categorias, itens, escolhas to anon, authenticated;

drop policy if exists "leitura publica" on categorias;
drop policy if exists "leitura publica" on itens;
drop policy if exists "leitura publica" on escolhas;
create policy "leitura publica" on categorias for select using (true);
create policy "leitura publica" on itens      for select using (true);
create policy "leitura publica" on escolhas   for select using (true);
-- escolhas_tokens: RLS ligado e nenhuma policy = ninguém (exceto o dono do banco) acessa.

-- ---------- Funções (a "API" de escrita) ----------
-- SECURITY DEFINER: roda com os privilégios do dono (postgres), por isso consegue
-- gravar mesmo o visitante não tendo INSERT. "set search_path" evita que alguém
-- sequestre nomes de tabela criando objetos em outro schema.

-- Em Postgres, mudar os parâmetros de uma função cria uma SOBRECARGA (as duas passam
-- a existir). Derrubamos qualquer versão antiga antes de criar a atual.
drop function if exists adicionar_escolha(text, text, bigint, text);
drop function if exists adicionar_escolha(text, text, bigint, text, int);

create function adicionar_escolha(
  p_pessoa text, p_categoria text, p_item_id bigint, p_prato text, p_quantidade int default 1
) returns json
language plpgsql security definer set search_path = public
as $$
declare
  v_pessoa text := btrim(regexp_replace(coalesce(p_pessoa, ''), '\s+', ' ', 'g'));
  v_prato  text := btrim(regexp_replace(coalesce(p_prato,  ''), '\s+', ' ', 'g'));
  v_cat    text := p_categoria;
  v_qtd    int  := coalesce(p_quantidade, 1);
  v_pede   boolean;
  v_id     uuid;
  v_token  uuid;
begin
  if char_length(v_pessoa) < 2 then raise exception 'Informe seu nome.'; end if;

  -- Item do cardápio: o nome e a categoria vêm do banco, não do navegador.
  if p_item_id is not null then
    select i.nome, i.categoria_id into v_prato, v_cat from itens i where i.id = p_item_id;
    if not found then raise exception 'Item não encontrado.'; end if;
  elsif char_length(v_prato) < 2 then
    raise exception 'Escreva o nome do prato.';
  end if;

  select pede_quantidade into v_pede from categorias where id = v_cat;
  if not found then raise exception 'Categoria inválida.'; end if;

  -- Quantidade só vale onde a categoria pede; nas outras é sempre 1.
  if not v_pede then v_qtd := 1; end if;
  if v_qtd not between 1 and 20 then raise exception 'Quantidade deve ser de 1 a 20.'; end if;

  -- A pessoa pode levar vários pratos; só não pode marcar o MESMO prato duas vezes.
  if exists (
    select 1 from escolhas
     where lower(pessoa) = lower(v_pessoa) and categoria_id = v_cat and lower(prato) = lower(v_prato)
  ) then
    raise exception 'Você já está levando %. Para mudar a quantidade, desista e escolha de novo.', v_prato;
  end if;

  -- Freio simples contra spam (a lista é pública).
  if (select count(*) from escolhas) >= 400 then
    raise exception 'A lista está cheia. Fale com a organização.';
  end if;

  insert into escolhas (categoria_id, item_id, prato, pessoa, quantidade)
  values (v_cat, p_item_id, v_prato, v_pessoa, v_qtd)
  returning id into v_id;

  insert into escolhas_tokens (escolha_id) values (v_id) returning token into v_token;

  return json_build_object('id', v_id, 'token', v_token);
end $$;

create or replace function remover_escolha(p_id uuid, p_token uuid)
returns boolean
language plpgsql security definer set search_path = public
as $$
begin
  delete from escolhas e
   using escolhas_tokens t
   where e.id = p_id and t.escolha_id = e.id and t.token = p_token;
  return found;
end $$;

-- Funções nascem executáveis por PUBLIC; liberamos só o necessário.
revoke all on function adicionar_escolha(text, text, bigint, text, int) from public;
revoke all on function remover_escolha(uuid, uuid)                      from public;
grant execute on function adicionar_escolha(text, text, bigint, text, int) to anon, authenticated;
grant execute on function remover_escolha(uuid, uuid)                      to anon, authenticated;

-- ---------- Realtime (a tela atualiza sozinha quando alguém escolhe) ----------
do $$
begin
  alter publication supabase_realtime add table escolhas;
exception when duplicate_object then null;
end $$;

-- ---------- CARDÁPIO ----------
-- "on conflict do nothing": rodar de novo não duplica nem desfaz edições feitas no painel.
insert into categorias (id, nome, emoji, ordem, pede_quantidade, unidade) values
  ('salgados',    'Pratos Salgados', '🍗', 1, false, null),
  ('sobremesas',  'Sobremesas',      '🍮', 2, false, null),
  ('frutas',      'Frutas',          '🍇', 3, false, null),
  ('bebidas',     'Bebidas',         '🥤', 4, true,  'unidade')
on conflict (id) do nothing;

insert into itens (categoria_id, nome, ordem, unidade)
select c, n, o, u from (values
  ('salgados','Chester',1,null), ('salgados','Frango Assado',2,null), ('salgados','Pernil',3,null),
  ('salgados','Peru',4,null), ('salgados','Salpicão',5,null), ('salgados','Maionese',6,null),
  ('salgados','Farofa',7,null), ('salgados','Feijão Tropeiro',8,null), ('salgados','Salada Tropical',9,null),
  ('salgados','Arroz Branco',10,null), ('salgados','Arroz Colorido',11,null), ('salgados','Fricassé',12,null),
  ('salgados','Lasanha',13,null),
  ('sobremesas','Mousse de Morango',1,null), ('sobremesas','Pudim',2,null), ('sobremesas','Pavê',3,null),
  ('sobremesas','Manjar',4,null), ('sobremesas','Mousse',5,null), ('sobremesas','Gelatina Colorida',6,null),
  ('sobremesas','Rabanada',7,null), ('sobremesas','Torta Doce',8,null), ('sobremesas','Gelado de Abacaxi',9,null),
  ('sobremesas','Bombom de Travessa',10,null),
  ('frutas','Uva',1,null), ('frutas','Maçã',2,null), ('frutas','Melão',3,null), ('frutas','Melancia',4,null),
  ('frutas','Manga',5,null), ('frutas','Abacaxi',6,null), ('frutas','Pêssego',7,null), ('frutas','Ameixa',8,null),
  ('bebidas','Sucos',1,'litro'), ('bebidas','Refrigerante',2,'garrafa de 2L')
) as v(c, n, o, u)
on conflict (categoria_id, nome) do nothing;

-- Bancos criados antes da quantidade existir: liga a quantidade em Bebidas só se
-- ninguém configurou ainda (unidade vazia). Assim, rodar de novo não desfaz o painel.
update categorias set pede_quantidade = true, unidade = 'unidade' where id = 'bebidas' and unidade is null;
update itens set unidade = 'litro'         where categoria_id = 'bebidas' and nome = 'Sucos'        and unidade is null;
update itens set unidade = 'garrafa de 2L' where categoria_id = 'bebidas' and nome = 'Refrigerante' and unidade is null;

-- Avisa a API (PostgREST) para enxergar colunas/funções novas na hora.
notify pgrst, 'reload schema';
