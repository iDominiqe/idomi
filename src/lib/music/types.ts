export type AudioQualityTier = 'FLAC' | '320' | '256' | '192' | 'STREAM';
export type VisualizerMode = 'classic' | 'soundcloud' | 'spectrum' | 'pulse' | 'off';
export type EqPresetId = 'flat' | 'bass' | 'vocal' | 'electronic' | 'acoustic' | 'custom';
export type PrefetchMode = 'always' | 'wifi-only' | 'off';
export type QualityPreference = 'lossless' | '320' | '256' | 'auto';
export type SearchFilterKind = 'all' | 'tracks' | 'artists' | 'radio' | 'hires';
export type RadioCategory =
	| 'all'
	| 'electronic'
	| 'dance'
	| 'lofi'
	| 'hiphop'
	| 'rock'
	| 'pop'
	| 'indie'
	| 'synthwave'
	| 'jazz'
	| 'ambient'
	| 'news'
	| 'saved';

export interface MusicCategoryPreset {
	id: string;
	label: string;
	emoji: string;
	query: string;
	color: string;
	providerIds?: string[];
}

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
	nowPlaying?: string;
	country?: string;
	tags?: string[];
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
	category: 'core' | 'recommended';
	recommendedFor?: string[];
	supportsPagination?: boolean;
	corsProxyUrl?: string;
}

export interface ProviderHealth {
	id: string;
	name: string;
	status: 'idle' | 'loading' | 'ok' | 'error' | 'disabled';
	count: number;
	latencyMs?: number;
	error?: string;
}

export interface SearchResultBundle {
	tracks: MusicTrack[];
	health: ProviderHealth[];
	fromCache: boolean;
	hasMore: boolean;
	updatedAt: number;
}

export interface MusicProvider {
	config: ProviderConfig;
	search: (query: string, signal?: AbortSignal, page?: number) => Promise<MusicTrack[]>;
	getTrending?: (signal?: AbortSignal, page?: number) => Promise<MusicTrack[]>;
}

export interface SoundbeatsSettings {
	eqEnabled: boolean;
	eqPreset: EqPresetId;
	eqGains: [number, number, number, number, number];
	visualizerMode: VisualizerMode;
	prefetchMode: PrefetchMode;
	qualityPref: QualityPreference;
	parallaxEnabled: boolean;
	bgAnimEnabled: boolean;
	dynamicFaviconEnabled: boolean;
}
