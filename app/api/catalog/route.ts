import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  const key = process.env.TMDB_API_KEY;
  if (!key) return NextResponse.json({error:'Clé TMDB manquante. Ajoute TMDB_API_KEY dans les variables d’environnement.'},{status:503});
  const type = req.nextUrl.searchParams.get('type') === 'series' ? 'tv' : 'movie';
  const q = req.nextUrl.searchParams.get('q');
  const endpoint = new URL(`https://api.themoviedb.org/3/${q ? `search/${type}` : `${type}/popular`}`);
  if (q) endpoint.searchParams.set('query', q);
  endpoint.searchParams.set('language', 'fr-FR');
  const response = await fetch(endpoint.toString(), {
    headers:{Authorization:`Bearer ${key}`,accept:'application/json'}, next:{revalidate:3600}
  });
  if (!response.ok) return NextResponse.json({error:'Le catalogue est momentanément indisponible.'},{status:502});
  return NextResponse.json(await response.json());
}
