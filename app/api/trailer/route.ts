import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  const key = process.env.TMDB_API_KEY;
  const id = req.nextUrl.searchParams.get('id');
  const type = req.nextUrl.searchParams.get('type') === 'series' ? 'tv' : 'movie';
  if (!key || !id || !/^\d+$/.test(id)) return NextResponse.json({youtube:''});
  const response = await fetch(`https://api.themoviedb.org/3/${type}/${id}/videos?language=fr-FR`, {
    headers:{Authorization:`Bearer ${key}`,accept:'application/json'}, next:{revalidate:3600}
  });
  if (!response.ok) return NextResponse.json({youtube:''});
  const data = await response.json();
  const videos = data.results || [];
  const video = videos.find((v:any)=>v.site==='YouTube' && v.type==='Trailer' && v.official)
    || videos.find((v:any)=>v.site==='YouTube' && v.type==='Trailer')
    || videos.find((v:any)=>v.site==='YouTube');
  return NextResponse.json({youtube:video?.key || ''});
}
