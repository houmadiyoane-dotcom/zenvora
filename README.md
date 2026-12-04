# ZENVORA — projet prêt à déployer

ZENVORA est un site de découverte de films et séries : catalogue TMDB, recherche, filtres, fiches, bandes-annonces YouTube et favoris liés à un compte.

## Avant publication

Ce projet est un socle prêt à configurer, pas un site déjà publié. Il faut créer tes propres comptes de services et renseigner leurs clés.

### 1. Obtenir une clé TMDB
1. Crée un compte sur https://www.themoviedb.org/
2. Va dans les paramètres développeur/API et demande une clé API.
3. Copie le **jeton d'accès API (Bearer)** dans `TMDB_API_KEY`.
4. Consulte et respecte les conditions d'utilisation et d'attribution de TMDB : https://www.themoviedb.org/documentation/api/terms-of-use

### 2. Configurer les comptes et favoris (Supabase)
1. Crée un projet sur https://supabase.com/
2. Dans Project Settings > API, copie l'URL du projet et la clé `anon` publique.
3. Ajoute-les dans `.env.local` sous `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
4. Dans l'éditeur SQL Supabase, exécute :

```sql
create table if not exists public.favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  movie_id bigint not null,
  title text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, movie_id)
);

alter table public.favorites enable row level security;

create policy "Users can read their own favorites"
on public.favorites for select to authenticated
using (auth.uid() = user_id);

create policy "Users can add their own favorites"
on public.favorites for insert to authenticated
with check (auth.uid() = user_id);

create policy "Users can remove their own favorites"
on public.favorites for delete to authenticated
using (auth.uid() = user_id);
```

Dans Supabase Authentication, configure les URL de redirection et le mode de confirmation d'e-mail selon tes besoins. Pour une vraie mise en production, active la confirmation d'adresse e-mail.

### 3. Tester sur ton ordinateur
Installe Node.js (version LTS), puis dans ce dossier :

```bash
npm install
cp .env.example .env.local
# Remplace les valeurs dans .env.local
npm run dev
```

Ouvre http://localhost:3000.

### 4. Publier sur Internet avec Vercel
1. Crée un compte sur https://vercel.com/
2. Mets le dossier du projet dans un dépôt GitHub privé ou public.
3. Dans Vercel, importe le dépôt.
4. Ajoute les trois variables d'environnement depuis `.env.example`.
5. Clique sur Deploy.
6. Vercel fournit une adresse publique `*.vercel.app`. Tu pourras ensuite connecter un domaine que tu possèdes.

## Important
- ZENVORA ne diffuse pas les films. Il référence les fiches et les bandes-annonces disponibles sur YouTube.
- TMDB fournit les données et affiches. Respecte ses règles d'attribution et ses conditions commerciales.
- Ne publie jamais de clé secrète TMDB ou de clé `service_role` Supabase dans le navigateur ou dans un dépôt public.
- Le bouton de compte et les favoris nécessitent la configuration Supabase. Sans elle, le site s'affiche mais l'authentification n'est pas activée.
- Le déploiement, le nom de domaine et les comptes de services doivent être réalisés/validés par le propriétaire du site.
