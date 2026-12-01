import { cacheGet, cacheSet, TTL_META_MS, TTL_SEARCH_MS } from './cache';
import type {
	MusicArtist,
	MusicProvider,
	MusicTrack,
	ProviderConfig,
	ProviderHealth,
	SearchResultBundle,
	TrackLyrics,
} from './types';

const PROVIDER_PREFS_KEY = 'sb_provider_prefs_v1';

const FALLBACK_ARTWORK =
	"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 240 240'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%230ea5e9'/%3E%3Cstop offset='50%25' stop-color='%233b82f6'/%3E%3Cstop offset='100%25' stop-color='%2310b981'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='240' height='240' rx='36' fill='%230f172a'/%3E%3Ccircle cx='120' cy='120' r='74' fill='url(%23g)' opacity='0.26'/%3E%3Cpath d='M100 156V86l66-14v64' stroke='%23ffffff' stroke-width='10' stroke-linecap='round' stroke-linejoin='round' fill='none'/%3E%3Ccircle cx='88' cy='156' r='16' fill='%23ffffff'/%3E%3Ccircle cx='154' cy='140' r='16' fill='%23ffffff'/%3E%3C/svg%3E";

export const FEATURED_ARTISTS: MusicArtist[] = [
	{
		id: 'the-weeknd',
		name: 'The Weeknd',
		verified: true,
		monthlyListeners: '107,043,404 monthly listeners',
		avatarUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Features125/v4/54/1e/a0/541ea092-923c-584c-2e57-0d1c44601b03/mzl.wqfthsqd.jpg/400x400cc.jpg',
		bannerUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/6f/be/4c/6fbe4c3c-d067-768e-3c1a-7e305f461b3e/20UMGIM11048.rgb.jpg/900x900bb.jpg',
		accentColor: '14, 165, 233',
		searchQuery: 'The Weeknd',
	},
	{
		id: 'drake',
		name: 'Drake',
		verified: true,
		monthlyListeners: '76,372,726 monthly listeners',
		avatarUrl: FALLBACK_ARTWORK,
		bannerUrl: FALLBACK_ARTWORK,
		accentColor: '99, 102, 241',
		searchQuery: 'Drake',
	},
	{
		id: 'eminem',
		name: 'Eminem',
		verified: true,
		monthlyListeners: '82,350,390 monthly listeners',
		avatarUrl: FALLBACK_ARTWORK,
		bannerUrl: FALLBACK_ARTWORK,
		accentColor: '245, 158, 11',
		searchQuery: 'Eminem',
	},
	{
		id: 'justin-bieber',
		name: 'Justin Bieber',
		verified: true,
		monthlyListeners: '74,458,086 monthly listeners',
		avatarUrl: FALLBACK_ARTWORK,
		bannerUrl: FALLBACK_ARTWORK,
		accentColor: '236, 72, 153',
		searchQuery: 'Justin Bieber',
	},
	{
		id: 'dua-lipa',
		name: 'Dua Lipa',
		verified: true,
		monthlyListeners: '74,900,445 monthly listeners',
		avatarUrl: FALLBACK_ARTWORK,
		bannerUrl: FALLBACK_ARTWORK,
		accentColor: '52, 211, 153',
		searchQuery: 'Dua Lipa',
	},
	{
		id: 'daft-punk',
		name: 'Daft Punk',
		verified: true,
		monthlyListeners: '28,640,120 monthly listeners',
		avatarUrl: FALLBACK_ARTWORK,
		bannerUrl: FALLBACK_ARTWORK,
		accentColor: '167, 139, 250',
		searchQuery: 'Daft Punk',
	},
];

// Initial high-craft showcase seeds for The Weeknd matching the Soundbeats layout;
// live audio stream URLs & Hi-Res artwork hydrate seamlessly on boot from providers.
export const INITIAL_WEEKND_SEED: MusicTrack[] = [
	{
		id: 'seed-save-your-tears',
		title: 'Save Your Tears',
		artist: 'The Weeknd',
		album: 'After Hours',
		durationSec: 215,
		coverUrl: FALLBACK_ARTWORK,
		streamUrl: '',
		fallbackStreamUrls: [],
		bitrateKbps: 256,
		codec: 'AAC',
		qualityLabel: '256 AAC',
		providerId: 'itunes',
		providerLabel: 'Apple iTunes',
		playsLabel: '1,986,511,952',
	},
	{
		id: 'seed-blinding-lights',
		title: 'Blinding Lights',
		artist: 'The Weeknd',
		album: 'After Hours',
		durationSec: 202,
		coverUrl: FALLBACK_ARTWORK,
		streamUrl: '',
		fallbackStreamUrls: [],
		bitrateKbps: 256,
		codec: 'AAC',
		qualityLabel: '256 AAC',
		providerId: 'itunes',
		providerLabel: 'Apple iTunes',
		playsLabel: '4,283,201,938',
	},
	{
		id: 'seed-starboy',
		title: 'Starboy',
		artist: 'The Weeknd',
		album: 'Starboy',
		durationSec: 230,
		coverUrl: FALLBACK_ARTWORK,
		streamUrl: '',
		fallbackStreamUrls: [],
		bitrateKbps: 256,
		codec: 'AAC',
		qualityLabel: '256 AAC',
		providerId: 'itunes',
		providerLabel: 'Apple iTunes',
		playsLabel: '3,293,197,883',
	},
	{
		id: 'seed-one-of-the-girls',
		title: 'One Of The Girls',
		artist: 'The Weeknd',
		album: 'The Idol',
		durationSec: 244,
		coverUrl: FALLBACK_ARTWORK,
		streamUrl: '',
		fallbackStreamUrls: [],
		bitrateKbps: 256,
		codec: 'AAC',
		qualityLabel: '256 AAC',
		providerId: 'itunes',
		providerLabel: 'Apple iTunes',
		playsLabel: '942,956,901',
	},
	{
		id: 'seed-popular',
		title: 'Popular',
		artist: 'The Weeknd',
		album: 'Popular',
		durationSec: 215,
		coverUrl: FALLBACK_ARTWORK,
		streamUrl: '',
		fallbackStreamUrls: [],
		bitrateKbps: 256,
		codec: 'AAC',
		qualityLabel: '256 AAC',
		providerId: 'itunes',
		providerLabel: 'Apple iTunes',
		playsLabel: '814,365,656',
	},
];

function forceHttps(url: string | undefined | null): string {
	if (!url || typeof url !== 'string') return '';
	if (url.startsWith('http://')) return 'https://' + url.slice(7);
	return url;
}

function normalizeTrackKey(artist: string, title: string): string {
	const clean = (s: string) =>
		s
			.toLowerCase()
			.replace(/\([^)]*\)/g, '')
			.replace(/[^a-z0-9а-яё]+/gi, ' ')
			.trim();
	return `${clean(artist)}::${clean(title)}`;
}

/** Sort highest bitrate/lossless first and merge duplicate mirrors into fallbackStreamUrls */
export function sortAndDedupeByBitrate(tracks: MusicTrack[]): MusicTrack[] {
	const sorted = tracks
		.filter((t) => Boolean(t.streamUrl || t.id.startsWith('seed-')))
		.slice()
		.sort((a, b) => {
			if (b.bitrateKbps !== a.bitrateKbps) return b.bitrateKbps - a.bitrateKbps;
			return (a.isLive ? 1 : 0) - (b.isLive ? 1 : 0);
		});

	const seen = new Map<string, MusicTrack>();
	for (const track of sorted) {
		const key = normalizeTrackKey(track.artist, track.title);
		const existing = seen.get(key);
		if (!existing) {
			seen.set(key, {
				...track,
				fallbackStreamUrls: [...(track.fallbackStreamUrls || [])],
			});
		} else {
			if (track.streamUrl && track.streamUrl !== existing.streamUrl && !existing.fallbackStreamUrls.includes(track.streamUrl)) {
				existing.fallbackStreamUrls.push(track.streamUrl);
			}
			for (const fb of track.fallbackStreamUrls || []) {
				if (fb && fb !== existing.streamUrl && !existing.fallbackStreamUrls.includes(fb)) {
					existing.fallbackStreamUrls.push(fb);
				}
			}
			if (existing.coverUrl === FALLBACK_ARTWORK && track.coverUrl && track.coverUrl !== FALLBACK_ARTWORK) {
				existing.coverUrl = track.coverUrl;
			}
		}
	}
	return Array.from(seen.values());
}

// ---------- Provider 1: Internet Archive Open Lossless (FLAC / 320 kbps MP3) ----------
const archiveFlacProvider: MusicProvider = {
	config: {
		id: 'archive-flac',
		name: 'Internet Archive FLAC',
		badge: 'FLAC Lossless',
		enabled: true,
		priority: 100,
		maxBitrateKbps: 1411,
		description: 'Open Creative Commons & public-domain FLAC lossless and 320 kbps recordings.',
	},
	async search(query: string, signal?: AbortSignal): Promise<MusicTrack[]> {
		const q = query.trim() || 'ambient electronic synthwave';
		const searchUrl = `https://archive.org/advancedsearch.php?q=mediatype:audio+AND+(${encodeURIComponent(
			q
		)})+AND+(format:Flac+OR+format:%22VBR+MP3%22)&fl[]=identifier,title,creator,downloads&sort[]=downloads+desc&rows=4&output=json`;
		const res = await fetch(searchUrl, { signal });
		if (!res.ok) throw new Error(`Archive HTTP ${res.status}`);
		const json = await res.json();
		const docs = (json?.response?.docs || []).slice(0, 3) as Array<{
			identifier?: string;
			title?: string;
			creator?: string;
			downloads?: number;
		}>;

		const tracks: MusicTrack[] = [];
		await Promise.all(
			docs.map(async (doc) => {
				if (!doc.identifier) return;
				const metaRes = await fetch(`https://archive.org/metadata/${encodeURIComponent(doc.identifier)}`, { signal });
				if (!metaRes.ok) return;
				const meta = await metaRes.json();
				const files = (meta?.files || []) as Array<{
					name?: string;
					format?: string;
					length?: string;
					title?: string;
					bitrate?: string;
				}>;

				const flacFiles = files.filter((f) => f.name && f.name.toLowerCase().endsWith('.flac')).slice(0, 2);
				const mp3Files = files.filter((f) => f.name && f.name.toLowerCase().endsWith('.mp3')).slice(0, 2);
				const chosen = flacFiles.length > 0 ? flacFiles : mp3Files;
				const isFlac = flacFiles.length > 0;

				for (const f of chosen) {
					if (!f.name) continue;
					const encodedName = f.name
						.split('/')
						.map((seg) => encodeURIComponent(seg))
						.join('/');
					const streamUrl = `https://archive.org/download/${encodeURIComponent(doc.identifier)}/${encodedName}`;
					const bitrate = isFlac ? 950 : Math.min(320, Math.max(192, Number(f.bitrate) || 320));
					tracks.push({
						id: `archive:${doc.identifier}:${f.name}`,
						title: f.title || doc.title || f.name.replace(/\.[^.]+$/, ''),
						artist: doc.creator || meta?.metadata?.creator || 'Internet Archive',
						album: doc.title || 'Archive Lossless',
						durationSec: Math.round(Number(f.length) || 220),
						coverUrl: `https://archive.org/services/img/${encodeURIComponent(doc.identifier)}`,
						streamUrl,
						fallbackStreamUrls: mp3Files[0]?.name
							? [`https://archive.org/download/${encodeURIComponent(doc.identifier)}/${encodeURIComponent(mp3Files[0].name)}`]
							: [],
						bitrateKbps: bitrate,
						codec: isFlac ? 'FLAC' : 'MP3',
						qualityLabel: isFlac ? 'FLAC · Lossless' : `${bitrate} kbps`,
						providerId: 'archive-flac',
						providerLabel: 'Archive.org',
						playsLabel: doc.downloads ? Number(doc.downloads).toLocaleString('en-US') : undefined,
						externalUrl: `https://archive.org/details/${encodeURIComponent(doc.identifier)}`,
					});
				}
			})
		);
		return tracks;
	},
};

// ---------- Provider 2: Audius Open Network (320 kbps MP3) ----------
const audiusProvider: MusicProvider = {
	config: {
		id: 'audius',
		name: 'Audius Open Catalog',
		badge: '320 kbps',
		enabled: true,
		priority: 90,
		maxBitrateKbps: 320,
		description: 'Decentralized artist catalog streaming full tracks at 320 kbps.',
	},
	async getTrending(signal?: AbortSignal): Promise<MusicTrack[]> {
		const res = await fetch('https://api.audius.co/v1/tracks/trending?limit=14&app_name=idominiqe', { signal });
		if (!res.ok) throw new Error(`Audius HTTP ${res.status}`);
		const json = await res.json();
		return mapAudiusTracks(json?.data || []);
	},
	async search(query: string, signal?: AbortSignal): Promise<MusicTrack[]> {
		const q = query.trim();
		if (!q) return this.getTrending ? this.getTrending(signal) : [];
		const res = await fetch(
			`https://api.audius.co/v1/tracks/search?query=${encodeURIComponent(q)}&limit=14&app_name=idominiqe`,
			{ signal }
		);
		if (!res.ok) throw new Error(`Audius HTTP ${res.status}`);
		const json = await res.json();
		return mapAudiusTracks(json?.data || []);
	},
};

function mapAudiusTracks(rows: any[]): MusicTrack[] {
	return (rows || [])
		.filter((row) => row && row.id && row.title)
		.map((row) => {
			const art = row.artwork || {};
			const coverUrl = forceHttps(art['480x480'] || art['1000x1000'] || art['150x150']) || FALLBACK_ARTWORK;
			return {
				id: `audius:${row.id}`,
				title: String(row.title),
				artist: String(row.user?.name || row.user?.handle || 'Audius Artist'),
				album: String(row.genre || 'Audius Hi-Fi'),
				durationSec: Number(row.duration) || 200,
				coverUrl,
				streamUrl: `https://api.audius.co/v1/tracks/${encodeURIComponent(row.id)}/stream?app_name=idominiqe`,
				fallbackStreamUrls: [],
				bitrateKbps: 320,
				codec: 'MP3',
				qualityLabel: '320 kbps',
				providerId: 'audius',
				providerLabel: 'Audius 320k',
				playsLabel: row.play_count ? Number(row.play_count).toLocaleString('en-US') : undefined,
				externalUrl: row.permalink ? `https://audius.co${row.permalink}` : undefined,
			};
		});
}

// ---------- Provider 3: HearThis.at (320 kbps MP3) ----------
const hearthisProvider: MusicProvider = {
	config: {
		id: 'hearthis',
		name: 'HearThis.at 320k',
		badge: '320 kbps',
		enabled: true,
		priority: 85,
		maxBitrateKbps: 320,
		description: 'Independent electronic, synthwave, and DJ sets up to 320 kbps.',
	},
	async getTrending(signal?: AbortSignal): Promise<MusicTrack[]> {
		const res = await fetch('https://api-v2.hearthis.at/feed/?type=popular&page=1&count=14', { signal });
		if (!res.ok) throw new Error(`HearThis HTTP ${res.status}`);
		const rows = await res.json();
		return mapHearThisTracks(rows);
	},
	async search(query: string, signal?: AbortSignal): Promise<MusicTrack[]> {
		const q = query.trim();
		if (!q) return this.getTrending ? this.getTrending(signal) : [];
		const res = await fetch(
			`https://api-v2.hearthis.at/search/?t=${encodeURIComponent(q)}&page=1&count=14`,
			{ signal }
		);
		if (!res.ok) throw new Error(`HearThis HTTP ${res.status}`);
		const rows = await res.json();
		return mapHearThisTracks(rows);
	},
};

function mapHearThisTracks(rows: any[]): MusicTrack[] {
	return (Array.isArray(rows) ? rows : [])
		.filter((row) => row && row.stream_url && row.title)
		.map((row) => {
			const qNum = Number(row.stream_quality);
			const bitrate = Number.isFinite(qNum) && qNum >= 256 ? Math.min(320, qNum) : 256;
			return {
				id: `hearthis:${row.id}`,
				title: String(row.title),
				artist: String(row.user?.username || 'HearThis Artist'),
				album: String(row.genre || row.tags?.split(',')?.[0] || 'HearThis'),
				durationSec: Number(row.duration) || 240,
				coverUrl: forceHttps(row.artwork_url || row.thumb) || FALLBACK_ARTWORK,
				streamUrl: forceHttps(row.stream_url),
				fallbackStreamUrls: [],
				bitrateKbps: bitrate,
				codec: 'MP3',
				qualityLabel: `${bitrate} kbps`,
				providerId: 'hearthis',
				providerLabel: 'HearThis',
				playsLabel: row.playback_count ? Number(row.playback_count).toLocaleString('en-US') : undefined,
				externalUrl: forceHttps(row.permalink_url),
			};
		});
}

// ---------- Provider 4: Apple iTunes Catalog (256 kbps AAC) ----------
const itunesProvider: MusicProvider = {
	config: {
		id: 'itunes',
		name: 'Apple iTunes Catalog',
		badge: '256 AAC',
		enabled: true,
		priority: 75,
		maxBitrateKbps: 256,
		description: 'Major label catalog, verified artist artwork (600x600), and 256 kbps AAC previews.',
	},
	async search(query: string, signal?: AbortSignal): Promise<MusicTrack[]> {
		const q = query.trim() || 'The Weeknd';
		const res = await fetch(
			`https://itunes.apple.com/search?term=${encodeURIComponent(q)}&entity=song&limit=16`,
			{ signal }
		);
		if (!res.ok) throw new Error(`iTunes HTTP ${res.status}`);
		const json = await res.json();
		return ((json?.results || []) as any[])
			.filter((r) => r && r.previewUrl && r.trackName)
			.map((r) => {
				const art100 = String(r.artworkUrl100 || '');
				const coverUrl = forceHttps(art100 ? art100.replace('100x100bb', '600x600bb') : '') || FALLBACK_ARTWORK;
				return {
					id: `itunes:${r.trackId}`,
					title: String(r.trackName),
					artist: String(r.artistName || 'Unknown Artist'),
					album: String(r.collectionName || 'Single'),
					durationSec: Math.round((Number(r.trackTimeMillis) || 200000) / 1000),
					coverUrl,
					streamUrl: forceHttps(r.previewUrl),
					fallbackStreamUrls: [],
					bitrateKbps: 256,
					codec: 'AAC',
					qualityLabel: '256 AAC',
					providerId: 'itunes',
					providerLabel: 'Apple iTunes',
					externalUrl: forceHttps(r.trackViewUrl),
				};
			});
	},
};

// ---------- Provider 5: Radio-Browser 320 kbps / FLAC Live Radio ----------
const radioProvider: MusicProvider = {
	config: {
		id: 'radio-hires',
		name: 'Radio-Browser HD / FLAC',
		badge: '320+ Live',
		enabled: true,
		priority: 70,
		maxBitrateKbps: 950,
		description: '24/7 live internet radio stations filtered to 320 kbps+ and lossless FLAC streams.',
	},
	async getTrending(signal?: AbortSignal): Promise<MusicTrack[]> {
		return this.search('', signal);
	},
	async search(query: string, signal?: AbortSignal): Promise<MusicTrack[]> {
		const q = query.trim();
		const url = `https://all.api.radio-browser.info/json/stations/search?limit=24&bitrateMin=320&hidebroken=true&order=clickcount&reverse=true${
			q ? `&name=${encodeURIComponent(q)}` : ''
		}`;
		const res = await fetch(url, { signal });
		if (!res.ok) throw new Error(`Radio HTTP ${res.status}`);
		const rows = (await res.json()) as any[];
		return (Array.isArray(rows) ? rows : [])
			.filter((s) => {
				const stream = String(s?.url_resolved || s?.url || '');
				return stream.startsWith('https://');
			})
			.slice(0, 14)
			.map((s) => {
				const codec = String(s.codec || 'MP3').toUpperCase();
				const isFlac = codec.includes('FLAC');
				const rawBitrate = Number(s.bitrate) || 320;
				const bitrate = isFlac ? Math.max(950, rawBitrate) : Math.max(320, rawBitrate);
				return {
					id: `radio:${s.stationuuid}`,
					title: String(s.name || 'Live Radio').trim(),
					artist: String(s.country || s.tags?.split(',')?.[0] || 'HD Radio').trim(),
					album: `${codec} · Live Stream`,
					durationSec: 0,
					coverUrl: forceHttps(s.favicon)?.startsWith('https://') ? forceHttps(s.favicon) : FALLBACK_ARTWORK,
					streamUrl: String(s.url_resolved || s.url),
					fallbackStreamUrls: [],
					bitrateKbps: bitrate,
					codec: isFlac ? 'FLAC' : codec,
					qualityLabel: isFlac ? 'FLAC · Live' : `${bitrate}k Live`,
					providerId: 'radio-hires',
					providerLabel: 'Radio HD',
					playsLabel: s.clickcount ? `${Number(s.clickcount).toLocaleString('en-US')} listeners` : undefined,
					isLive: true,
					externalUrl: forceHttps(s.homepage),
				};
			});
	},
};

export const MUSIC_PROVIDERS: MusicProvider[] = [
	archiveFlacProvider,
	audiusProvider,
	hearthisProvider,
	itunesProvider,
	radioProvider,
];

export function loadProviderPrefs(): Record<string, boolean> {
	const defaults: Record<string, boolean> = {};
	for (const p of MUSIC_PROVIDERS) defaults[p.config.id] = p.config.enabled;
	try {
		const raw = localStorage.getItem(PROVIDER_PREFS_KEY);
		if (!raw) return defaults;
		return { ...defaults, ...JSON.parse(raw) };
	} catch (_) {
		return defaults;
	}
}

export function saveProviderPref(providerId: string, enabled: boolean): void {
	const prefs = loadProviderPrefs();
	prefs[providerId] = enabled;
	try {
		localStorage.setItem(PROVIDER_PREFS_KEY, JSON.stringify(prefs));
	} catch (_) {}
}

export function getProviderConfigs(): ProviderConfig[] {
	const prefs = loadProviderPrefs();
	return MUSIC_PROVIDERS.map((p) => ({
		...p.config,
		enabled: prefs[p.config.id] ?? p.config.enabled,
	}));
}

export async function searchAcrossProviders(
	query: string,
	options: {
		providerIds?: string[];
		includeArchive?: boolean;
		signal?: AbortSignal;
	} = {}
): Promise<SearchResultBundle> {
	const cleanQ = query.trim();
	const prefs = loadProviderPrefs();
	const activeProviders = MUSIC_PROVIDERS.filter((p) => {
		const isEnabled = prefs[p.config.id] ?? p.config.enabled;
		if (!isEnabled) return false;
		if (options.providerIds && !options.providerIds.includes(p.config.id)) return false;
		if (options.includeArchive === false && p.config.id === 'archive-flac') return false;
		return true;
	});

	const cacheKey = `search:${cleanQ.toLowerCase()}:${activeProviders.map((p) => p.config.id).join(',')}`;
	const cached = cacheGet<{ tracks: MusicTrack[]; health: ProviderHealth[] }>(cacheKey);
	if (cached) {
		return { ...cached, fromCache: true };
	}

	const health: ProviderHealth[] = [];
	const settled = await Promise.allSettled(
		activeProviders.map(async (provider) => {
			try {
				const list = await provider.search(cleanQ, options.signal);
				health.push({ id: provider.config.id, name: provider.config.name, status: 'ok', count: list.length });
				return list;
			} catch (err) {
				health.push({
					id: provider.config.id,
					name: provider.config.name,
					status: 'error',
					count: 0,
					error: err instanceof Error ? err.message : 'Failed',
				});
				return [];
			}
		})
	);

	const combined: MusicTrack[] = [];
	for (const r of settled) {
		if (r.status === 'fulfilled') combined.push(...r.value);
	}

	const tracks = sortAndDedupeByBitrate(combined);
	if (tracks.length > 0) {
		cacheSet(cacheKey, { tracks, health }, TTL_SEARCH_MS);
	}
	return { tracks, health, fromCache: false };
}

export async function fetchTrendingFeed(signal?: AbortSignal): Promise<SearchResultBundle> {
	return searchAcrossProviders('synthwave electronic ambient', {
		providerIds: ['audius', 'hearthis', 'itunes', 'archive-flac'],
		signal,
	});
}

export async function fetchRadioStations(query = '', signal?: AbortSignal): Promise<MusicTrack[]> {
	const cacheKey = `radio:${query.toLowerCase()}`;
	const cached = cacheGet<MusicTrack[]>(cacheKey);
	if (cached) return cached;
	const list = await radioProvider.search(query, signal);
	const sorted = sortAndDedupeByBitrate(list);
	if (sorted.length > 0) cacheSet(cacheKey, sorted, TTL_SEARCH_MS);
	return sorted;
}

export async function resolveArtistTopTracks(artist: MusicArtist, signal?: AbortSignal): Promise<MusicTrack[]> {
	const bundle = await searchAcrossProviders(artist.searchQuery, {
		providerIds: ['itunes', 'audius', 'hearthis'],
		includeArchive: false,
		signal,
	});
	// Preserve nice The Weeknd top hits order when available
	if (artist.id === 'the-weeknd' && bundle.tracks.length > 0) {
		const priorityOrder = ['save your tears', 'blinding lights', 'starboy', 'one of the girls', 'popular'];
		const rankOf = (title: string) => {
			const lower = title.toLowerCase();
			const idx = priorityOrder.findIndex((p) => lower.includes(p));
			return idx === -1 ? 99 : idx;
		};
		return bundle.tracks.slice().sort((a, b) => rankOf(a.title) - rankOf(b.title));
	}
	return bundle.tracks;
}

export async function fetchTrackLyrics(artist: string, title: string, signal?: AbortSignal): Promise<TrackLyrics> {
	const cleanTitle = title.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s*-\s*Live.*$/i, '').trim();
	const cacheKey = `lyrics:${normalizeTrackKey(artist, cleanTitle)}`;
	const cached = cacheGet<TrackLyrics>(cacheKey);
	if (cached) return cached;

	try {
		const url = `https://lrclib.net/api/search?track_name=${encodeURIComponent(cleanTitle)}&artist_name=${encodeURIComponent(
			artist
		)}`;
		const res = await fetch(url, { signal });
		if (!res.ok) throw new Error(`LRCLIB ${res.status}`);
		const items = (await res.json()) as any[];
		const best = (Array.isArray(items) ? items : []).find((i) => i?.syncedLyrics || i?.plainLyrics);
		if (!best) {
			return { synced: false, lines: [], plainText: '', source: 'LRCLIB' };
		}

		if (typeof best.syncedLyrics === 'string' && best.syncedLyrics.trim()) {
			const lines = parseLrcLines(best.syncedLyrics);
			const out: TrackLyrics = {
				synced: true,
				lines,
				plainText: String(best.plainLyrics || lines.map((l) => l.text).join('\n')),
				source: 'LRCLIB Synced',
			};
			cacheSet(cacheKey, out, TTL_META_MS);
			return out;
		}

		const plain = String(best.plainLyrics || '');
		const lines = plain
			.split(/\r?\n/)
			.map((text) => ({ timeSec: null, text: text.trim() }))
			.filter((l) => l.text.length > 0);
		const out: TrackLyrics = { synced: false, lines, plainText: plain, source: 'LRCLIB' };
		cacheSet(cacheKey, out, TTL_META_MS);
		return out;
	} catch (_) {
		return { synced: false, lines: [], plainText: '', source: 'LRCLIB' };
	}
}

function parseLrcLines(lrc: string): Array<{ timeSec: number | null; text: string }> {
	const out: Array<{ timeSec: number | null; text: string }> = [];
	const rows = lrc.split(/\r?\n/);
	for (const row of rows) {
		const m = row.match(/^\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]\s*(.*)$/);
		if (!m) continue;
		const min = Number(m[1]);
		const sec = Number(m[2]);
		const frac = m[3] ? Number(m[3].padEnd(3, '0')) / 1000 : 0;
		const text = (m[4] || '').trim();
		if (!text) continue;
		out.push({ timeSec: min * 60 + sec + frac, text });
	}
	return out;
}
