export type HubSection = 'upcoming' | 'catalog' | 'player';

export type TrailerCategory =
	| 'movies'
	| 'series'
	| 'animation'
	| 'scifi'
	| 'action'
	| 'mystery'
	| 'more';

export type TrailerSort = 'today' | 'popular' | 'newest';

export interface TrailerItem {
	id: string;
	title: string;
	synopsis: string;
	year: string;
	genres: string[];
	mainGenre: string;
	type: 'movie' | 'series';
	posterUrl: string;
	backdropUrl: string;
	youtubeId?: string;
	videoUrl?: string;
	source: 'kinocheck' | 'apple' | 'tvmaze' | 'featured';
	sourceUrl?: string;
	imdbId?: string;
	views?: number;
	publishedAt?: string;
	durationLabel?: string;
	isUpcoming?: boolean;
	rating?: string;
	releaseLabel?: string;
}

export interface WatchedItem {
	trailer: TrailerItem;
	progressPct: number;
	updatedAt: number;
}

export interface TrailersPrefs {
	watchlist: TrailerItem[];
	watched: WatchedItem[];
}

export interface TrailersBundle {
	featured: TrailerItem[];
	newTrailers: TrailerItem[];
	grid: TrailerItem[];
	hasMore: boolean;
	updatedAt: number;
}
