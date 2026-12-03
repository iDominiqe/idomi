/* eslint-disable @typescript-eslint/no-explicit-any */

declare global {
	interface Window {
		WebTorrent?: any;
		Hls?: any;
	}
}

export interface DemoTorrent {
	title: string;
	subtitle: string;
	magnet: string;
}

export const DEMO_OPEN_TORRENTS: DemoTorrent[] = [
	{
		title: 'Sintel (Blender Open Movie · CC-BY)',
		subtitle: 'HD 1080p MP4 · WebRTC + WebSeed · ~129 MB',
		magnet:
			'magnet:?xt=urn:btih:08ada5a7a6183aae1e09d831df6748d566095a10&dn=Sintel&tr=wss%3A%2F%2Ftracker.openwebtorrent.com&tr=wss%3A%2F%2Ftracker.btorrent.xyz&tr=wss%3A%2F%2Ftracker.webtorrent.dev&ws=https%3A%2F%2Fwebtorrent.io%2Ftorrents%2F',
	},
	{
		title: 'Cosmos Laundromat (Blender · CC-BY)',
		subtitle: 'HD 1080p MP4 · WebRTC + WebSeed · Open Cinema',
		magnet:
			'magnet:?xt=urn:btih:c9e15763f722f23e98a29decdfae341b98d53056&dn=Cosmos+Laundromat&tr=wss%3A%2F%2Ftracker.openwebtorrent.com&tr=wss%3A%2F%2Ftracker.btorrent.xyz&tr=wss%3A%2F%2Ftracker.webtorrent.dev&ws=https%3A%2F%2Fwebtorrent.io%2Ftorrents%2F',
	},
];

const WEBTORRENT_CDN = 'https://cdn.jsdelivr.net/npm/webtorrent@1.9.7/webtorrent.min.js';
const HLS_CDN = 'https://cdn.jsdelivr.net/npm/hls.js@1.5.17/dist/hls.min.js';
const JELLYFIN_CFG_KEY = 'tr_jellyfin_cfg_v1';

const loadedScripts = new Map<string, Promise<void>>();

function loadScriptOnce(src: string, check: () => boolean): Promise<void> {
	if (check()) return Promise.resolve();
	const existing = loadedScripts.get(src);
	if (existing) return existing;
	const p = new Promise<void>((resolve, reject) => {
		const s = document.createElement('script');
		s.src = src;
		s.async = true;
		s.crossOrigin = 'anonymous';
		s.onload = () => resolve();
		s.onerror = () => reject(new Error(`Failed to load ${src}`));
		document.head.appendChild(s);
	});
	loadedScripts.set(src, p);
	return p;
}

function formatBytesSpeed(bytesPerSec: number): string {
	if (!Number.isFinite(bytesPerSec) || bytesPerSec <= 0) return '0 KB/s';
	if (bytesPerSec >= 1024 * 1024) return `${(bytesPerSec / (1024 * 1024)).toFixed(2)} MB/s`;
	return `${Math.round(bytesPerSec / 1024)} KB/s`;
}

function srtToVtt(srtText: string): string {
	const cleaned = srtText.replace(/\r+/g, '').replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, '$1.$2');
	return `WEBVTT\n\n${cleaned}`;
}

export interface PersonalPlayerHandle {
	openWithTitleHint: (title: string) => void;
	stopAll: () => void;
}

export function mountPersonalPlayer(
	root: HTMLElement,
	lang: 'en' | 'ro' | 'ru',
	showToast: (msg: string) => void
): PersonalPlayerHandle {
	const L = {
		en: {
			ready: 'Player ready — choose P2P Torrent, Local File / HLS, or Jellyfin',
			loadingWt: 'Loading WebTorrent P2P engine...',
			connectingPeers: 'Connecting to WebRTC peers & trackers...',
			streaming: 'Streaming via P2P Swarm',
			stopped: 'Torrent stream stopped',
			peers: 'Peers',
			speed: 'Speed',
			progress: 'Buffer',
			downloadReady: 'Download Ready File',
			noVideoInTorrent: 'No playable MP4/WebM/MKV file found in torrent.',
			localLoaded: 'Local file loaded',
			subLoaded: 'Subtitles attached',
			hlsLoaded: 'HLS / Direct stream started',
			jfNeedUrl: 'Enter Jellyfin server URL and API token',
			jfConnected: 'Connected to Jellyfin',
			jfErr: 'Jellyfin connection failed (check CORS & token)',
		},
		ro: {
			ready: 'Player pregătit — alege P2P Torrent, Fișier / HLS sau Jellyfin',
			loadingWt: 'Încărcare motor WebTorrent P2P...',
			connectingPeers: 'Conectare la peers WebRTC...',
			streaming: 'Streaming P2P activ',
			stopped: 'Torrent oprit',
			peers: 'Peers',
			speed: 'Viteză',
			progress: 'Progres',
			downloadReady: 'Descarcă fișierul',
			noVideoInTorrent: 'Niciun fișier MP4/WebM găsit în torrent.',
			localLoaded: 'Fișier local încărcat',
			subLoaded: 'Subtitrare atașată',
			hlsLoaded: 'Stream HLS / Direct pornit',
			jfNeedUrl: 'Introdu URL Jellyfin și API Token',
			jfConnected: 'Conectat la Jellyfin',
			jfErr: 'Eroare Jellyfin (verifică CORS și token)',
		},
		ru: {
			ready: 'Плеер готов — выберите P2P Torrent, Локальный файл / HLS или Jellyfin',
			loadingWt: 'Загрузка P2P-движка WebTorrent...',
			connectingPeers: 'Поиск WebRTC-пиров и трекеров...',
			streaming: 'Идёт P2P-поток',
			stopped: 'Торрент-раздача остановлена',
			peers: 'Пиры',
			speed: 'Скорость',
			progress: 'Загружено',
			downloadReady: 'Скачать готовый файл',
			noVideoInTorrent: 'В раздаче не найдено видеофайлов MP4/WebM/MKV.',
			localLoaded: 'Локальное видео открыто',
			subLoaded: 'Субтитры подключены',
			hlsLoaded: 'Поток HLS / MP4 запущен',
			jfNeedUrl: 'Укажите URL сервера Jellyfin и API Token',
			jfConnected: 'Библиотека Jellyfin загружена',
			jfErr: 'Не удалось подключиться к Jellyfin (проверьте CORS и токен)',
		},
	}[lang];

	const videoEl = root.querySelector('#tr-custom-video') as HTMLVideoElement | null;
	const hintBadge = root.querySelector('#tr-player-hint') as HTMLElement | null;

	// Torrent controls
	const magnetInput = root.querySelector('#tr-magnet-input') as HTMLInputElement | null;
	const magnetPlayBtn = root.querySelector('#tr-magnet-play') as HTMLButtonElement | null;
	const torrentFileInput = root.querySelector('#tr-torrent-file') as HTMLInputElement | null;
	const torrentStopBtn = root.querySelector('#tr-torrent-stop') as HTMLButtonElement | null;
	const torrentFilesSel = root.querySelector('#tr-torrent-files') as HTMLSelectElement | null;
	const p2pStatsEl = root.querySelector('#tr-p2p-stats') as HTMLElement | null;
	const p2pBarFill = root.querySelector('#tr-p2p-bar') as HTMLElement | null;
	const p2pSaveLink = root.querySelector('#tr-p2p-save') as HTMLAnchorElement | null;
	const demoWrap = root.querySelector('#tr-demo-torrents') as HTMLElement | null;

	// Local / HLS / Direct controls
	const localVideoInput = root.querySelector('#tr-local-video') as HTMLInputElement | null;
	const subFileInput = root.querySelector('#tr-sub-file') as HTMLInputElement | null;
	const streamUrlInput = root.querySelector('#tr-stream-url') as HTMLInputElement | null;
	const streamPlayBtn = root.querySelector('#tr-stream-play') as HTMLButtonElement | null;

	// Jellyfin controls
	const jfUrlInput = root.querySelector('#tr-jf-url') as HTMLInputElement | null;
	const jfTokenInput = root.querySelector('#tr-jf-token') as HTMLInputElement | null;
	const jfConnectBtn = root.querySelector('#tr-jf-connect') as HTMLButtonElement | null;
	const jfGridEl = root.querySelector('#tr-jf-grid') as HTMLElement | null;

	let wtClient: any = null;
	let activeTorrent: any = null;
	let statsTimer: ReturnType<typeof setInterval> | null = null;
	let hlsInstance: any = null;
	let activeObjectUrls: string[] = [];

	// Hydrate saved Jellyfin config
	try {
		const saved = localStorage.getItem(JELLYFIN_CFG_KEY);
		if (saved) {
			const parsed = JSON.parse(saved) as { url?: string; token?: string };
			if (jfUrlInput && parsed.url) jfUrlInput.value = parsed.url;
			if (jfTokenInput && parsed.token) jfTokenInput.value = parsed.token;
		}
	} catch {}

	// Render sub-tabs switching
	root.querySelectorAll('[data-tr-ptab]').forEach((btn) => {
		btn.addEventListener('click', () => {
			const tab = btn.getAttribute('data-tr-ptab') || 'torrent';
			root.querySelectorAll('[data-tr-ptab]').forEach((el) => {
				el.classList.toggle('is-active', el === btn);
			});
			root.querySelectorAll('[data-tr-ppane]').forEach((pane) => {
				(pane as HTMLElement).hidden = pane.getAttribute('data-tr-ppane') !== tab;
			});
		});
	});

	const updateStats = (statusText: string, pct = 0, peers = 0, downSpeed = 0) => {
		if (p2pStatsEl) {
			p2pStatsEl.textContent = `${statusText} · ${L.peers}: ${peers} · ${L.speed}: ${formatBytesSpeed(downSpeed)} · ${L.progress}: ${pct.toFixed(1)}%`;
		}
		if (p2pBarFill) {
			p2pBarFill.style.width = `${Math.max(0, Math.min(100, pct))}%`;
		}
	};

	const cleanupMedia = () => {
		if (hlsInstance) {
			try {
				hlsInstance.destroy();
			} catch {}
			hlsInstance = null;
		}
		activeObjectUrls.forEach((u) => URL.revokeObjectURL(u));
		activeObjectUrls = [];
		if (videoEl) {
			videoEl.pause();
			videoEl.removeAttribute('src');
			videoEl.load();
		}
	};

	const stopTorrent = () => {
		if (statsTimer) {
			clearInterval(statsTimer);
			statsTimer = null;
		}
		if (activeTorrent) {
			try {
				activeTorrent.destroy();
			} catch {}
			activeTorrent = null;
		}
		if (torrentFilesSel) {
			torrentFilesSel.hidden = true;
			torrentFilesSel.replaceChildren();
		}
		if (p2pSaveLink) {
			p2pSaveLink.hidden = true;
			p2pSaveLink.href = '#';
		}
		updateStats(L.stopped, 0, 0, 0);
	};

	const playTorrentFile = (file: any) => {
		if (!videoEl || !file) return;
		cleanupMedia();
		updateStats(`${L.streaming}: ${file.name}`, (activeTorrent?.progress || 0) * 100, activeTorrent?.numPeers || 0, activeTorrent?.downloadSpeed || 0);

		try {
			file.renderTo(
				videoEl,
				{ autoplay: true, controls: true },
				(err: Error | null) => {
					if (err) {
						file.getBlobURL((blobErr: Error | null, url: string) => {
							if (!blobErr && url && videoEl) {
								videoEl.src = url;
								videoEl.play().catch(() => {});
							}
						});
					}
				}
			);
		} catch {
			file.getBlobURL((blobErr: Error | null, url: string) => {
				if (!blobErr && url && videoEl) {
					videoEl.src = url;
					videoEl.play().catch(() => {});
				}
			});
		}

		if (p2pSaveLink) {
			p2pSaveLink.hidden = true;
			if (activeTorrent?.progress >= 0.99) {
				file.getBlobURL((err: Error | null, url: string) => {
					if (!err && url && p2pSaveLink) {
						p2pSaveLink.href = url;
						p2pSaveLink.download = file.name;
						p2pSaveLink.textContent = `⬇ ${L.downloadReady} (${file.name})`;
						p2pSaveLink.hidden = false;
					}
				});
			}
		}
	};

	const startTorrent = async (source: string | File) => {
		stopTorrent();
		updateStats(L.loadingWt, 0, 0, 0);

		try {
			await loadScriptOnce(WEBTORRENT_CDN, () => typeof window.WebTorrent === 'function');
			if (!wtClient) {
				wtClient = new window.WebTorrent();
				wtClient.on('error', (err: Error) => {
					updateStats(`P2P Error: ${err?.message || 'tracker blocked'}`, 0, 0, 0);
				});
			}

			updateStats(L.connectingPeers, 0, 0, 0);
			activeTorrent = wtClient.add(source, (torrent: any) => {
				const playable = (torrent.files || []).filter((f: any) =>
					/\.(mp4|webm|m4v|mov|mkv|ogg)$/i.test(f.name || '')
				);
				if (playable.length === 0) {
					updateStats(L.noVideoInTorrent, 0, torrent.numPeers || 0, 0);
					showToast(L.noVideoInTorrent);
					return;
				}

				// Pick largest video file automatically (skips sample clips)
				playable.sort((a: any, b: any) => (b.length || 0) - (a.length || 0));
				if (torrentFilesSel && playable.length > 1) {
					torrentFilesSel.hidden = false;
					torrentFilesSel.replaceChildren();
					playable.forEach((f: any, idx: number) => {
						const opt = document.createElement('option');
						opt.value = String(idx);
						opt.textContent = `${f.name} (${Math.round((f.length || 0) / (1024 * 1024))} MB)`;
						torrentFilesSel.appendChild(opt);
					});
					torrentFilesSel.onchange = () => {
						const chosen = playable[Number(torrentFilesSel.value) || 0];
						if (chosen) playTorrentFile(chosen);
					};
				}

				const best = playable[0];
				playTorrentFile(best);

				if (statsTimer) clearInterval(statsTimer);
				statsTimer = setInterval(() => {
					if (!activeTorrent) return;
					const pct = (activeTorrent.progress || 0) * 100;
					updateStats(
						`${L.streaming}: ${best.name}`,
						pct,
						activeTorrent.numPeers || 0,
						activeTorrent.downloadSpeed || 0
					);
					if (pct >= 99.9 && p2pSaveLink && p2pSaveLink.hidden) {
						best.getBlobURL((err: Error | null, url: string) => {
							if (!err && url && p2pSaveLink) {
								p2pSaveLink.href = url;
								p2pSaveLink.download = best.name;
								p2pSaveLink.textContent = `⬇ ${L.downloadReady}`;
								p2pSaveLink.hidden = false;
							}
						});
					}
				}, 900);
			});

			activeTorrent?.on?.('error', (err: Error) => {
				updateStats(`Torrent error: ${err?.message || 'failed'}`, 0, 0, 0);
			});
		} catch (err) {
			updateStats(`WebTorrent load failed: ${err instanceof Error ? err.message : 'network error'}`, 0, 0, 0);
		}
	};

	// Populate Open-Source Demo Torrents
	if (demoWrap) {
		demoWrap.replaceChildren();
		DEMO_OPEN_TORRENTS.forEach((demo) => {
			const btn = document.createElement('button');
			btn.type = 'button';
			btn.className = 'tr-demo-pill';
			btn.innerHTML = `<strong>🧲 ${demo.title}</strong><span>${demo.subtitle}</span>`;
			btn.addEventListener('click', () => {
				if (magnetInput) magnetInput.value = demo.magnet;
				startTorrent(demo.magnet);
			});
			demoWrap.appendChild(btn);
		});
	}

	magnetPlayBtn?.addEventListener('click', () => {
		const raw = magnetInput?.value.trim() || '';
		if (!raw) {
			showToast('Paste a magnet:? link or pick a Demo stream');
			return;
		}
		startTorrent(raw);
	});

	torrentFileInput?.addEventListener('change', () => {
		const file = torrentFileInput.files?.[0];
		if (file) startTorrent(file);
	});

	torrentStopBtn?.addEventListener('click', () => {
		stopTorrent();
		cleanupMedia();
	});

	// Local Video + Subtitle Track
	localVideoInput?.addEventListener('change', () => {
		const file = localVideoInput.files?.[0];
		if (!file || !videoEl) return;
		stopTorrent();
		cleanupMedia();
		const url = URL.createObjectURL(file);
		activeObjectUrls.push(url);
		videoEl.src = url;
		videoEl.play().catch(() => {});
		showToast(`${L.localLoaded}: ${file.name}`);
	});

	subFileInput?.addEventListener('change', async () => {
		const file = subFileInput.files?.[0];
		if (!file || !videoEl) return;
		const text = await file.text();
		const vtt = file.name.toLowerCase().endsWith('.srt') ? srtToVtt(text) : text;
		const blobUrl = URL.createObjectURL(new Blob([vtt], { type: 'text/vtt' }));
		activeObjectUrls.push(blobUrl);
		videoEl.querySelectorAll('track').forEach((t) => t.remove());
		const track = document.createElement('track');
		track.kind = 'subtitles';
		track.label = file.name;
		track.srclang = lang;
		track.default = true;
		track.src = blobUrl;
		videoEl.appendChild(track);
		showToast(`${L.subLoaded}: ${file.name}`);
	});

	// Direct Stream / HLS (.m3u8) / TorrServer HTTP URL
	const playDirectStream = async (url: string) => {
		if (!videoEl || !url) return;
		stopTorrent();
		cleanupMedia();
		if (url.toLowerCase().includes('.m3u8') && !videoEl.canPlayType('application/vnd.apple.mpegurl')) {
			await loadScriptOnce(HLS_CDN, () => typeof window.Hls === 'function');
			if (window.Hls?.isSupported?.()) {
				hlsInstance = new window.Hls();
				hlsInstance.loadSource(url);
				hlsInstance.attachMedia(videoEl);
				hlsInstance.on(window.Hls.Events.MANIFEST_PARSED, () => {
					videoEl.play().catch(() => {});
				});
				showToast(L.hlsLoaded);
				return;
			}
		}
		videoEl.src = url;
		videoEl.play().catch(() => {});
		showToast(L.hlsLoaded);
	};

	streamPlayBtn?.addEventListener('click', () => {
		const url = streamUrlInput?.value.trim() || '';
		if (url) playDirectStream(url);
	});

	// Personal Jellyfin Server Browser
	jfConnectBtn?.addEventListener('click', async () => {
		const baseUrl = (jfUrlInput?.value.trim() || '').replace(/\/+$/, '');
		const token = jfTokenInput?.value.trim() || '';
		if (!baseUrl || !token) {
			showToast(L.jfNeedUrl);
			return;
		}
		try {
			localStorage.setItem(JELLYFIN_CFG_KEY, JSON.stringify({ url: baseUrl, token }));
			const apiUrl = `${baseUrl}/Items?IncludeItemTypes=Movie,Episode&Recursive=true&SortBy=DateCreated&SortOrder=Descending&Limit=24&Fields=Overview&api_key=${encodeURIComponent(token)}`;
			const res = await fetch(apiUrl);
			if (!res.ok) throw new Error(`HTTP ${res.status}`);
			const json = await res.json();
			const items = (json?.Items || []) as Array<{ Id: string; Name: string; ProductionYear?: number }>;
			if (jfGridEl) {
				jfGridEl.replaceChildren();
				items.forEach((it) => {
					const btn = document.createElement('button');
					btn.type = 'button';
					btn.className = 'tr-jf-item';
					const poster = `${baseUrl}/Items/${it.Id}/Images/Primary?maxWidth=260&api_key=${encodeURIComponent(token)}`;
					btn.innerHTML = `<img src="${poster}" alt="${it.Name}" loading="lazy" /><span>${it.Name}${it.ProductionYear ? ` (${it.ProductionYear})` : ''}</span>`;
					btn.addEventListener('click', () => {
						const stream = `${baseUrl}/Videos/${it.Id}/stream?static=true&api_key=${encodeURIComponent(token)}`;
						playDirectStream(stream);
					});
					jfGridEl.appendChild(btn);
				});
			}
			showToast(`${L.jfConnected} (${items.length})`);
		} catch {
			showToast(L.jfErr);
		}
	});

	updateStats(L.ready, 0, 0, 0);

	return {
		openWithTitleHint(title: string) {
			if (hintBadge) {
				hintBadge.hidden = !title;
				hintBadge.textContent = title ? `🎬 Selected: ${title}` : '';
			}
		},
		stopAll() {
			stopTorrent();
			cleanupMedia();
		},
	};
}
