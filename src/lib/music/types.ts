export type AudioQualityTier = 'FLAC' | '320' | '256' | '192' | 'STREAM';

export interface MusicTrack {
	id: string;
	title: string;
	artist: string;
	album: string;
	durationSec: number;
	coverUrl: string;
	streamUrl: string;
	fallbackStreamUrls: string[];
	bitrateKbps: number;
	codec: string;
	qualityLabel: string;
	providerId: string;
	providerLabel: string;
	playsLabel?: string;
	isLive?: boolean;
	externalUrl?: string;
}

export interface MusicArtist {
	id: string;
	name: string;
	verified: boolean;
	monthlyListeners: string;
	avatarUrl: string;
	bannerUrl: string;
	accentColor: string;
	searchQuery: string;
}

export interface LyricsLine {
	timeSec: number | null;
	text: string;
}

export interface TrackLyrics {
	synced: boolean;
	lines: LyricsLine[];
	plainText: string;
	source: string;
}

export interface CustomPlaylist {
	id: string;
	name: string;
	trackIds: string[];
	createdAt: number;
}

export interface ProviderConfig {
	id: string;
	name: string;
	badge: string;
	enabled: boolean;
	priority: number;
	maxBitrateKbps: number;
	description: string;
	corsProxyUrl?: string;
}

export interface ProviderHealth {
	id: string;
	name: string;
	status: 'idle' | 'loading' | 'ok' | 'error' | 'disabled';
	count: number;
	error?: string;
}

export interface SearchResultBundle {
	tracks: MusicTrack[];
	health: ProviderHealth[];
	fromCache: boolean;
}

export interface MusicProvider {
	config: ProviderConfig;
	search: (query: string, signal?: AbortSignal) => Promise<MusicTrack[]>;
	getTrending?: (signal?: AbortSignal) => Promise<MusicTrack[]>;
}
