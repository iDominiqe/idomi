import { EQ_FREQUENCIES, EQ_PRESETS, createAudioGraph } from './audioGraph';
import { clearMusicCache } from './cache';
import { applyDynamicBackdrop, initParallaxEngine, setBackgroundBeatLevel } from './colorParallax';
import { downloadTrackFile } from './downloader';
import { resetDynamicFavicon, updateDynamicFavicon } from './dynamicFavicon';
import {
	FALLBACK_ARTWORK,
	FEATURED_ARTISTS,
	INITIAL_WEEKND_SEED,
	MUSIC_CATEGORIES,
	fetchGlobalRadioByCategory,
	fetchTrackLyrics,
	fetchTrendingFeed,
	getProviderConfigs,
	getRecommendedProvidersForQuery,
	getThumbCoverUrl,
	moveProviderPriority,
	resetProviderPrefs,
	resolveArtistTopTracks,
	saveProviderPref,
	searchAcrossProviders,
	testAllProvidersHealth,
} from './providers';
import type {
	CustomPlaylist,
	EqPresetId,
	MusicArtist,
	MusicTrack,
	PrefetchMode,
	ProviderHealth,
	QualityPreference,
	RadioCategory,
	SearchFilterKind,
	SoundbeatsSettings,
	TrackLyrics,
	VisualizerMode,
} from './types';

const PREFS_KEY = 'sb_user_prefs_v2';
const SETTINGS_KEY = 'sb_settings_v2';

interface UserPrefs {
	likedTracks: MusicTrack[];
	savedStations: MusicTrack[];
	history: MusicTrack[];
	playlists: CustomPlaylist[];
	followedArtists: string[];
	volume: number;
	shuffle: boolean;
	repeat: 'off' | 'all' | 'one';
}

const DEFAULT_PREFS: UserPrefs = {
	likedTracks: [],
	savedStations: [],
	history: [],
	playlists: [],
	followedArtists: ['the-weeknd'],
	volume: 0.8,
	shuffle: false,
	repeat: 'all',
};

const DEFAULT_SETTINGS: SoundbeatsSettings = {
	eqEnabled: true,
	eqPreset: 'flat',
	eqGains: [0, 0, 0, 0, 0],
	visualizerMode: 'soundcloud',
	prefetchMode: 'wifi-only',
	qualityPref: 'lossless',
	parallaxEnabled: true,
	bgAnimEnabled: true,
	dynamicFaviconEnabled: true,
};

function loadJson<T>(key: string, fallback: T): T {
	try {
		const raw = localStorage.getItem(key);
		if (!raw) return { ...fallback };
		return { ...fallback, ...JSON.parse(raw) };
	} catch (_) {
		return { ...fallback };
	}
}

function saveJson<T>(key: string, val: T): void {
	try {
		localStorage.setItem(key, JSON.stringify(val));
	} catch (_) {}
}

function formatSec(sec: number): string {
	if (!Number.isFinite(sec) || sec < 0) return '0:00';
	const total = Math.floor(sec);
	return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

function formatClock(ts: number): string {
	try {
		return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
	} catch (_) {
		return '';
	}
}

function isPrefetchAllowed(mode: PrefetchMode): boolean {
	if (mode === 'off') return false;
	if (mode === 'always') return true;
	const conn = (navigator as unknown as { connection?: { saveData?: boolean; type?: string; effectiveType?: string } }).connection;
	if (!conn) return true;
	if (conn.saveData) return false;
	if (conn.type === 'cellular' || conn.effectiveType === '2g' || conn.effectiveType === 'slow-2g') return false;
	return true;
}

export function mountSoundbeats(root: HTMLElement): void {
	if (root.getAttribute('data-sb-mounted') === '1') return;
	root.setAttribute('data-sb-mounted', '1');

	const corsAudio = root.querySelector('#sb-audio-main') as HTMLAudioElement | null;
	const directAudio = root.querySelector('#sb-audio-direct') as HTMLAudioElement | null;
	const preloader = root.querySelector('#sb-audio-preload') as HTMLAudioElement | null;
	const visCanvas = root.querySelector('#sb-vis-canvas') as HTMLCanvasElement | null;
	if (!corsAudio || !directAudio) return;

	const lang = (root.getAttribute('data-sb-lang') || 'en') as 'en' | 'ro' | 'ru';
	const T = {
		en: {
			following: 'Following',
			follow: 'Follow',
			buffering: 'Buffering Hi-Res stream...',
			tryingBackup: 'Switching to backup mirror...',
			unavailable: 'Stream unavailable — try next track',
			loadingLyrics: 'Searching synced lyrics...',
			noLyrics: 'No synced lyrics found.',
			instrumental: 'Instrumental / Live audio stream',
			updatedAt: 'Updated',
			noMore: 'All available tracks loaded',
			loadMore: 'Load more tracks',
			playlistPrompt: 'New playlist name:',
			clearQueue: 'Clear Queue',
		},
		ro: {
			following: 'Urmărești',
			follow: 'Urmărește',
			buffering: 'Încărcare flux Hi-Res...',
			tryingBackup: 'Trecere la sursa de rezervă...',
			unavailable: 'Flux indisponibil — alege altă piesă',
			loadingLyrics: 'Căutare versuri sincronizate...',
			noLyrics: 'Versuri indisponibile.',
			instrumental: 'Instrumental / Radio live',
			updatedAt: 'Actualizat',
			noMore: 'Toate piesele au fost încărcate',
			loadMore: 'Încarcă mai multe piese',
			playlistPrompt: 'Numele playlistului:',
			clearQueue: 'Golește coada',
		},
		ru: {
			following: 'Подписка',
			follow: 'Подписаться',
			buffering: 'Буферизация высокого битрейта...',
			tryingBackup: 'Переключение на резервный источник...',
			unavailable: 'Поток недоступен — выберите другой трек',
			loadingLyrics: 'Поиск синхронного текста...',
			noLyrics: 'Текст песни не найден в базе LRCLIB.',
			instrumental: 'Инструментал или прямой радиоэфир',
			updatedAt: 'Обновлено',
			noMore: 'Больше треков нет',
			loadMore: 'Загрузить ещё треки',
			playlistPrompt: 'Название нового плейлиста:',
			clearQueue: 'Очистить очередь',
		},
	}[lang];

	let prefs = loadJson<UserPrefs>(PREFS_KEY, DEFAULT_PREFS);
	let settings = loadJson<SoundbeatsSettings>(SETTINGS_KEY, DEFAULT_SETTINGS);
	let activeView = 'artist';
	let activeArtist: MusicArtist = FEATURED_ARTISTS[0];
	let artistTracks: MusicTrack[] = [...INITIAL_WEEKND_SEED];
	let allLoadedTracks: MusicTrack[] = [...INITIAL_WEEKND_SEED];
	let displayTracks: MusicTrack[] = [...INITIAL_WEEKND_SEED];
	let queue: MusicTrack[] = [...INITIAL_WEEKND_SEED];
	let currentTrack: MusicTrack = INITIAL_WEEKND_SEED[1];
	let currentIndex = 1;
	let currentAccentRgb = '20, 118, 168';
	let currentLyrics: TrackLyrics = { synced: false, lines: [], plainText: '', source: '' };
	let activeLyricIdx = -1;
	let currentPage = 1;
	let hasMorePages = false;
	let isLoadingMore = false;
	let activeRadioCat: RadioCategory = 'all';
	let activeCategoryId = '';
	let lastSearchProviderIds: string[] | undefined;
	let lastSearchHeading: string | undefined;
	let activeSearchFilter: SearchFilterKind = 'all';
	let lastQuery = '';
	let lastHealth: ProviderHealth[] = [];
	let searchAbort: AbortController | null = null;
	let searchDebounce: ReturnType<typeof setTimeout> | null = null;
	let fallbackAttemptUrls: string[] = [];
	let triedDirectMode = false;
	let triedRemoteBackup = false;
	let usingCors = true;
	let recommendedIdx = 0;
	let recommendedPool: MusicTrack[] = [...INITIAL_WEEKND_SEED].reverse();
	let localTracks: MusicTrack[] = [];

	const isMobileDevice =
		window.matchMedia('(pointer: coarse)').matches || /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);

	const shuffleTracks = (items: MusicTrack[]): MusicTrack[] => {
		const arr = [...items];
		for (let i = arr.length - 1; i > 0; i -= 1) {
			const j = Math.floor(Math.random() * (i + 1));
			[arr[i], arr[j]] = [arr[j], arr[i]];
		}
		return arr;
	};

	const buildFreshRecommendedPool = (tracks: MusicTrack[], excludeTopFrom: MusicTrack[] = displayTracks) => {
		const topIds = new Set(excludeTopFrom.slice(0, 4).map((t) => t.id));
		if (currentTrack?.id) topIds.add(currentTrack.id);
		const distinct = tracks.filter((t) => !topIds.has(t.id));
		const base = distinct.length >= 3 ? distinct : tracks.filter((t) => t.id !== currentTrack?.id);
		recommendedPool = shuffleTracks(base.length > 0 ? base : tracks);
		recommendedIdx = 0;
	};

	const activeAudio = () => (usingCors ? corsAudio : directAudio);
	corsAudio.volume = prefs.volume;
	directAudio.volume = prefs.volume;

	// DOM Handles
	const sidebarEl = root.querySelector('#sb-sidebar') as HTMLElement | null;
	const rightEl = root.querySelector('#sb-right') as HTMLElement | null;
	const drawerBackdrop = root.querySelector('#sb-drawer-backdrop') as HTMLElement | null;
	const searchInput = root.querySelector('#sb-search-input') as HTMLInputElement | null;
	const heroSection = root.querySelector('#sb-hero') as HTMLElement | null;
	const heroImg = root.querySelector('#sb-hero-img') as HTMLImageElement | null;
	const heroTitle = root.querySelector('#sb-hero-title') as HTMLElement | null;
	const heroListeners = root.querySelector('#sb-hero-listeners') as HTMLElement | null;
	const heroFollowBtn = root.querySelector('#sb-hero-follow') as HTMLButtonElement | null;
	const heroPlayBtn = root.querySelector('#sb-hero-play') as HTMLButtonElement | null;
	const viewHeading = root.querySelector('#sb-view-heading') as HTMLElement | null;
	const filterChipsEl = root.querySelector('#sb-filter-chips') as HTMLElement | null;
	const updatedLbl = root.querySelector('#sb-updated-lbl') as HTMLElement | null;
	const refreshBtn = root.querySelector('#sb-refresh-btn') as HTMLButtonElement | null;
	const sourceBadgesEl = root.querySelector('#sb-source-badges') as HTMLElement | null;
	const altSuggestEl = root.querySelector('#sb-alt-suggest') as HTMLElement | null;
	const panelGridEl = root.querySelector('#sb-panel-grid') as HTMLElement | null;
	const settingsPanelEl = root.querySelector('#sb-settings-panel') as HTMLElement | null;
	const trackListEl = root.querySelector('#sb-track-list') as HTMLElement | null;
	const loadMoreWrap = root.querySelector('#sb-load-more-wrap') as HTMLElement | null;
	const loadMoreBtn = root.querySelector('#sb-load-more-btn') as HTMLButtonElement | null;
	const scrollSentinel = root.querySelector('#sb-scroll-sentinel') as HTMLElement | null;

	// Player DOM
	const playerBar = root.querySelector('#sb-player-bar') as HTMLElement | null;
	const fsArt = root.querySelector('#sb-fs-art') as HTMLImageElement | null;
	const barCover = root.querySelector('#sb-bar-cover') as HTMLImageElement | null;
	const barTitle = root.querySelector('#sb-bar-title') as HTMLElement | null;
	const barArtist = root.querySelector('#sb-bar-artist') as HTMLElement | null;
	const barLikeBtn = root.querySelector('#sb-bar-like') as HTMLButtonElement | null;
	const barQueueBtn = root.querySelector('#sb-bar-queue') as HTMLButtonElement | null;
	const barShuffleBtn = root.querySelector('#sb-bar-shuffle') as HTMLButtonElement | null;
	const barPrevBtn = root.querySelector('#sb-bar-prev') as HTMLButtonElement | null;
	const barPlayBtn = root.querySelector('#sb-bar-play') as HTMLButtonElement | null;
	const barNextBtn = root.querySelector('#sb-bar-next') as HTMLButtonElement | null;
	const barRepeatBtn = root.querySelector('#sb-bar-repeat') as HTMLButtonElement | null;
	const barQualityEl = root.querySelector('#sb-bar-quality') as HTMLElement | null;
	const barStatusEl = root.querySelector('#sb-bar-status') as HTMLElement | null;
	const barVolBtn = root.querySelector('#sb-bar-vol-btn') as HTMLButtonElement | null;
	const barVolRange = root.querySelector('#sb-bar-vol') as HTMLInputElement | null;
	const barTimeCur = root.querySelector('#sb-time-cur') as HTMLElement | null;
	const barTimeTotal = root.querySelector('#sb-time-total') as HTMLElement | null;
	const barSeek = root.querySelector('#sb-seek') as HTMLInputElement | null;
	const barBufferFill = root.querySelector('#sb-buffer-fill') as HTMLElement | null;
	const eqBtn = root.querySelector('#sb-bar-eq') as HTMLButtonElement | null;
	const visBtn = root.querySelector('#sb-bar-vis') as HTMLButtonElement | null;
	const dlBtn = root.querySelector('#sb-bar-download') as HTMLButtonElement | null;
	const expandBtn = root.querySelector('#sb-expand-btn') as HTMLButtonElement | null;
	const fsCloseBtn = root.querySelector('#sb-fs-close') as HTMLButtonElement | null;

	// EQ Popover DOM
	const eqPopover = root.querySelector('#sb-eq-popover') as HTMLElement | null;
	const eqToggle = root.querySelector('#sb-eq-toggle') as HTMLInputElement | null;
	const eqPresetsEl = root.querySelector('#sb-eq-presets') as HTMLElement | null;
	const eqBandsEl = root.querySelector('#sb-eq-bands') as HTMLElement | null;
	const eqCloseBtn = root.querySelector('#sb-eq-close') as HTMLButtonElement | null;

	// Right Column DOM
	const rightTagsEl = root.querySelector('#sb-right-tags') as HTMLElement | null;
	const recCover = root.querySelector('#sb-rec-cover') as HTMLImageElement | null;
	const recTitle = root.querySelector('#sb-rec-title') as HTMLElement | null;
	const recArtist = root.querySelector('#sb-rec-artist') as HTMLElement | null;
	const recPlayBtn = root.querySelector('#sb-rec-play') as HTMLButtonElement | null;
	const recMoreBtn = root.querySelector('#sb-rec-more') as HTMLButtonElement | null;
	const topArtistsList = root.querySelector('#sb-top-artists') as HTMLElement | null;
	const lyricsCover = root.querySelector('#sb-lyrics-cover') as HTMLImageElement | null;
	const lyricsTitle = root.querySelector('#sb-lyrics-title') as HTMLElement | null;
	const lyricsArtist = root.querySelector('#sb-lyrics-artist') as HTMLElement | null;
	const lyricsBody = root.querySelector('#sb-lyrics-body') as HTMLElement | null;
	const localFileInput = root.querySelector('#sb-local-files') as HTMLInputElement | null;
	const importFileInput = root.querySelector('#sb-import-file') as HTMLInputElement | null;
	const toastWrap = root.querySelector('#sb-toast-wrap') as HTMLElement | null;

	// Image Fallback Listener
	root.addEventListener(
		'error',
		(e) => {
			const target = e.target;
			if (target instanceof HTMLImageElement && target.src !== FALLBACK_ARTWORK) {
				target.src = FALLBACK_ARTWORK;
			}
		},
		true
	);

	// Toast Helper
	const showToast = (msg: string) => {
		if (!toastWrap || !msg) return;
		const el = document.createElement('div');
		el.className = 'sb-toast-item';
		el.textContent = msg;
		toastWrap.appendChild(el);
		setTimeout(() => el.remove(), 2600);
	};

	const setStatus = (msg: string, isBusy = false) => {
		if (barStatusEl) barStatusEl.textContent = msg;
		playerBar?.classList.toggle('is-buffering', isBusy);
	};

	// Initialize WebAudio Equalizer & Visualizer Graph
	const graph = createAudioGraph(
		corsAudio,
		directAudio,
		visCanvas,
		(beat) => setBackgroundBeatLevel(root, beat, settings.bgAnimEnabled),
		(frac) => {
			const aud = activeAudio();
			if (Number.isFinite(aud.duration) && aud.duration > 0) {
				aud.currentTime = frac * aud.duration;
			}
		}
	);
	graph.setEqEnabled(settings.eqEnabled);
	graph.setEqGains(settings.eqGains);
	graph.setVisualizerMode(settings.visualizerMode);

	initParallaxEngine(
		root,
		() => settings.parallaxEnabled,
		() => settings.bgAnimEnabled
	);

	// Drawer Helpers
	const closeDrawers = () => {
		sidebarEl?.classList.remove('is-open');
		rightEl?.classList.remove('is-open');
		drawerBackdrop?.classList.remove('is-open');
	};
	root.querySelector('#sb-open-left')?.addEventListener('click', () => {
		closeDrawers();
		sidebarEl?.classList.add('is-open');
		drawerBackdrop?.classList.add('is-open');
	});
	root.querySelector('#sb-open-right')?.addEventListener('click', () => {
		closeDrawers();
		rightEl?.classList.add('is-open');
		drawerBackdrop?.classList.add('is-open');
	});
	root.querySelector('#sb-close-left')?.addEventListener('click', closeDrawers);
	root.querySelector('#sb-close-right')?.addEventListener('click', closeDrawers);
	drawerBackdrop?.addEventListener('click', closeDrawers);

	expandBtn?.addEventListener('click', () => playerBar?.classList.add('is-fullscreen'));
	fsCloseBtn?.addEventListener('click', () => playerBar?.classList.remove('is-fullscreen'));

	// Equalizer Popover UI
	const VIS_CYCLE: VisualizerMode[] = ['soundcloud', 'spectrum', 'pulse', 'classic', 'off'];
	const VIS_LABELS: Record<VisualizerMode, string> = {
		soundcloud: '🌊 SoundCloud',
		spectrum: '📊 Spectrum',
		pulse: '✨ Pulse',
		classic: '▬ Classic',
		off: '○ Off',
	};

	const renderVisButton = () => {
		if (!visBtn) return;
		visBtn.textContent = VIS_LABELS[settings.visualizerMode];
		visBtn.classList.toggle('is-active', settings.visualizerMode !== 'off');
		graph.setVisualizerMode(settings.visualizerMode);
	};

	const renderEqUi = () => {
		if (eqToggle) eqToggle.checked = settings.eqEnabled;
		eqBtn?.classList.toggle('is-active', settings.eqEnabled);
		if (eqPresetsEl) {
			eqPresetsEl.replaceChildren();
			(['flat', 'bass', 'vocal', 'electronic', 'acoustic'] as const).forEach((pid) => {
				const btn = document.createElement('button');
				btn.type = 'button';
				btn.className = `sb-chip-btn ${settings.eqPreset === pid ? 'is-active' : ''}`;
				btn.textContent = pid.charAt(0).toUpperCase() + pid.slice(1);
				btn.addEventListener('click', () => {
					settings.eqPreset = pid;
					settings.eqGains = [...EQ_PRESETS[pid]];
					graph.setEqGains(settings.eqGains);
					saveJson(SETTINGS_KEY, settings);
					renderEqUi();
				});
				eqPresetsEl.appendChild(btn);
			});
		}
		if (eqBandsEl) {
			eqBandsEl.replaceChildren();
			EQ_FREQUENCIES.forEach((freq, idx) => {
				const col = document.createElement('label');
				col.className = 'sb-eq-band';
				const valSpan = document.createElement('span');
				const g = settings.eqGains[idx] || 0;
				valSpan.textContent = `${g > 0 ? '+' : ''}${g} dB`;
				const slider = document.createElement('input');
				slider.type = 'range';
				slider.min = '-12';
				slider.max = '12';
				slider.step = '1';
				slider.value = String(g);
				slider.addEventListener('input', () => {
					const num = Number(slider.value);
					settings.eqGains[idx] = num;
					settings.eqPreset = 'custom';
					valSpan.textContent = `${num > 0 ? '+' : ''}${num} dB`;
					graph.setEqGains(settings.eqGains);
					saveJson(SETTINGS_KEY, settings);
				});
				const freqSpan = document.createElement('span');
				freqSpan.textContent = freq >= 1000 ? `${freq / 1000}kHz` : `${freq}Hz`;
				col.append(valSpan, slider, freqSpan);
				eqBandsEl.appendChild(col);
			});
		}
	};

	eqBtn?.addEventListener('click', () => {
		if (!eqPopover) return;
		eqPopover.hidden = !eqPopover.hidden;
		if (!eqPopover.hidden) renderEqUi();
	});
	eqCloseBtn?.addEventListener('click', () => {
		if (eqPopover) eqPopover.hidden = true;
	});
	eqToggle?.addEventListener('change', () => {
		settings.eqEnabled = eqToggle.checked;
		graph.setEqEnabled(settings.eqEnabled);
		saveJson(SETTINGS_KEY, settings);
		renderEqUi();
		showToast(`EQ: ${settings.eqEnabled ? 'ON' : 'OFF'}`);
	});
	visBtn?.addEventListener('click', () => {
		const idx = VIS_CYCLE.indexOf(settings.visualizerMode);
		settings.visualizerMode = VIS_CYCLE[(idx + 1) % VIS_CYCLE.length];
		saveJson(SETTINGS_KEY, settings);
		renderVisButton();
		showToast(`Visualizer: ${VIS_LABELS[settings.visualizerMode]}`);
	});

	dlBtn?.addEventListener('click', async () => {
		const prev = dlBtn.textContent;
		dlBtn.disabled = true;
		const res = await downloadTrackFile(currentTrack, (pct) => {
			dlBtn.textContent = pct !== null ? `⬇ ${pct}%` : '⬇ ...';
		});
		dlBtn.disabled = false;
		dlBtn.textContent = prev;
		showToast(res.message);
	});

	const isLiked = (id: string) =>
		prefs.likedTracks.some((t) => t.id === id) || prefs.savedStations.some((t) => t.id === id);

	const toggleLike = (track: MusicTrack) => {
		if (track.isLive) {
			if (prefs.savedStations.some((s) => s.id === track.id)) {
				prefs.savedStations = prefs.savedStations.filter((s) => s.id !== track.id);
				showToast(`Removed station: ${track.title}`);
			} else {
				prefs.savedStations = [track, ...prefs.savedStations].slice(0, 100);
				showToast(`Saved station: ${track.title}`);
			}
		} else {
			if (prefs.likedTracks.some((t) => t.id === track.id)) {
				prefs.likedTracks = prefs.likedTracks.filter((t) => t.id !== track.id);
			} else {
				prefs.likedTracks = [track, ...prefs.likedTracks].slice(0, 200);
				showToast(`Liked: ${track.title}`);
			}
		}
		saveJson(PREFS_KEY, prefs);
		updatePlayerChrome();
		renderTrackRows();
	};

	const updatePlayIcons = (playing: boolean) => {
		const isCurrentArtistPlaying = playing && currentTrack.artist.toLowerCase() === activeArtist.name.toLowerCase();
		playerBar?.classList.toggle('is-playing', playing);
		heroPlayBtn?.classList.toggle('is-playing', isCurrentArtistPlaying);
		graph.notifyPlaybackState(playing);
		updateDynamicFavicon({
			enabled: settings.dynamicFaviconEnabled,
			isPlaying: playing,
			accentRgb: currentAccentRgb,
		});
	};

	const updatePlayerChrome = () => {
		if (barCover) barCover.src = currentTrack.coverUrl;
		if (fsArt) fsArt.src = currentTrack.coverUrl;
		if (barTitle) barTitle.textContent = currentTrack.title;
		if (barArtist) barArtist.textContent = currentTrack.nowPlaying ? `${currentTrack.artist} · ${currentTrack.nowPlaying}` : currentTrack.artist;
		if (barQualityEl) {
			barQualityEl.textContent = currentTrack.qualityLabel;
			barQualityEl.title = `${currentTrack.qualityLabel} · ${currentTrack.providerLabel}`;
			barQualityEl.className = `sb-quality-badge ${
				currentTrack.bitrateKbps >= 900 ? 'is-flac' : currentTrack.bitrateKbps >= 320 ? 'is-hd' : ''
			}`;
		}
		if (barLikeBtn) barLikeBtn.classList.toggle('is-liked', isLiked(currentTrack.id));
		if (barShuffleBtn) barShuffleBtn.classList.toggle('is-active', prefs.shuffle);
		if (barRepeatBtn) barRepeatBtn.classList.toggle('is-active', prefs.repeat !== 'off');
		if (barVolRange) barVolRange.value = String(Math.round(prefs.volume * 100));

		if (lyricsCover) lyricsCover.src = currentTrack.coverUrl;
		if (lyricsTitle) lyricsTitle.textContent = currentTrack.title;
		if (lyricsArtist) lyricsArtist.textContent = currentTrack.artist;
	};

	const renderHero = () => {
		if (!heroSection) return;
		heroSection.hidden = activeView !== 'artist' && activeView !== 'home';
		if (heroImg) heroImg.src = activeArtist.bannerUrl;
		if (heroTitle) heroTitle.textContent = activeArtist.name;
		if (heroListeners) heroListeners.textContent = `${activeArtist.monthlyListeners} · ${artistTracks[0]?.qualityLabel || '320k'}`;
		if (heroFollowBtn) {
			const fol = prefs.followedArtists.includes(activeArtist.id);
			heroFollowBtn.textContent = fol ? T.following : T.follow;
			heroFollowBtn.classList.toggle('is-following', fol);
		}
	};

	const renderSourceBadges = (health: ProviderHealth[]) => {
		if (!sourceBadgesEl) return;
		sourceBadgesEl.replaceChildren();
		if (health.length === 0) {
			sourceBadgesEl.hidden = true;
			return;
		}
		sourceBadgesEl.hidden = false;
		health.forEach((h) => {
			const pill = document.createElement('span');
			pill.className = `sb-health-pill ${h.status === 'error' ? 'is-err' : ''}`;
			const lat = h.latencyMs ? ` · ${h.latencyMs}ms` : '';
			pill.textContent = h.status === 'error' ? `${h.name}: off` : `${h.name}: ${h.count}${lat}`;
			sourceBadgesEl.appendChild(pill);
		});
	};

	const renderAltProviderSuggestions = (query: string) => {
		if (!altSuggestEl) return;
		altSuggestEl.replaceChildren();
		const recs = getRecommendedProvidersForQuery(query);
		if (!query || recs.length === 0) {
			altSuggestEl.hidden = true;
			return;
		}
		altSuggestEl.hidden = false;
		recs.slice(0, 3).forEach((cfg) => {
			const btn = document.createElement('button');
			btn.type = 'button';
			btn.className = 'sb-chip-btn';
			btn.textContent = `+ Enable ${cfg.name} (${cfg.badge})`;
			btn.addEventListener('click', () => {
				saveProviderPref(cfg.id, true);
				showToast(`Enabled ${cfg.name}`);
				runSearch(query, 1, true);
			});
			altSuggestEl.appendChild(btn);
		});
	};

	const renderSearchFilterChips = (show: boolean) => {
		if (!filterChipsEl) return;
		filterChipsEl.replaceChildren();
		if (!show) return;
		const defs: Array<{ id: SearchFilterKind; label: string }> = [
			{ id: 'all', label: 'All' },
			{ id: 'tracks', label: 'Tracks' },
			{ id: 'artists', label: 'Artists' },
			{ id: 'radio', label: 'Radio' },
			{ id: 'hires', label: '320k / FLAC' },
		];
		defs.forEach((d) => {
			const btn = document.createElement('button');
			btn.type = 'button';
			btn.className = `sb-chip-btn ${activeSearchFilter === d.id ? 'is-active' : ''}`;
			btn.textContent = d.label;
			btn.addEventListener('click', () => {
				activeSearchFilter = d.id;
				applySearchFilter();
				renderSearchFilterChips(true);
			});
			filterChipsEl.appendChild(btn);
		});
	};

	const applySearchFilter = () => {
		if (activeSearchFilter === 'all') {
			displayTracks = [...allLoadedTracks];
		} else if (activeSearchFilter === 'tracks') {
			displayTracks = allLoadedTracks.filter((t) => !t.isLive);
		} else if (activeSearchFilter === 'radio') {
			displayTracks = allLoadedTracks.filter((t) => Boolean(t.isLive));
		} else if (activeSearchFilter === 'hires') {
			displayTracks = allLoadedTracks.filter((t) => t.bitrateKbps >= 320);
		} else if (activeSearchFilter === 'artists') {
			const q = lastQuery.toLowerCase();
			displayTracks = allLoadedTracks.filter((t) => !q || t.artist.toLowerCase().includes(q));
		}
		renderTrackRows();
	};

	const renderRightTags = () => {
		if (!rightTagsEl) return;
		rightTagsEl.replaceChildren();
		MUSIC_CATEGORIES.slice(0, 8).forEach((cat) => {
			const btn = document.createElement('button');
			btn.type = 'button';
			btn.className = `sb-tag-pill ${activeCategoryId === cat.id ? 'is-active' : ''}`;
			btn.innerHTML = `<span>${cat.emoji}</span><span>${cat.label}</span>`;
			btn.addEventListener('click', () => {
				activeCategoryId = cat.id;
				renderRightTags();
				closeDrawers();
				runSearch(cat.query, 1, false, `${cat.emoji} ${cat.label}`, cat.providerIds, true);
			});
			rightTagsEl.appendChild(btn);
		});
	};

	const renderRecommended = () => {
		const candidate = recommendedPool[recommendedIdx % Math.max(1, recommendedPool.length)] || currentTrack;
		if (recCover) recCover.src = getThumbCoverUrl(candidate.coverUrl);
		if (recTitle) recTitle.textContent = candidate.title;
		if (recArtist) recArtist.textContent = `${candidate.artist} · ${candidate.qualityLabel}`;
	};

	const renderTopArtists = () => {
		if (!topArtistsList) return;
		topArtistsList.replaceChildren();
		FEATURED_ARTISTS.slice(0, 5).forEach((art) => {
			const row = document.createElement('div');
			row.className = `sb-artist-row ${art.id === activeArtist.id ? 'is-selected' : ''}`;
			row.setAttribute('role', 'button');
			row.setAttribute('tabindex', '0');

			const img = document.createElement('img');
			img.src = art.avatarUrl;
			img.alt = art.name;
			img.className = 'sb-artist-ava';
			img.loading = 'lazy';

			const info = document.createElement('div');
			info.className = 'sb-artist-meta';
			const nameLine = document.createElement('div');
			nameLine.className = 'sb-artist-name';
			nameLine.textContent = art.name;
			if (art.verified) {
				const b = document.createElement('span');
				b.className = 'sb-verified-dot';
				b.textContent = '✓';
				nameLine.appendChild(b);
			}
			const sub = document.createElement('div');
			sub.className = 'sb-artist-sub';
			sub.textContent = art.monthlyListeners;
			info.append(nameLine, sub);

			const more = document.createElement('span');
			more.className = 'sb-artist-more';
			more.textContent = '•••';

			row.append(img, info, more);
			const go = () => {
				closeDrawers();
				selectArtist(art);
			};
			row.addEventListener('click', go);
			row.addEventListener('keydown', (e) => {
				if (e.key === 'Enter' || e.key === ' ') {
					e.preventDefault();
					go();
				}
			});
			topArtistsList.appendChild(row);
		});
	};

	const renderLyrics = () => {
		if (!lyricsBody) return;
		lyricsBody.replaceChildren();
		if (currentTrack.isLive) {
			const p = document.createElement('div');
			p.className = 'sb-lyric-empty';
			p.textContent = currentTrack.nowPlaying ? `🔴 ${currentTrack.nowPlaying}` : T.instrumental;
			lyricsBody.appendChild(p);
			return;
		}
		if (currentLyrics.lines.length === 0) {
			const p = document.createElement('div');
			p.className = 'sb-lyric-empty';
			p.textContent = currentLyrics.source ? T.noLyrics : T.loadingLyrics;
			lyricsBody.appendChild(p);
			return;
		}
		currentLyrics.lines.forEach((line, idx) => {
			const btn = document.createElement('button');
			btn.type = 'button';
			btn.className = `sb-lyric-line ${idx === activeLyricIdx ? 'is-active' : ''}`;
			btn.textContent = line.text;
			if (line.timeSec !== null) {
				btn.addEventListener('click', () => {
					const aud = activeAudio();
					if (Number.isFinite(aud.duration)) {
						aud.currentTime = line.timeSec || 0;
						if (aud.paused) aud.play().catch(() => {});
					}
				});
			}
			lyricsBody.appendChild(btn);
		});
	};

	const renderLoadMoreControls = () => {
		if (!loadMoreWrap || !loadMoreBtn) return;
		const supportsMore = ['artist', 'home', 'discover', 'browse', 'songs', 'radio'].includes(activeView);
		loadMoreWrap.hidden = !supportsMore;
		if (!supportsMore) return;
		loadMoreBtn.disabled = isLoadingMore || !hasMorePages;
		loadMoreBtn.textContent = isLoadingMore ? 'Loading...' : hasMorePages ? T.loadMore : T.noMore;
	};

	const renderTrackRows = () => {
		if (!trackListEl) return;
		trackListEl.replaceChildren();
		if (displayTracks.length === 0) {
			const empty = document.createElement('div');
			empty.className = 'sb-empty-state';
			empty.textContent = 'No tracks in this view yet — try Search or Refresh.';
			trackListEl.appendChild(empty);
			renderLoadMoreControls();
			return;
		}

		const aud = activeAudio();
		displayTracks.forEach((track, idx) => {
			const isActive = track.id === currentTrack.id;
			const row = document.createElement('div');
			row.className = `sb-track-row ${isActive ? 'is-active' : ''}`;
			row.setAttribute('role', 'button');
			row.setAttribute('tabindex', '0');

			const num = document.createElement('div');
			num.className = 'sb-tr-num';
			if (isActive && !aud.paused) {
				num.innerHTML = '<span class="sb-eq"><i></i><i></i><i></i></span>';
			} else {
				num.textContent = String(idx + 1);
			}

			const cover = document.createElement('img');
			cover.src = getThumbCoverUrl(track.coverUrl);
			cover.alt = track.title;
			cover.className = 'sb-tr-cover';
			cover.loading = 'lazy';
			cover.decoding = 'async';
			cover.width = 38;
			cover.height = 38;

			const info = document.createElement('div');
			info.className = 'sb-tr-info';
			const titleEl = document.createElement('div');
			titleEl.className = 'sb-tr-title';
			titleEl.textContent = track.title;
			const subEl = document.createElement('div');
			subEl.className = 'sb-tr-sub';
			const extra = track.nowPlaying || track.country || track.playsLabel || '';
			subEl.textContent = `${track.artist}${extra ? ' · ' + extra : ''}`;
			info.append(titleEl, subEl);

			const albumEl = document.createElement('div');
			albumEl.className = 'sb-tr-album';
			albumEl.textContent = track.album;

			const qBadge = document.createElement('span');
			qBadge.className = `sb-tr-quality ${track.bitrateKbps >= 900 ? 'is-flac' : track.bitrateKbps >= 320 ? 'is-hd' : ''}`;
			qBadge.textContent = track.qualityLabel;

			const durEl = document.createElement('div');
			durEl.className = 'sb-tr-dur';
			durEl.textContent = track.isLive ? 'LIVE' : formatSec(track.durationSec);

			const likeBtn = document.createElement('button');
			likeBtn.type = 'button';
			likeBtn.className = `sb-tr-act ${isLiked(track.id) ? 'is-liked' : ''}`;
			likeBtn.title = 'Like / Save';
			likeBtn.textContent = isLiked(track.id) ? '♥' : '♡';
			likeBtn.addEventListener('click', (e) => {
				e.stopPropagation();
				toggleLike(track);
			});

			const secondAct = document.createElement('button');
			secondAct.type = 'button';
			secondAct.className = 'sb-tr-act';
			if (activeView === 'queue') {
				secondAct.title = 'Remove from queue';
				secondAct.textContent = '✕';
				secondAct.addEventListener('click', (e) => {
					e.stopPropagation();
					queue = queue.filter((q) => q.id !== track.id);
					displayTracks = [...queue];
					renderTrackRows();
					showToast(`Removed from queue: ${track.title}`);
				});
			} else {
				secondAct.title = 'Add to queue';
				secondAct.textContent = '+';
				secondAct.addEventListener('click', (e) => {
					e.stopPropagation();
					if (!queue.some((q) => q.id === track.id)) {
						queue.push(track);
						showToast(`Queued: ${track.title}`);
					}
				});
			}

			row.append(num, cover, info, albumEl, qBadge, durEl, likeBtn, secondAct);
			const playRow = () => playTrack(track, displayTracks);
			row.addEventListener('click', playRow);
			row.addEventListener('keydown', (e) => {
				if (e.key === 'Enter' || e.key === ' ') {
					e.preventDefault();
					playRow();
				}
			});
			trackListEl.appendChild(row);
		});

		renderLoadMoreControls();
	};

	const renderRadioCategories = () => {
		if (!panelGridEl) return;
		panelGridEl.hidden = false;
		panelGridEl.replaceChildren();
		const cats: Array<{ id: RadioCategory; label: string }> = [
			{ id: 'all', label: '🌍 All Global' },
			{ id: 'electronic', label: '⚡ Electro' },
			{ id: 'dance', label: '💃 Dance' },
			{ id: 'lofi', label: '☕ Lo-Fi & Chill' },
			{ id: 'hiphop', label: '🎤 Hip-Hop' },
			{ id: 'rock', label: '🎸 Rock' },
			{ id: 'pop', label: '✨ Pop' },
			{ id: 'indie', label: '🪕 Indie' },
			{ id: 'synthwave', label: '🌆 Synthwave' },
			{ id: 'jazz', label: '🎷 Jazz' },
			{ id: 'ambient', label: '🌌 Ambient' },
			{ id: 'news', label: '📰 News / Talk' },
			{ id: 'saved', label: `♥ Saved (${prefs.savedStations.length})` },
		];
		const wrap = document.createElement('div');
		wrap.className = 'sb-filter-chips';
		wrap.style.gridColumn = '1 / -1';
		cats.forEach((c) => {
			const btn = document.createElement('button');
			btn.type = 'button';
			btn.className = `sb-chip-btn ${activeRadioCat === c.id ? 'is-active' : ''}`;
			btn.textContent = c.label;
			btn.addEventListener('click', () => loadRadioView(c.id, true));
			wrap.appendChild(btn);
		});
		panelGridEl.appendChild(wrap);
	};

	const renderDiscoverOrAlbumsCards = (mode: 'discover' | 'albums' | 'playlists') => {
		if (!panelGridEl) return;
		panelGridEl.hidden = false;
		panelGridEl.replaceChildren();

		if (mode === 'discover') {
			MUSIC_CATEGORIES.forEach((cat) => {
				const btn = document.createElement('button');
				btn.type = 'button';
				btn.className = `sb-discover-card ${activeCategoryId === cat.id ? 'is-active' : ''}`;
				btn.style.setProperty('--card-accent', cat.color);
				btn.innerHTML = `<div class="sb-dc-badge">${cat.emoji}</div><div class="sb-dc-title">${cat.label}</div>`;
				btn.addEventListener('click', () => {
					activeCategoryId = cat.id;
					renderRightTags();
					runSearch(cat.query, 1, false, `${cat.emoji} ${cat.label}`, cat.providerIds, true);
				});
				panelGridEl.appendChild(btn);
			});
		} else if (mode === 'albums') {
			const map = new Map<string, MusicTrack>();
			[...artistTracks, ...queue].forEach((t) => {
				if (!map.has(t.album)) map.set(t.album, t);
			});
			Array.from(map.values())
				.slice(0, 8)
				.forEach((t) => {
					const card = document.createElement('button');
					card.type = 'button';
					card.className = 'sb-album-card sb-tilt';
					card.innerHTML = `<img src="${t.coverUrl}" alt="${t.album}" loading="lazy" /><div class="sb-ac-title">${t.album}</div><div class="sb-ac-sub">${t.artist} · ${t.qualityLabel}</div>`;
					card.addEventListener('click', () => playTrack(t, displayTracks));
					panelGridEl.appendChild(card);
				});
		} else {
			const uploadCard = document.createElement('button');
			uploadCard.type = 'button';
			uploadCard.className = 'sb-discover-card sb-tilt';
			uploadCard.innerHTML = `<div class="sb-dc-badge">FLAC / MP3 / WAV</div><div class="sb-dc-title">＋ Load Local Audio</div>`;
			uploadCard.addEventListener('click', () => localFileInput?.click());
			panelGridEl.appendChild(uploadCard);

			prefs.playlists.forEach((pl) => {
				const card = document.createElement('button');
				card.type = 'button';
				card.className = 'sb-discover-card sb-tilt';
				card.innerHTML = `<div class="sb-dc-badge">${pl.trackIds.length} tracks</div><div class="sb-dc-title">🎵 ${pl.name}</div>`;
				card.addEventListener('click', () => {
					const matched = [...artistTracks, ...prefs.likedTracks, ...localTracks].filter((t) => pl.trackIds.includes(t.id));
					displayTracks = matched;
					if (viewHeading) viewHeading.textContent = pl.name;
					renderTrackRows();
				});
				panelGridEl.appendChild(card);
			});
		}
	};

	const renderSettingsPanel = () => {
		if (!settingsPanelEl) return;
		settingsPanelEl.hidden = false;
		settingsPanelEl.replaceChildren();

		// 1. Playback, Quality & Visual Toggles
		const sec1 = document.createElement('div');
		sec1.className = 'sb-set-section-title';
		sec1.textContent = 'Playback, Bitrate, Prefetch & Visual Effects';
		settingsPanelEl.appendChild(sec1);

		const selectRow = (label: string, desc: string, opts: Array<{ v: string; l: string }>, cur: string, onChange: (v: string) => void) => {
			const row = document.createElement('div');
			row.className = 'sb-setting-row';
			const sel = document.createElement('select');
			sel.className = 'sb-select';
			opts.forEach((o) => {
				const opt = document.createElement('option');
				opt.value = o.v;
				opt.textContent = o.l;
				opt.selected = o.v === cur;
				sel.appendChild(opt);
			});
			sel.addEventListener('change', () => onChange(sel.value));
			row.innerHTML = `<div><div class="sb-set-name">${label}</div><div class="sb-set-desc">${desc}</div></div>`;
			row.appendChild(sel);
			settingsPanelEl.appendChild(row);
		};

		selectRow(
			'Preferred Quality (Bitrate)',
			'Prioritize FLAC Lossless, 320 kbps MP3, 256 AAC, or Adaptive Auto.',
			[
				{ v: 'lossless', l: 'FLAC Lossless First' },
				{ v: '320', l: '320 kbps High Priority' },
				{ v: '256', l: '256 AAC Compact' },
				{ v: 'auto', l: 'Auto (Network Aware)' },
			],
			settings.qualityPref,
			(v) => {
				settings.qualityPref = v as QualityPreference;
				saveJson(SETTINGS_KEY, settings);
				showToast(`Quality target: ${v}`);
			}
		);

		selectRow(
			'Visualizer Mode',
			'Choose player waveform style (turns off rAF loop when Classic/Off).',
			[
				{ v: 'soundcloud', l: 'SoundCloud Waveform' },
				{ v: 'spectrum', l: 'Live FFT Spectrum' },
				{ v: 'pulse', l: 'Minimal Pulse Ribbon' },
				{ v: 'classic', l: 'Classic Seek Bar' },
				{ v: 'off', l: 'Visualizer Off' },
			],
			settings.visualizerMode,
			(v) => {
				settings.visualizerMode = v as VisualizerMode;
				saveJson(SETTINGS_KEY, settings);
				renderVisButton();
			}
		);

		selectRow(
			'Smart Prefetch & Prebuffer',
			'Preload next queue track audio & next page results.',
			[
				{ v: 'wifi-only', l: 'Wi-Fi / Fast Network Only' },
				{ v: 'always', l: 'Always Prefetch' },
				{ v: 'off', l: 'Off (Save Data)' },
			],
			settings.prefetchMode,
			(v) => {
				settings.prefetchMode = v as PrefetchMode;
				saveJson(SETTINGS_KEY, settings);
				showToast(`Prefetch: ${v}`);
			}
		);

		const toggleRow = (label: string, desc: string, checked: boolean, onChange: (val: boolean) => void) => {
			const row = document.createElement('label');
			row.className = 'sb-setting-row';
			row.innerHTML = `<div><div class="sb-set-name">${label}</div><div class="sb-set-desc">${desc}</div></div>`;
			const cb = document.createElement('input');
			cb.type = 'checkbox';
			cb.checked = checked;
			cb.addEventListener('change', () => onChange(cb.checked));
			row.appendChild(cb);
			settingsPanelEl.appendChild(row);
		};

		toggleRow('5-Band Equalizer', 'Web Audio API BiquadFilterNode DSP processing.', settings.eqEnabled, (v) => {
			settings.eqEnabled = v;
			graph.setEqEnabled(v);
			saveJson(SETTINGS_KEY, settings);
			renderEqUi();
		});
		toggleRow('Animated Cover Palette Backdrop', 'Slow smooth mesh orb drift & audio glow reactive to cover colors.', settings.bgAnimEnabled, (v) => {
			settings.bgAnimEnabled = v;
			saveJson(SETTINGS_KEY, settings);
		});
		toggleRow('Cursor & Scroll 3D Parallax', 'Depth parallax across backdrop & hover cards.', settings.parallaxEnabled, (v) => {
			settings.parallaxEnabled = v;
			saveJson(SETTINGS_KEY, settings);
		});
		toggleRow('Dynamic Tab Favicon', 'Update tab icon color & play state from active track cover.', settings.dynamicFaviconEnabled, (v) => {
			settings.dynamicFaviconEnabled = v;
			saveJson(SETTINGS_KEY, settings);
			if (!v) resetDynamicFavicon();
			else updateDynamicFavicon({ enabled: true, isPlaying: !activeAudio().paused, accentRgb: currentAccentRgb });
		});

		// 2. Core Providers + Priority Reorder
		const sec2 = document.createElement('div');
		sec2.className = 'sb-set-section-title';
		sec2.textContent = 'Audio Sources & Priority Order';
		settingsPanelEl.appendChild(sec2);

		const configs = getProviderConfigs();
		configs
			.filter((c) => c.category === 'core' || c.enabled)
			.forEach((cfg) => {
				const row = document.createElement('div');
				row.className = 'sb-setting-row';
				row.innerHTML = `<div><div class="sb-set-name">${cfg.name} <span class="sb-tr-quality is-hd">${cfg.badge}</span></div><div class="sb-set-desc">${cfg.description}</div></div>`;
				const acts = document.createElement('div');
				acts.className = 'sb-set-actions';

				const up = document.createElement('button');
				up.type = 'button';
				up.className = 'sb-mini-btn';
				up.textContent = '↑';
				up.title = 'Increase priority';
				up.addEventListener('click', () => {
					moveProviderPriority(cfg.id, -1);
					renderSettingsPanel();
				});

				const down = document.createElement('button');
				down.type = 'button';
				down.className = 'sb-mini-btn';
				down.textContent = '↓';
				down.title = 'Decrease priority';
				down.addEventListener('click', () => {
					moveProviderPriority(cfg.id, 1);
					renderSettingsPanel();
				});

				const cb = document.createElement('input');
				cb.type = 'checkbox';
				cb.checked = cfg.enabled;
				cb.addEventListener('change', () => {
					saveProviderPref(cfg.id, cb.checked);
					showToast(`${cfg.name}: ${cb.checked ? 'ON' : 'OFF'}`);
					renderSettingsPanel();
				});

				acts.append(up, down, cb);
				row.appendChild(acts);
				settingsPanelEl.appendChild(row);
			});

		// 3. Recommended Alternative Providers Catalog
		const recList = configs.filter((c) => c.category === 'recommended' && !c.enabled);
		if (recList.length > 0) {
			const sec3 = document.createElement('div');
			sec3.className = 'sb-set-section-title';
			sec3.textContent = 'Recommended Alternative Audio Providers (1-Click Add)';
			settingsPanelEl.appendChild(sec3);

			recList.forEach((cfg) => {
				const row = document.createElement('div');
				row.className = 'sb-setting-row';
				row.innerHTML = `<div><div class="sb-set-name">${cfg.name} <span class="sb-tr-quality is-flac">${cfg.badge}</span></div><div class="sb-set-desc">${cfg.description}</div></div>`;
				const addBtn = document.createElement('button');
				addBtn.type = 'button';
				addBtn.className = 'sb-btn-pill';
				addBtn.textContent = '+ Enable';
				addBtn.addEventListener('click', () => {
					saveProviderPref(cfg.id, true);
					showToast(`Added ${cfg.name}`);
					renderSettingsPanel();
				});
				row.appendChild(addBtn);
				settingsPanelEl.appendChild(row);
			});
		}

		// 4. Health Check, Cache Reset, Export & Import JSON
		const tools = document.createElement('div');
		tools.className = 'sb-set-toolbar';

		const healthBtn = document.createElement('button');
		healthBtn.type = 'button';
		healthBtn.className = 'sb-btn-pill';
		healthBtn.textContent = '🩺 Check Sources Health';
		healthBtn.addEventListener('click', async () => {
			healthBtn.textContent = '⏳ Testing...';
			const res = await testAllProvidersHealth();
			renderSourceBadges(res);
			healthBtn.textContent = '🩺 Check Sources Health';
			showToast('Provider health check completed');
		});

		const resetBtn = document.createElement('button');
		resetBtn.type = 'button';
		resetBtn.className = 'sb-btn-pill';
		resetBtn.textContent = '↺ Reset Sources & Prefs';
		resetBtn.addEventListener('click', () => {
			resetProviderPrefs();
			settings = { ...DEFAULT_SETTINGS };
			saveJson(SETTINGS_KEY, settings);
			graph.setEqEnabled(settings.eqEnabled);
			graph.setEqGains(settings.eqGains);
			renderVisButton();
			renderSettingsPanel();
			showToast('Settings reset to defaults');
		});

		const clearBtn = document.createElement('button');
		clearBtn.type = 'button';
		clearBtn.className = 'sb-btn-pill';
		clearBtn.textContent = '🗑 Clear Cache';
		clearBtn.addEventListener('click', () => {
			const n = clearMusicCache();
			showToast(`Cleared ${n} cached items`);
		});

		const exportBtn = document.createElement('button');
		exportBtn.type = 'button';
		exportBtn.className = 'sb-btn-pill';
		exportBtn.textContent = '⬇ Export JSON';
		exportBtn.addEventListener('click', () => {
			const payload = JSON.stringify({ settings, prefs, providers: getProviderConfigs() }, null, 2);
			const blob = new Blob([payload], { type: 'application/json' });
			const url = URL.createObjectURL(blob);
			const a = document.createElement('a');
			a.href = url;
			a.download = 'soundbeats-backup.json';
			a.click();
			setTimeout(() => URL.revokeObjectURL(url), 4000);
			showToast('Exported soundbeats-backup.json');
		});

		const importBtn = document.createElement('button');
		importBtn.type = 'button';
		importBtn.className = 'sb-btn-pill';
		importBtn.textContent = '⬆ Import JSON';
		importBtn.addEventListener('click', () => importFileInput?.click());

		tools.append(healthBtn, resetBtn, clearBtn, exportBtn, importBtn);
		settingsPanelEl.appendChild(tools);
	};

	const renderAboutPanel = () => {
		if (!settingsPanelEl) return;
		settingsPanelEl.hidden = false;
		settingsPanelEl.replaceChildren();
		const box = document.createElement('div');
		box.className = 'sb-setting-row';
		box.style.display = 'block';
		box.innerHTML = `
			<div class="sb-set-name">Soundbeats Spatial Audio Engine (Astro Static Architecture)</div>
			<div class="sb-set-desc" style="margin-top:8px;line-height:1.6;">
				• <strong>Modular Sources:</strong> Archive.org FLAC, Audius 320k, HearThis 320k, Apple iTunes 256 AAC, Radio-Browser HD, SomaFM, Radio France FIP Hi-Fi, Podcasts &amp; Musopen.<br/>
				• <strong>DSP &amp; Visualizer:</strong> Dual-path WebAudio <code>BiquadFilterNode</code> 5-band Equalizer + <code>AnalyserNode</code> FFT modes (SoundCloud Wave, Spectrum, Pulse) with zero-CPU idle stop.<br/>
				• <strong>Adaptive &amp; Persistent:</strong> Desktop 3-column glass UI, tablet off-canvas drawers, mobile bottom bar + expandable full-screen player, View Transitions persistence, animated cover palette backdrop &amp; dynamic favicon.
			</div>
		`;
		settingsPanelEl.appendChild(box);
	};

	const preloadNextTrack = () => {
		if (isMobileDevice || !preloader || queue.length < 2 || !isPrefetchAllowed(settings.prefetchMode)) return;
		const next = queue[(currentIndex + 1) % queue.length];
		if (next && next.streamUrl && !next.isLive && preloader.src !== next.streamUrl) {
			preloader.src = next.streamUrl;
			preloader.load();
		}
	};

	const loadLyricsForTrack = async (track: MusicTrack) => {
		currentLyrics = { synced: false, lines: [], plainText: '', source: '' };
		activeLyricIdx = -1;
		renderLyrics();
		if (track.isLive) return;
		const lyr = await fetchTrackLyrics(track.artist, track.title);
		if (currentTrack.id === track.id) {
			currentLyrics = lyr;
			renderLyrics();
		}
	};

	async function playTrack(track: MusicTrack, sourceQueue?: MusicTrack[]): Promise<void> {
		if (sourceQueue && sourceQueue.length > 0) queue = [...sourceQueue];
		currentTrack = track;
		currentIndex = Math.max(0, queue.findIndex((t) => t.id === track.id));
		fallbackAttemptUrls = [...(track.fallbackStreamUrls || [])];
		triedDirectMode = false;
		triedRemoteBackup = false;

		// Push to Recently Played History
		prefs.history = [track, ...prefs.history.filter((h) => h.id !== track.id)].slice(0, 30);
		saveJson(PREFS_KEY, prefs);

		updatePlayerChrome();
		renderTrackRows();
		graph.setTrackSeed(`${track.artist}:${track.title}`);
		const palette = await applyDynamicBackdrop(root, track.coverUrl, `${track.artist}:${track.title}`);
		currentAccentRgb = palette.c1;
		loadLyricsForTrack(track);

		if (!track.streamUrl) {
			setStatus(T.buffering, true);
			const res = await searchAcrossProviders(`${track.artist} ${track.title}`, {
				providerIds: ['audius', 'itunes', 'hearthis'],
				includeArchive: false,
				qualityPref: settings.qualityPref,
			});
			const match = res.tracks[0];
			if (match?.streamUrl) {
				track.streamUrl = match.streamUrl;
				track.fallbackStreamUrls = match.fallbackStreamUrls;
				if (match.coverUrl) track.coverUrl = match.coverUrl;
				track.bitrateKbps = match.bitrateKbps;
				track.codec = match.codec;
				track.qualityLabel = match.qualityLabel;
				track.providerId = match.providerId;
				track.providerLabel = match.providerLabel;
				fallbackAttemptUrls = [...track.fallbackStreamUrls];
				updatePlayerChrome();
				const p2 = await applyDynamicBackdrop(root, track.coverUrl, track.title);
				currentAccentRgb = p2.c1;
			} else {
				setStatus(T.unavailable, false);
				return;
			}
		}

		// Pause both elements before starting clean primary CORS WebAudio playback
		directAudio.pause();
		directAudio.removeAttribute('src');
		usingCors = true;
		graph.setUsingCorsAudio(true);
		graph.ensureContext();

		setStatus(T.buffering, true);
		corsAudio.src = track.streamUrl;
		corsAudio.load();
		try {
			await corsAudio.play();
			setStatus('');
			preloadNextTrack();
			if ('mediaSession' in navigator) {
				navigator.mediaSession.metadata = new MediaMetadata({
					title: track.title,
					artist: track.artist,
					album: track.album,
					artwork: track.coverUrl ? [{ src: track.coverUrl, sizes: '512x512', type: 'image/jpeg' }] : [],
				});
			}
		} catch (_) {
			setStatus('');
		}
		renderTrackRows();
	}

	async function selectArtist(artist: MusicArtist, forceRefresh = false): Promise<void> {
		activeArtist = artist;
		await switchView('artist', forceRefresh);
	}

	async function runSearch(
		query: string,
		page = 1,
		forceRefresh = false,
		heading?: string,
		providerIds?: string[],
		diversify = false
	): Promise<void> {
		const q = query.trim();
		if (!q) return;
		if (searchAbort) searchAbort.abort();
		searchAbort = new AbortController();
		lastQuery = q;
		lastSearchProviderIds = providerIds;
		lastSearchHeading = heading;
		currentPage = page;

		activeView = 'browse';
		syncNavHighlight('browse');
		if (heroSection) heroSection.hidden = true;
		if (settingsPanelEl) settingsPanelEl.hidden = true;
		if (trackListEl) trackListEl.hidden = false;
		if (viewHeading) viewHeading.textContent = heading || `Results: "${q}"`;
		renderDiscoverOrAlbumsCards('discover');
		renderSearchFilterChips(true);
		renderAltProviderSuggestions(q);

		refreshBtn?.classList.add('is-loading');
		if (page > 1) isLoadingMore = true;
		renderLoadMoreControls();
		setStatus(`Searching ${q}...`, true);

		const bundle = await searchAcrossProviders(q, {
			providerIds,
			page,
			forceRefresh,
			diversify: diversify || forceRefresh,
			qualityPref: settings.qualityPref,
			signal: searchAbort.signal,
		});

		refreshBtn?.classList.remove('is-loading');
		isLoadingMore = false;
		lastHealth = bundle.health;
		hasMorePages = bundle.hasMore;
		if (updatedLbl) updatedLbl.textContent = `${T.updatedAt} ${formatClock(bundle.updatedAt)}`;

		allLoadedTracks = page === 1 ? bundle.tracks : [...allLoadedTracks, ...bundle.tracks];
		renderSourceBadges(lastHealth);
		applySearchFilter();
		if (bundle.tracks.length > 0) {
			buildFreshRecommendedPool(allLoadedTracks, displayTracks);
			renderRecommended();
		}
		setStatus(bundle.fromCache ? 'Instant cache' : '', false);
	}

	async function loadRadioView(cat: RadioCategory, forceRefresh = false, page = 1): Promise<void> {
		activeView = 'radio';
		activeRadioCat = cat;
		currentPage = page;
		syncNavHighlight('radio');
		if (heroSection) heroSection.hidden = true;
		if (settingsPanelEl) settingsPanelEl.hidden = true;
		if (sourceBadgesEl) sourceBadgesEl.hidden = true;
		if (altSuggestEl) altSuggestEl.hidden = true;
		if (trackListEl) trackListEl.hidden = false;
		if (viewHeading) viewHeading.textContent = `Global Radio · ${cat.toUpperCase()}`;
		renderSearchFilterChips(false);
		renderRadioCategories();

		refreshBtn?.classList.add('is-loading');
		if (page > 1) isLoadingMore = true;
		renderLoadMoreControls();
		setStatus('Loading live radio...', true);

		const q = searchInput?.value.trim() || '';
		const res = await fetchGlobalRadioByCategory(cat, q, page, prefs.savedStations, forceRefresh);
		refreshBtn?.classList.remove('is-loading');
		isLoadingMore = false;
		hasMorePages = res.hasMore;
		if (updatedLbl) updatedLbl.textContent = `${T.updatedAt} ${formatClock(res.updatedAt)}`;

		allLoadedTracks = page === 1 ? res.tracks : [...allLoadedTracks, ...res.tracks];
		displayTracks = [...allLoadedTracks];
		renderTrackRows();
		setStatus('', false);
	}

	const syncNavHighlight = (viewId: string) => {
		root.querySelectorAll('[data-sb-nav]').forEach((el) => {
			el.classList.toggle('is-active', el.getAttribute('data-sb-nav') === viewId);
		});
	};

	async function switchView(nextView: string, forceRefresh = false): Promise<void> {
		activeView = nextView;
		currentPage = 1;
		hasMorePages = false;
		syncNavHighlight(nextView);

		if (panelGridEl) panelGridEl.hidden = true;
		if (settingsPanelEl) settingsPanelEl.hidden = true;
		if (sourceBadgesEl) sourceBadgesEl.hidden = true;
		if (altSuggestEl) altSuggestEl.hidden = true;
		if (trackListEl) trackListEl.hidden = false;
		renderSearchFilterChips(false);

		if (nextView === 'artist' || nextView === 'home') {
			activeCategoryId = '';
			renderRightTags();
			if (heroSection) heroSection.hidden = false;
			if (viewHeading) viewHeading.textContent = `${activeArtist.name} · Top Tracks`;
			renderHero();
			if (forceRefresh || artistTracks === INITIAL_WEEKND_SEED || activeArtist.name !== artistTracks[0]?.artist) {
				refreshBtn?.classList.add('is-loading');
				const tracks = await resolveArtistTopTracks(activeArtist, forceRefresh);
				refreshBtn?.classList.remove('is-loading');
				if (tracks.length > 0) {
					artistTracks = tracks;
					buildFreshRecommendedPool(tracks, tracks);
					const artCover = tracks.find((t) => t.coverUrl && !t.coverUrl.startsWith('data:'))?.coverUrl;
					if (artCover) {
						activeArtist = { ...activeArtist, avatarUrl: artCover, bannerUrl: artCover };
					}
					if (updatedLbl) updatedLbl.textContent = `${T.updatedAt} ${formatClock(Date.now())}`;
					applyDynamicBackdrop(root, activeArtist.bannerUrl, activeArtist.name);
				}
			} else {
				buildFreshRecommendedPool(artistTracks, artistTracks);
			}
			allLoadedTracks = [...artistTracks];
			displayTracks = [...artistTracks];
			hasMorePages = artistTracks.length >= 6;
			renderHero();
			renderTopArtists();
			renderRecommended();
			renderTrackRows();
			return;
		}

		if (heroSection) heroSection.hidden = true;

		if (nextView === 'discover') {
			activeCategoryId = '';
			renderRightTags();
			if (viewHeading) viewHeading.textContent = 'Discover Hi-Res & Lossless';
			renderDiscoverOrAlbumsCards('discover');
			refreshBtn?.classList.add('is-loading');
			const trend = await fetchTrendingFeed(1, forceRefresh, settings.qualityPref);
			refreshBtn?.classList.remove('is-loading');
			lastHealth = trend.health;
			hasMorePages = trend.hasMore;
			allLoadedTracks = trend.tracks;
			displayTracks = trend.tracks;
			if (trend.tracks.length > 0) {
				buildFreshRecommendedPool(trend.tracks, trend.tracks);
				renderRecommended();
			}
			if (updatedLbl) updatedLbl.textContent = `${T.updatedAt} ${formatClock(trend.updatedAt)}`;
			renderSourceBadges(lastHealth);
			renderTrackRows();
		} else if (nextView === 'browse') {
			if (viewHeading) viewHeading.textContent = lastSearchHeading || 'Browse Open Catalogs';
			renderDiscoverOrAlbumsCards('discover');
			if (allLoadedTracks.length === 0) {
				const trend = await fetchTrendingFeed(1, forceRefresh, settings.qualityPref);
				allLoadedTracks = trend.tracks;
				hasMorePages = trend.hasMore;
			}
			displayTracks = allLoadedTracks.length > 0 ? allLoadedTracks : queue;
			renderTrackRows();
		} else if (nextView === 'radio') {
			await loadRadioView(activeRadioCat, forceRefresh, 1);
		} else if (nextView === 'liked' || nextView === 'favourites') {
			if (viewHeading) viewHeading.textContent = nextView === 'liked' ? 'Liked Songs' : 'Favourites';
			displayTracks = prefs.likedTracks;
			renderTrackRows();
		} else if (nextView === 'albums') {
			if (viewHeading) viewHeading.textContent = 'Albums';
			renderDiscoverOrAlbumsCards('albums');
			displayTracks = artistTracks;
			renderTrackRows();
		} else if (nextView === 'songs') {
			if (viewHeading) viewHeading.textContent = 'All Loaded Songs';
			displayTracks = queue.length > 0 ? queue : artistTracks;
			hasMorePages = displayTracks.length >= 6;
			renderTrackRows();
		} else if (nextView === 'mymusic') {
			if (viewHeading) viewHeading.textContent = 'My Music & Local Hi-Res Files';
			renderDiscoverOrAlbumsCards('playlists');
			displayTracks = [...localTracks, ...queue];
			renderTrackRows();
		} else if (nextView === 'queue') {
			if (viewHeading) viewHeading.textContent = `Queue (${queue.length}) & Recently Played (${prefs.history.length})`;
			if (panelGridEl) {
				panelGridEl.hidden = false;
				panelGridEl.replaceChildren();
				const clr = document.createElement('button');
				clr.type = 'button';
				clr.className = 'sb-btn-pill';
				clr.textContent = `🗑 ${T.clearQueue}`;
				clr.addEventListener('click', () => {
					queue = [currentTrack];
					displayTracks = [...queue];
					renderTrackRows();
					showToast('Queue cleared');
				});
				const histBtn = document.createElement('button');
				histBtn.type = 'button';
				histBtn.className = 'sb-btn-pill';
				histBtn.textContent = `🕘 History (${prefs.history.length})`;
				histBtn.addEventListener('click', () => {
					displayTracks = prefs.history;
					renderTrackRows();
				});
				panelGridEl.append(clr, histBtn);
			}
			displayTracks = [...queue];
			renderTrackRows();
		} else if (nextView === 'settings') {
			if (viewHeading) viewHeading.textContent = 'Audio Sources, Quality & Effects';
			if (trackListEl) trackListEl.hidden = true;
			renderLoadMoreControls();
			renderSettingsPanel();
		} else if (nextView === 'about') {
			if (viewHeading) viewHeading.textContent = 'About Soundbeats Engine';
			if (trackListEl) trackListEl.hidden = true;
			renderLoadMoreControls();
			renderAboutPanel();
		}
	}

	// Load More + Refresh Handlers
	const loadNextPage = async () => {
		if (isLoadingMore || !hasMorePages) return;
		const nextPage = currentPage + 1;
		if (activeView === 'radio') {
			await loadRadioView(activeRadioCat, false, nextPage);
		} else if (activeView === 'discover') {
			isLoadingMore = true;
			renderLoadMoreControls();
			const trend = await fetchTrendingFeed(nextPage, false, settings.qualityPref);
			isLoadingMore = false;
			currentPage = nextPage;
			hasMorePages = trend.hasMore;
			allLoadedTracks = [...allLoadedTracks, ...trend.tracks];
			displayTracks = [...allLoadedTracks];
			renderTrackRows();
		} else if (activeView === 'browse' && lastQuery) {
			await runSearch(lastQuery, nextPage);
		} else if (activeView === 'artist' || activeView === 'home' || activeView === 'songs') {
			isLoadingMore = true;
			renderLoadMoreControls();
			const q = activeArtist?.name || 'The Weeknd';
			const bundle = await searchAcrossProviders(q, {
				page: nextPage,
				qualityPref: settings.qualityPref,
			});
			isLoadingMore = false;
			currentPage = nextPage;
			const existingIds = new Set(allLoadedTracks.map((t) => t.id));
			const newTracks = bundle.tracks.filter((t) => !existingIds.has(t.id));
			if (newTracks.length > 0) {
				artistTracks = [...artistTracks, ...newTracks];
				allLoadedTracks = [...allLoadedTracks, ...newTracks];
				displayTracks = [...allLoadedTracks];
				queue = [...allLoadedTracks];
			}
			hasMorePages = bundle.hasMore && newTracks.length > 0;
			if (updatedLbl) updatedLbl.textContent = `${T.updatedAt} ${formatClock(bundle.updatedAt)}`;
			renderTrackRows();
		}
	};

	loadMoreBtn?.addEventListener('click', loadNextPage);

	refreshBtn?.addEventListener('click', async () => {
		if (activeView === 'browse' && lastQuery) {
			await runSearch(lastQuery, 1, true, lastSearchHeading, lastSearchProviderIds, true);
		} else {
			await switchView(activeView, true);
		}
		showToast('List refreshed from live sources');
	});

	// Auto-prefetch next page via IntersectionObserver when scrolling near bottom
	if (scrollSentinel && 'IntersectionObserver' in window) {
		const io = new IntersectionObserver(
			(entries) => {
				if (entries.some((e) => e.isIntersecting) && hasMorePages && !isLoadingMore && isPrefetchAllowed(settings.prefetchMode)) {
					loadNextPage();
				}
			},
			{ root: root.querySelector('#sb-center-scroll'), threshold: 0.1 }
		);
		io.observe(scrollSentinel);
	}

	// Navigation Clicks
	root.querySelectorAll('[data-sb-nav]').forEach((btn) => {
		btn.addEventListener('click', () => {
			closeDrawers();
			const target = btn.getAttribute('data-sb-nav') || 'artist';
			if (target === 'create-list') {
				const name = window.prompt(T.playlistPrompt, 'Midnight Drive 320k');
				if (name?.trim()) {
					prefs.playlists.push({
						id: 'pl-' + Date.now(),
						name: name.trim().slice(0, 48),
						trackIds: [currentTrack.id],
						createdAt: Date.now(),
					});
					saveJson(PREFS_KEY, prefs);
					switchView('mymusic');
				}
				return;
			}
			switchView(target);
		});
	});

	// Search Input
	searchInput?.addEventListener('input', () => {
		if (searchDebounce) clearTimeout(searchDebounce);
		const val = searchInput.value.trim();
		if (!val) {
			if (activeView === 'radio') loadRadioView(activeRadioCat);
			else if (activeView === 'browse') switchView('artist');
			return;
		}
		searchDebounce = setTimeout(() => {
			if (activeView === 'radio') loadRadioView(activeRadioCat);
			else runSearch(val, 1);
		}, 350);
	});

	// Wire Both CORS + Direct Audio Events
	const bindAudioEvents = (aud: HTMLAudioElement, isCorsElem: boolean) => {
		aud.addEventListener('play', () => {
			if ((isCorsElem && usingCors) || (!isCorsElem && !usingCors)) updatePlayIcons(true);
		});
		aud.addEventListener('pause', () => {
			if ((isCorsElem && usingCors) || (!isCorsElem && !usingCors)) updatePlayIcons(false);
		});
		aud.addEventListener('playing', () => setStatus('', false));
		aud.addEventListener('waiting', () => setStatus(T.buffering, true));
		aud.addEventListener('canplay', () => setStatus('', false));
		aud.addEventListener('progress', () => {
			if (!barBufferFill || !Number.isFinite(aud.duration) || aud.duration <= 0) return;
			if (aud.buffered.length > 0) {
				barBufferFill.style.width = `${Math.min(100, (aud.buffered.end(aud.buffered.length - 1) / aud.duration) * 100)}%`;
			}
		});
		aud.addEventListener('timeupdate', () => {
			if ((isCorsElem && !usingCors) || (!isCorsElem && usingCors)) return;
			if (barTimeCur) barTimeCur.textContent = formatSec(aud.currentTime);
			if (barTimeTotal) barTimeTotal.textContent = currentTrack.isLive ? 'LIVE' : formatSec(aud.duration || currentTrack.durationSec);
			if (barSeek && Number.isFinite(aud.duration) && aud.duration > 0) {
				barSeek.value = String(Math.round((aud.currentTime / aud.duration) * 1000));
			}
			if (currentLyrics.synced && currentLyrics.lines.length > 0) {
				let nextIdx = -1;
				for (let i = 0; i < currentLyrics.lines.length; i += 1) {
					const t = currentLyrics.lines[i].timeSec;
					if (t !== null && t <= aud.currentTime + 0.25) nextIdx = i;
				}
				if (nextIdx !== activeLyricIdx) {
					activeLyricIdx = nextIdx;
					lyricsBody?.querySelectorAll('.sb-lyric-line').forEach((el, idx) => {
						const act = idx === activeLyricIdx;
						el.classList.toggle('is-active', act);
						if (act) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
					});
				}
			}
		});
		aud.addEventListener('ended', () => {
			if (prefs.repeat === 'one') {
				aud.currentTime = 0;
				aud.play().catch(() => {});
			} else {
				stepQueue(1);
			}
		});
		aud.addEventListener('error', async () => {
			if ((isCorsElem && !usingCors) || (!isCorsElem && usingCors)) return;

			// 1. If CORS <audio> failed on non-CORS stream (e.g. Icecast), seamlessly fall back to Direct <audio>
			if (isCorsElem && !triedDirectMode && currentTrack.streamUrl) {
				triedDirectMode = true;
				usingCors = false;
				graph.setUsingCorsAudio(false);
				directAudio.src = currentTrack.streamUrl;
				directAudio.load();
				directAudio.play().catch(() => {});
				showToast('Direct audio stream mode (EQ bypassed for non-CORS stream)');
				return;
			}

			// 2. Try mirror URLs
			const nextMirror = fallbackAttemptUrls.shift();
			if (nextMirror) {
				setStatus(T.tryingBackup, true);
				aud.src = nextMirror;
				aud.load();
				aud.play().catch(() => {});
				return;
			}

			// 3. Query backup providers once
			if (!triedRemoteBackup && !currentTrack.isLive) {
				triedRemoteBackup = true;
				setStatus(T.tryingBackup, true);
				const res = await searchAcrossProviders(`${currentTrack.artist} ${currentTrack.title}`, {
					providerIds: ['audius', 'itunes', 'hearthis'],
					includeArchive: false,
				});
				const alt = res.tracks.find((t) => t.streamUrl && t.streamUrl !== currentTrack.streamUrl);
				if (alt) {
					usingCors = true;
					graph.setUsingCorsAudio(true);
					corsAudio.src = alt.streamUrl;
					corsAudio.load();
					corsAudio.play().catch(() => {});
					return;
				}
			}
			setStatus(T.unavailable, false);
			showToast(T.unavailable);
		});
	};
	bindAudioEvents(corsAudio, true);
	bindAudioEvents(directAudio, false);

	const stepQueue = (dir: -1 | 1) => {
		if (queue.length === 0) return;
		if (prefs.shuffle && dir === 1 && queue.length > 1) {
			currentIndex = Math.floor(Math.random() * queue.length);
		} else {
			currentIndex = (currentIndex + dir + queue.length) % queue.length;
		}
		playTrack(queue[currentIndex], queue);
	};

	const togglePlay = () => {
		const aud = activeAudio();
		if (!aud.src) {
			playTrack(currentTrack, queue);
			return;
		}
		graph.ensureContext();
		if (aud.paused) aud.play().catch(() => {});
		else aud.pause();
	};

	barPlayBtn?.addEventListener('click', togglePlay);
	heroPlayBtn?.addEventListener('click', () => {
		if (currentTrack.artist.toLowerCase() === activeArtist.name.toLowerCase() && activeAudio().src) togglePlay();
		else if (artistTracks[0]) playTrack(artistTracks[0], artistTracks);
	});
	barPrevBtn?.addEventListener('click', () => stepQueue(-1));
	barNextBtn?.addEventListener('click', () => stepQueue(1));
	barLikeBtn?.addEventListener('click', () => toggleLike(currentTrack));
	barQueueBtn?.addEventListener('click', () => switchView('queue'));

	barShuffleBtn?.addEventListener('click', () => {
		prefs.shuffle = !prefs.shuffle;
		saveJson(PREFS_KEY, prefs);
		updatePlayerChrome();
	});
	barRepeatBtn?.addEventListener('click', () => {
		prefs.repeat = prefs.repeat === 'off' ? 'all' : prefs.repeat === 'all' ? 'one' : 'off';
		saveJson(PREFS_KEY, prefs);
		updatePlayerChrome();
	});
	barSeek?.addEventListener('input', () => {
		const aud = activeAudio();
		if (Number.isFinite(aud.duration) && aud.duration > 0) {
			aud.currentTime = (Number(barSeek.value) / 1000) * aud.duration;
		}
	});
	barVolRange?.addEventListener('input', () => {
		prefs.volume = Math.max(0, Math.min(1, Number(barVolRange.value) / 100));
		corsAudio.volume = prefs.volume;
		directAudio.volume = prefs.volume;
		corsAudio.muted = prefs.volume === 0;
		directAudio.muted = prefs.volume === 0;
		saveJson(PREFS_KEY, prefs);
	});
	barVolBtn?.addEventListener('click', () => {
		const muted = !corsAudio.muted;
		corsAudio.muted = muted;
		directAudio.muted = muted;
		barVolBtn.classList.toggle('is-muted', muted);
	});

	heroFollowBtn?.addEventListener('click', () => {
		if (prefs.followedArtists.includes(activeArtist.id)) {
			prefs.followedArtists = prefs.followedArtists.filter((id) => id !== activeArtist.id);
		} else {
			prefs.followedArtists.push(activeArtist.id);
		}
		saveJson(PREFS_KEY, prefs);
		renderHero();
	});
	recPlayBtn?.addEventListener('click', () => {
		const candidate = recommendedPool[recommendedIdx % Math.max(1, recommendedPool.length)] || currentTrack;
		playTrack(candidate, queue);
	});
	recMoreBtn?.addEventListener('click', async () => {
		recommendedIdx += 1;
		if (recommendedIdx >= recommendedPool.length || recommendedPool.length < 4) {
			const randomCat = MUSIC_CATEGORIES[Math.floor(Math.random() * MUSIC_CATEGORIES.length)];
			const fresh = await searchAcrossProviders(randomCat.query, {
				providerIds: randomCat.providerIds || ['audius', 'hearthis', 'itunes'],
				forceRefresh: true,
				diversify: true,
				qualityPref: settings.qualityPref,
			});
			if (fresh.tracks.length > 0) {
				buildFreshRecommendedPool(fresh.tracks, displayTracks);
			}
		}
		renderRecommended();
	});

	// Local Audio + JSON Settings Import
	localFileInput?.addEventListener('change', () => {
		const files = localFileInput.files;
		if (!files || files.length === 0) return;
		Array.from(files).forEach((f) => {
			const url = URL.createObjectURL(f);
			const isFlac = f.name.toLowerCase().endsWith('.flac');
			localTracks.unshift({
				id: `local:${f.name}:${f.size}`,
				title: f.name.replace(/\.[^.]+$/, ''),
				artist: 'Local Hi-Res File',
				album: 'My Music',
				durationSec: 0,
				coverUrl: currentTrack.coverUrl,
				streamUrl: url,
				fallbackStreamUrls: [],
				bitrateKbps: isFlac ? 1411 : 320,
				codec: isFlac ? 'FLAC' : 'LOCAL',
				qualityLabel: isFlac ? 'FLAC Local' : '320+ Local',
				providerId: 'local',
				providerLabel: 'Local Disk',
			});
		});
		showToast(`Loaded ${files.length} local file(s)`);
		switchView('mymusic');
	});

	importFileInput?.addEventListener('change', async () => {
		const file = importFileInput.files?.[0];
		if (!file) return;
		try {
			const data = JSON.parse(await file.text());
			if (data.settings) {
				settings = { ...DEFAULT_SETTINGS, ...data.settings };
				saveJson(SETTINGS_KEY, settings);
				graph.setEqEnabled(settings.eqEnabled);
				graph.setEqGains(settings.eqGains);
				renderVisButton();
			}
			if (data.prefs) {
				prefs = { ...DEFAULT_PREFS, ...data.prefs };
				saveJson(PREFS_KEY, prefs);
			}
			if (Array.isArray(data.providers)) {
				data.providers.forEach((p: { id?: string; enabled?: boolean }) => {
					if (p.id && typeof p.enabled === 'boolean') saveProviderPref(p.id, p.enabled);
				});
			}
			renderSettingsPanel();
			showToast('Backup imported successfully');
		} catch (_) {
			showToast('Invalid JSON backup file');
		}
	});

	// Global Keyboard Shortcuts (safe when typing inside inputs/selects)
	document.addEventListener('keydown', (e) => {
		const tag = (e.target as HTMLElement | null)?.tagName;
		if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
		if (e.code === 'Space') {
			e.preventDefault();
			togglePlay();
		} else if (e.code === 'ArrowRight' && e.shiftKey) {
			stepQueue(1);
		} else if (e.code === 'ArrowLeft' && e.shiftKey) {
			stepQueue(-1);
		} else if (e.code === 'ArrowRight') {
			const aud = activeAudio();
			if (Number.isFinite(aud.duration)) aud.currentTime = Math.min(aud.duration, aud.currentTime + 10);
		} else if (e.code === 'ArrowLeft') {
			const aud = activeAudio();
			aud.currentTime = Math.max(0, aud.currentTime - 10);
		} else if (e.key === 'm' || e.key === 'M') {
			barVolBtn?.click();
		} else if (e.key === 'e' || e.key === 'E') {
			eqBtn?.click();
		} else if (e.key === 'l' || e.key === 'L') {
			toggleLike(currentTrack);
		}
	});

	// Boot Render + Background Hydration
	renderVisButton();
	renderEqUi();
	renderHero();
	renderTrackRows();
	renderRightTags();
	renderTopArtists();
	renderRecommended();
	updatePlayerChrome();
	applyDynamicBackdrop(root, activeArtist.bannerUrl, activeArtist.name).then((p) => {
		currentAccentRgb = p.c1;
	});
	loadLyricsForTrack(currentTrack);

	(async () => {
		const weekndTracks = await resolveArtistTopTracks(FEATURED_ARTISTS[0]);
		if (weekndTracks.length > 0) {
			artistTracks = weekndTracks;
			allLoadedTracks = [...weekndTracks];
			queue = [...weekndTracks];
			buildFreshRecommendedPool(weekndTracks, weekndTracks);
			const artCover = weekndTracks.find((t) => t.coverUrl && !t.coverUrl.startsWith('data:'))?.coverUrl;
			if (artCover) {
				FEATURED_ARTISTS[0].avatarUrl = artCover;
				FEATURED_ARTISTS[0].bannerUrl = artCover;
				if (activeArtist.id === 'the-weeknd') activeArtist = { ...activeArtist, avatarUrl: artCover, bannerUrl: artCover };
			}
			const second = weekndTracks[1] || weekndTracks[0];
			if (!corsAudio.src && !directAudio.src) {
				currentTrack = second;
				currentIndex = weekndTracks.indexOf(second);
				updatePlayerChrome();
				graph.setTrackSeed(`${second.artist}:${second.title}`);
				loadLyricsForTrack(currentTrack);
			}
			if (activeArtist.id === 'the-weeknd' && (activeView === 'artist' || activeView === 'home')) {
				displayTracks = weekndTracks;
				renderHero();
				renderTrackRows();
			}
			if (updatedLbl) updatedLbl.textContent = `${T.updatedAt} ${formatClock(Date.now())}`;
			renderTopArtists();
			renderRecommended();
			const pal = await applyDynamicBackdrop(root, artCover || weekndTracks[0].coverUrl, 'The Weeknd');
			currentAccentRgb = pal.c1;
		}

		await Promise.allSettled(
			FEATURED_ARTISTS.slice(1, 5).map(async (art) => {
				const res = await searchAcrossProviders(art.searchQuery, { providerIds: ['itunes'], includeArchive: false });
				if (res.tracks[0]?.coverUrl) {
					art.avatarUrl = res.tracks[0].coverUrl;
					art.bannerUrl = res.tracks[0].coverUrl;
				}
			})
		);
		renderTopArtists();
	})();
}
