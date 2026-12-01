import { clearMusicCache } from './cache';
import { applyDynamicBackdrop, initParallaxEngine } from './colorParallax';
import {
	FEATURED_ARTISTS,
	INITIAL_WEEKND_SEED,
	fetchRadioStations,
	fetchTrackLyrics,
	fetchTrendingFeed,
	getProviderConfigs,
	resolveArtistTopTracks,
	saveProviderPref,
	searchAcrossProviders,
} from './providers';
import type { CustomPlaylist, MusicArtist, MusicTrack, ProviderHealth, TrackLyrics } from './types';

const PREFS_STORAGE_KEY = 'sb_user_prefs_v1';

interface UserPrefs {
	likedTracks: MusicTrack[];
	playlists: CustomPlaylist[];
	followedArtists: string[];
	volume: number;
	shuffle: boolean;
	repeat: 'off' | 'all' | 'one';
	parallax: boolean;
}

const DEFAULT_PREFS: UserPrefs = {
	likedTracks: [],
	playlists: [],
	followedArtists: ['the-weeknd'],
	volume: 0.8,
	shuffle: false,
	repeat: 'all',
	parallax: true,
};

function loadPrefs(): UserPrefs {
	try {
		const raw = localStorage.getItem(PREFS_STORAGE_KEY);
		if (!raw) return { ...DEFAULT_PREFS };
		return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
	} catch (_) {
		return { ...DEFAULT_PREFS };
	}
}

function savePrefs(prefs: UserPrefs): void {
	try {
		localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
	} catch (_) {}
}

function formatSec(sec: number): string {
	if (!Number.isFinite(sec) || sec < 0) return '0:00';
	const total = Math.floor(sec);
	const m = Math.floor(total / 60);
	const s = total % 60;
	return `${m}:${String(s).padStart(2, '0')}`;
}

export function mountSoundbeats(root: HTMLElement): void {
	if (root.getAttribute('data-sb-mounted') === '1') return;
	root.setAttribute('data-sb-mounted', '1');

	const audio = root.querySelector('#sb-audio-main') as HTMLAudioElement | null;
	const preloader = root.querySelector('#sb-audio-preload') as HTMLAudioElement | null;
	if (!audio) return;

	const lang = (root.getAttribute('data-sb-lang') || 'en') as 'en' | 'ro' | 'ru';
	const labels = {
		en: {
			following: 'Following',
			follow: 'Follow',
			buffering: 'Buffering high-bitrate stream...',
			tryingBackup: 'Switching to backup mirror...',
			unavailable: 'Stream blocked — try next track or another source',
			loadingLyrics: 'Searching synced lyrics...',
			noLyrics: 'No synced lyrics found for this track.',
			instrumental: 'Instrumental / Live audio stream',
			localFilesAdded: 'Local audio added to My Music',
			playlistPrompt: 'Enter new playlist name:',
			cacheCleared: 'Cache cleared',
			liveRadio: 'LIVE · ',
		},
		ro: {
			following: 'Urmărești',
			follow: 'Urmărește',
			buffering: 'Se încarcă fluxul audio Hi-Res...',
			tryingBackup: 'Trecere la sursa de rezervă...',
			unavailable: 'Flux indisponibil — încearcă piesa următoare',
			loadingLyrics: 'Se caută versurile sincronizate...',
			noLyrics: 'Versuri indisponibile pentru această piesă.',
			instrumental: 'Instrumental / Flux radio live',
			localFilesAdded: 'Fișierele locale au fost adăugate',
			playlistPrompt: 'Numele noului playlist:',
			cacheCleared: 'Cache curățat',
			liveRadio: 'LIVE · ',
		},
		ru: {
			following: 'Подписка',
			follow: 'Подписаться',
			buffering: 'Буферизация высокого битрейта...',
			tryingBackup: 'Переключение на резервное зеркало...',
			unavailable: 'Поток недоступен — выберите другой трек или источник',
			loadingLyrics: 'Поиск синхронного текста...',
			noLyrics: 'Текст песни не найден в базе LRCLIB.',
			instrumental: 'Инструментал или прямой радиоэфир',
			localFilesAdded: 'Локальные треки добавлены в «Моя музыка»',
			playlistPrompt: 'Название нового плейлиста:',
			cacheCleared: 'Кэш очищен',
			liveRadio: 'ЭФИР · ',
		},
	}[lang];

	let prefs = loadPrefs();
	let activeView = 'artist';
	let activeArtist: MusicArtist = FEATURED_ARTISTS[0];
	let artistTracks: MusicTrack[] = [...INITIAL_WEEKND_SEED];
	let displayTracks: MusicTrack[] = [...INITIAL_WEEKND_SEED];
	let queue: MusicTrack[] = [...INITIAL_WEEKND_SEED];
	let currentTrack: MusicTrack = INITIAL_WEEKND_SEED[1]; // Highlight Blinding Lights matching mockup
	let currentIndex = 1;
	let currentLyrics: TrackLyrics = { synced: false, lines: [], plainText: '', source: '' };
	let activeLyricIdx = -1;
	let lastHealth: ProviderHealth[] = [];
	let searchAbort: AbortController | null = null;
	let searchDebounce: ReturnType<typeof setTimeout> | null = null;
	let fallbackAttemptUrls: string[] = [];
	let triedRemoteBackup = false;
	let recommendedIdx = 0;
	let recommendedPool: MusicTrack[] = [...INITIAL_WEEKND_SEED];
	let localTracks: MusicTrack[] = [];

	audio.volume = prefs.volume;

	// DOM Handles
	const searchInput = root.querySelector('#sb-search-input') as HTMLInputElement | null;
	const heroSection = root.querySelector('#sb-hero') as HTMLElement | null;
	const heroImg = root.querySelector('#sb-hero-img') as HTMLImageElement | null;
	const heroTitle = root.querySelector('#sb-hero-title') as HTMLElement | null;
	const heroListeners = root.querySelector('#sb-hero-listeners') as HTMLElement | null;
	const heroFollowBtn = root.querySelector('#sb-hero-follow') as HTMLButtonElement | null;
	const heroPlayBtn = root.querySelector('#sb-hero-play') as HTMLButtonElement | null;
	const viewToolbar = root.querySelector('#sb-view-toolbar') as HTMLElement | null;
	const viewHeading = root.querySelector('#sb-view-heading') as HTMLElement | null;
	const sourceBadgesEl = root.querySelector('#sb-source-badges') as HTMLElement | null;
	const trackListEl = root.querySelector('#sb-track-list') as HTMLElement | null;
	const panelGridEl = root.querySelector('#sb-panel-grid') as HTMLElement | null;
	const settingsPanelEl = root.querySelector('#sb-settings-panel') as HTMLElement | null;

	// Bottom Player DOM
	const playerBar = root.querySelector('#sb-player-bar') as HTMLElement | null;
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

	// Right Column DOM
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

	initParallaxEngine(root, () => prefs.parallax);

	const setStatus = (msg: string, isBusy = false) => {
		if (barStatusEl) barStatusEl.textContent = msg;
		playerBar?.classList.toggle('is-buffering', isBusy);
	};

	const isLiked = (id: string) => prefs.likedTracks.some((t) => t.id === id);

	const toggleLike = (track: MusicTrack) => {
		if (isLiked(track.id)) {
			prefs.likedTracks = prefs.likedTracks.filter((t) => t.id !== track.id);
		} else {
			prefs.likedTracks = [track, ...prefs.likedTracks].slice(0, 200);
		}
		savePrefs(prefs);
		updatePlayerChrome();
		renderTrackRows();
	};

	const updatePlayIcons = (playing: boolean) => {
		const isCurrentArtistPlaying = playing && currentTrack.artist.toLowerCase() === activeArtist.name.toLowerCase();
		playerBar?.classList.toggle('is-playing', playing);
		heroPlayBtn?.classList.toggle('is-playing', isCurrentArtistPlaying);
		if (barPlayBtn) barPlayBtn.setAttribute('aria-label', playing ? 'Pause' : 'Play');
	};

	const updatePlayerChrome = () => {
		if (barCover) barCover.src = currentTrack.coverUrl;
		if (barTitle) barTitle.textContent = currentTrack.title;
		if (barArtist) barArtist.textContent = currentTrack.artist;
		if (barQualityEl) {
			barQualityEl.textContent = currentTrack.isLive
				? `${labels.liveRadio}${currentTrack.codec}`
				: currentTrack.qualityLabel;
			barQualityEl.title = `${currentTrack.qualityLabel} · ${currentTrack.providerLabel}`;
			barQualityEl.className = `sb-quality-badge ${
				currentTrack.bitrateKbps >= 900 ? 'is-flac' : currentTrack.bitrateKbps >= 320 ? 'is-hd' : ''
			}`;
		}
		if (barLikeBtn) barLikeBtn.classList.toggle('is-liked', isLiked(currentTrack.id));
		if (barShuffleBtn) barShuffleBtn.classList.toggle('is-active', prefs.shuffle);
		if (barRepeatBtn) {
			barRepeatBtn.classList.toggle('is-active', prefs.repeat !== 'off');
			barRepeatBtn.dataset.mode = prefs.repeat;
		}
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
		if (heroListeners) {
			const topQ = artistTracks[0]?.qualityLabel || '320 kbps';
			heroListeners.textContent = `${activeArtist.monthlyListeners} · ${topQ}`;
		}
		if (heroFollowBtn) {
			const isFol = prefs.followedArtists.includes(activeArtist.id);
			heroFollowBtn.textContent = isFol ? labels.following : labels.follow;
			heroFollowBtn.classList.toggle('is-following', isFol);
		}
	};

	const renderSourceHealth = () => {
		if (!sourceBadgesEl) return;
		sourceBadgesEl.replaceChildren();
		lastHealth.forEach((h) => {
			const pill = document.createElement('span');
			pill.className = `sb-health-pill ${h.status === 'error' ? 'is-err' : 'is-ok'}`;
			pill.textContent = h.status === 'error' ? `${h.name}: off` : `${h.name}: ${h.count}`;
			sourceBadgesEl.appendChild(pill);
		});
	};

	const renderRecommended = () => {
		const candidate = recommendedPool[recommendedIdx % Math.max(1, recommendedPool.length)] || currentTrack;
		if (recCover) recCover.src = candidate.coverUrl;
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
				const badge = document.createElement('span');
				badge.className = 'sb-verified-dot';
				badge.textContent = '✓';
				nameLine.appendChild(badge);
			}
			const sub = document.createElement('div');
			sub.className = 'sb-artist-sub';
			sub.textContent = art.monthlyListeners;
			info.append(nameLine, sub);

			const more = document.createElement('span');
			more.className = 'sb-artist-more';
			more.textContent = '•••';

			row.append(img, info, more);
			const activate = () => selectArtist(art);
			row.addEventListener('click', activate);
			row.addEventListener('keydown', (e) => {
				if (e.key === 'Enter' || e.key === ' ') {
					e.preventDefault();
					activate();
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
			p.textContent = labels.instrumental;
			lyricsBody.appendChild(p);
			return;
		}
		if (currentLyrics.lines.length === 0) {
			const p = document.createElement('div');
			p.className = 'sb-lyric-empty';
			p.textContent = currentLyrics.source ? labels.noLyrics : labels.loadingLyrics;
			lyricsBody.appendChild(p);
			return;
		}

		currentLyrics.lines.forEach((line, idx) => {
			const div = document.createElement('button');
			div.type = 'button';
			div.className = `sb-lyric-line ${idx === activeLyricIdx ? 'is-active' : ''}`;
			div.textContent = line.text;
			if (line.timeSec !== null) {
				div.addEventListener('click', () => {
					if (Number.isFinite(audio.duration)) {
						audio.currentTime = line.timeSec || 0;
						if (audio.paused) audio.play().catch(() => {});
					}
				});
			}
			lyricsBody.appendChild(div);
		});
	};

	const renderTrackRows = () => {
		if (!trackListEl) return;
		trackListEl.replaceChildren();

		if (displayTracks.length === 0) {
			const empty = document.createElement('div');
			empty.className = 'sb-empty-state';
			empty.textContent = 'No tracks yet — try search or select another source.';
			trackListEl.appendChild(empty);
			return;
		}

		displayTracks.forEach((track, idx) => {
			const isActive = track.id === currentTrack.id;
			const row = document.createElement('div');
			row.className = `sb-track-row ${isActive ? 'is-active' : ''}`;
			row.setAttribute('role', 'button');
			row.setAttribute('tabindex', '0');

			const num = document.createElement('div');
			num.className = 'sb-tr-num';
			if (isActive && !audio.paused) {
				num.innerHTML = '<span class="sb-eq"><i></i><i></i><i></i></span>';
			} else {
				num.textContent = String(idx + 1);
			}

			const cover = document.createElement('img');
			cover.src = track.coverUrl;
			cover.alt = track.title;
			cover.className = 'sb-tr-cover';
			cover.loading = 'lazy';

			const info = document.createElement('div');
			info.className = 'sb-tr-info';
			const titleEl = document.createElement('div');
			titleEl.className = 'sb-tr-title';
			titleEl.textContent = track.title;
			const subEl = document.createElement('div');
			subEl.className = 'sb-tr-sub';
			subEl.textContent = `${track.artist}${track.playsLabel ? ' · ' + track.playsLabel : ''}`;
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
			likeBtn.title = 'Like';
			likeBtn.textContent = isLiked(track.id) ? '♥' : '♡';
			likeBtn.addEventListener('click', (e) => {
				e.stopPropagation();
				toggleLike(track);
			});

			const queueAddBtn = document.createElement('button');
			queueAddBtn.type = 'button';
			queueAddBtn.className = 'sb-tr-act';
			queueAddBtn.title = 'Add to queue';
			queueAddBtn.textContent = '+';
			queueAddBtn.addEventListener('click', (e) => {
				e.stopPropagation();
				if (!queue.some((q) => q.id === track.id)) {
					queue.push(track);
					setStatus(`Queued: ${track.title}`, false);
				}
			});

			row.append(num, cover, info, albumEl, qBadge, durEl, likeBtn, queueAddBtn);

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
	};

	const renderPanelCards = (mode: 'discover' | 'browse' | 'albums' | 'playlists') => {
		if (!panelGridEl) return;
		panelGridEl.replaceChildren();
		panelGridEl.hidden = false;

		if (mode === 'discover' || mode === 'browse') {
			const presets = [
				{ label: '⚡ FLAC Lossless', q: 'classical jazz piano', color: '#34d399', ids: ['archive-flac'] },
				{ label: '🌆 Synthwave 320k', q: 'synthwave retrowave', color: '#38bdf8', ids: ['audius', 'hearthis'] },
				{ label: '🎧 Deep Electronic', q: 'deep house melodic', color: '#a78bfa', ids: ['audius', 'hearthis'] },
				{ label: '🔥 Pop & R&B Hits', q: 'The Weeknd Dua Lipa', color: '#f472b6', ids: ['itunes'] },
				{ label: '🌃 Cyberpunk Bass', q: 'cyberpunk darksynth', color: '#fb923c', ids: ['hearthis', 'audius'] },
				{ label: '🎹 Ambient Study', q: 'ambient chillout', color: '#60a5fa', ids: ['archive-flac', 'audius'] },
			];
			presets.forEach((p) => {
				const btn = document.createElement('button');
				btn.type = 'button';
				btn.className = 'sb-discover-card sb-tilt';
				btn.style.setProperty('--card-accent', p.color);
				btn.innerHTML = `<div class="sb-dc-badge">Auto-Parser</div><div class="sb-dc-title">${p.label}</div>`;
				btn.addEventListener('click', () => runSearch(p.q, p.label, p.ids));
				panelGridEl.appendChild(btn);
			});
		} else if (mode === 'albums') {
			const albumsMap = new Map<string, MusicTrack>();
			[...artistTracks, ...queue].forEach((t) => {
				if (!albumsMap.has(t.album)) albumsMap.set(t.album, t);
			});
			Array.from(albumsMap.values())
				.slice(0, 8)
				.forEach((t) => {
					const card = document.createElement('button');
					card.type = 'button';
					card.className = 'sb-album-card sb-tilt';
					card.innerHTML = `<img src="${t.coverUrl}" alt="${t.album}" loading="lazy" /><div class="sb-ac-title">${t.album}</div><div class="sb-ac-sub">${t.artist} · ${t.qualityLabel}</div>`;
					card.addEventListener('click', () => playTrack(t, displayTracks));
					panelGridEl.appendChild(card);
				});
		} else if (mode === 'playlists') {
			const uploadCard = document.createElement('button');
			uploadCard.type = 'button';
			uploadCard.className = 'sb-discover-card sb-tilt';
			uploadCard.innerHTML = `<div class="sb-dc-badge">FLAC / MP3 / WAV</div><div class="sb-dc-title">＋ Load Local Audio</div>`;
			uploadCard.addEventListener('click', () => localFileInput?.click());
			panelGridEl.appendChild(uploadCard);

			prefs.playlists.forEach((pl) => {
				const plCard = document.createElement('button');
				plCard.type = 'button';
				plCard.className = 'sb-discover-card sb-tilt';
				plCard.innerHTML = `<div class="sb-dc-badge">${pl.trackIds.length} tracks</div><div class="sb-dc-title">🎵 ${pl.name}</div>`;
				plCard.addEventListener('click', () => {
					const matched = [...artistTracks, ...prefs.likedTracks, ...localTracks].filter((t) => pl.trackIds.includes(t.id));
					displayTracks = matched;
					if (viewHeading) viewHeading.textContent = pl.name;
					renderTrackRows();
				});
				panelGridEl.appendChild(plCard);
			});
		}
	};

	const renderSettingsPanel = () => {
		if (!settingsPanelEl) return;
		settingsPanelEl.hidden = false;
		settingsPanelEl.replaceChildren();

		const configs = getProviderConfigs();
		configs.forEach((cfg) => {
			const row = document.createElement('label');
			row.className = 'sb-setting-row';
			row.innerHTML = `
				<div>
					<div class="sb-set-name">${cfg.name} <span class="sb-tr-quality is-hd">${cfg.badge}</span></div>
					<div class="sb-set-desc">${cfg.description}</div>
				</div>
				<input type="checkbox" ${cfg.enabled ? 'checked' : ''} />
			`;
			const cb = row.querySelector('input') as HTMLInputElement;
			cb.addEventListener('change', () => {
				saveProviderPref(cfg.id, cb.checked);
				setStatus(`${cfg.name}: ${cb.checked ? 'ON' : 'OFF'}`);
			});
			settingsPanelEl.appendChild(row);
		});

		const parallaxRow = document.createElement('label');
		parallaxRow.className = 'sb-setting-row';
		parallaxRow.innerHTML = `
			<div>
				<div class="sb-set-name">Cursor & Scroll 3D Parallax</div>
				<div class="sb-set-desc">Smooth GPU backdrop parallax + 3D card tilt on hover.</div>
			</div>
			<input type="checkbox" ${prefs.parallax ? 'checked' : ''} />
		`;
		const pCb = parallaxRow.querySelector('input') as HTMLInputElement;
		pCb.addEventListener('change', () => {
			prefs.parallax = pCb.checked;
			savePrefs(prefs);
		});
		settingsPanelEl.appendChild(parallaxRow);

		const clearBtn = document.createElement('button');
		clearBtn.type = 'button';
		clearBtn.className = 'sb-btn-pill';
		clearBtn.textContent = '🗑 Clear Search & Lyrics Cache';
		clearBtn.addEventListener('click', () => {
			const n = clearMusicCache();
			setStatus(`${labels.cacheCleared} (${n})`);
		});
		settingsPanelEl.appendChild(clearBtn);
	};

	const preloadNextTrack = () => {
		if (!preloader || queue.length < 2) return;
		const nextIdx = (currentIndex + 1) % queue.length;
		const next = queue[nextIdx];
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
		if (sourceQueue && sourceQueue.length > 0) {
			queue = [...sourceQueue];
		}
		currentTrack = track;
		currentIndex = Math.max(0, queue.findIndex((t) => t.id === track.id));
		fallbackAttemptUrls = [...(track.fallbackStreamUrls || [])];
		triedRemoteBackup = false;

		updatePlayerChrome();
		renderTrackRows();
		applyDynamicBackdrop(root, track.coverUrl, `${track.artist}:${track.title}`);
		loadLyricsForTrack(track);

		// Hydrate curated seed stream URLs dynamically on demand
		if (!track.streamUrl) {
			setStatus(labels.buffering, true);
			const res = await searchAcrossProviders(`${track.artist} ${track.title}`, {
				providerIds: ['audius', 'itunes', 'hearthis'],
				includeArchive: false,
			});
			const match = res.tracks[0];
			if (match && match.streamUrl) {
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
				applyDynamicBackdrop(root, track.coverUrl, track.title);
				renderTrackRows();
			} else {
				setStatus(labels.unavailable, false);
				return;
			}
		}

		setStatus(labels.buffering, true);
		audio.src = track.streamUrl;
		audio.load();
		try {
			await audio.play();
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

	async function selectArtist(artist: MusicArtist): Promise<void> {
		activeArtist = artist;
		switchView('artist');
		renderHero();
		renderTopArtists();
		setStatus(`Loading ${artist.name}...`, true);
		const tracks = await resolveArtistTopTracks(artist);
		if (tracks.length > 0 && activeArtist.id === artist.id) {
			artistTracks = tracks;
			displayTracks = tracks;
			if (!tracks[0].coverUrl.startsWith('data:')) {
				activeArtist = { ...artist, avatarUrl: tracks[0].coverUrl, bannerUrl: tracks[0].coverUrl };
			}
			recommendedPool = tracks;
			renderHero();
			renderTopArtists();
			renderRecommended();
			renderTrackRows();
			applyDynamicBackdrop(root, tracks[0].coverUrl, artist.name);
		}
		setStatus('', false);
	}

	async function runSearch(query: string, heading?: string, providerIds?: string[]): Promise<void> {
		const q = query.trim();
		if (!q) return;
		if (searchAbort) searchAbort.abort();
		searchAbort = new AbortController();

		activeView = 'browse';
		root.querySelectorAll('[data-sb-nav]').forEach((el) => {
			el.classList.toggle('is-active', el.getAttribute('data-sb-nav') === 'browse');
		});
		if (heroSection) heroSection.hidden = true;
		if (viewToolbar) viewToolbar.hidden = false;
		if (viewHeading) viewHeading.textContent = heading || `Results: "${q}"`;
		if (panelGridEl) panelGridEl.hidden = true;
		if (settingsPanelEl) settingsPanelEl.hidden = true;
		setStatus(`Searching ${q}...`, true);

		const bundle = await searchAcrossProviders(q, {
			providerIds,
			signal: searchAbort.signal,
		});
		lastHealth = bundle.health;
		displayTracks = bundle.tracks;
		renderSourceHealth();
		renderTrackRows();
		setStatus(bundle.fromCache ? 'Instant cache hit' : '', false);
	}

	async function switchView(nextView: string): Promise<void> {
		activeView = nextView;
		root.querySelectorAll('[data-sb-nav]').forEach((el) => {
			el.classList.toggle('is-active', el.getAttribute('data-sb-nav') === nextView);
		});

		if (panelGridEl) panelGridEl.hidden = true;
		if (settingsPanelEl) settingsPanelEl.hidden = true;
		if (trackListEl) trackListEl.hidden = false;

		if (nextView === 'artist' || nextView === 'home') {
			if (heroSection) heroSection.hidden = false;
			if (viewToolbar) viewToolbar.hidden = true;
			displayTracks = artistTracks;
			renderHero();
			renderTrackRows();
			return;
		}

		if (heroSection) heroSection.hidden = true;
		if (viewToolbar) viewToolbar.hidden = false;

		if (nextView === 'discover') {
			if (viewHeading) viewHeading.textContent = 'Discover Hi-Res & Lossless';
			renderPanelCards('discover');
			setStatus('Loading trending 320k/FLAC...', true);
			const trend = await fetchTrendingFeed();
			lastHealth = trend.health;
			displayTracks = trend.tracks;
			renderSourceHealth();
			renderTrackRows();
			setStatus('', false);
		} else if (nextView === 'browse') {
			if (viewHeading) viewHeading.textContent = 'Browse Open Catalogs';
			renderPanelCards('browse');
			displayTracks = queue.length > 0 ? queue : artistTracks;
			renderTrackRows();
		} else if (nextView === 'liked' || nextView === 'favourites') {
			if (viewHeading) viewHeading.textContent = nextView === 'liked' ? 'Liked Songs' : 'Favourites';
			displayTracks = prefs.likedTracks;
			renderTrackRows();
		} else if (nextView === 'radio') {
			if (viewHeading) viewHeading.textContent = 'Live 320 kbps & FLAC Radio';
			setStatus('Loading live radio stations...', true);
			const stations = await fetchRadioStations();
			displayTracks = stations;
			renderTrackRows();
			setStatus('', false);
		} else if (nextView === 'albums') {
			if (viewHeading) viewHeading.textContent = 'Albums';
			renderPanelCards('albums');
			displayTracks = artistTracks;
			renderTrackRows();
		} else if (nextView === 'songs') {
			if (viewHeading) viewHeading.textContent = 'All Loaded Songs (Sorted by Bitrate)';
			displayTracks = queue.length > 0 ? queue : artistTracks;
			renderTrackRows();
		} else if (nextView === 'mymusic') {
			if (viewHeading) viewHeading.textContent = 'My Music & Local Hi-Res Files';
			renderPanelCards('playlists');
			displayTracks = [...localTracks, ...queue];
			renderTrackRows();
		} else if (nextView === 'settings' || nextView === 'about') {
			if (viewHeading) viewHeading.textContent = nextView === 'settings' ? 'Audio Sources & Settings' : 'About Soundbeats Engine';
			if (trackListEl) trackListEl.hidden = true;
			renderSettingsPanel();
		}
	}

	// Navigation Bindings
	root.querySelectorAll('[data-sb-nav]').forEach((btn) => {
		btn.addEventListener('click', () => {
			const target = btn.getAttribute('data-sb-nav') || 'artist';
			if (target === 'create-list') {
				const name = window.prompt(labels.playlistPrompt, 'Midnight Drive 320k');
				if (name && name.trim()) {
					prefs.playlists.push({
						id: 'pl-' + Date.now(),
						name: name.trim().slice(0, 48),
						trackIds: [currentTrack.id],
						createdAt: Date.now(),
					});
					savePrefs(prefs);
					switchView('mymusic');
				}
				return;
			}
			switchView(target);
		});
	});

	// Search Binding
	searchInput?.addEventListener('input', () => {
		if (searchDebounce) clearTimeout(searchDebounce);
		const val = searchInput.value.trim();
		if (!val) {
			if (activeView === 'browse') switchView('artist');
			return;
		}
		searchDebounce = setTimeout(() => runSearch(val), 340);
	});

	// Audio Element Events + Failover
	audio.addEventListener('play', () => updatePlayIcons(true));
	audio.addEventListener('pause', () => updatePlayIcons(false));
	audio.addEventListener('playing', () => setStatus('', false));
	audio.addEventListener('waiting', () => setStatus(labels.buffering, true));
	audio.addEventListener('canplay', () => setStatus('', false));

	audio.addEventListener('progress', () => {
		if (!barBufferFill || !Number.isFinite(audio.duration) || audio.duration <= 0) return;
		if (audio.buffered.length > 0) {
			const end = audio.buffered.end(audio.buffered.length - 1);
			barBufferFill.style.width = `${Math.min(100, (end / audio.duration) * 100)}%`;
		}
	});

	audio.addEventListener('timeupdate', () => {
		if (barTimeCur) barTimeCur.textContent = formatSec(audio.currentTime);
		if (barTimeTotal) barTimeTotal.textContent = currentTrack.isLive ? 'LIVE' : formatSec(audio.duration || currentTrack.durationSec);
		if (barSeek && Number.isFinite(audio.duration) && audio.duration > 0) {
			barSeek.value = String(Math.round((audio.currentTime / audio.duration) * 1000));
		}
		if (currentLyrics.synced && currentLyrics.lines.length > 0) {
			let nextIdx = -1;
			for (let i = 0; i < currentLyrics.lines.length; i += 1) {
				const t = currentLyrics.lines[i].timeSec;
				if (t !== null && t <= audio.currentTime + 0.25) nextIdx = i;
			}
			if (nextIdx !== activeLyricIdx) {
				activeLyricIdx = nextIdx;
				const lineEls = lyricsBody?.querySelectorAll('.sb-lyric-line');
				lineEls?.forEach((el, idx) => {
					const active = idx === activeLyricIdx;
					el.classList.toggle('is-active', active);
					if (active) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
				});
			}
		}
	});

	audio.addEventListener('ended', () => {
		if (prefs.repeat === 'one') {
			audio.currentTime = 0;
			audio.play().catch(() => {});
			return;
		}
		stepQueue(1);
	});

	audio.addEventListener('error', async () => {
		const nextMirror = fallbackAttemptUrls.shift();
		if (nextMirror) {
			setStatus(labels.tryingBackup, true);
			audio.src = nextMirror;
			audio.load();
			audio.play().catch(() => {});
			return;
		}
		if (!triedRemoteBackup) {
			triedRemoteBackup = true;
			setStatus(labels.tryingBackup, true);
			const res = await searchAcrossProviders(`${currentTrack.artist} ${currentTrack.title}`, {
				providerIds: ['audius', 'itunes', 'hearthis'],
				includeArchive: false,
			});
			const alt = res.tracks.find((t) => t.streamUrl && t.streamUrl !== currentTrack.streamUrl);
			if (alt) {
				audio.src = alt.streamUrl;
				audio.load();
				audio.play().catch(() => {});
				return;
			}
		}
		setStatus(labels.unavailable, false);
	});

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
		if (!audio.src) {
			playTrack(currentTrack, queue);
			return;
		}
		if (audio.paused) audio.play().catch(() => {});
		else audio.pause();
	};

	barPlayBtn?.addEventListener('click', togglePlay);
	heroPlayBtn?.addEventListener('click', () => {
		if (currentTrack.artist.toLowerCase() === activeArtist.name.toLowerCase() && audio.src) {
			togglePlay();
		} else if (artistTracks[0]) {
			playTrack(artistTracks[0], artistTracks);
		}
	});
	barPrevBtn?.addEventListener('click', () => stepQueue(-1));
	barNextBtn?.addEventListener('click', () => stepQueue(1));
	barLikeBtn?.addEventListener('click', () => toggleLike(currentTrack));
	barQueueBtn?.addEventListener('click', () => switchView('songs'));

	barShuffleBtn?.addEventListener('click', () => {
		prefs.shuffle = !prefs.shuffle;
		savePrefs(prefs);
		updatePlayerChrome();
	});

	barRepeatBtn?.addEventListener('click', () => {
		prefs.repeat = prefs.repeat === 'off' ? 'all' : prefs.repeat === 'all' ? 'one' : 'off';
		savePrefs(prefs);
		updatePlayerChrome();
	});

	barSeek?.addEventListener('input', () => {
		if (!Number.isFinite(audio.duration) || audio.duration <= 0) return;
		audio.currentTime = (Number(barSeek.value) / 1000) * audio.duration;
	});

	barVolRange?.addEventListener('input', () => {
		prefs.volume = Math.max(0, Math.min(1, Number(barVolRange.value) / 100));
		audio.volume = prefs.volume;
		audio.muted = prefs.volume === 0;
		savePrefs(prefs);
	});

	barVolBtn?.addEventListener('click', () => {
		audio.muted = !audio.muted;
		if (barVolBtn) barVolBtn.classList.toggle('is-muted', audio.muted);
	});

	heroFollowBtn?.addEventListener('click', () => {
		if (prefs.followedArtists.includes(activeArtist.id)) {
			prefs.followedArtists = prefs.followedArtists.filter((id) => id !== activeArtist.id);
		} else {
			prefs.followedArtists.push(activeArtist.id);
		}
		savePrefs(prefs);
		renderHero();
	});

	recPlayBtn?.addEventListener('click', () => {
		const candidate = recommendedPool[recommendedIdx % Math.max(1, recommendedPool.length)] || currentTrack;
		playTrack(candidate, queue);
	});

	recMoreBtn?.addEventListener('click', () => {
		recommendedIdx += 1;
		renderRecommended();
	});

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
				qualityLabel: isFlac ? 'FLAC · Local' : '320+ Local',
				providerId: 'local',
				providerLabel: 'Local Disk',
			});
		});
		setStatus(labels.localFilesAdded, false);
		switchView('mymusic');
	});

	const fallbackSvg =
		"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 240 240'%3E%3Crect width='240' height='240' rx='36' fill='%230f172a'/%3E%3Cpath d='M100 156V86l66-14v64' stroke='%23ffffff' stroke-width='10' stroke-linecap='round' stroke-linejoin='round' fill='none'/%3E%3Ccircle cx='88' cy='156' r='16' fill='%23ffffff'/%3E%3Ccircle cx='154' cy='140' r='16' fill='%23ffffff'/%3E%3C/svg%3E";

	root.addEventListener(
		'error',
		(e) => {
			const target = e.target;
			if (target instanceof HTMLImageElement && target.src !== fallbackSvg) {
				target.src = fallbackSvg;
			}
		},
		true
	);

	// Initial render + asynchronous hydration of real streams, artist avatars, and lyrics
	renderHero();
	renderTrackRows();
	renderTopArtists();
	renderRecommended();
	updatePlayerChrome();
	applyDynamicBackdrop(root, activeArtist.bannerUrl, activeArtist.name);
	loadLyricsForTrack(currentTrack);

	// Hydrate The Weeknd + Top Artists live artwork & streams in the background
	(async () => {
		const weekndTracks = await resolveArtistTopTracks(FEATURED_ARTISTS[0]);
		if (weekndTracks.length > 0) {
			artistTracks = weekndTracks;
			queue = [...weekndTracks];
			recommendedPool = weekndTracks;
			const artCover = weekndTracks.find((t) => t.coverUrl && !t.coverUrl.startsWith('data:'))?.coverUrl;
			if (artCover) {
				FEATURED_ARTISTS[0].avatarUrl = artCover;
				FEATURED_ARTISTS[0].bannerUrl = artCover;
				if (activeArtist.id === 'the-weeknd') {
					activeArtist = { ...activeArtist, avatarUrl: artCover, bannerUrl: artCover };
				}
			}
			const second = weekndTracks[1] || weekndTracks[0];
			if (!audio.src) {
				currentTrack = second;
				currentIndex = weekndTracks.indexOf(second);
				updatePlayerChrome();
				loadLyricsForTrack(currentTrack);
			}
			if (activeArtist.id === 'the-weeknd' && (activeView === 'artist' || activeView === 'home')) {
				displayTracks = weekndTracks;
				renderHero();
				renderTrackRows();
			}
			renderTopArtists();
			renderRecommended();
			applyDynamicBackdrop(root, artCover || weekndTracks[0].coverUrl, 'The Weeknd');
		}

		// Hydrate Top Artists thumbnails cleanly from Apple iTunes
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
