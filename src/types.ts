export type VibeMode = 'strict' | 'chaos';
export type Lang = 'en' | 'ru';
export type GardenTag = 'all' | 'thoughts' | 'tools' | 'design' | 'life';

export interface BiText {
	en: string;
	ru: string;
}

export interface CaseStudy {
	id: string;
	slug: string;
	title: string;
	role: BiText;
	year: string;
	stack: string[];
	liveUrl: string;
	repoUrl: string;
	accent: string;
	metricStrict: BiText;
	metricChaos: BiText;
	taglineStrict: BiText;
	taglineChaos: BiText;
	problem: BiText;
	process: BiText;
	result: BiText;
	beforeVisual: {
		label: BiText;
		headline: BiText;
		bullets: { en: string[]; ru: string[] };
		latency: string;
	};
	afterVisual: {
		label: BiText;
		headline: BiText;
		bullets: { en: string[]; ru: string[] };
		latency: string;
	};
}

export interface GardenNote {
	id: string;
	tag: Exclude<GardenTag, 'all'>;
	date: string;
	readTime: string;
	title: BiText;
	excerpt: BiText;
	body: { en: string[]; ru: string[] };
	linksTo: string[];
}

export interface GuestbookEntry {
	id: string;
	author: string;
	sticker: string;
	message: string;
	createdAt: string;
	vibe: VibeMode;
	isUser?: boolean;
}

export interface EcosystemQuickLink {
	name: string;
	url: string;
	tag: BiText;
	badge: string;
}
