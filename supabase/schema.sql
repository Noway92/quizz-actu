create extension if not exists pg_trgm;

create table if not exists articles (
  id bigint generated always as identity primary key,
  url text not null unique,
  source text not null,
  titre text not null,
  chapo text not null default '',
  publie_le timestamptz,
  collecte_le timestamptz not null default now(),
  categorie text,
  hash_titre text not null,
  sujet_id bigint
);
create index if not exists articles_titre_trgm on articles using gin (titre gin_trgm_ops);
create index if not exists articles_collecte on articles (collecte_le desc);

create table if not exists sujets (
  id bigint generated always as identity primary key,
  cle text not null,
  titre text not null,
  categorie text,
  nombre_sources int not null default 1,
  premiere_apparition timestamptz not null default now(),
  derniere_utilisation date
);
create index if not exists sujets_cle on sujets (cle);

alter table articles
  add constraint articles_sujet_fk foreign key (sujet_id) references sujets (id) on delete set null;

create table if not exists videos (
  id bigint generated always as identity primary key,
  date date not null unique,
  chemin text,
  legende text,
  statut text not null default 'generee' check (statut in ('generee', 'envoyee', 'publiee')),
  cree_le timestamptz not null default now()
);

create table if not exists questions (
  id bigint generated always as identity primary key,
  video_id bigint references videos (id) on delete cascade,
  sujet_id bigint references sujets (id) on delete set null,
  position int,
  texte text not null,
  choix jsonb not null,
  bonne_reponse int not null check (bonne_reponse between 0 and 3),
  explication text,
  citation text,
  categorie text,
  difficulte int,
  image text,
  source_url text,
  date_utilisation date,
  publie_le timestamptz
);
alter table questions add column if not exists credit_image text;

alter table articles enable row level security;
alter table sujets enable row level security;
alter table videos enable row level security;
alter table questions enable row level security;

-- La Data API n'expose pas les nouvelles tables : seule service_role (scripts et serveur du site) y a accès.
grant all on table articles, sujets, videos, questions to service_role;
grant usage, select on all sequences in schema public to service_role;
