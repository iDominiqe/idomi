import { cacheGet, cacheSet, TTL_META_MS, TTL_SEARCH_MS } from './cache';
import type {
	MusicArtist,
	MusicCategoryPreset,
	MusicProvider,
	MusicTrack,
	ProviderConfig,
	ProviderHealth,
	QualityPreference,
	RadioCategory,
	SearchResultBundle,
	TrackLyrics,
} from './types';

const PROVIDER_PREFS_KEY = 'sb_provider_prefs_v2';
const SEEN_FEED_IDS_KEY = 'sb_seen_feed_ids_v1';
const FEED_CYCLE_KEY = 'sb_feed_cycle_v1';

export const MUSIC_CATEGORIES: MusicCategoryPreset[] = [
	{ id: 'rock', label: 'Rock & Alt', emoji: '🎸', query: 'rock alternative classic rock', color: '#fb7185' },
	{ id: 'electro', label: 'Electro', emoji: '⚡', query: 'electro electronic future bass', color: '#38bdf8' },
	{ id: 'dance', label: 'Dance & Club', emoji: '💃', query: 'dance club edm festival', color: '#f472b6' },
	{ id: 'pop', label: 'Pop & R&B', emoji: '🔥', query: 'pop rnb hits chart', color: '#c084fc' },
	{ id: 'hiphop', label: 'Hip-Hop', emoji: '🎤', query: 'hip hop rap trap beats', color: '#fbbf24' },
	{ id: 'synthwave', label: 'Synthwave', emoji: '🌆', query: 'synthwave retrowave outrun', color: '#22d3ee' },
	{ id: 'house', label: 'House & Techno', emoji: '🎛', query: 'deep house melodic techno', color: '#818cf8' },
	{ id: 'lofi', label: 'Lo-Fi & Chill', emoji: '☕', query: 'lofi chillhop study beats', color: '#34d399' },
	{ id: 'jazz', label: 'Jazz & Piano', emoji: '🎷', query: 'jazz piano smooth jazz', color: '#f59e0b' },
	{ id: 'indie', label: 'Acoustic & Indie', emoji: '🪕', query: 'acoustic indie pop folk', color: '#a3e635' },
	{ id: 'dnb', label: 'Drum & Bass', emoji: '🥁', query: 'drum and bass liquid dnb', color: '#2dd4bf' },
	{
		id: 'flac',
		label: 'Classical FLAC',
		emoji: '🎻',
		query: 'classical symphony piano concert',
		color: '#6ee7b7',
		providerIds: ['archive-flac', 'musopen-flac'],
	},
];

const TRENDING_ROTATION_QUERIES = [
	'electronic dance house',
	'rock indie alternative',
	'synthwave retrowave cyber',
	'pop rnb vocal hits',
	'hip hop instrumental beats',
	'deep house melodic techno',
	'lofi chillhop ambient',
	'jazz piano acoustic soul',
	'drum and bass liquid',
	'edm club festival remix',
];

export function getThumbCoverUrl(url: string): string {
	if (!url) return FALLBACK_ARTWORK;
	return url.replace('/600x600bb.', '/160x160bb.');
}

export const FALLBACK_ARTWORK =
	"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 240 240'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%230ea5e9'/%3E%3Cstop offset='50%25' stop-color='%233b82f6'/%3E%3Cstop offset='100%25' stop-color='%2310b981'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='240' height='240' rx='36' fill='%230f172a'/%3E%3Ccircle cx='120' cy='120' r='74' fill='url(%23g)' opacity='0.26'/%3E%3Cpath d='M100 156V86l66-14v64' stroke='%23ffffff' stroke-width='10' stroke-linecap='round' stroke-linejoin='round' fill='none'/%3E%3Ccircle cx='88' cy='156' r='16' fill='%23ffffff'/%3E%3Ccircle cx='154' cy='140' r='16' fill='%23ffffff'/%3E%3C/svg%3E";

export const FEATURED_ARTISTS: MusicArtist[] = [
	{
		id: 'the-weeknd',
		name: 'The Weeknd',
		verified: true,
		monthlyListeners: '107,043,404 monthly listeners',
		avatarUrl: FALLBACK_ARTWORK,
		bannerUrl: FALLBACK_ARTWORK,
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

function scoreTrackQuality(track: MusicTrack, pref: QualityPreference, priorityMap: Record<string, number>): number {
	let target = pref;
	if (pref === 'auto') {
		const conn = (navigator as unknown as { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
		if (conn?.saveData || conn?.effectiveType === '2g' || conn?.effectiveType === 'slow-2g') {
			target = '256';
		} else {
			target = '320';
		}
	}

	let qScore = track.bitrateKbps;
	if (target === '320') {
		// Prefer 320 kbps first, then lossless, then 256
		qScore = track.bitrateKbps >= 300 && track.bitrateKbps <= 400 ? 2000 : track.bitrateKbps >= 900 ? 1800 : track.bitrateKbps;
	} else if (target === '256') {
		qScore = track.bitrateKbps >= 192 && track.bitrateKbps <= 280 ? 2000 : track.bitrateKbps === 320 ? 1700 : track.bitrateKbps;
	} else {
		// 'lossless' prefers FLAC 950+ first
		qScore = track.bitrateKbps >= 900 ? 3000 + track.bitrateKbps : track.bitrateKbps;
	}

	const prio = priorityMap[track.providerId] ?? 50;
	return qScore * 100 + prio - (track.isLive ? 2000 : 0);
}

export function sortAndDedupeByBitrate(
	tracks: MusicTrack[],
	qualityPref: QualityPreference = 'lossless',
	priorityMap: Record<string, number> = {}
): MusicTrack[] {
	const sorted = tracks
		.filter((t) => Boolean(t.streamUrl || t.id.startsWith('seed-')))
		.slice()
		.sort((a, b) => scoreTrackQuality(b, qualityPref, priorityMap) - scoreTrackQuality(a, qualityPref, priorityMap));

	const seen = new Map<string, MusicTrack>();
	for (const track of sorted) {
		const key = track.isLive ? `live:${track.id}` : normalizeTrackKey(track.artist, track.title);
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

function readSeenIds(): string[] {
	try {
		const raw = localStorage.getItem(SEEN_FEED_IDS_KEY);
		const parsed = raw ? JSON.parse(raw) : [];
		return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
	} catch {
		return [];
	}
}

function recordSeenIds(newIds: string[]): void {
	try {
		const prev = readSeenIds();
		const merged = Array.from(new Set([...newIds, ...prev])).slice(0, 64);
		localStorage.setItem(SEEN_FEED_IDS_KEY, JSON.stringify(merged));
	} catch {}
}

function nextFeedCycle(advance: boolean): number {
	try {
		const cur = Number(localStorage.getItem(FEED_CYCLE_KEY) || '0') || 0;
		if (!advance) return cur;
		const nxt = (cur + 1) % 1000;
		localStorage.setItem(FEED_CYCLE_KEY, String(nxt));
		return nxt;
	} catch {
		return Math.floor(Math.random() * 10);
	}
}

function shuffleSlice<T>(items: T[]): T[] {
	const arr = [...items];
	for (let i = arr.length - 1; i > 0; i -= 1) {
		const j = Math.floor(Math.random() * (i + 1));
		[arr[i], arr[j]] = [arr[j], arr[i]];
	}
	return arr;
}

/**
 * Prevents one static catalog (like 4 cached Archive FLAC files) from locking positions #1..#4 forever:
 * separates unseen vs previously surfaced IDs, light-shuffles within provider buckets, and round-robin interleaves.
 */
function diversifyAndFreshSort(tracks: MusicTrack[]): MusicTrack[] {
	if (tracks.length <= 2) return tracks;
	const seenSet = new Set(readSeenIds());
	const fresh = tracks.filter((t) => !seenSet.has(t.id));
	const stale = tracks.filter((t) => seenSet.has(t.id));

	const interleave = (pool: MusicTrack[]): MusicTrack[] => {
		const buckets = new Map<string, MusicTrack[]>();
		for (const item of pool) {
			const list = buckets.get(item.providerId) || [];
			list.push(item);
			buckets.set(item.providerId, list);
		}
		const keys = shuffleSlice(Array.from(buckets.keys())).map((k) => {
			const items = buckets.get(k)!;
			// Preserve high bitrate bias while rotating within the top items
			const head = shuffleSlice(items.slice(0, 6));
			const tail = items.slice(6);
			buckets.set(k, [...head, ...tail]);
			return k;
		});
		const out: MusicTrack[] = [];
		let remaining = true;
		while (remaining) {
			remaining = false;
			for (const k of keys) {
				const q = buckets.get(k);
				if (q && q.length > 0) {
					out.push(q.shift()!);
					if (q.length > 0) remaining = true;
				}
			}
		}
		return out;
	};

	const result = [...interleave(fresh), ...interleave(stale)];
	recordSeenIds(result.slice(0, 12).map((t) => t.id));
	return result;
}

// ---------- Core Provider 1: Internet Archive FLAC / MP3 ----------
const archiveFlacProvider: MusicProvider = {
	config: {
		id: 'archive-flac',
		name: 'Internet Archive FLAC',
		badge: 'FLAC Lossless',
		enabled: true,
		priority: 100,
		maxBitrateKbps: 1411,
		category: 'core',
		supportsPagination: true,
		description: 'Open Creative Commons & public-domain FLAC lossless and 320 kbps recordings.',
	},
	async search(query: string, signal?: AbortSignal, page = 1): Promise<MusicTrack[]> {
		const q = query.trim() || 'ambient electronic synthwave';
		const searchUrl = `https://archive.org/advancedsearch.php?q=mediatype:audio+AND+(${encodeURIComponent(
			q
		)})+AND+(format:Flac+OR+format:%22VBR+MP3%22)&fl[]=identifier,title,creator,downloads&sort[]=downloads+desc&rows=4&page=${page}&output=json`;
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
				const files = (meta?.files || []) as Array<{ name?: string; length?: string; title?: string; bitrate?: string }>;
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
						qualityLabel: isFlac ? 'FLAC Lossless' : `${bitrate} kbps`,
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

// ---------- Core Provider 2: Audius Open Network (320 kbps) ----------
const audiusProvider: MusicProvider = {
	config: {
		id: 'audius',
		name: 'Audius Open Catalog',
		badge: '320 kbps',
		enabled: true,
		priority: 90,
		maxBitrateKbps: 320,
		category: 'core',
		supportsPagination: true,
		description: 'Decentralized full-track streaming at 320 kbps with WebAudio CORS headers.',
	},
	async getTrending(signal?: AbortSignal, page = 1): Promise<MusicTrack[]> {
		const offset = (page - 1) * 14;
		const res = await fetch(`https://api.audius.co/v1/tracks/trending?limit=14&offset=${offset}&app_name=idominiqe`, { signal });
		if (!res.ok) throw new Error(`Audius HTTP ${res.status}`);
		const json = await res.json();
		return mapAudiusTracks(json?.data || []);
	},
	async search(query: string, signal?: AbortSignal, page = 1): Promise<MusicTrack[]> {
		const q = query.trim();
		if (!q) return this.getTrending ? this.getTrending(signal, page) : [];
		const offset = (page - 1) * 14;
		const res = await fetch(
			`https://api.audius.co/v1/tracks/search?query=${encodeURIComponent(q)}&limit=14&offset=${offset}&app_name=idominiqe`,
			{ signal }
		);
		if (!res.ok) throw new Error(`Audius HTTP ${res.status}`);
		const json = await res.json();
		return mapAudiusTracks(json?.data || []);
	},
};

function mapAudiusTracks(rows: any[]): MusicTrack[] {
	return (rows || [])
		.filter((row) => row && row.id && row.title && row.is_streamable !== false && !row.is_delete)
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

// ---------- Core Provider 3: HearThis.at (320 kbps) ----------
const hearthisProvider: MusicProvider = {
	config: {
		id: 'hearthis',
		name: 'HearThis.at 320k',
		badge: '320 kbps',
		enabled: true,
		priority: 85,
		maxBitrateKbps: 320,
		category: 'core',
		supportsPagination: true,
		description: 'Electronic, synthwave, and independent DJ mixes up to 320 kbps.',
	},
	async getTrending(signal?: AbortSignal, page = 1): Promise<MusicTrack[]> {
		const res = await fetch(`https://api-v2.hearthis.at/feed/?type=popular&page=${page}&count=14`, { signal });
		if (!res.ok) throw new Error(`HearThis HTTP ${res.status}`);
		const rows = await res.json();
		return mapHearThisTracks(rows);
	},
	async search(query: string, signal?: AbortSignal, page = 1): Promise<MusicTrack[]> {
		const q = query.trim();
		if (!q) return this.getTrending ? this.getTrending(signal, page) : [];
		const res = await fetch(`https://api-v2.hearthis.at/search/?t=${encodeURIComponent(q)}&page=${page}&count=14`, { signal });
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

// ---------- Core Provider 4: Apple iTunes Catalog (256 AAC) ----------
const itunesProvider: MusicProvider = {
	config: {
		id: 'itunes',
		name: 'Apple iTunes Catalog',
		badge: '256 AAC',
		enabled: true,
		priority: 75,
		maxBitrateKbps: 256,
		category: 'core',
		supportsPagination: true,
		description: 'Commercial artist catalog, 600x600 artwork, and 256 kbps AAC CORS streams.',
	},
	async search(query: string, signal?: AbortSignal, page = 1): Promise<MusicTrack[]> {
		const q = query.trim() || 'The Weeknd';
		const offset = (page - 1) * 14;
		const res = await fetch(
			`https://itunes.apple.com/search?term=${encodeURIComponent(q)}&entity=song&limit=14&offset=${offset}`,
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

// ---------- Core Provider 5: Radio-Browser HD / FLAC ----------
const radioProvider: MusicProvider = {
	config: {
		id: 'radio-hires',
		name: 'Radio-Browser HD / FLAC',
		badge: '320+ Live',
		enabled: true,
		priority: 70,
		maxBitrateKbps: 950,
		category: 'core',
		supportsPagination: true,
		description: 'Global directory of live stations filtered to 320 kbps+ and FLAC streams.',
	},
	async getTrending(signal?: AbortSignal, page = 1): Promise<MusicTrack[]> {
		return this.search('', signal, page);
	},
	async search(query: string, signal?: AbortSignal, page = 1): Promise<MusicTrack[]> {
		const q = query.trim();
		const offset = (page - 1) * 14;
		const url = `https://all.api.radio-browser.info/json/stations/search?limit=24&offset=${offset}&bitrateMin=320&hidebroken=true&order=clickcount&reverse=true${
			q ? `&name=${encodeURIComponent(q)}` : ''
		}`;
		const res = await fetch(url, { signal });
		if (!res.ok) throw new Error(`Radio HTTP ${res.status}`);
		const rows = (await res.json()) as any[];
		return mapRadioBrowserRows(rows);
	},
};

function mapRadioBrowserRows(rows: any[]): MusicTrack[] {
	return (Array.isArray(rows) ? rows : [])
		.filter((s) => String(s?.url_resolved || s?.url || '').startsWith('https://'))
		.map((s) => {
			const codec = String(s.codec || 'MP3').toUpperCase();
			const isFlac = codec.includes('FLAC');
			const rawBitrate = Number(s.bitrate) || 320;
			const safeBitrate = rawBitrate > 2000 ? (isFlac ? 1411 : 320) : Math.max(320, rawBitrate);
			return {
				id: `radio:${s.stationuuid}`,
				title: String(s.name || 'Live Radio').trim(),
				artist: String(s.country || s.tags?.split(',')?.[0] || 'Global Radio').trim(),
				album: `${codec} · Live Stream`,
				durationSec: 0,
				coverUrl: forceHttps(s.favicon)?.startsWith('https://') ? forceHttps(s.favicon) : FALLBACK_ARTWORK,
				streamUrl: String(s.url_resolved || s.url),
				fallbackStreamUrls: [],
				bitrateKbps: isFlac ? Math.max(950, safeBitrate) : safeBitrate,
				codec: isFlac ? 'FLAC' : codec,
				qualityLabel: isFlac ? 'FLAC Live' : `${safeBitrate}k Live`,
				providerId: 'radio-hires',
				providerLabel: 'Radio HD',
				playsLabel: s.clickcount ? `${Number(s.clickcount).toLocaleString('en-US')} listeners` : undefined,
				isLive: true,
				country: s.country || undefined,
				tags: typeof s.tags === 'string' ? s.tags.split(',').map((t: string) => t.trim()).filter(Boolean) : [],
				externalUrl: forceHttps(s.homepage),
			};
		});
}

// ---------- Alternative / Recommended Provider 6: SomaFM Ad-Free Curated Channels ----------
const somafmProvider: MusicProvider = {
	config: {
		id: 'somafm',
		name: 'SomaFM Ad-Free Hi-Fi',
		badge: '256k Live',
		enabled: false,
		priority: 65,
		maxBitrateKbps: 256,
		category: 'recommended',
		recommendedFor: ['ambient', 'electronic', 'chill', 'lofi', 'synthwave', 'space'],
		supportsPagination: false,
		description: 'Commercial-free listener-supported channels with live track metadata (Groove Salad, DEF CON, Drone Zone).',
	},
	async getTrending(signal?: AbortSignal): Promise<MusicTrack[]> {
		return this.search('', signal);
	},
	async search(query: string, signal?: AbortSignal): Promise<MusicTrack[]> {
		const res = await fetch('https://somafm.com/channels.json', { signal });
		if (!res.ok) throw new Error(`SomaFM HTTP ${res.status}`);
		const json = await res.json();
		const q = query.trim().toLowerCase();
		const channels = (json?.channels || []) as any[];
		return channels
			.filter((c) => {
				if (!c?.id || !c?.title) return false;
				if (!q) return true;
				return `${c.title} ${c.genre} ${c.description} ${c.lastPlaying || ''}`.toLowerCase().includes(q);
			})
			.slice(0, 16)
			.map((c) => ({
				id: `somafm:${c.id}`,
				title: `SomaFM · ${c.title}`,
				artist: c.genre ? String(c.genre) : 'SomaFM Ambient & Electronic',
				album: c.lastPlaying ? `Now: ${c.lastPlaying}` : 'Ad-Free Live Stream',
				nowPlaying: c.lastPlaying ? String(c.lastPlaying) : undefined,
				durationSec: 0,
				coverUrl: forceHttps(c.largeimage || c.xlimage || c.image) || FALLBACK_ARTWORK,
				streamUrl: `https://ice2.somafm.com/${c.id}-256-mp3`,
				fallbackStreamUrls: [`https://ice2.somafm.com/${c.id}-128-mp3`],
				bitrateKbps: 256,
				codec: 'MP3',
				qualityLabel: '256k Live',
				providerId: 'somafm',
				providerLabel: 'SomaFM',
				playsLabel: c.listeners ? `${c.listeners} listening` : undefined,
				isLive: true,
				tags: String(c.genre || '').toLowerCase().split('|').map((s) => s.trim()),
				externalUrl: `https://somafm.com/${c.id}/`,
			}));
	},
};

// ---------- Alternative / Recommended Provider 7: Radio France FIP Hi-Fi ----------
const FIP_STREAMS = [
	{ id: 'fip', title: 'FIP Direct (Hi-Fi)', genre: 'eclectic', url: 'https://icecast.radiofrance.fr/fip-hifi.aac' },
	{ id: 'fipelectro', title: 'FIP Electro (Hi-Fi)', genre: 'electronic', url: 'https://icecast.radiofrance.fr/fipelectro-hifi.aac' },
	{ id: 'fipjazz', title: 'FIP Jazz (Hi-Fi)', genre: 'jazz', url: 'https://icecast.radiofrance.fr/fipjazz-hifi.aac' },
	{ id: 'fipgroove', title: 'FIP Groove (Hi-Fi)', genre: 'hiphop', url: 'https://icecast.radiofrance.fr/fipgroove-hifi.aac' },
	{ id: 'fiprock', title: 'FIP Rock (Hi-Fi)', genre: 'rock', url: 'https://icecast.radiofrance.fr/fiprock-hifi.aac' },
	{ id: 'fippop', title: 'FIP Pop (Hi-Fi)', genre: 'pop', url: 'https://icecast.radiofrance.fr/fippop-hifi.aac' },
	{ id: 'fipmetal', title: 'FIP Metal (Hi-Fi)', genre: 'rock', url: 'https://icecast.radiofrance.fr/fipmetal-hifi.aac' },
];

const fipProvider: MusicProvider = {
	config: {
		id: 'fip-hifi',
		name: 'Radio France FIP Hi-Fi',
		badge: 'Hi-Fi AAC',
		enabled: false,
		priority: 62,
		maxBitrateKbps: 256,
		category: 'recommended',
		recommendedFor: ['jazz', 'electronic', 'rock', 'pop', 'hiphop', 'lofi'],
		supportsPagination: false,
		description: 'Audiophile ad-free Radio France thematic streams with full CORS & WebAudio EQ support.',
	},
	async getTrending(): Promise<MusicTrack[]> {
		return this.search('');
	},
	async search(query: string): Promise<MusicTrack[]> {
		const q = query.trim().toLowerCase();
		return FIP_STREAMS.filter((s) => !q || `${s.title} ${s.genre}`.toLowerCase().includes(q)).map((s) => ({
			id: `fip:${s.id}`,
			title: s.title,
			artist: 'Radio France · Paris',
			album: `Hi-Fi AAC · ${s.genre.toUpperCase()}`,
			durationSec: 0,
			coverUrl: FALLBACK_ARTWORK,
			streamUrl: s.url,
			fallbackStreamUrls: [],
			bitrateKbps: 256,
			codec: 'AAC',
			qualityLabel: 'Hi-Fi AAC',
			providerId: 'fip-hifi',
			providerLabel: 'FIP Hi-Fi',
			isLive: true,
			country: 'France',
			tags: [s.genre, 'fip', 'hi-fi'],
		}));
	},
};

// ---------- Alternative / Recommended Provider 8: Open DJ Mixes & Music Podcasts ----------
const podcastsProvider: MusicProvider = {
	config: {
		id: 'podcasts-mixes',
		name: 'DJ Sets & Music Podcasts',
		badge: 'Full Sets',
		enabled: false,
		priority: 58,
		maxBitrateKbps: 256,
		category: 'recommended',
		recommendedFor: ['mix', 'dj', 'podcast', 'synthwave', 'techno', 'house', 'talk'],
		supportsPagination: true,
		description: 'Full-length un-truncated DJ mixes, radio shows, and music episodes.',
	},
	async search(query: string, signal?: AbortSignal, page = 1): Promise<MusicTrack[]> {
		const q = query.trim() || 'electronic dj mix';
		const offset = (page - 1) * 12;
		const res = await fetch(
			`https://itunes.apple.com/search?term=${encodeURIComponent(q)}&entity=podcastEpisode&limit=12&offset=${offset}`,
			{ signal }
		);
		if (!res.ok) throw new Error(`Podcasts HTTP ${res.status}`);
		const json = await res.json();
		return ((json?.results || []) as any[])
			.filter((r) => r && r.episodeUrl && r.trackName)
			.map((r) => ({
				id: `pod:${r.trackId}`,
				title: String(r.trackName),
				artist: String(r.collectionName || 'Podcast Set'),
				album: 'Full Episode',
				durationSec: Math.round((Number(r.trackTimeMillis) || 1800000) / 1000),
				coverUrl: forceHttps(r.artworkUrl600 || r.artworkUrl160 || r.artworkUrl60) || FALLBACK_ARTWORK,
				streamUrl: forceHttps(r.episodeUrl),
				fallbackStreamUrls: [],
				bitrateKbps: 256,
				codec: 'MP3',
				qualityLabel: '256 Set',
				providerId: 'podcasts-mixes',
				providerLabel: 'Podcasts',
			}));
	},
};

// ---------- Alternative / Recommended Provider 9: Musopen Classical FLAC ----------
const musopenProvider: MusicProvider = {
	config: {
		id: 'musopen-flac',
		name: 'Musopen Classical FLAC',
		badge: 'FLAC Lossless',
		enabled: false,
		priority: 95,
		maxBitrateKbps: 1411,
		category: 'recommended',
		recommendedFor: ['classical', 'piano', 'symphony', 'violin', 'bach', 'mozart', 'chopin', 'ambient'],
		supportsPagination: true,
		description: 'Public-domain conservatory orchestral and piano recordings in true FLAC.',
	},
	async search(query: string, signal?: AbortSignal, page = 1): Promise<MusicTrack[]> {
		const q = query.trim() || 'piano';
		const searchUrl = `https://archive.org/advancedsearch.php?q=collection:musopen+AND+mediatype:audio+AND+(${encodeURIComponent(
			q
		)})&fl[]=identifier,title,creator,downloads&sort[]=downloads+desc&rows=3&page=${page}&output=json`;
		const res = await fetch(searchUrl, { signal });
		if (!res.ok) throw new Error(`Musopen HTTP ${res.status}`);
		const json = await res.json();
		const docs = (json?.response?.docs || []).slice(0, 2) as any[];
		const tracks: MusicTrack[] = [];
		await Promise.all(
			docs.map(async (doc) => {
				if (!doc.identifier) return;
				const metaRes = await fetch(`https://archive.org/metadata/${encodeURIComponent(doc.identifier)}`, { signal });
				if (!metaRes.ok) return;
				const meta = await metaRes.json();
				const files = (meta?.files || []) as any[];
				const flac = files.find((f) => f.name && String(f.name).toLowerCase().endsWith('.flac'));
				const mp3 = files.find((f) => f.name && String(f.name).toLowerCase().endsWith('.mp3'));
				const pick = flac || mp3;
				if (!pick?.name) return;
				const isFlac = Boolean(flac);
				tracks.push({
					id: `musopen:${doc.identifier}:${pick.name}`,
					title: pick.title || doc.title || 'Classical Performance',
					artist: doc.creator || 'Musopen Symphony',
					album: doc.title || 'Musopen Lossless',
					durationSec: Math.round(Number(pick.length) || 260),
					coverUrl: `https://archive.org/services/img/${encodeURIComponent(doc.identifier)}`,
					streamUrl: `https://archive.org/download/${encodeURIComponent(doc.identifier)}/${encodeURIComponent(pick.name)}`,
					fallbackStreamUrls: mp3?.name
						? [`https://archive.org/download/${encodeURIComponent(doc.identifier)}/${encodeURIComponent(mp3.name)}`]
						: [],
					bitrateKbps: isFlac ? 1100 : 320,
					codec: isFlac ? 'FLAC' : 'MP3',
					qualityLabel: isFlac ? 'FLAC Lossless' : '320 kbps',
					providerId: 'musopen-flac',
					providerLabel: 'Musopen',
				});
			})
		);
		return tracks;
	},
};

export const MUSIC_PROVIDERS: MusicProvider[] = [
	archiveFlacProvider,
	audiusProvider,
	hearthisProvider,
	itunesProvider,
	radioProvider,
	somafmProvider,
	fipProvider,
	podcastsProvider,
	musopenProvider,
];

interface StoredProviderState {
	enabled: Record<string, boolean>;
	priority: Record<string, number>;
}

function loadRawProviderState(): StoredProviderState {
	const enabled: Record<string, boolean> = {};
	const priority: Record<string, number> = {};
	for (const p of MUSIC_PROVIDERS) {
		enabled[p.config.id] = p.config.enabled;
		priority[p.config.id] = p.config.priority;
	}
	try {
		const raw = localStorage.getItem(PROVIDER_PREFS_KEY);
		if (!raw) return { enabled, priority };
		const parsed = JSON.parse(raw) as Partial<StoredProviderState>;
		return {
			enabled: { ...enabled, ...(parsed.enabled || {}) },
			priority: { ...priority, ...(parsed.priority || {}) },
		};
	} catch (_) {
		return { enabled, priority };
	}
}

function saveRawProviderState(state: StoredProviderState): void {
	try {
		localStorage.setItem(PROVIDER_PREFS_KEY, JSON.stringify(state));
	} catch (_) {}
}

export function saveProviderPref(providerId: string, enabled: boolean): void {
	const st = loadRawProviderState();
	st.enabled[providerId] = enabled;
	saveRawProviderState(st);
}

export function moveProviderPriority(providerId: string, delta: number): void {
	const st = loadRawProviderState();
	const ordered = getProviderConfigs();
	const idx = ordered.findIndex((p) => p.id === providerId);
	const swapIdx = idx + delta;
	if (idx < 0 || swapIdx < 0 || swapIdx >= ordered.length) return;
	const a = ordered[idx];
	const b = ordered[swapIdx];
	const tmp = st.priority[a.id] ?? a.priority;
	st.priority[a.id] = st.priority[b.id] ?? b.priority;
	st.priority[b.id] = tmp;
	// If equal priority, nudge slightly so ordering strictly swaps
	if (st.priority[a.id] === st.priority[b.id]) {
		st.priority[a.id] += delta < 0 ? 2 : -2;
	}
	saveRawProviderState(st);
}

export function resetProviderPrefs(): void {
	try {
		localStorage.removeItem(PROVIDER_PREFS_KEY);
	} catch (_) {}
}

export function getProviderConfigs(): ProviderConfig[] {
	const st = loadRawProviderState();
	return MUSIC_PROVIDERS.map((p) => ({
		...p.config,
		enabled: st.enabled[p.config.id] ?? p.config.enabled,
		priority: st.priority[p.config.id] ?? p.config.priority,
	})).sort((a, b) => b.priority - a.priority);
}

export function getRecommendedProvidersForQuery(query: string): ProviderConfig[] {
	const q = query.trim().toLowerCase();
	const configs = getProviderConfigs().filter((c) => c.category === 'recommended' && !c.enabled);
	if (!q) return configs;
	const matched = configs.filter((c) => (c.recommendedFor || []).some((kw) => q.includes(kw)));
	return matched.length > 0 ? matched : configs;
}

export async function testAllProvidersHealth(): Promise<ProviderHealth[]> {
	const configs = getProviderConfigs();
	const out: ProviderHealth[] = [];
	await Promise.all(
		configs.map(async (cfg) => {
			if (!cfg.enabled) {
				out.push({ id: cfg.id, name: cfg.name, status: 'disabled', count: 0 });
				return;
			}
			const prov = MUSIC_PROVIDERS.find((p) => p.config.id === cfg.id);
			if (!prov) return;
			const t0 = performance.now();
			try {
				const res = await prov.search('electronic', AbortSignal.timeout(7000), 1);
				out.push({
					id: cfg.id,
					name: cfg.name,
					status: 'ok',
					count: res.length,
					latencyMs: Math.round(performance.now() - t0),
				});
			} catch (err) {
				out.push({
					id: cfg.id,
					name: cfg.name,
					status: 'error',
					count: 0,
					latencyMs: Math.round(performance.now() - t0),
					error: err instanceof Error ? err.message : 'Timeout',
				});
			}
		})
	);
	return out;
}

export async function searchAcrossProviders(
	query: string,
	options: {
		providerIds?: string[];
		includeArchive?: boolean;
		page?: number;
		forceRefresh?: boolean;
		diversify?: boolean;
		useTrendingEndpoints?: boolean;
		qualityPref?: QualityPreference;
		signal?: AbortSignal;
	} = {}
): Promise<SearchResultBundle> {
	const cleanQ = query.trim();
	const rawPage = Math.max(1, options.page || 1);
	const cycle = options.forceRefresh ? nextFeedCycle(true) : nextFeedCycle(false);
	const effectivePage = options.forceRefresh ? rawPage + (cycle % 3) : rawPage;
	const st = loadRawProviderState();
	const activeProviders = getProviderConfigs()
		.filter((cfg) => {
			if (!cfg.enabled) return false;
			if (options.providerIds && !options.providerIds.includes(cfg.id)) return false;
			if (options.includeArchive === false && (cfg.id === 'archive-flac' || cfg.id === 'musopen-flac')) return false;
			if (effectivePage > 1 && cfg.supportsPagination === false) return false;
			return true;
		})
		.map((cfg) => MUSIC_PROVIDERS.find((p) => p.config.id === cfg.id)!)
		.filter(Boolean);

	const cacheKey = `search:${cleanQ.toLowerCase()}:p${rawPage}:q${options.qualityPref || 'lossless'}:d${options.diversify ? 1 : 0}:${activeProviders
		.map((p) => p.config.id)
		.join(',')}`;

	if (!options.forceRefresh) {
		const cached = cacheGet<SearchResultBundle>(cacheKey);
		if (cached) {
			const tracks = options.diversify ? diversifyAndFreshSort(cached.tracks) : cached.tracks;
			return { ...cached, tracks, fromCache: true };
		}
	}

	const health: ProviderHealth[] = [];
	const settled = await Promise.allSettled(
		activeProviders.map(async (provider) => {
			const t0 = performance.now();
			try {
				const list =
					options.useTrendingEndpoints && provider.getTrending
						? await provider.getTrending(options.signal, effectivePage)
						: await provider.search(cleanQ, options.signal, effectivePage);
				health.push({
					id: provider.config.id,
					name: provider.config.name,
					status: 'ok',
					count: list.length,
					latencyMs: Math.round(performance.now() - t0),
				});
				return list;
			} catch (err) {
				health.push({
					id: provider.config.id,
					name: provider.config.name,
					status: 'error',
					count: 0,
					latencyMs: Math.round(performance.now() - t0),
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

	const sorted = sortAndDedupeByBitrate(combined, options.qualityPref || 'lossless', st.priority);
	const tracks = options.diversify || options.forceRefresh ? diversifyAndFreshSort(sorted) : sorted;
	const hasMore = activeProviders.some((p) => p.config.supportsPagination) && tracks.length >= 6;
	const bundle: SearchResultBundle = {
		tracks,
		health,
		fromCache: false,
		hasMore,
		updatedAt: Date.now(),
	};
	if (tracks.length > 0) cacheSet(cacheKey, bundle, TTL_SEARCH_MS);
	return bundle;
}

export async function fetchTrendingFeed(
	page = 1,
	forceRefresh = false,
	qualityPref: QualityPreference = 'lossless',
	signal?: AbortSignal
): Promise<SearchResultBundle> {
	const cycle = nextFeedCycle(forceRefresh);
	const rotatedQuery = TRENDING_ROTATION_QUERIES[(cycle + page - 1) % TRENDING_ROTATION_QUERIES.length];
	const rotatedPage = page + (cycle % 3);

	const [trendRes, queryRes] = await Promise.all([
		searchAcrossProviders(rotatedQuery, {
			providerIds: ['audius', 'hearthis'],
			page: rotatedPage,
			forceRefresh,
			useTrendingEndpoints: true,
			diversify: true,
			qualityPref,
			signal,
		}),
		searchAcrossProviders(rotatedQuery, {
			providerIds: ['audius', 'hearthis', 'itunes', 'archive-flac', 'musopen-flac', 'podcasts-mixes'],
			page: rotatedPage,
			forceRefresh,
			diversify: true,
			qualityPref,
			signal,
		}),
	]);

	const st = loadRawProviderState();
	const merged = sortAndDedupeByBitrate([...trendRes.tracks, ...queryRes.tracks], qualityPref, st.priority);
	return {
		tracks: diversifyAndFreshSort(merged),
		health: queryRes.health.length > 0 ? queryRes.health : trendRes.health,
		fromCache: trendRes.fromCache && queryRes.fromCache,
		hasMore: trendRes.hasMore || queryRes.hasMore,
		updatedAt: Date.now(),
	};
}

export async function fetchGlobalRadioByCategory(
	category: RadioCategory,
	searchQuery = '',
	page = 1,
	savedStations: MusicTrack[] = [],
	forceRefresh = false,
	signal?: AbortSignal
): Promise<{ tracks: MusicTrack[]; hasMore: boolean; updatedAt: number }> {
	if (category === 'saved') {
		const filtered = searchQuery.trim()
			? savedStations.filter((s) => `${s.title} ${s.artist} ${s.album}`.toLowerCase().includes(searchQuery.trim().toLowerCase()))
			: savedStations;
		return { tracks: filtered, hasMore: false, updatedAt: Date.now() };
	}

	const cleanSearch = searchQuery.trim();
	const cacheKey = `radio_cat:${category}:${cleanSearch.toLowerCase()}:p${page}`;
	if (!forceRefresh) {
		const cached = cacheGet<{ tracks: MusicTrack[]; hasMore: boolean; updatedAt: number }>(cacheKey);
		if (cached) return cached;
	}

	const TAG_MAP: Record<Exclude<RadioCategory, 'all' | 'saved'>, string> = {
		electronic: 'electronic',
		dance: 'dance',
		lofi: 'chillout',
		hiphop: 'hiphop',
		rock: 'rock',
		pop: 'pop',
		indie: 'indie',
		synthwave: 'synthwave',
		jazz: 'jazz',
		ambient: 'ambient',
		news: 'news',
	};

	const offset = (page - 1) * 16;
	const bitrateMin = category === 'lofi' || category === 'synthwave' || category === 'news' ? 128 : 256;
	const rbParams = new URLSearchParams({
		limit: '22',
		offset: String(offset),
		bitrateMin: String(bitrateMin),
		hidebroken: 'true',
		order: 'clickcount',
		reverse: 'true',
	});
	if (category !== 'all') rbParams.set('tag', TAG_MAP[category]);
	if (cleanSearch) rbParams.set('name', cleanSearch);

	const results: MusicTrack[] = [];
	const [rbRes, somaRes, fipRes] = await Promise.allSettled([
		fetch(`https://all.api.radio-browser.info/json/stations/search?${rbParams.toString()}`, { signal }).then((r) => r.json()),
		page === 1 ? somafmProvider.search(category === 'all' ? cleanSearch : `${category} ${cleanSearch}`.trim(), signal) : Promise.resolve([]),
		page === 1 ? fipProvider.search(category === 'all' ? cleanSearch : `${category} ${cleanSearch}`.trim()) : Promise.resolve([]),
	]);

	if (somaRes.status === 'fulfilled') results.push(...somaRes.value);
	if (fipRes.status === 'fulfilled') results.push(...fipRes.value);
	if (rbRes.status === 'fulfilled') results.push(...mapRadioBrowserRows(rbRes.value));

	const deduped = sortAndDedupeByBitrate(results, 'lossless');
	const out = { tracks: deduped, hasMore: deduped.length >= 10, updatedAt: Date.now() };
	if (deduped.length > 0) cacheSet(cacheKey, out, TTL_SEARCH_MS);
	return out;
}

export async function resolveArtistTopTracks(artist: MusicArtist, forceRefresh = false, signal?: AbortSignal): Promise<MusicTrack[]> {
	const bundle = await searchAcrossProviders(artist.searchQuery, {
		providerIds: ['itunes', 'audius', 'hearthis'],
		includeArchive: false,
		forceRefresh,
		signal,
	});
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
		const url = `https://lrclib.net/api/search?track_name=${encodeURIComponent(cleanTitle)}&artist_name=${encodeURIComponent(artist)}`;
		const res = await fetch(url, { signal });
		if (!res.ok) throw new Error(`LRCLIB ${res.status}`);
		const items = (await res.json()) as any[];
		const best = (Array.isArray(items) ? items : []).find((i) => i?.syncedLyrics || i?.plainLyrics);
		if (!best) return { synced: false, lines: [], plainText: '', source: 'LRCLIB' };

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
