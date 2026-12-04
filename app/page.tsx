'use client';

import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase';

type Movie = {
  id: number; title: string; name?: string; overview: string; poster_path: string | null;
  backdrop_path: string | null; release_date?: string; first_air_date?: string;
  vote_average: number; genre_ids: number[];
};
const IMG = 'https://image.tmdb.org/t/p/w500';
const BACKDROP = 'https://image.tmdb.org/t/p/w1280';

export default function Home() {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [query, setQuery] = useState('');
  const [genre, setGenre] = useState('Tous');
  const [tab, setTab] = useState<'films'|'series'|'favoris'>('films');
  const [selected, setSelected] = useState<Movie|null>(null);
  const [trailer, setTrailer] = useState('');
  const [favorites, setFavorites] = useState<number[]>([]);
  const [user, setUser] = useState<any>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authOpen, setAuthOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);

  const genreIds: Record<string, number> = {'Action':28, 'Comédie':35, 'Drame':18, 'Science-fiction':878, 'Horreur':27, 'Animation':16};

  async function loadCatalog(search = '') {
    const key = process.env.NEXT_PUBLIC_TMDB_BROWSER_KEY || '';
    // La clé TMDB est lue côté serveur via la route API ; aucune clé secrète dans le navigateur.
    const url = search
      ? `/api/catalog?type=${tab}&q=${encodeURIComponent(search)}`
      : `/api/catalog?type=${tab}`;
    setLoading(true);
    try {
      const res = await fetch(url);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Impossible de charger le catalogue');
      setMovies(data.results || []);
    } catch (e: any) { setNotice(e.message); }
    finally { setLoading(false); }
  }

  useEffect(() => { loadCatalog(); }, [tab]);
  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({data}) => setUser(data.session?.user ?? null));
    const {data: listener} = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
    return () => listener.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (!supabase || !user) { setFavorites([]); return; }
    supabase.from('favorites').select('movie_id').eq('user_id', user.id)
      .then(({data}) => setFavorites((data || []).map((x:any) => x.movie_id)));
  }, [user]);

  const shown = useMemo(() => movies.filter(m => {
    const title = (m.title || m.name || '').toLowerCase();
    return (!query || title.includes(query.toLowerCase())) &&
      (genre === 'Tous' || (m.genre_ids || []).includes(genreIds[genre]));
  }), [movies, query, genre]);

  async function openMovie(movie: Movie) {
    setSelected(movie); setTrailer('');
    try {
      const res = await fetch(`/api/trailer?id=${movie.id}&type=${tab}`);
      const data = await res.json();
      setTrailer(data.youtube || '');
    } catch {}
  }

  async function toggleFavorite(movie: Movie) {
    if (!user || !supabase) { setNotice('Connecte-toi pour sauvegarder tes favoris.'); setAuthOpen(true); return; }
    if (favorites.includes(movie.id)) {
      await supabase.from('favorites').delete().eq('user_id', user.id).eq('movie_id', movie.id);
      setFavorites(old => old.filter(id => id !== movie.id));
    } else {
      await supabase.from('favorites').insert({user_id:user.id, movie_id:movie.id, title:movie.title || movie.name});
      setFavorites(old => [...old, movie.id]);
    }
  }

  async function signIn(mode: 'login'|'signup') {
    if (!supabase) { setNotice('Configure Supabase dans les variables d’environnement pour activer les comptes.'); return; }
    const result = mode === 'signup'
      ? await supabase.auth.signUp({email, password})
      : await supabase.auth.signInWithPassword({email, password});
    if (result.error) setNotice(result.error.message);
    else { setNotice(mode === 'signup' ? 'Compte créé. Vérifie ton e-mail si une confirmation est demandée.' : 'Connexion réussie.'); setAuthOpen(false); }
  }

  return <main>
    <header className="topbar">
      <a className="brand" href="#"><span>ZEN</span>VORA</a>
      <nav>
        <button className={tab==='films'?'active':''} onClick={()=>setTab('films')}>Films</button>
        <button className={tab==='series'?'active':''} onClick={()=>setTab('series')}>Séries</button>
        <button className={tab==='favoris'?'active':''} onClick={()=>{setTab('favoris'); if(!user)setAuthOpen(true);}}>Mes favoris</button>
      </nav>
      <button className="account" onClick={()=>setAuthOpen(true)}>{user ? 'Mon compte' : 'Connexion'}</button>
    </header>

    <section className="hero">
      <div className="hero-copy">
        <p className="eyebrow">TON UNIVERS CINÉMA</p>
        <h1>Le cinéma<br/><span>commence ici.</span></h1>
        <p>Explore des films et des séries, découvre leurs histoires et lance leurs bandes-annonces officielles.</p>
        <button className="primary" onClick={()=>document.getElementById('catalogue')?.scrollIntoView({behavior:'smooth'})}>Explorer le catalogue ↓</button>
      </div>
      <div className="hero-art"><div className="orb"></div><div className="hero-tag">ZENVORA <small>DISCOVER YOUR NEXT STORY</small></div></div>
    </section>

    <section id="catalogue" className="catalog">
      <div className="section-head"><div><p className="eyebrow">À TOI DE CHOISIR</p><h2>{tab==='films'?'Films à découvrir':tab==='series'?'Séries à découvrir':'Tes favoris'}</h2></div>
        <input className="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Rechercher un titre…"/>
      </div>
      {tab !== 'favoris' && <div className="filters">{['Tous',...Object.keys(genreIds)].map(g=><button key={g} className={genre===g?'chosen':''} onClick={()=>setGenre(g)}>{g}</button>)}</div>}
      {notice && <div className="notice" role="status">{notice}<button onClick={()=>setNotice('')}>×</button></div>}
      {loading ? <p className="muted">Chargement du catalogue…</p> :
        <div className="grid">{(tab==='favoris'?movies.filter(m=>favorites.includes(m.id)):shown).map(m=>
          <article className="movie" key={m.id}>
            <button className="poster" onClick={()=>openMovie(m)} aria-label={`Voir ${m.title || m.name}`}>
              {m.poster_path ? <img src={IMG+m.poster_path} alt={`Affiche de ${m.title || m.name}`} /> : <span className="no-poster">ZENVORA</span>}
              <span className="poster-play">▶</span>
            </button>
            <div className="movie-meta"><div><h3>{m.title || m.name}</h3><p>{(m.release_date || m.first_air_date || '').slice(0,4)} · ★ {m.vote_average?.toFixed(1) || '—'}</p></div>
              <button className={`heart ${favorites.includes(m.id)?'hearted':''}`} onClick={()=>toggleFavorite(m)} aria-label="Ajouter aux favoris">♥</button></div>
          </article>)}</div>}
      {!loading && !shown.length && tab!=='favoris' && <p className="muted">Aucun résultat. Essaie une autre recherche.</p>}
      {tab==='favoris' && !favorites.length && <p className="muted">Connecte-toi et ajoute des titres avec le cœur pour les retrouver ici.</p>}
    </section>

    <footer><a className="brand" href="#"><span>ZEN</span>VORA</a><p>Découvre. Explore. Vibre.</p><small>Les films restent la propriété de leurs ayants droit. ZENVORA référence les œuvres et leurs bandes-annonces officielles.</small></footer>

    {selected && <div className="overlay" onClick={()=>setSelected(null)}><div className="detail" onClick={e=>e.stopPropagation()}>
      <button className="close" onClick={()=>setSelected(null)}>×</button>
      {selected.backdrop_path && <img className="backdrop" src={BACKDROP+selected.backdrop_path} alt="Décor du film"/>}
      <div className="detail-body"><p className="eyebrow">FICHE ZENVORA</p><h2>{selected.title || selected.name}</h2>
        <p className="muted">{(selected.release_date || selected.first_air_date || '').slice(0,4)} · ★ {selected.vote_average?.toFixed(1)}/10</p>
        <p>{selected.overview || 'Résumé non disponible.'}</p>
        <div className="detail-actions"><button className="primary" disabled={!trailer} onClick={()=>trailer && window.open(`https://www.youtube.com/watch?v=${trailer}`,'_blank','noopener,noreferrer')}>▶ Voir la bande-annonce</button>
          <button className="secondary" onClick={()=>toggleFavorite(selected)}>{favorites.includes(selected.id)?'♥ Retirer des favoris':'♡ Ajouter aux favoris'}</button></div>
        {!trailer && <small className="muted">Aucune bande-annonce YouTube officielle trouvée pour ce titre.</small>}
      </div>
    </div></div>}

    {authOpen && <div className="overlay" onClick={()=>setAuthOpen(false)}><div className="auth" onClick={e=>e.stopPropagation()}>
      <button className="close" onClick={()=>setAuthOpen(false)}>×</button><p className="eyebrow">ESPACE MEMBRE</p><h2>Bienvenue sur ZENVORA</h2>
      <label>E-mail<input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="toi@exemple.fr"/></label>
      <label>Mot de passe<input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="8 caractères minimum"/></label>
      <button className="primary full" onClick={()=>signIn('login')}>Se connecter</button>
      <button className="secondary full" onClick={()=>signIn('signup')}>Créer un compte</button>
      {user && <button className="text-button" onClick={()=>supabase?.auth.signOut()}>Se déconnecter</button>}
      <small className="muted">L’authentification nécessite la configuration gratuite de Supabase décrite dans le guide.</small>
    </div></div>}
  </main>;
}
