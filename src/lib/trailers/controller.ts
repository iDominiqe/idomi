import { INITIAL_TRAILERS_SEED, fetchTrailersBundle } from './api';
import { mountBufferOverlay, type BufferOverlayController } from './bufferOverlay';
import { mountPersonalPlayer } from './personalPlayer';
import type { HubSection, TrailerCategory, TrailerItem, TrailerSort, TrailersPrefs } from './types';

const PREFS_KEY = 'tr_prefs_v1';

function loadPrefs(): TrailersPrefs {
	try {
		const raw = localStorage.getItem(PREFS_KEY);
		if (!raw) return { watchlist: [], watched: [] };
		const parsed = JSON.parse(raw) as TrailersPrefs;
		return {
			watchlist: Array.isArray(parsed.watchlist) ? parsed.watchlist : [],
			watched: Array.isArray(parsed.watched) ? parsed.watched : [],
		};
	} catch {
		return { watchlist: [], watched: [] };
	}
}

function savePrefs(prefs: TrailersPrefs): void {
	try {
		localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
	} catch {}
}

export function mountTrailersHub(root: HTMLElement): void {
	if (root.getAttribute('data-tr-mounted') === '1') return;
	root.setAttribute('data-tr-mounted', '1');

	const lang = (root.getAttribute('data-tr-lang') || 'en') as 'en' | 'ro' | 'ru';
	const LABELS = {
		en: {
			sort: { today: 'Today ▾', popular: 'Popular ▾', newest: 'Newest ▾' },
			trending: '🔥 Upcoming & Trending',
			released: '🍿 Released Catalog',
			gridTitle: 'You might like',
			catalogTitle: 'Movies & Series by Category',
			watchlistTitle: 'Saved Watchlist',
			downloadsTitle: 'Direct HD M4V Trailers',
			historyTitle: 'Continue Watching',
			savedToast: 'Added to Watchlist',
			removedToast: 'Removed from Watchlist',
			updated: 'Updated',
			noResults: 'No matching movies found — try another category or search.',
			noMore: 'All loaded titles displayed',
			loadMore: 'Load more titles',
		},
		ro: {
			sort: { today: 'Azi ▾', popular: 'Populare ▾', newest: 'Noi ▾' },
			trending: '🔥 Premiere & În Tendințe',
			released: '🍿 Catalog Lansat',
			gridTitle: 'Ți-ar putea plăcea',
			catalogTitle: 'Filme și Seriale pe Categorii',
			watchlistTitle: 'Lista Ta',
			downloadsTitle: 'Trailere Direct HD M4V',
			historyTitle: 'Continuă Vizionarea',
			savedToast: 'Adăugat în listă',
			removedToast: 'Eliminat din listă',
			updated: 'Actualizat',
			noResults: 'Niciun titlu găsit — încearcă altă categorie.',
			noMore: 'Toate titlurile sunt afișate',
			loadMore: 'Încarcă mai multe',
		},
		ru: {
			sort: { today: 'Сегодня ▾', popular: 'Популярные ▾', newest: 'Новые ▾' },
			trending: '🔥 Ожидаемые премьеры',
			released: '🍿 Вышедшие фильмы и сериалы',
			gridTitle: 'Вам может понравиться',
			catalogTitle: 'Фильмы и сериалы по категориям',
			watchlistTitle: 'Избранное',
			downloadsTitle: 'Трейлеры для скачивания (M4V)',
			historyTitle: 'Продолжить просмотр',
			savedToast: 'Добавлено в список',
			removedToast: 'Удалено из списка',
			updated: 'Обновлено',
			noResults: 'Ничего не найдено — выберите другую категорию или запрос.',
			noMore: 'Все загруженные позиции показаны',
			loadMore: 'Загрузить ещё',
		},
	}[lang];

	let prefs = loadPrefs();
	let activeSection: HubSection = 'upcoming';
	let category: TrailerCategory = 'movies';
	let sort: TrailerSort = 'today';
	let mode: 'home' | 'watchlist' | 'downloads' | 'history' = 'home';
	let searchQuery = '';
	let currentPage = 1;
	let hasMore = false;
	let heroIndex = 0;

	let featuredList: TrailerItem[] = INITIAL_TRAILERS_SEED.slice(0, 6);
	let newList: TrailerItem[] = INITIAL_TRAILERS_SEED.slice(0, 5);
	let catalogList: TrailerItem[] = [...INITIAL_TRAILERS_SEED];

	// DOM handles
	const bgA = root.querySelector('#tr-bg-a') as HTMLElement | null;
	const browseStage = root.querySelector('#tr-browse-stage') as HTMLElement | null;
	const playerStudio = root.querySelector('#tr-player-studio') as HTMLElement | null;
	const searchInput = root.querySelector('#tr-search-input') as HTMLInputElement | null;
	const refreshBtn = root.querySelector('#tr-refresh-btn') as HTMLButtonElement | null;
	const sortBtn = root.querySelector('#tr-sort-btn') as HTMLButtonElement | null;
	const clearHistBtn = root.querySelector('#tr-clear-hist') as HTMLButtonElement | null;
	const newListEl = root.querySelector('#tr-new-list') as HTMLElement | null;
	const contListEl = root.querySelector('#tr-cont-list') as HTMLElement | null;

	const heroImg = root.querySelector('#tr-hero-img') as HTMLImageElement | null;
	const heroPills = root.querySelector('#tr-hero-pills') as HTMLElement | null;
	const heroTitle = root.querySelector('#tr-hero-title') as HTMLElement | null;
	const heroDesc = root.querySelector('#tr-hero-desc') as HTMLElement | null;
	const heroWatchBtn = root.querySelector('#tr-hero-watch') as HTMLButtonElement | null;
	const heroDlBtn = root.querySelector('#tr-hero-dl') as HTMLButtonElement | null;
	const heroDlLbl = root.querySelector('#tr-hero-dl-lbl') as HTMLElement | null;
	const heroSaveBtn = root.querySelector('#tr-hero-save') as HTMLButtonElement | null;
	const heroPrevBtn = root.querySelector('#tr-hero-prev') as HTMLButtonElement | null;
	const heroNextBtn = root.querySelector('#tr-hero-next') as HTMLButtonElement | null;

	const gridHeading = root.querySelector('#tr-grid-heading') as HTMLElement | null;
	const updatedLbl = root.querySelector('#tr-updated-lbl') as HTMLElement | null;
	const seeAllBtn = root.querySelector('#tr-see-all') as HTMLButtonElement | null;
	const posterGrid = root.querySelector('#tr-poster-grid') as HTMLElement | null;
	const loadMoreBtn = root.querySelector('#tr-load-more-btn') as HTMLButtonElement | null;

	const modalBackdrop = root.querySelector('#tr-modal-backdrop') as HTMLElement | null;
	const modalTitle = root.querySelector('#tr-modal-title') as HTMLElement | null;
	const modalClose = root.querySelector('#tr-modal-close') as HTMLButtonElement | null;
	const playerFrame = root.querySelector('#tr-player-frame') as HTMLElement | null;
	const modalBadges = root.querySelector('#tr-modal-badges') as HTMLElement | null;
	const modalDesc = root.querySelector('#tr-modal-desc') as HTMLElement | null;
	const modalSaveBtn = root.querySelector('#tr-modal-save') as HTMLButtonElement | null;
	const modalToPlayerBtn = root.querySelector('#tr-modal-to-player') as HTMLButtonElement | null;
	const modalKpLink = root.querySelector('#tr-modal-kp') as HTMLAnchorElement | null;
	const modalImdbLink = root.querySelector('#tr-modal-imdb') as HTMLAnchorElement | null;
	const modalJwLink = root.querySelector('#tr-modal-jw') as HTMLAnchorElement | null;
	const modalDlLink = root.querySelector('#tr-modal-dl') as HTMLAnchorElement | null;
	const modalSrcLink = root.querySelector('#tr-modal-src') as HTMLAnchorElement | null;
	const toastWrap = root.querySelector('#tr-toast-wrap') as HTMLElement | null;

	let activeModalItem: TrailerItem | null = null;
	let searchDebounce: ReturnType<typeof setTimeout> | null = null;
	let modalBufOverlay: BufferOverlayController | null = null;
	let modalIframeTimer: ReturnType<typeof setTimeout> | null = null;

	const showToast = (msg: string) => {
		if (!toastWrap) return;
		const el = document.createElement('div');
		el.className = 'tr-toast';
		el.textContent = msg;
		toastWrap.appendChild(el);
		setTimeout(() => el.remove(), 2600);
	};

	const personalPlayer = mountPersonalPlayer(root, lang, showToast);

	const isSaved = (id: string) => prefs.watchlist.some((w) => w.id === id);

	const toggleSaved = (item: TrailerItem) => {
		if (isSaved(item.id)) {
			prefs.watchlist = prefs.watchlist.filter((w) => w.id !== item.id);
			showToast(LABELS.removedToast);
		} else {
			prefs.watchlist = [item, ...prefs.watchlist];
			showToast(LABELS.savedToast);
		}
		savePrefs(prefs);
		renderHero();
		renderGrid();
		if (activeModalItem?.id === item.id && modalSaveBtn) {
			modalSaveBtn.classList.toggle('is-active', isSaved(item.id));
		}
	};

	const recordWatched = (item: TrailerItem, progressPct = 28) => {
		const prev = prefs.watched.find((w) => w.trailer.id === item.id);
		const nextPct = Math.max(progressPct, prev?.progressPct || 15);
		prefs.watched = [
			{ trailer: item, progressPct: Math.min(100, nextPct), updatedAt: Date.now() },
			...prefs.watched.filter((w) => w.trailer.id !== item.id),
		].slice(0, 12);
		savePrefs(prefs);
		renderContinueWatching();
	};

	const renderHero = () => {
		const list = featuredList.length > 0 ? featuredList : INITIAL_TRAILERS_SEED;
		const item = list[((heroIndex % list.length) + list.length) % list.length];
		if (!item) return;

		if (bgA) bgA.style.backgroundImage = `url("${item.backdropUrl || item.posterUrl}")`;
		if (heroImg) {
			heroImg.src = item.backdropUrl || item.posterUrl;
			heroImg.alt = item.title;
		}
		if (heroTitle) heroTitle.textContent = item.title;
		if (heroDesc) heroDesc.textContent = item.synopsis;
		if (heroPills) {
			heroPills.replaceChildren();
			const hot = document.createElement('span');
			hot.className = 'tr-pill-badge is-hot';
			hot.textContent = LABELS.trending;
			heroPills.appendChild(hot);

			const yr = document.createElement('span');
			yr.className = 'tr-pill-badge';
			yr.textContent = item.year;
			heroPills.appendChild(yr);

			item.genres.slice(0, 3).forEach((g) => {
				const b = document.createElement('span');
				b.className = 'tr-pill-badge';
				b.textContent = g;
				heroPills.appendChild(b);
			});
		}
		if (heroSaveBtn) {
			const saved = isSaved(item.id);
			heroSaveBtn.textContent = saved ? '♥' : '♡';
			heroSaveBtn.classList.toggle('is-active', saved);
		}
		if (heroDlLbl) {
			heroDlLbl.textContent = item.videoUrl ? 'Download HD' : 'Open Source';
		}
	};

	const renderNewList = () => {
		if (!newListEl) return;
		newListEl.replaceChildren();
		newList.slice(0, 6).forEach((item) => {
			const card = document.createElement('div');
			card.className = 'tr-new-card';
			card.setAttribute('role', 'button');
			card.setAttribute('tabindex', '0');

			const img = document.createElement('img');
			img.src = item.backdropUrl || item.posterUrl;
			img.alt = item.title;
			img.loading = 'lazy';
			img.decoding = 'async';

			const ov = document.createElement('div');
			ov.className = 'tr-new-overlay';
			const meta = document.createElement('div');
			meta.className = 'tr-new-meta';
			const t = document.createElement('div');
			t.className = 'tr-new-title';
			t.textContent = item.title;
			const sub = document.createElement('div');
			sub.className = 'tr-new-sub';
			sub.textContent = `${item.mainGenre} · ${item.year}`;
			meta.append(t, sub);

			const btn = document.createElement('button');
			btn.type = 'button';
			btn.className = 'tr-mini-play';
			btn.ariaLabel = `Play ${item.title}`;
			btn.textContent = '▶';

			ov.append(meta, btn);
			card.append(img, ov);
			const open = () => openPlayerModal(item);
			card.addEventListener('click', open);
			card.addEventListener('keydown', (e) => {
				if (e.key === 'Enter' || e.key === ' ') {
					e.preventDefault();
					open();
				}
			});
			newListEl.appendChild(card);
		});
	};

	const renderContinueWatching = () => {
		if (!contListEl) return;
		contListEl.replaceChildren();
		const rows =
			prefs.watched.length > 0
				? prefs.watched
				: INITIAL_TRAILERS_SEED.slice(2, 6).map((t, idx) => ({
						trailer: t,
						progressPct: [38, 62, 24, 48][idx % 4],
						updatedAt: Date.now(),
					}));

		rows.slice(0, 5).forEach((entry) => {
			const row = document.createElement('div');
			row.className = 'tr-cont-row';
			row.setAttribute('role', 'button');
			row.setAttribute('tabindex', '0');

			const img = document.createElement('img');
			img.src = entry.trailer.posterUrl;
			img.alt = entry.trailer.title;
			img.className = 'tr-cont-thumb';
			img.loading = 'lazy';

			const info = document.createElement('div');
			info.className = 'tr-cont-info';
			const title = document.createElement('div');
			title.className = 'tr-cont-title';
			title.textContent = entry.trailer.title;
			const sub = document.createElement('div');
			sub.className = 'tr-cont-sub';
			sub.textContent = `${entry.trailer.mainGenre} · ${entry.trailer.year}`;
			const bar = document.createElement('div');
			bar.className = 'tr-cont-bar';
			const fill = document.createElement('i');
			fill.style.width = `${entry.progressPct}%`;
			bar.appendChild(fill);
			info.append(title, sub, bar);

			const play = document.createElement('button');
			play.type = 'button';
			play.className = 'tr-mini-play';
			play.ariaLabel = `Resume ${entry.trailer.title}`;
			play.textContent = '▶';

			row.append(img, info, play);
			const open = () => openPlayerModal(entry.trailer);
			row.addEventListener('click', open);
			contListEl.appendChild(row);
		});
	};

	const getVisibleGridItems = (): TrailerItem[] => {
		let base: TrailerItem[] = catalogList;
		if (mode === 'watchlist') {
			base = prefs.watchlist;
		} else if (mode === 'downloads') {
			base = catalogList.filter((i) => Boolean(i.videoUrl));
		} else if (mode === 'history') {
			base = prefs.watched.map((w) => w.trailer);
		}
		const q = searchQuery.trim().toLowerCase();
		if (!q) return base;
		return base.filter(
			(item) =>
				item.title.toLowerCase().includes(q) ||
				item.genres.join(' ').toLowerCase().includes(q) ||
				item.synopsis.toLowerCase().includes(q)
		);
	};

	const renderGrid = () => {
		if (!posterGrid) return;
		posterGrid.replaceChildren();
		if (gridHeading) {
			gridHeading.textContent =
				mode === 'watchlist'
					? LABELS.watchlistTitle
					: mode === 'downloads'
						? LABELS.downloadsTitle
						: mode === 'history'
							? LABELS.historyTitle
							: activeSection === 'catalog'
								? LABELS.catalogTitle
								: LABELS.trending;
		}

		const items = getVisibleGridItems();
		if (items.length === 0) {
			const emp = document.createElement('div');
			emp.className = 'tr-empty';
			emp.textContent = LABELS.noResults;
			posterGrid.appendChild(emp);
		} else {
			items.forEach((item) => {
				const card = document.createElement('article');
				card.className = 'tr-poster-card';
				card.setAttribute('role', 'button');
				card.setAttribute('tabindex', '0');

				const img = document.createElement('img');
				img.src = item.posterUrl || item.backdropUrl;
				img.alt = item.title;
				img.className = 'tr-poster-img';
				img.loading = 'lazy';
				img.decoding = 'async';

				const top = document.createElement('div');
				top.className = 'tr-poster-top';
				const genreBadge = document.createElement('span');
				genreBadge.className = 'tr-poster-src';
				genreBadge.textContent = item.rating
					? `★ ${item.rating} · ${item.mainGenre}`
					: item.videoUrl
						? `M4V · ${item.mainGenre}`
						: `${item.year} · ${item.mainGenre}`;

				const saveBtn = document.createElement('button');
				saveBtn.type = 'button';
				saveBtn.className = `tr-poster-save ${isSaved(item.id) ? 'is-liked' : ''}`;
				saveBtn.textContent = isSaved(item.id) ? '♥' : '♡';
				saveBtn.ariaLabel = `Save ${item.title}`;
				saveBtn.addEventListener('click', (e) => {
					e.stopPropagation();
					toggleSaved(item);
				});
				top.append(genreBadge, saveBtn);

				const bottom = document.createElement('div');
				bottom.className = 'tr-poster-bottom';
				const info = document.createElement('div');
				info.className = 'tr-poster-info';
				const title = document.createElement('div');
				title.className = 'tr-poster-title';
				title.textContent = item.title;
				const desc = document.createElement('div');
				desc.className = 'tr-poster-desc';
				desc.textContent = item.synopsis;
				info.append(title, desc);

				const playBtn = document.createElement('button');
				playBtn.type = 'button';
				playBtn.className = 'tr-poster-play';
				playBtn.ariaLabel = `Watch ${item.title}`;
				playBtn.textContent = '▶';
				bottom.append(info, playBtn);

				card.append(img, top, bottom);
				const open = () => openPlayerModal(item);
				card.addEventListener('click', open);
				card.addEventListener('keydown', (e) => {
					if (e.key === 'Enter' || e.key === ' ') {
						e.preventDefault();
						open();
					}
				});
				posterGrid.appendChild(card);
			});
		}

		if (loadMoreBtn) {
			const canLoad = mode === 'home' && hasMore;
			loadMoreBtn.disabled = !canLoad;
			loadMoreBtn.textContent = canLoad ? LABELS.loadMore : LABELS.noMore;
		}
	};

	const openPlayerModal = (item: TrailerItem) => {
		if (!modalBackdrop || !playerFrame) return;
		activeModalItem = item;
		recordWatched(item, 35);
		if (bgA) bgA.style.backgroundImage = `url("${item.backdropUrl || item.posterUrl}")`;

		if (modalTitle) modalTitle.textContent = `${item.title} (${item.year})`;
		if (modalDesc) modalDesc.textContent = item.synopsis;
		if (modalBadges) {
			modalBadges.replaceChildren();
			item.genres.slice(0, 4).forEach((g) => {
				const b = document.createElement('span');
				b.className = 'tr-pill-badge';
				b.textContent = g;
				modalBadges.appendChild(b);
			});
		}
		if (modalSaveBtn) {
			modalSaveBtn.classList.toggle('is-active', isSaved(item.id));
		}
		if (modalKpLink) {
			modalKpLink.href = `https://www.kinopoisk.ru/index.php?kp_query=${encodeURIComponent(item.title)}`;
		}
		if (modalImdbLink) {
			modalImdbLink.href = item.imdbId
				? `https://www.imdb.com/title/${encodeURIComponent(item.imdbId)}/`
				: `https://www.imdb.com/find/?q=${encodeURIComponent(item.title)}`;
		}
		if (modalJwLink) {
			const jwPrefix = lang === 'ru' ? 'https://www.justwatch.com/ru/поиск?q=' : 'https://www.justwatch.com/us/search?q=';
			modalJwLink.href = `${jwPrefix}${encodeURIComponent(item.title)}`;
		}
		if (modalDlLink) {
			if (item.videoUrl) {
				modalDlLink.hidden = false;
				modalDlLink.href = item.videoUrl;
			} else {
				modalDlLink.hidden = true;
			}
		}
		if (modalSrcLink) {
			const href = item.sourceUrl || (item.youtubeId ? `https://www.youtube.com/watch?v=${item.youtubeId}` : item.videoUrl);
			if (href) {
				modalSrcLink.hidden = false;
				modalSrcLink.href = href;
			} else {
				modalSrcLink.hidden = true;
			}
		}

		if (modalIframeTimer) {
			clearTimeout(modalIframeTimer);
			modalIframeTimer = null;
		}
		modalBufOverlay?.destroy();
		modalBufOverlay = null;
		playerFrame.replaceChildren();
		if (item.videoUrl && !item.youtubeId) {
			const vid = document.createElement('video');
			vid.controls = true;
			vid.autoplay = true;
			vid.playsInline = true;
			vid.src = item.videoUrl;
			vid.addEventListener('timeupdate', () => {
				if (vid.duration > 0) {
					const pct = Math.round((vid.currentTime / vid.duration) * 100);
					if (pct > 10 && pct % 10 === 0) recordWatched(item, pct);
				}
			});
			playerFrame.appendChild(vid);
			modalBufOverlay = mountBufferOverlay(playerFrame, lang);
			modalBufOverlay.bindVideoEvents(vid);
			modalBufOverlay.show(
				lang === 'ru' ? 'Буферизация видео...' : lang === 'ro' ? 'Buffering video...' : 'Buffering video...',
				14
			);
		} else if (item.youtubeId) {
			const ifr = document.createElement('iframe');
			ifr.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(item.youtubeId)}?autoplay=1&rel=0`;
			ifr.title = item.title;
			ifr.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen';
			ifr.allowFullscreen = true;
			playerFrame.appendChild(ifr);
			modalBufOverlay = mountBufferOverlay(playerFrame, lang);
			modalBufOverlay.show(
				lang === 'ru' ? 'Загрузка плеера...' : lang === 'ro' ? 'Încărcare player...' : 'Loading player...',
				35
			);
			const activeOverlay = modalBufOverlay;
			ifr.addEventListener(
				'load',
				() => {
					if (modalIframeTimer) {
						clearTimeout(modalIframeTimer);
						modalIframeTimer = null;
					}
					activeOverlay.completeAndHide();
				},
				{ once: true }
			);
			modalIframeTimer = setTimeout(() => {
				activeOverlay.completeAndHide();
				modalIframeTimer = null;
			}, 2200);
		} else {
			const card = document.createElement('div');
			card.style.cssText =
				'width:100%;height:100%;position:relative;display:flex;align-items:center;justify-content:center;padding:20px;background:#0c0e18;text-align:center;';
			const bg = document.createElement('img');
			bg.src = item.backdropUrl || item.posterUrl;
			bg.alt = item.title;
			bg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0.35;filter:blur(6px);';
			const overlay = document.createElement('div');
			overlay.style.cssText = 'position:relative;z-index:2;display:flex;flex-direction:column;gap:10px;align-items:center;';
			const ytSearch = document.createElement('a');
			ytSearch.href = `https://www.youtube.com/results?search_query=${encodeURIComponent(`${item.title} ${item.year} official trailer`)}`;
			ytSearch.target = '_blank';
			ytSearch.rel = 'noopener noreferrer';
			ytSearch.className = 'tr-btn-watch';
			ytSearch.textContent = `▶ Official Trailer Search (${item.title})`;
			overlay.appendChild(ytSearch);
			card.append(bg, overlay);
			playerFrame.appendChild(card);
		}

		modalBackdrop.hidden = false;
	};

	const closeModal = () => {
		if (!modalBackdrop || !playerFrame) return;
		modalBackdrop.hidden = true;
		if (modalIframeTimer) {
			clearTimeout(modalIframeTimer);
			modalIframeTimer = null;
		}
		modalBufOverlay?.destroy();
		modalBufOverlay = null;
		const vid = playerFrame.querySelector('video');
		if (vid) {
			vid.pause();
			vid.removeAttribute('src');
			vid.load();
		}
		playerFrame.replaceChildren();
		activeModalItem = null;
	};

	async function loadFeed(page = 1, forceRefresh = false): Promise<void> {
		if (activeSection === 'player') return;
		refreshBtn?.classList.add('is-loading');
		try {
			const bundle = await fetchTrailersBundle({
				section: activeSection,
				category,
				sort,
				query: searchQuery,
				page,
				forceRefresh,
			});
			currentPage = page;
			hasMore = bundle.hasMore;
			if (page === 1) {
				featuredList = bundle.featured;
				newList = bundle.newTrailers;
				catalogList = bundle.grid;
				heroIndex = 0;
			} else {
				const seenIds = new Set(catalogList.map((i) => i.id));
				const appended = bundle.grid.filter((i) => !seenIds.has(i.id));
				catalogList = [...catalogList, ...appended];
				if (appended.length === 0) hasMore = false;
			}
			if (updatedLbl) {
				const clock = new Date(bundle.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
				updatedLbl.textContent = `${LABELS.updated} ${clock}`;
			}
			renderHero();
			renderNewList();
			renderGrid();
		} finally {
			refreshBtn?.classList.remove('is-loading');
		}
	}

	const switchSection = (nextSec: HubSection) => {
		activeSection = nextSec;
		mode = 'home';
		root.querySelectorAll('[data-tr-section]').forEach((el) => {
			el.classList.toggle('is-active', el.getAttribute('data-tr-section') === nextSec);
		});
		if (browseStage) browseStage.hidden = nextSec === 'player';
		if (playerStudio) playerStudio.hidden = nextSec !== 'player';
		if (nextSec !== 'player') loadFeed(1, false);
	};

	root.querySelectorAll('[data-tr-section]').forEach((btn) => {
		btn.addEventListener('click', () => {
			const sec = (btn.getAttribute('data-tr-section') || 'upcoming') as HubSection;
			switchSection(sec);
		});
	});

	modalToPlayerBtn?.addEventListener('click', () => {
		const target = activeModalItem;
		closeModal();
		switchSection('player');
		if (target) personalPlayer.openWithTitleHint(`${target.title} (${target.year})`);
	});

	// Category Tabs
	root.querySelectorAll('[data-tr-cat]').forEach((btn) => {
		btn.addEventListener('click', () => {
			category = (btn.getAttribute('data-tr-cat') || 'movies') as TrailerCategory;
			if (activeSection === 'player') switchSection('catalog');
			mode = 'home';
			root.querySelectorAll('[data-tr-cat]').forEach((el) => {
				el.classList.toggle('is-active', el === btn);
			});
			root.querySelectorAll('[data-tr-mode]').forEach((el) => {
				el.classList.toggle('is-active', el.getAttribute('data-tr-mode') === 'home');
			});
			loadFeed(1, false);
		});
	});

	// Rail / Mobile Mode Tabs
	root.querySelectorAll('button[data-tr-mode]').forEach((btn) => {
		btn.addEventListener('click', () => {
			const nextMode = (btn.getAttribute('data-tr-mode') || 'home') as typeof mode;
			if (activeSection === 'player') switchSection('catalog');
			mode = nextMode;
			root.querySelectorAll('button[data-tr-mode]').forEach((el) => {
				el.classList.toggle('is-active', el.getAttribute('data-tr-mode') === nextMode);
			});
			renderGrid();
		});
	});

	// Search Filter + TVMaze Live Catalog Search
	searchInput?.addEventListener('input', () => {
		if (searchDebounce) clearTimeout(searchDebounce);
		searchDebounce = setTimeout(() => {
			searchQuery = searchInput.value;
			if (activeSection === 'catalog' && searchQuery.trim().length >= 2) {
				loadFeed(1, false);
			} else {
				renderGrid();
			}
		}, 260);
	});

	// Sort Toggle
	sortBtn?.addEventListener('click', () => {
		const order: TrailerSort[] = ['today', 'popular', 'newest'];
		sort = order[(order.indexOf(sort) + 1) % order.length];
		sortBtn.textContent = LABELS.sort[sort];
		loadFeed(1, false);
	});

	// Hero Controls
	heroPrevBtn?.addEventListener('click', () => {
		heroIndex -= 1;
		renderHero();
	});
	heroNextBtn?.addEventListener('click', () => {
		heroIndex += 1;
		renderHero();
	});
	heroWatchBtn?.addEventListener('click', () => {
		const list = featuredList.length > 0 ? featuredList : INITIAL_TRAILERS_SEED;
		const item = list[((heroIndex % list.length) + list.length) % list.length];
		if (item) openPlayerModal(item);
	});
	heroDlBtn?.addEventListener('click', () => {
		const list = featuredList.length > 0 ? featuredList : INITIAL_TRAILERS_SEED;
		const item = list[((heroIndex % list.length) + list.length) % list.length];
		if (!item) return;
		const target = item.videoUrl || item.sourceUrl || (item.youtubeId ? `https://www.youtube.com/watch?v=${item.youtubeId}` : '');
		if (target) window.open(target, '_blank', 'noopener,noreferrer');
	});
	heroSaveBtn?.addEventListener('click', () => {
		const list = featuredList.length > 0 ? featuredList : INITIAL_TRAILERS_SEED;
		const item = list[((heroIndex % list.length) + list.length) % list.length];
		if (item) toggleSaved(item);
	});

	// Refresh + Pagination + Modal + Keyboard
	refreshBtn?.addEventListener('click', () => loadFeed(1, true));
	loadMoreBtn?.addEventListener('click', () => {
		if (hasMore) loadFeed(currentPage + 1, false);
	});
	seeAllBtn?.addEventListener('click', () => {
		mode = 'home';
		searchQuery = '';
		if (searchInput) searchInput.value = '';
		renderGrid();
	});
	clearHistBtn?.addEventListener('click', () => {
		prefs.watched = [];
		savePrefs(prefs);
		renderContinueWatching();
	});

	modalClose?.addEventListener('click', closeModal);
	modalBackdrop?.addEventListener('click', (e) => {
		if (e.target === modalBackdrop) closeModal();
	});
	modalSaveBtn?.addEventListener('click', () => {
		if (activeModalItem) toggleSaved(activeModalItem);
	});
	document.addEventListener('keydown', (e) => {
		if (e.key === 'Escape' && modalBackdrop && !modalBackdrop.hidden) closeModal();
	});

	// Instant Initial Seed Render + Live Hydration
	renderHero();
	renderNewList();
	renderContinueWatching();
	renderGrid();
	loadFeed(1, false);
}
