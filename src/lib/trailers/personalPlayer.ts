/* eslint-disable @typescript-eslint/no-explicit-any */
import { mountBufferOverlay, type BufferOverlayController } from './bufferOverlay';
import { startTurboWebSeedPump, type TurboPumpHandle } from './turboWebSeed';

declare global {
	interface Window {
		WebTorrent?: any;
		Hls?: any;
		webtor?: any[];
	}
}

type TorrentEngine = 'turbo' | 'webtor' | 'torrserver';

export interface DemoTorrent {
	title: string;
	subtitle: string;
	magnet: string;
	torrentUrl?: string;
	webSeedMp4Url?: string;
	webmFallbackUrl?: string;
}

const LIVE_WSS_TRACKERS = [
	'wss://tracker.openwebtorrent.com',
	'wss://tracker.webtorrent.dev',
	'wss://tracker.novage.com.ua',
];

const DEAD_WSS_TRACKERS = [
	'wss://tracker.btorrent.xyz',
	'wss://tracker.fastcast.nz',
	'wss://tracker.files.fm:7073/announce',
];

export const DEMO_OPEN_TORRENTS: DemoTorrent[] = [
	{
		title: 'Sintel (Blender Open Movie · CC-BY)',
		subtitle: 'HD 1080p MP4 · 10x Multi-Stream + P2P · 129 MB',
		torrentUrl: 'https://webtorrent.io/torrents/sintel.torrent',
		webSeedMp4Url: 'https://webtorrent.io/torrents/Sintel/Sintel.mp4?stream=1',
		webmFallbackUrl:
			'https://upload.wikimedia.org/wikipedia/commons/transcoded/f/f1/Sintel_movie_4K.webm/Sintel_movie_4K.webm.480p.vp9.webm',
		magnet:
			'magnet:?xt=urn:btih:08ada5a7a6183aae1e09d831df6748d566095a10&dn=Sintel&tr=wss%3A%2F%2Ftracker.openwebtorrent.com&tr=wss%3A%2F%2Ftracker.webtorrent.dev&tr=wss%3A%2F%2Ftracker.novage.com.ua&ws=https%3A%2F%2Fwebtorrent.io%2Ftorrents%2F',
	},
	{
		title: 'Cosmos Laundromat (Blender · CC-BY)',
		subtitle: 'HD 1080p MP4 · 10x Multi-Stream + P2P · 220 MB',
		torrentUrl: 'https://webtorrent.io/torrents/cosmos-laundromat.torrent',
		webSeedMp4Url: 'https://webtorrent.io/torrents/Cosmos%20Laundromat/Cosmos%20Laundromat.mp4?stream=1',
		webmFallbackUrl:
			'https://upload.wikimedia.org/wikipedia/commons/transcoded/3/36/Cosmos_Laundromat_-_First_Cycle_-_Official_Blender_Foundation_release.webm/Cosmos_Laundromat_-_First_Cycle_-_Official_Blender_Foundation_release.webm.480p.vp9.webm',
		magnet:
			'magnet:?xt=urn:btih:c9e15763f722f23e98a29decdfae341b98d53056&dn=Cosmos+Laundromat&tr=wss%3A%2F%2Ftracker.openwebtorrent.com&tr=wss%3A%2F%2Ftracker.webtorrent.dev&tr=wss%3A%2F%2Ftracker.novage.com.ua&ws=https%3A%2F%2Fwebtorrent.io%2Ftorrents%2F',
	},
	{
		title: 'Big Buck Bunny (Blender · CC-BY)',
		subtitle: 'HD 1080p MP4 · 10x Multi-Stream + P2P · 276 MB',
		torrentUrl: 'https://webtorrent.io/torrents/big-buck-bunny.torrent',
		webSeedMp4Url: 'https://webtorrent.io/torrents/Big%20Buck%20Bunny/Big%20Buck%20Bunny.mp4?stream=1',
		webmFallbackUrl:
			'https://upload.wikimedia.org/wikipedia/commons/transcoded/c/c0/Big_Buck_Bunny_4K.webm/Big_Buck_Bunny_4K.webm.480p.vp9.webm',
		magnet:
			'magnet:?xt=urn:btih:dd8255ecdc7ca55fb0bbf81323d87062db1f6d1c&dn=Big+Buck+Bunny&tr=wss%3A%2F%2Ftracker.openwebtorrent.com&tr=wss%3A%2F%2Ftracker.webtorrent.dev&tr=wss%3A%2F%2Ftracker.novage.com.ua&ws=https%3A%2F%2Fwebtorrent.io%2Ftorrents%2F',
	},
];

// WebTorrent v2 (ESM, ~216 KB vs 895 KB for v1) + same-origin stream Service Worker + 10-lane Turbo WebSeed pump
const WEBTORRENT_ESM = 'https://cdn.jsdelivr.net/npm/webtorrent@2.5.10/dist/webtorrent.min.js';
const WEBTOR_SDK_CDN = 'https://cdn.jsdelivr.net/npm/@webtor/embed-sdk-js@0.2.19/dist/index.min.js';
const HLS_CDN = 'https://cdn.jsdelivr.net/npm/hls.js@1.5.17/dist/hls.min.js';
const JELLYFIN_CFG_KEY = 'tr_jellyfin_cfg_v1';
const TORRSERVER_CFG_KEY = 'tr_torrserver_url_v1';
const WT_SW_PATH = '/webtorrent-sw.js';

let wtModulePromise: Promise<any> | null = null;

function loadWebTorrentClass(): Promise<any> {
	if (!wtModulePromise) {
		wtModulePromise = import(/* @vite-ignore */ WEBTORRENT_ESM)
			.then((m: any) => m.default || m)
			.catch((err) => {
				wtModulePromise = null;
				throw err;
			});
	}
	return wtModulePromise;
}

async function registerStreamWorker(): Promise<ServiceWorkerRegistration | null> {
	if (!('serviceWorker' in navigator)) return null;
	try {
		const reg = await navigator.serviceWorker.register(WT_SW_PATH, { scope: '/' });
		const worker = reg.active || reg.waiting || reg.installing;
		if (worker && worker.state !== 'activated') {
			await new Promise<void>((resolve) => {
				const t = setTimeout(resolve, 4000);
				worker.addEventListener('statechange', () => {
					if (worker.state === 'activated') {
						clearTimeout(t);
						resolve();
					}
				});
			});
		}
		if (!navigator.serviceWorker.controller) {
			await new Promise<void>((resolve) => {
				const t = setTimeout(resolve, 3000);
				navigator.serviceWorker.addEventListener(
					'controllerchange',
					() => {
						clearTimeout(t);
						resolve();
					},
					{ once: true }
				);
			});
		}
		return reg.active ? reg : null;
	} catch {
		return null;
	}
}

async function fileToObjectUrl(file: any): Promise<string> {
	if (typeof file.blob === 'function') {
		const blob: Blob = await file.blob();
		return URL.createObjectURL(blob);
	}
	return new Promise<string>((resolve, reject) => {
		if (typeof file.getBlobURL !== 'function') return reject(new Error('blob unsupported'));
		file.getBlobURL((err: Error | null, url: string) => (err ? reject(err) : resolve(url)));
	});
}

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

function formatMb(bytes: number): string {
	if (!Number.isFinite(bytes) || bytes <= 0) return '0 MB';
	if (bytes >= 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
	return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function srtToVtt(srtText: string): string {
	const cleaned = srtText.replace(/\r+/g, '').replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, '$1.$2');
	return `WEBVTT\n\n${cleaned}`;
}

function normalizeMagnet(raw: string): string {
	if (!raw.startsWith('magnet:?')) return raw;
	const qIndex = raw.indexOf('?');
	const query = qIndex >= 0 ? raw.slice(qIndex + 1) : '';
	const parts = query.split('&').filter(Boolean);
	const deadHosts = DEAD_WSS_TRACKERS.map((d) => d.replace(/^wss?:\/\//i, '').toLowerCase());
	const kept: string[] = [];
	const presentTrackers = new Set<string>();

	for (const part of parts) {
		const eqIdx = part.indexOf('=');
		if (eqIdx === -1) {
			kept.push(part);
			continue;
		}
		const key = part.slice(0, eqIdx).toLowerCase();
		const val = part.slice(eqIdx + 1);
		if (key === 'tr') {
			let decoded = val;
			try {
				decoded = decodeURIComponent(val);
			} catch {}
			const low = decoded.toLowerCase();
			if (deadHosts.some((host) => low.includes(host))) {
				continue;
			}
			presentTrackers.add(low);
		}
		kept.push(part);
	}

	for (const tr of LIVE_WSS_TRACKERS) {
		if (!presentTrackers.has(tr.toLowerCase())) {
			kept.push(`tr=${encodeURIComponent(tr)}`);
		}
	}

	return `magnet:?${kept.join('&')}`;
}

function findBytesIndex(haystack: Uint8Array, needle: Uint8Array): number {
	outer: for (let i = 0; i <= haystack.length - needle.length; i++) {
		for (let j = 0; j < needle.length; j++) {
			if (haystack[i + j] !== needle[j]) continue outer;
		}
		return i;
	}
	return -1;
}

function sanitizeTorrentBuffer(buf: Uint8Array): Uint8Array {
	const marker = new TextEncoder().encode('4:infod');
	const infoIdx = findBytesIndex(buf, marker);
	if (infoIdx <= 0) return buf;

	const prefixBytes = buf.slice(0, infoIdx);
	const tailBytes = buf.slice(infoIdx);
	let prefixStr = '';
	for (let i = 0; i < prefixBytes.length; i++) {
		prefixStr += String.fromCharCode(prefixBytes[i]);
	}

	const replacement = '28:wss://tracker.webtorrent.dev';
	const deadBencoded = [
		'26:wss://tracker.btorrent.xyz',
		'25:wss://tracker.fastcast.nz',
		'36:wss://tracker.files.fm:7073/announce',
	];
	for (const dead of deadBencoded) {
		if (prefixStr.includes(dead)) {
			prefixStr = prefixStr.split(dead).join(replacement);
		}
	}

	const newPrefix = new Uint8Array(prefixStr.length);
	for (let i = 0; i < prefixStr.length; i++) {
		newPrefix[i] = prefixStr.charCodeAt(i) & 0xff;
	}

	const merged = new Uint8Array(newPrefix.length + tailBytes.length);
	merged.set(newPrefix, 0);
	merged.set(tailBytes, newPrefix.length);
	return merged;
}

async function prepareCleanTorrentInput(source: string | File): Promise<string | Uint8Array> {
	if (typeof source === 'string' && /^https?:\/\/.+\.torrent(\?.*)?$/i.test(source)) {
		const res = await fetch(source);
		if (!res.ok) throw new Error(`HTTP ${res.status}`);
		const raw = new Uint8Array(await res.arrayBuffer());
		return sanitizeTorrentBuffer(raw);
	}
	if (source instanceof File) {
		const raw = new Uint8Array(await source.arrayBuffer());
		return sanitizeTorrentBuffer(raw);
	}
	if (typeof source === 'string') {
		return normalizeMagnet(source);
	}
	return source;
}

function selectOnlyDisjointVideoFile(torrent: any, file: any): void {
	if (!torrent || !file) return;
	try {
		const pieceLen = torrent.pieceLength || 262144;
		const startPiece =
			typeof file._startPiece === 'number'
				? file._startPiece
				: Math.floor((file.offset || 0) / pieceLen);
		const endPiece =
			typeof file._endPiece === 'number'
				? file._endPiece
				: Math.floor(((file.offset || 0) + (file.length || 1) - 1) / pieceLen);

		(torrent.files || []).forEach((f: any) => {
			if (f === file) return;
			const fStart =
				typeof f._startPiece === 'number' ? f._startPiece : Math.floor((f.offset || 0) / pieceLen);
			const fEnd =
				typeof f._endPiece === 'number'
					? f._endPiece
					: Math.floor(((f.offset || 0) + (f.length || 1) - 1) / pieceLen);
			if (fEnd < startPiece || fStart > endPiece) {
				f.deselect?.();
			}
		});

		file.select?.();
		if (endPiece >= startPiece) {
			torrent.critical?.(startPiece, Math.min(endPiece, startPiece + 10));
			torrent.critical?.(Math.max(startPiece, endPiece - 7), endPiece);
		}
	} catch {}
}

function ensureAutoPlay(v: HTMLVideoElement): void {
	const attempt = () => {
		if (!(v.currentSrc || v.getAttribute('src'))) return;
		v.play().catch(() => {
			v.muted = true;
			v.play().catch(() => {});
		});
	};
	if (v.readyState >= 3) {
		attempt();
	} else {
		v.addEventListener('canplay', attempt, { once: true });
	}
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
			ready: 'Player ready — choose Turbo P2P, Webtor (UDP/DHT), TorrServer, File / HLS, or Jellyfin',
			loadingWt: 'Loading Turbo P2P engine...',
			connectingPeers: 'Connecting to WebRTC peers & WebSeeds...',
			bufferingStream: 'Buffering movie stream...',
			streaming: 'Streaming Turbo P2P',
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
			pasteMagnetPrompt: 'Paste a magnet:? link or pick a Demo stream first',
			torrServerConnecting: 'Streaming via TorrServer (1 Gbps UDP/TCP)...',
			torrServerOffline:
				'TorrServer is unreachable at that URL — start TorrServer locally or switch to Webtor (UDP/DHT).',
			webtorLoading: 'Starting Webtor UDP/DHT player...',
			webtorActive: 'Webtor UDP/DHT stream active — supports all magnets & MKV/AC3',
			webtorErr: 'Failed to load Webtor SDK',
			webtorNeedMagnet: 'Webtor engine requires a magnet:? link',
			noWebRtcPeersTip:
				'No WebRTC peers found yet — this magnet likely uses desktop UDP/TCP seeders. Switch to 🌐 Webtor (UDP/DHT) or ⚡ TorrServer!',
		},
		ro: {
			ready: 'Player pregătit — alege Turbo P2P, Webtor (UDP/DHT), TorrServer, Fișier / HLS sau Jellyfin',
			loadingWt: 'Încărcare motor Turbo P2P...',
			connectingPeers: 'Conectare la peers WebRTC & WebSeeds...',
			bufferingStream: 'Buffering film...',
			streaming: 'Streaming Turbo P2P',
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
			pasteMagnetPrompt: 'Lipește mai întâi un link magnet:? sau alege un Demo',
			torrServerConnecting: 'Conectare la TorrServer (1 Gbps UDP/TCP)...',
			torrServerOffline:
				'TorrServer nu răspunde la acest URL — pornește TorrServer local sau comută la Webtor (UDP/DHT).',
			webtorLoading: 'Pornire player Webtor UDP/DHT...',
			webtorActive: 'Stream Webtor UDP/DHT activ — suportă orice magnet și MKV/AC3',
			webtorErr: 'Eroare la încărcarea Webtor SDK',
			webtorNeedMagnet: 'Motorul Webtor necesită un link magnet:?',
			noWebRtcPeersTip:
				'Niciun peer WebRTC găsit încă — acest magnet folosește probabil seederi UDP/TCP. Comută la 🌐 Webtor sau ⚡ TorrServer!',
		},
		ru: {
			ready: 'Плеер готов — выберите Turbo P2P, Webtor (UDP/DHT), TorrServer, Файл / HLS или Jellyfin',
			loadingWt: 'Загрузка Turbo P2P-движка...',
			connectingPeers: 'Поиск WebRTC-пиров и WebSeed-каналов...',
			bufferingStream: 'Буферизация фильма...',
			streaming: 'Идёт Turbo P2P-поток',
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
			pasteMagnetPrompt: 'Сначала вставьте magnet-ссылку или выберите демо-фильм',
			torrServerConnecting: 'Подключение к TorrServer (до 1 Gbps UDP/TCP)...',
			torrServerOffline:
				'TorrServer недоступен по указанному адресу — запустите TorrServer или переключитесь на 🌐 Webtor (UDP/DHT).',
			webtorLoading: 'Запуск плеера Webtor UDP/DHT...',
			webtorActive: 'Webtor UDP/DHT поток активен — поддержка любых magnet и MKV/AC3',
			webtorErr: 'Не удалось загрузить Webtor SDK',
			webtorNeedMagnet: 'Для движка Webtor нужна magnet-ссылка',
			noWebRtcPeersTip:
				'WebRTC-пиры не найдены — похоже, эта раздача только на обычных UDP/TCP пирах. Переключитесь на 🌐 Webtor (UDP/DHT) или ⚡ TorrServer!',
		},
	}[lang];

	const videoEl = root.querySelector('#tr-custom-video') as HTMLVideoElement | null;
	const webtorHost = root.querySelector('#tr-webtor-host') as HTMLElement | null;
	const studioFrame = root.querySelector('#tr-player-studio .tr-player-frame') as HTMLElement | null;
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
	const tsCfgEl = root.querySelector('#tr-ts-cfg') as HTMLElement | null;
	const tsUrlInput = root.querySelector('#tr-ts-url') as HTMLInputElement | null;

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

	let activeEngine: TorrentEngine = 'turbo';
	let wtClient: any = null;
	let wtClientPromise: Promise<any> | null = null;
	let swStreamingReady = false;
	let activeTorrent: any = null;
	let activeTorrentFile: any = null;
	let activeTurboPump: TurboPumpHandle | null = null;
	let usingBlobFallback = false;
	let statsTimer: ReturnType<typeof setInterval> | null = null;
	let metaCreepTimer: ReturnType<typeof setInterval> | null = null;
	let renderWatchdog: ReturnType<typeof setTimeout> | null = null;
	let noPeersTimer: ReturnType<typeof setTimeout> | null = null;
	let webtorTimer: ReturnType<typeof setTimeout> | null = null;
	let destroyWaitPromise: Promise<void> | null = null;
	let hlsInstance: any = null;
	let activeObjectUrls: string[] = [];

	// Pre-register Service Worker early so /webtorrent/* streams work on first click
	setTimeout(() => {
		registerStreamWorker()
			.then((reg) => {
				if (reg && navigator.serviceWorker.controller) {
					swStreamingReady = true;
				}
			})
			.catch(() => {});
	}, 300);

	const bufOverlay: BufferOverlayController | null = studioFrame
		? mountBufferOverlay(studioFrame, lang)
		: null;

	const getDynamicTelemetry = (): string => {
		if (!activeTorrent) return '';
		const currentSpeed = Math.max(activeTorrent.downloadSpeed || 0, activeTurboPump?.getSpeed() || 0);
		const speedStr = formatBytesSpeed(currentSpeed);
		const peers = activeTorrent.numPeers || 0;
		const filePct = ((activeTorrent.progress || 0) * 100).toFixed(1);
		return `⚡ ${speedStr} · 👥 ${peers} · ${L.progress}: ${filePct}%`;
	};

	if (bufOverlay && videoEl) {
		bufOverlay.bindVideoEvents(videoEl, getDynamicTelemetry);
	}

	// Hydrate saved Jellyfin & TorrServer configs
	try {
		const saved = localStorage.getItem(JELLYFIN_CFG_KEY);
		if (saved) {
			const parsed = JSON.parse(saved) as { url?: string; token?: string };
			if (jfUrlInput && parsed.url) jfUrlInput.value = parsed.url;
			if (jfTokenInput && parsed.token) jfTokenInput.value = parsed.token;
		}
		const savedTs = localStorage.getItem(TORRSERVER_CFG_KEY);
		if (savedTs && tsUrlInput) tsUrlInput.value = savedTs;
	} catch {}

	tsUrlInput?.addEventListener('change', () => {
		try {
			localStorage.setItem(TORRSERVER_CFG_KEY, tsUrlInput.value.trim() || 'http://127.0.0.1:8090');
		} catch {}
	});

	// Render engine selector pills
	root.querySelectorAll('[data-tr-engine]').forEach((btn) => {
		btn.addEventListener('click', () => {
			activeEngine = (btn.getAttribute('data-tr-engine') || 'turbo') as TorrentEngine;
			root.querySelectorAll('[data-tr-engine]').forEach((el) => {
				el.classList.toggle('is-active', el === btn);
			});
			if (tsCfgEl) tsCfgEl.hidden = activeEngine !== 'torrserver';
		});
	});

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

	const updateStats = (
		statusText: string,
		pct = 0,
		peers = 0,
		downSpeed = 0,
		downloadedBytes?: number,
		totalBytes?: number
	) => {
		if (p2pStatsEl) {
			const sizePart =
				typeof totalBytes === 'number' && totalBytes > 0
					? ` · ${formatMb(downloadedBytes || 0)} / ${formatMb(totalBytes)}`
					: '';
			p2pStatsEl.textContent = `${statusText} · ${L.peers}: ${peers} · ${L.speed}: ${formatBytesSpeed(downSpeed)} · ${L.progress}: ${pct.toFixed(1)}%${sizePart}`;
		}
		if (p2pBarFill) {
			p2pBarFill.style.width = `${Math.max(0, Math.min(100, pct))}%`;
			p2pBarFill.classList.toggle('is-active', downSpeed > 0 && pct < 99.9);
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
		if (webtorHost) {
			webtorHost.replaceChildren();
			webtorHost.hidden = true;
		}
		if (videoEl) {
			videoEl.hidden = false;
			videoEl.pause();
			videoEl.removeAttribute('src');
			videoEl.load();
		}
	};

	const stopTorrent = () => {
		if (metaCreepTimer) {
			clearInterval(metaCreepTimer);
			metaCreepTimer = null;
		}
		if (statsTimer) {
			clearInterval(statsTimer);
			statsTimer = null;
		}
		if (renderWatchdog) {
			clearTimeout(renderWatchdog);
			renderWatchdog = null;
		}
		if (noPeersTimer) {
			clearTimeout(noPeersTimer);
			noPeersTimer = null;
		}
		if (webtorTimer) {
			clearTimeout(webtorTimer);
			webtorTimer = null;
		}
		if (activeTurboPump) {
			activeTurboPump.stop();
			activeTurboPump = null;
		}

		const dyingTorrent = activeTorrent;
		activeTorrent = null;
		activeTorrentFile = null;
		usingBlobFallback = false;

		cleanupMedia();

		if (dyingTorrent) {
			try {
				dyingTorrent.removeAllListeners?.('error');
				dyingTorrent.on?.('error', () => {});
			} catch {}
			destroyWaitPromise = new Promise<void>((resolve) => {
				setTimeout(() => {
					try {
						dyingTorrent.destroy?.({ destroyStore: true }, () => resolve());
					} catch {
						resolve();
					}
					setTimeout(resolve, 600);
				}, 120);
			});
		}

		if (torrentFilesSel) {
			torrentFilesSel.hidden = true;
			torrentFilesSel.replaceChildren();
		}
		if (p2pSaveLink) {
			p2pSaveLink.hidden = true;
			p2pSaveLink.href = '#';
		}
		bufOverlay?.hideImmediate();
		updateStats(L.stopped, 0, 0, 0);
	};

	const playTorrentFile = (file: any, fallbackDirectUrl?: string, demoWebmUrl?: string) => {
		if (!videoEl || !file) return;
		if (renderWatchdog) {
			clearTimeout(renderWatchdog);
			renderWatchdog = null;
		}
		activeTorrentFile = file;
		usingBlobFallback = false;
		cleanupMedia();
		selectOnlyDisjointVideoFile(activeTorrent, file);

		// Launch 10-lane parallel HTTP Range accelerator alongside WebTorrent P2P swarm
		if (activeTurboPump) {
			activeTurboPump.stop();
			activeTurboPump = null;
		}
		activeTurboPump = startTurboWebSeedPump(activeTorrent, file, () =>
			videoEl && videoEl.duration > 0 ? videoEl.currentTime / videoEl.duration : 0
		);

		const pct = (activeTorrent?.progress || 0) * 100;
		const peers = activeTorrent?.numPeers || 0;
		const speed = Math.max(activeTorrent?.downloadSpeed || 0, activeTurboPump?.getSpeed() || 0);
		updateStats(`${L.streaming}: ${file.name}`, pct, peers, speed, activeTorrent?.downloaded, file.length);
		bufOverlay?.show(L.bufferingStream, Math.max(28, Math.round(pct)), getDynamicTelemetry());

		const browserSupportsH264 = Boolean(videoEl.canPlayType('video/mp4; codecs="avc1.42E01E"'));

		const attachBlobWhenDone = () => {
			usingBlobFallback = true;
			const owner = activeTorrent;
			const apply = () => {
				if (activeTorrentFile !== file || !videoEl) return;
				fileToObjectUrl(file)
					.then((url) => {
						if (activeTorrentFile !== file || !videoEl) return;
						activeObjectUrls.push(url);
						videoEl.src = url;
						ensureAutoPlay(videoEl);
					})
					.catch(() => {});
			};
			if (owner?.done) apply();
			else owner?.once?.('done', apply);
		};

		if (!browserSupportsH264 && /\.(mp4|m4v)$/i.test(file.name || '') && demoWebmUrl) {
			// Open-source Chromium build lacks proprietary H.264 decoder: play VP9 WebM while Turbo P2P downloads torrent at full speed
			usingBlobFallback = true;
			videoEl.src = demoWebmUrl;
			ensureAutoPlay(videoEl);
		} else if (swStreamingReady && typeof file.streamTo === 'function') {
			try {
				file.streamTo(videoEl);
				ensureAutoPlay(videoEl);
			} catch {
				if (fallbackDirectUrl) {
					usingBlobFallback = true;
					videoEl.src = fallbackDirectUrl;
					ensureAutoPlay(videoEl);
				} else {
					attachBlobWhenDone();
				}
			}
		} else if (fallbackDirectUrl) {
			usingBlobFallback = true;
			videoEl.src = fallbackDirectUrl;
			ensureAutoPlay(videoEl);
		} else {
			attachBlobWhenDone();
		}

		if (fallbackDirectUrl && swStreamingReady && !usingBlobFallback) {
			renderWatchdog = setTimeout(() => {
				renderWatchdog = null;
				if (!videoEl || activeTorrentFile !== file) return;
				if (videoEl.readyState < 2) {
					usingBlobFallback = true;
					cleanupMedia();
					bufOverlay?.show(L.bufferingStream, 88, getDynamicTelemetry());
					videoEl.src = fallbackDirectUrl;
					ensureAutoPlay(videoEl);
				}
			}, 9000);
		}

		if (p2pSaveLink) {
			p2pSaveLink.hidden = true;
		}
	};

	const startTorrent = async (source: string | File, fallbackDirectUrl?: string, demoWebmUrl?: string) => {
		stopTorrent();
		updateStats(L.loadingWt, 0, 0, 0);
		bufOverlay?.show(L.loadingWt, 8);

		try {
			const [preparedSource] = await Promise.all([
				prepareCleanTorrentInput(source),
				destroyWaitPromise || Promise.resolve(),
			]);
			destroyWaitPromise = null;

			if (!wtClientPromise) {
				wtClientPromise = (async () => {
					const [WebTorrentCls, reg] = await Promise.all([loadWebTorrentClass(), registerStreamWorker()]);
					const client = new WebTorrentCls({
						maxConns: 160,
						enableWebSeeds: false,
						tracker: {
							rtcConfig: {
								iceServers: [
									{ urls: 'stun:stun.cloudflare.com:3478' },
									{ urls: 'stun:stun.l.google.com:19302' },
									{ urls: 'stun:stun1.l.google.com:19302' },
								],
							},
						},
					});
					client.on('error', (err: Error) => {
						updateStats(`P2P Error: ${err?.message || 'tracker blocked'}`, 0, 0, 0);
						bufOverlay?.hideImmediate();
					});
					if (reg && navigator.serviceWorker.controller) {
						try {
							client.createServer({ controller: reg });
							swStreamingReady = true;
						} catch {
							swStreamingReady = false;
						}
					}
					return client;
				})().catch((err) => {
					wtClientPromise = null;
					throw err;
				});
			}
			wtClient = await wtClientPromise;

			// Ensure SW server exists if controller became ready asynchronously
			if (!swStreamingReady && navigator.serviceWorker?.controller && wtClient) {
				try {
					const reg = await navigator.serviceWorker.getRegistration('/');
					if (reg?.active) {
						wtClient.createServer({ controller: reg });
						swStreamingReady = true;
					}
				} catch {}
			}

			updateStats(L.connectingPeers, 0, 0, 0);
			let waitPct = 18;
			bufOverlay?.show(L.connectingPeers, waitPct);
			metaCreepTimer = setInterval(() => {
				if (!activeTorrent || activeTorrentFile) {
					if (metaCreepTimer) {
						clearInterval(metaCreepTimer);
						metaCreepTimer = null;
					}
					return;
				}
				waitPct = Math.min(26, waitPct + 1);
				bufOverlay?.show(
					L.connectingPeers,
					waitPct,
					`👥 ${activeTorrent.numPeers || 0} · ⚡ ${formatBytesSpeed(activeTorrent.downloadSpeed || 0)}`
				);
			}, 450);

			noPeersTimer = setTimeout(() => {
				if (!activeTorrent) return;
				const hasWebSeeds = Array.isArray(activeTorrent.urlList) && activeTorrent.urlList.length > 0;
				if ((activeTorrent.numPeers || 0) === 0 && !hasWebSeeds && (activeTorrent.downloaded || 0) === 0) {
					showToast(L.noWebRtcPeersTip);
				}
			}, 9000);

			activeTorrent = wtClient.add(
				preparedSource,
				{ announce: LIVE_WSS_TRACKERS, strategy: 'sequential', destroyStoreOnDestroy: true },
				(torrent: any) => {
					if (metaCreepTimer) {
						clearInterval(metaCreepTimer);
						metaCreepTimer = null;
					}
					const playable = (torrent.files || []).filter((f: any) =>
						/\.(mp4|webm|m4v|mov|mkv|ogg)$/i.test(f.name || '')
					);
					if (playable.length === 0) {
						updateStats(L.noVideoInTorrent, 0, torrent.numPeers || 0, 0);
						bufOverlay?.hideImmediate();
						showToast(L.noVideoInTorrent);
						return;
					}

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
							const chosenIdx = Number(torrentFilesSel.value) || 0;
							const chosen = playable[chosenIdx];
							if (chosen) {
								playTorrentFile(
									chosen,
									chosenIdx === 0 ? fallbackDirectUrl : undefined,
									chosenIdx === 0 ? demoWebmUrl : undefined
								);
							}
						};
					}

					const best = playable[0];
					playTorrentFile(best, fallbackDirectUrl, demoWebmUrl);

					if (statsTimer) clearInterval(statsTimer);
					statsTimer = setInterval(() => {
						if (!activeTorrent || !activeTorrentFile) return;
						const currentFile = activeTorrentFile;
						const pct = (activeTorrent.progress || 0) * 100;
						const peers = activeTorrent.numPeers || 0;
						const speed = Math.max(activeTorrent.downloadSpeed || 0, activeTurboPump?.getSpeed() || 0);

						updateStats(
							`${L.streaming}: ${currentFile.name}`,
							pct,
							peers,
							speed,
							activeTorrent.downloaded,
							currentFile.length || activeTorrent.length
						);

						// Adaptive strategy: switch WebRTC swarm from sequential -> rarest once playback starts + prioritize lookahead window
						if (videoEl && videoEl.readyState >= 3) {
							if (activeTorrent.strategy !== 'rarest') {
								activeTorrent.strategy = 'rarest';
							}
							if (videoEl.duration > 0) {
								const pieceLen = activeTorrent.pieceLength || 262144;
								const sPiece =
									typeof currentFile._startPiece === 'number'
										? currentFile._startPiece
										: Math.floor((currentFile.offset || 0) / pieceLen);
								const ePiece =
									typeof currentFile._endPiece === 'number'
										? currentFile._endPiece
										: Math.floor(((currentFile.offset || 0) + (currentFile.length || 1) - 1) / pieceLen);
								const curPiece = sPiece + Math.floor((ePiece - sPiece) * (videoEl.currentTime / videoEl.duration));
								activeTorrent.critical?.(curPiece, Math.min(ePiece, curPiece + 14));
							}
						}

						if (videoEl && videoEl.readyState < 3) {
							if (usingBlobFallback) {
								if (bufOverlay?.isVisible()) bufOverlay.setMeta(getDynamicTelemetry());
							} else {
								const startThresholdBytes = Math.min(
									Math.max((currentFile.length || 0) * 0.025, 1.5 * 1024 * 1024),
									5 * 1024 * 1024
								);
								const bufPct = Math.min(98, 28 + ((activeTorrent.downloaded || 0) / startThresholdBytes) * 70);
								bufOverlay?.show(L.bufferingStream, bufPct, getDynamicTelemetry());
							}
						} else if (videoEl && videoEl.readyState >= 3 && bufOverlay?.isVisible()) {
							bufOverlay.completeAndHide();
						}

						if (pct >= 99.9 && p2pSaveLink && p2pSaveLink.hidden && !p2pSaveLink.dataset.pending) {
							p2pSaveLink.dataset.pending = '1';
							fileToObjectUrl(currentFile)
								.then((url) => {
									activeObjectUrls.push(url);
									p2pSaveLink.href = url;
									p2pSaveLink.download = currentFile.name;
									p2pSaveLink.textContent = `⬇ ${L.downloadReady}`;
									p2pSaveLink.hidden = false;
								})
								.catch(() => {})
								.finally(() => {
									delete p2pSaveLink.dataset.pending;
								});
						}
					}, 400);
				}
			);

			activeTorrent?.on?.('error', (err: Error) => {
				updateStats(`Torrent error: ${err?.message || 'failed'}`, 0, 0, 0);
				bufOverlay?.hideImmediate();
			});
		} catch (err) {
			bufOverlay?.hideImmediate();
			updateStats(`WebTorrent load failed: ${err instanceof Error ? err.message : 'network error'}`, 0, 0, 0);
		}
	};

	const startWebtorEngine = async (magnetRaw: string) => {
		const cleanMagnet = normalizeMagnet(magnetRaw.trim());
		if (!cleanMagnet.startsWith('magnet:?')) {
			showToast(L.webtorNeedMagnet);
			return;
		}
		stopTorrent();
		if (videoEl) videoEl.hidden = true;
		if (webtorHost) {
			webtorHost.hidden = false;
			webtorHost.replaceChildren();
		}
		bufOverlay?.show(L.webtorLoading, 42);
		updateStats(L.webtorActive, 0, 0, 0);

		try {
			await loadScriptOnce(WEBTOR_SDK_CDN, () => typeof window !== 'undefined' && Array.isArray(window.webtor));
			window.webtor = window.webtor || [];
			window.webtor.push({
				id: 'tr-webtor-host',
				magnet: cleanMagnet,
				width: '100%',
				height: '100%',
				lang,
			});
			webtorTimer = setTimeout(() => {
				bufOverlay?.completeAndHide();
				webtorTimer = null;
			}, 1800);
		} catch {
			bufOverlay?.hideImmediate();
			showToast(L.webtorErr);
		}
	};

	// Direct Stream / HLS (.m3u8) / TorrServer HTTP URL
	const playDirectStream = async (url: string) => {
		if (!videoEl || !url) return;
		stopTorrent();
		cleanupMedia();
		bufOverlay?.show(L.bufferingStream, 14);
		if (url.toLowerCase().includes('.m3u8') && !videoEl.canPlayType('application/vnd.apple.mpegurl')) {
			await loadScriptOnce(HLS_CDN, () => typeof window.Hls === 'function');
			if (window.Hls?.isSupported?.()) {
				hlsInstance = new window.Hls();
				hlsInstance.loadSource(url);
				hlsInstance.attachMedia(videoEl);
				hlsInstance.on(window.Hls.Events.MANIFEST_PARSED, () => {
					ensureAutoPlay(videoEl);
				});
				showToast(L.hlsLoaded);
				return;
			}
		}
		videoEl.src = url;
		ensureAutoPlay(videoEl);
		showToast(L.hlsLoaded);
	};

	const startTorrServerStream = (rawMagnet: string) => {
		const base = (tsUrlInput?.value.trim() || 'http://127.0.0.1:8090').replace(/\/+$/, '');
		try {
			localStorage.setItem(TORRSERVER_CFG_KEY, base);
		} catch {}
		if (videoEl) {
			const onTorrServerErr = () => {
				bufOverlay?.hideImmediate();
				showToast(L.torrServerOffline);
			};
			videoEl.addEventListener('error', onTorrServerErr, { once: true });
		}
		const tsUrl = `${base}/stream?link=${encodeURIComponent(rawMagnet)}&index=1&play`;
		playDirectStream(tsUrl);
		bufOverlay?.show(L.torrServerConnecting, 22);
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
				if (activeEngine === 'webtor') {
					startWebtorEngine(demo.magnet);
				} else if (activeEngine === 'torrserver') {
					startTorrServerStream(demo.magnet);
				} else {
					startTorrent(demo.torrentUrl || demo.magnet, demo.webSeedMp4Url, demo.webmFallbackUrl);
				}
			});
			demoWrap.appendChild(btn);
		});
	}

	magnetPlayBtn?.addEventListener('click', () => {
		const raw = magnetInput?.value.trim() || '';
		if (!raw) {
			showToast(L.pasteMagnetPrompt);
			return;
		}
		if (activeEngine === 'webtor') {
			startWebtorEngine(raw);
		} else if (activeEngine === 'torrserver') {
			startTorrServerStream(raw);
		} else {
			startTorrent(raw);
		}
	});

	torrentFileInput?.addEventListener('change', () => {
		const file = torrentFileInput.files?.[0];
		if (file) startTorrent(file);
	});

	torrentStopBtn?.addEventListener('click', () => {
		stopTorrent();
	});

	// Local Video + Subtitle Track
	localVideoInput?.addEventListener('change', () => {
		const file = localVideoInput.files?.[0];
		if (!file || !videoEl) return;
		stopTorrent();
		cleanupMedia();
		bufOverlay?.show(L.bufferingStream, 20, file.name);
		const url = URL.createObjectURL(file);
		activeObjectUrls.push(url);
		videoEl.src = url;
		ensureAutoPlay(videoEl);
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
			bufOverlay?.destroy();
		},
	};
}
