import type { TrailerCategory, TrailerItem, TrailerSort, TrailersBundle } from './types';

const CACHE_PREFIX = 'tr_cache_v1:';
const CACHE_TTL_MS = 15 * 60 * 1000;
const memoryCache = new Map<string, { exp: number; data: unknown }>();

function cacheGet<T>(key: string): T | null {
	const now = Date.now();
	const mem = memoryCache.get(key);
	if (mem && mem.exp > now) return mem.data as T;
	try {
		const raw = localStorage.getItem(CACHE_PREFIX + key);
		if (!raw) return null;
		const parsed = JSON.parse(raw) as { exp: number; data: T };
		if (!parsed || parsed.exp <= now) {
			localStorage.removeItem(CACHE_PREFIX + key);
			return null;
		}
		memoryCache.set(key, { exp: parsed.exp, data: parsed.data });
		return parsed.data;
	} catch {
		return null;
	}
}

function cacheSet<T>(key: string, data: T): void {
	const exp = Date.now() + CACHE_TTL_MS;
	memoryCache.set(key, { exp, data });
	try {
		localStorage.setItem(CACHE_PREFIX + key, JSON.stringify({ exp, data }));
	} catch {}
}

export const FALLBACK_POSTER =
	"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 300 450'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%232b1b72'/%3E%3Cstop offset='100%25' stop-color='%230f172a'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='300' height='450' fill='url(%23g)'/%3E%3Cpolygon points='122,190 198,225 122,260' fill='%23ffffff' opacity='0.82'/%3E%3C/svg%3E";

export const INITIAL_TRAILERS_SEED: TrailerItem[] = [
	{
		id: 'seed-spiderverse',
		title: 'Spider-Man: Across the Spider-Verse',
		synopsis:
			'Miles Morales catapults across the Multiverse, where he encounters a team of Spider-People charged with protecting its very existence.',
		year: '2023',
		genres: ['Animation', 'Action', 'Adventure'],
		mainGenre: 'Animation',
		type: 'movie',
		posterUrl: 'https://img.youtube.com/vi/shW9i6k8cB0/hqdefault.jpg',
		backdropUrl: 'https://img.youtube.com/vi/shW9i6k8cB0/maxresdefault.jpg',
		youtubeId: 'shW9i6k8cB0',
		source: 'featured',
		views: 42000000,
		publishedAt: '2023-06-02',
		durationLabel: '2:53',
	},
	{
		id: 'seed-dune2',
		title: 'Dune: Part Two',
		synopsis:
			'Paul Atreides unites with Chani and the Fremen while seeking revenge against the conspirators who destroyed his family.',
		year: '2024',
		genres: ['Sci-Fi', 'Adventure', 'Action'],
		mainGenre: 'Sci-Fi',
		type: 'movie',
		posterUrl: 'https://img.youtube.com/vi/Way9Dexny3w/hqdefault.jpg',
		backdropUrl: 'https://img.youtube.com/vi/Way9Dexny3w/maxresdefault.jpg',
		youtubeId: 'Way9Dexny3w',
		source: 'featured',
		views: 38000000,
		publishedAt: '2024-03-01',
		durationLabel: '3:02',
	},
	{
		id: 'seed-interstellar',
		title: 'Interstellar',
		synopsis:
			'When Earth becomes uninhabitable in the future, a former NASA pilot is tasked with piloting a spacecraft through a wormhole to find a new home for humanity.',
		year: '2014',
		genres: ['Sci-Fi', 'Drama', 'Mystery'],
		mainGenre: 'Sci-Fi',
		type: 'movie',
		posterUrl: 'https://img.youtube.com/vi/zSWdZVtXT7E/hqdefault.jpg',
		backdropUrl: 'https://img.youtube.com/vi/zSWdZVtXT7E/maxresdefault.jpg',
		youtubeId: 'zSWdZVtXT7E',
		source: 'featured',
		views: 51000000,
		publishedAt: '2014-11-07',
		durationLabel: '2:33',
	},
	{
		id: 'seed-oppenheimer',
		title: 'Oppenheimer',
		synopsis:
			'The story of American scientist J. Robert Oppenheimer and his pivotal role in the development of the atomic bomb.',
		year: '2023',
		genres: ['Drama', 'Mystery', 'History'],
		mainGenre: 'Mystery',
		type: 'movie',
		posterUrl: 'https://img.youtube.com/vi/uYPbbksJxIg/hqdefault.jpg',
		backdropUrl: 'https://img.youtube.com/vi/uYPbbksJxIg/maxresdefault.jpg',
		youtubeId: 'uYPbbksJxIg',
		source: 'featured',
		views: 64000000,
		publishedAt: '2023-07-21',
		durationLabel: '3:06',
	},
	{
		id: 'seed-batman',
		title: 'The Batman',
		synopsis:
			'When a sadistic serial killer begins murdering key political figures in Gotham, Batman is forced to investigate the city’s hidden corruption.',
		year: '2022',
		genres: ['Action', 'Mystery', 'Crime'],
		mainGenre: 'Action',
		type: 'movie',
		posterUrl: 'https://img.youtube.com/vi/mqqft2x_Aa4/hqdefault.jpg',
		backdropUrl: 'https://img.youtube.com/vi/mqqft2x_Aa4/maxresdefault.jpg',
		youtubeId: 'mqqft2x_Aa4',
		source: 'featured',
		views: 49000000,
		publishedAt: '2022-03-04',
		durationLabel: '2:39',
	},
	{
		id: 'seed-avatar2',
		title: 'Avatar: The Way of Water',
		synopsis:
			'Jake Sully lives with his newfound family formed on the extrasolar moon Pandora until an ancient threat returns to finish what was started.',
		year: '2022',
		genres: ['Sci-Fi', 'Action', 'Adventure'],
		mainGenre: 'Sci-Fi',
		type: 'movie',
		posterUrl: 'https://img.youtube.com/vi/d9MyW72ELq0/hqdefault.jpg',
		backdropUrl: 'https://img.youtube.com/vi/d9MyW72ELq0/maxresdefault.jpg',
		youtubeId: 'd9MyW72ELq0',
		source: 'featured',
		views: 55000000,
		publishedAt: '2022-12-16',
		durationLabel: '2:28',
	},
	{
		id: 'seed-deadpool3',
		title: 'Deadpool & Wolverine',
		synopsis:
			'A listless Wade Wilson toils away in civilian life until the Time Variance Authority pulls him into a multiverse-shaking mission alongside Wolverine.',
		year: '2024',
		genres: ['Action', 'Comedy', 'Sci-Fi'],
		mainGenre: 'Action',
		type: 'movie',
		posterUrl: 'https://img.youtube.com/vi/73_1biulkYk/hqdefault.jpg',
		backdropUrl: 'https://img.youtube.com/vi/73_1biulkYk/maxresdefault.jpg',
		youtubeId: '73_1biulkYk',
		source: 'featured',
		views: 44000000,
		publishedAt: '2024-07-26',
		durationLabel: '2:38',
	},
	{
		id: 'seed-elemental',
		title: 'Elemental',
		synopsis:
			'In a vibrant city where fire, water, land, and air residents live together, a fiery young woman and a go-with-the-flow guy discover something elemental.',
		year: '2023',
		genres: ['Animation', 'Fantasy', 'Comedy'],
		mainGenre: 'Animation',
		type: 'movie',
		posterUrl: 'https://img.youtube.com/vi/hXzcyx9V0xw/hqdefault.jpg',
		backdropUrl: 'https://img.youtube.com/vi/hXzcyx9V0xw/maxresdefault.jpg',
		youtubeId: 'hXzcyx9V0xw',
		source: 'featured',
		views: 28000000,
		publishedAt: '2023-06-16',
		durationLabel: '2:18',
	},
];

function cleanMovieTitle(raw: string): string {
	return raw
		.replace(/\s+(Official\s+)?(Teaser|Trailer|Final\s+Trailer|Sneak\s+Peek|Clip).*$/i, '')
		.replace(/\s*\(\d{4}\).*$/, '')
		.trim();
}

function mapKinoCheckRecord(row: any): TrailerItem | null {
	if (!row || !row.id || (!row.youtube_video_id && !row.url)) return null;
	const rawTitle = String(row.title || 'Untitled Trailer');
	const yearMatch = rawTitle.match(/\b(19\d{2}|20\d{2})\b/);
	const pubYear = typeof row.published === 'string' ? row.published.slice(0, 4) : '';
	const year = yearMatch?.[1] || pubYear || '2026';
	const ytId = row.youtube_video_id ? String(row.youtube_video_id) : undefined;
	const thumb = String(
		row.thumbnail ||
			row.youtube_thumbnail ||
			(ytId ? `https://img.youtube.com/vi/${ytId}/maxresdefault.jpg` : FALLBACK_POSTER)
	);
	const genres = Array.isArray(row.genres)
		? row.genres.map((g: unknown) => String(g)).slice(0, 4)
		: row.main_genre
			? [String(row.main_genre)]
			: ['Cinema'];
	const type: 'movie' | 'series' = row.resource?.type === 'show' ? 'series' : 'movie';
	const clean = cleanMovieTitle(rawTitle);

	return {
		id: `kc:${row.id}`,
		title: clean || rawTitle,
		synopsis: `${genres.join(' · ')} · ${type === 'series' ? 'TV Series' : 'Feature Film'} official trailer (${year}).`,
		year,
		genres,
		mainGenre: String(row.main_genre || genres[0] || 'Cinema'),
		type,
		posterUrl: ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : thumb,
		backdropUrl: ytId ? `https://img.youtube.com/vi/${ytId}/maxresdefault.jpg` : thumb,
		youtubeId: ytId,
		source: 'kinocheck',
		sourceUrl: row.url ? String(row.url) : ytId ? `https://www.youtube.com/watch?v=${ytId}` : undefined,
		imdbId: row.resource?.imdb_id ? String(row.resource.imdb_id) : undefined,
		views: Number(row.views || 0),
		publishedAt: row.published ? String(row.published) : undefined,
		isUpcoming: Number(year) >= 2026,
		releaseLabel: Number(year) >= 2026 ? `${year} Premiere` : undefined,
	};
}

function parseKinoCheckObject(json: unknown): TrailerItem[] {
	if (!json || typeof json !== 'object') return [];
	const out: TrailerItem[] = [];
	for (const [key, value] of Object.entries(json as Record<string, unknown>)) {
		if (!/^\d+$/.test(key)) continue;
		const mapped = mapKinoCheckRecord(value);
		if (mapped) out.push(mapped);
	}
	return out;
}

export async function fetchKinoCheckTrending(
	page = 1,
	forceRefresh = false,
	signal?: AbortSignal
): Promise<TrailerItem[]> {
	const cacheKey = `kc_trend:p${page}`;
	if (!forceRefresh) {
		const cached = cacheGet<TrailerItem[]>(cacheKey);
		if (cached) return cached;
	}
	const res = await fetch(`https://api.kinocheck.com/trailers/trending?language=en&limit=25&page=${page}`, {
		signal,
	});
	if (!res.ok) throw new Error(`KinoCheck trending HTTP ${res.status}`);
	const items = parseKinoCheckObject(await res.json());
	if (items.length > 0) cacheSet(cacheKey, items);
	return items;
}

export async function fetchKinoCheckLatest(
	genre?: string,
	page = 1,
	forceRefresh = false,
	signal?: AbortSignal
): Promise<TrailerItem[]> {
	const cleanGenre = (genre || '').trim();
	const cacheKey = `kc_latest:${cleanGenre || 'all'}:p${page}`;
	if (!forceRefresh) {
		const cached = cacheGet<TrailerItem[]>(cacheKey);
		if (cached) return cached;
	}
	const url = cleanGenre
		? `https://api.kinocheck.com/trailers/latest?language=en&genres=${encodeURIComponent(cleanGenre)}&limit=25&page=${page}`
		: `https://api.kinocheck.com/trailers/latest?language=en&limit=25&page=${page}`;
	const res = await fetch(url, { signal });
	if (!res.ok) throw new Error(`KinoCheck latest HTTP ${res.status}`);
	const items = parseKinoCheckObject(await res.json());
	if (items.length > 0) cacheSet(cacheKey, items);
	return items;
}

const APPLE_GENRE_MAP: Partial<Record<TrailerCategory, number>> = {
	action: 4401,
	animation: 4410,
	scifi: 4413,
	mystery: 4416,
	more: 4406,
};

export async function fetchAppleTopMovies(
	genreCode?: number,
	forceRefresh = false,
	signal?: AbortSignal
): Promise<TrailerItem[]> {
	const cacheKey = `apple_top_movies:${genreCode || 'all'}`;
	if (!forceRefresh) {
		const cached = cacheGet<TrailerItem[]>(cacheKey);
		if (cached) return cached;
	}
	const url = genreCode
		? `https://itunes.apple.com/us/rss/topmovies/genre=${genreCode}/limit=25/json`
		: 'https://itunes.apple.com/us/rss/topmovies/limit=50/json';
	const res = await fetch(url, { signal });
	if (!res.ok) throw new Error(`Apple Movies RSS HTTP ${res.status}`);
	const json = await res.json();
	const rawEntry = json?.feed?.entry;
	const entries = (Array.isArray(rawEntry) ? rawEntry : rawEntry ? [rawEntry] : []) as any[];
	const items: TrailerItem[] = [];

	for (const e of entries) {
		const title = String(e?.['im:name']?.label || '').trim();
		if (!title) continue;
		const links = Array.isArray(e?.link) ? e.link : [];
		const videoLink = links.find((l: any) => String(l?.attributes?.type || '').startsWith('video'))?.attributes?.href;
		const pageLink = links.find((l: any) => l?.attributes?.rel === 'alternate')?.attributes?.href;
		if (!videoLink) continue;

		const images = Array.isArray(e?.['im:image']) ? e['im:image'] : [];
		const rawArt = String(images[images.length - 1]?.label || '');
		const posterUrl = rawArt ? rawArt.replace(/\/\d+x\d+bb\.(png|jpg)$/i, '/300x450bb.jpg') : FALLBACK_POSTER;
		const backdropUrl = rawArt ? rawArt.replace(/\/\d+x\d+bb\.(png|jpg)$/i, '/600x900bb.jpg') : FALLBACK_POSTER;
		const rawRel = String(e?.['im:releaseDate']?.label || '');
		const year = rawRel ? rawRel.slice(0, 4) : '2025';
		const isUpcoming = Number(year) >= 2026;
		const genre = String(e?.category?.attributes?.label || 'Cinema');
		const synopsis = String(e?.summary?.label || `${genre} feature film (${year}).`);
		const appleId = String(e?.id?.attributes?.['im:id'] || title);

		items.push({
			id: `apple:${appleId}`,
			title,
			synopsis,
			year,
			genres: [genre],
			mainGenre: genre,
			type: 'movie',
			posterUrl,
			backdropUrl,
			videoUrl: String(videoLink),
			source: 'apple',
			sourceUrl: pageLink ? String(pageLink) : String(videoLink),
			publishedAt: rawRel || undefined,
			isUpcoming,
			releaseLabel: isUpcoming ? `${year} Premiere` : undefined,
		});
	}

	if (items.length > 0) cacheSet(cacheKey, items);
	return items;
}

function stripHtml(raw: string | undefined | null): string {
	return (raw || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

export async function fetchTvMazeShows(
	query = '',
	page = 1,
	forceRefresh = false,
	signal?: AbortSignal
): Promise<TrailerItem[]> {
	const cleanQ = query.trim();
	const cacheKey = `tvmaze:${cleanQ.toLowerCase()}:p${page}`;
	if (!forceRefresh) {
		const cached = cacheGet<TrailerItem[]>(cacheKey);
		if (cached) return cached;
	}
	const url = cleanQ
		? `https://api.tvmaze.com/search/shows?q=${encodeURIComponent(cleanQ)}`
		: `https://api.tvmaze.com/shows?page=${Math.max(0, page - 1)}`;
	const res = await fetch(url, { signal });
	if (!res.ok) throw new Error(`TVMaze HTTP ${res.status}`);
	const json = await res.json();
	const rows = Array.isArray(json) ? (cleanQ ? json.map((x: any) => x?.show).filter(Boolean) : json) : [];

	const items: TrailerItem[] = [];
	for (const s of rows.slice(0, 36)) {
		if (!s || !s.id || !s.name || !s.image) continue;
		const posterUrl = String(s.image.medium || s.image.original || FALLBACK_POSTER);
		const backdropUrl = String(s.image.original || s.image.medium || FALLBACK_POSTER);
		const year = s.premiered ? String(s.premiered).slice(0, 4) : '2024';
		const genres = Array.isArray(s.genres) && s.genres.length > 0 ? s.genres.map(String) : ['Series'];
		const ratingVal = s.rating?.average ? Number(s.rating.average).toFixed(1) : undefined;
		const summary = stripHtml(s.summary) || `${genres.join(' · ')} TV series (${year}).`;

		items.push({
			id: `tvmaze:${s.id}`,
			title: String(s.name),
			synopsis: summary,
			year,
			genres,
			mainGenre: String(genres[0] || 'Series'),
			type: 'series',
			posterUrl,
			backdropUrl,
			source: 'tvmaze',
			sourceUrl: s.officialSite ? String(s.officialSite) : s.url ? String(s.url) : undefined,
			imdbId: s.externals?.imdb ? String(s.externals.imdb) : undefined,
			publishedAt: s.premiered ? String(s.premiered) : undefined,
			views: Math.round((Number(s.weight || 50) + (Number(ratingVal || 7) * 10)) * 1000),
			rating: ratingVal,
			isUpcoming: Number(year) >= 2026,
		});
	}

	if (items.length > 0) cacheSet(cacheKey, items);
	return items;
}

const KINO_GENRE_MAP: Partial<Record<TrailerCategory, string>> = {
	animation: 'Animation',
	scifi: 'Science Fiction',
	action: 'Action',
	mystery: 'Mystery',
};

function matchesCategory(item: TrailerItem, cat: TrailerCategory): boolean {
	const g = `${item.mainGenre} ${item.genres.join(' ')} ${item.synopsis}`.toLowerCase();
	if (cat === 'movies') return item.type === 'movie';
	if (cat === 'series') return item.type === 'series' || g.includes('series') || g.includes('show');
	if (cat === 'animation') return g.includes('animat') || g.includes('family') || g.includes('kids');
	if (cat === 'scifi') return g.includes('sci-fi') || g.includes('science') || g.includes('fantasy') || g.includes('space');
	if (cat === 'action') return g.includes('action') || g.includes('adventure') || g.includes('superhero');
	if (cat === 'mystery') return g.includes('mystery') || g.includes('thriller') || g.includes('crime') || g.includes('horror') || g.includes('drama');
	return true;
}

function dedupeTrailers(items: TrailerItem[]): TrailerItem[] {
	const seen = new Map<string, TrailerItem>();
	for (const item of items) {
		const normTitle = item.title
			.toLowerCase()
			.replace(/[^a-z0-9а-яё]+/gi, ' ')
			.trim();
		const key = item.youtubeId ? `yt:${item.youtubeId}` : `t:${normTitle}`;
		const prev = seen.get(key);
		if (!prev) {
			seen.set(key, item);
		} else {
			// Merge synopsis / direct videoUrl if the other source brings extra richness
			if (!prev.videoUrl && item.videoUrl) prev.videoUrl = item.videoUrl;
			if (!prev.youtubeId && item.youtubeId) prev.youtubeId = item.youtubeId;
			if (item.synopsis.length > prev.synopsis.length) prev.synopsis = item.synopsis;
		}
	}
	return Array.from(seen.values());
}

export async function fetchTrailersBundle(options: {
	section?: 'upcoming' | 'catalog';
	category: TrailerCategory;
	sort: TrailerSort;
	query?: string;
	page?: number;
	forceRefresh?: boolean;
	signal?: AbortSignal;
}): Promise<TrailersBundle> {
	const section = options.section || 'upcoming';
	const page = Math.max(1, options.page || 1);
	const kinoGenre = KINO_GENRE_MAP[options.category];
	const appleGenre = APPLE_GENRE_MAP[options.category];
	const cleanQ = (options.query || '').trim();

	const [trendRes, latestRes, appleAllRes, appleGenreRes, tvRes] = await Promise.allSettled([
		fetchKinoCheckTrending(page, options.forceRefresh, options.signal),
		fetchKinoCheckLatest(kinoGenre, page, options.forceRefresh, options.signal),
		page === 1 ? fetchAppleTopMovies(undefined, options.forceRefresh, options.signal) : Promise.resolve([]),
		page === 1 && section === 'catalog' && appleGenre
			? fetchAppleTopMovies(appleGenre, options.forceRefresh, options.signal)
			: Promise.resolve([]),
		section === 'catalog' && (options.category === 'series' || cleanQ.length >= 2 || page === 1)
			? fetchTvMazeShows(cleanQ, page, options.forceRefresh, options.signal)
			: Promise.resolve([]),
	]);

	const trendList = trendRes.status === 'fulfilled' ? trendRes.value : [];
	const latestList = latestRes.status === 'fulfilled' ? latestRes.value : [];
	const appleList = [
		...(appleAllRes.status === 'fulfilled' ? appleAllRes.value : []),
		...(appleGenreRes.status === 'fulfilled' ? appleGenreRes.value : []),
	];
	const tvList = tvRes.status === 'fulfilled' ? tvRes.value : [];

	const combinedRaw =
		section === 'upcoming'
			? [...latestList, ...trendList, ...appleList].filter((item) => item.isUpcoming || Number(item.year) >= 2026)
			: [
					...(page === 1 ? INITIAL_TRAILERS_SEED : []),
					...appleList,
					...tvList,
					...trendList,
					...latestList,
				];

	let combined = dedupeTrailers(combinedRaw).filter((item) => {
		if (section === 'catalog' && options.category === 'series') {
			return item.type === 'series' || matchesCategory(item, 'series');
		}
		return matchesCategory(item, options.category);
	});

	// Fallback guarantee so no category ever appears empty
	if (combined.length < 4) {
		const fallbackPool = section === 'upcoming' ? [...latestList, ...trendList] : [...INITIAL_TRAILERS_SEED, ...appleList, ...tvList];
		combined = dedupeTrailers([
			...combined,
			...fallbackPool.filter((i) => matchesCategory(i, options.category)),
		]);
		if (combined.length === 0) combined = INITIAL_TRAILERS_SEED.slice(0, 6);
	}

	const sorted = [...combined].sort((a, b) => {
		if (options.sort === 'popular') return (b.views || 0) - (a.views || 0);
		if (options.sort === 'newest') return (b.publishedAt || b.year || '').localeCompare(a.publishedAt || a.year || '');
		const scoreA = (section === 'catalog' && a.source === 'apple' ? 600000 : a.source === 'featured' ? 500000 : 0) + (a.views || 0);
		const scoreB = (section === 'catalog' && b.source === 'apple' ? 600000 : b.source === 'featured' ? 500000 : 0) + (b.views || 0);
		return scoreB - scoreA;
	});

	const featured = sorted.slice(0, 6);
	const newTrailers =
		section === 'upcoming'
			? [...latestList, ...appleList].filter((i) => i.isUpcoming || Number(i.year) >= 2026)
			: [...appleList, ...tvList];
	const sidebarFeed = dedupeTrailers(newTrailers.length >= 4 ? newTrailers : sorted).slice(0, 10);

	return {
		featured,
		newTrailers: sidebarFeed,
		grid: sorted,
		hasMore: trendList.length >= 10 || latestList.length >= 10 || (section === 'catalog' && tvList.length >= 20),
		updatedAt: Date.now(),
	};
}
