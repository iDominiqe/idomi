export interface BufferOverlayController {
	show: (stageText: string, pct: number, metaText?: string) => void;
	setMeta: (metaText: string, stageText?: string) => void;
	completeAndHide: (doneText?: string) => void;
	hideImmediate: () => void;
	isVisible: () => boolean;
	bindVideoEvents: (videoEl: HTMLVideoElement, getExtraMeta?: () => string) => () => void;
	destroy: () => void;
}

const CIRCUMFERENCE = 2 * Math.PI * 46; // 289.0265
let overlayInstanceCounter = 0;

function computeVideoBufferPct(v: HTMLVideoElement): { pct: number; aheadSec: number } {
	let aheadSec = 0;
	try {
		const t = v.currentTime || 0;
		for (let i = 0; i < v.buffered.length; i++) {
			const start = v.buffered.start(i);
			const end = v.buffered.end(i);
			if (t >= start - 0.5 && t <= end + 0.5) {
				aheadSec = Math.max(0, end - t);
				break;
			}
		}
	} catch {}

	const targetSec = v.duration > 0 && Number.isFinite(v.duration) ? Math.min(6, Math.max(2, v.duration * 0.15)) : 5;
	const floorByReadyState: Record<number, number> = { 0: 8, 1: 26, 2: 52, 3: 84, 4: 100 };
	const floor = floorByReadyState[v.readyState] ?? 8;
	const pct = Math.min(99, Math.max(floor, Math.round((aheadSec / targetSec) * 100)));
	return { pct, aheadSec };
}

export function mountBufferOverlay(frameEl: HTMLElement, lang: 'en' | 'ro' | 'ru'): BufferOverlayController {
	const L = {
		en: {
			connecting: 'Connecting stream...',
			buffering: 'Buffering video...',
			ready: 'Ready to play',
			ahead: (s: number) => `Buffer ahead: ${s.toFixed(1)}s`,
		},
		ro: {
			connecting: 'Conectare flux...',
			buffering: 'Se încarcă tamponul...',
			ready: 'Pregătit',
			ahead: (s: number) => `Buffer: ${s.toFixed(1)}s`,
		},
		ru: {
			connecting: 'Подключение потока...',
			buffering: 'Буферизация видео...',
			ready: 'Готово к воспроизведению',
			ahead: (s: number) => `Буфер впереди: ${s.toFixed(1)}с`,
		},
	}[lang];

	overlayInstanceCounter += 1;
	const gradId = `trBufGrad-${overlayInstanceCounter}`;

	const overlayEl = document.createElement('div');
	overlayEl.className = 'tr-buf-overlay is-hidden';
	overlayEl.setAttribute('aria-live', 'polite');

	const cardEl = document.createElement('div');
	cardEl.className = 'tr-buf-card';

	const ringWrap = document.createElement('div');
	ringWrap.className = 'tr-buf-ring-wrap';
	ringWrap.innerHTML = `
		<svg class="tr-buf-svg" viewBox="0 0 120 120" aria-hidden="true">
			<defs>
				<linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="100%">
					<stop offset="0%" stop-color="#38bdf8" />
					<stop offset="52%" stop-color="#6ee7b7" />
					<stop offset="100%" stop-color="#a78bfa" />
				</linearGradient>
			</defs>
			<circle class="tr-buf-orbit" cx="60" cy="60" r="54" />
			<circle class="tr-buf-track" cx="60" cy="60" r="46" />
			<circle class="tr-buf-arc" cx="60" cy="60" r="46" stroke="url(#${gradId})" stroke-dasharray="${CIRCUMFERENCE.toFixed(2)}" stroke-dashoffset="${CIRCUMFERENCE.toFixed(2)}" />
		</svg>
		<div class="tr-buf-center">
			<div class="tr-buf-pct"><span class="tr-buf-num">0</span><span class="tr-buf-unit">%</span></div>
			<div class="tr-buf-bars"><span></span><span></span><span></span><span></span></div>
		</div>
	`;

	const stageEl = document.createElement('div');
	stageEl.className = 'tr-buf-stage';
	stageEl.textContent = L.buffering;

	const metaEl = document.createElement('div');
	metaEl.className = 'tr-buf-meta';
	metaEl.hidden = true;

	cardEl.append(ringWrap, stageEl, metaEl);
	overlayEl.appendChild(cardEl);
	frameEl.appendChild(overlayEl);

	const arcEl = ringWrap.querySelector('.tr-buf-arc') as SVGCircleElement;
	const numEl = ringWrap.querySelector('.tr-buf-num') as HTMLElement;

	let targetPct = 0;
	let displayedPct = 0;
	let rafId: number | null = null;
	let hideTimer: ReturnType<typeof setTimeout> | null = null;
	let unbindCallbacks: Array<() => void> = [];

	const renderPct = (val: number) => {
		const clamped = Math.max(0, Math.min(100, val));
		if (numEl) numEl.textContent = String(Math.round(clamped));
		if (arcEl) {
			const offset = CIRCUMFERENCE * (1 - clamped / 100);
			arcEl.style.strokeDashoffset = offset.toFixed(2);
		}
	};

	const stopRaf = () => {
		if (rafId !== null) {
			cancelAnimationFrame(rafId);
			rafId = null;
		}
	};

	const tick = () => {
		const diff = targetPct - displayedPct;
		if (Math.abs(diff) < 0.25) {
			displayedPct = targetPct;
			renderPct(displayedPct);
			rafId = null;
			return;
		}
		displayedPct += diff * 0.16;
		renderPct(displayedPct);
		rafId = requestAnimationFrame(tick);
	};

	const ensureRaf = () => {
		if (rafId === null) {
			rafId = requestAnimationFrame(tick);
		}
	};

	const clearHideTimer = () => {
		if (hideTimer !== null) {
			clearTimeout(hideTimer);
			hideTimer = null;
		}
	};

	const isVisible = () => !overlayEl.classList.contains('is-hidden');

	const show = (stageText: string, pct: number, metaText = '') => {
		clearHideTimer();
		overlayEl.classList.remove('is-hidden');
		stageEl.textContent = stageText;
		if (metaText) {
			metaEl.textContent = metaText;
			metaEl.hidden = false;
		} else {
			metaEl.textContent = '';
			metaEl.hidden = true;
		}
		targetPct = Math.max(0, Math.min(100, pct));
		ensureRaf();
	};

	const setMeta = (metaText: string, stageText?: string) => {
		if (stageText) stageEl.textContent = stageText;
		if (metaText) {
			metaEl.textContent = metaText;
			metaEl.hidden = false;
		} else {
			metaEl.textContent = '';
			metaEl.hidden = true;
		}
	};

	const completeAndHide = (doneText?: string) => {
		clearHideTimer();
		if (overlayEl.classList.contains('is-hidden')) return;
		stageEl.textContent = doneText || L.ready;
		displayedPct = Math.max(displayedPct, 92);
		targetPct = 100;
		renderPct(displayedPct);
		ensureRaf();
		hideTimer = setTimeout(() => {
			overlayEl.classList.add('is-hidden');
			stopRaf();
			hideTimer = null;
		}, 260);
	};

	const hideImmediate = () => {
		clearHideTimer();
		stopRaf();
		displayedPct = 0;
		targetPct = 0;
		renderPct(0);
		metaEl.textContent = '';
		metaEl.hidden = true;
		overlayEl.classList.add('is-hidden');
	};

	const bindVideoEvents = (videoEl: HTMLVideoElement, getExtraMeta?: () => string): (() => void) => {
		const resolveMeta = (aheadSec?: number) => {
			const extra = getExtraMeta?.() || '';
			if (extra) return extra;
			if (typeof aheadSec === 'number' && aheadSec > 0) return L.ahead(aheadSec);
			return '';
		};

		const onLoadStart = () => {
			if (!(videoEl.currentSrc || videoEl.getAttribute('src'))) return;
			show(L.connecting, 10, resolveMeta());
		};

		const onLoadedMetadata = () => {
			if (!isVisible()) return;
			targetPct = Math.max(targetPct, 28);
			ensureRaf();
			const m = resolveMeta();
			if (m) setMeta(m);
		};

		const onBuffering = () => {
			if (!(videoEl.currentSrc || videoEl.getAttribute('src'))) return;
			const { pct, aheadSec } = computeVideoBufferPct(videoEl);
			show(L.buffering, Math.min(95, Math.max(15, pct)), resolveMeta(aheadSec));
		};

		const onProgress = () => {
			if (!isVisible()) return;
			const { pct, aheadSec } = computeVideoBufferPct(videoEl);
			targetPct = Math.max(targetPct, pct);
			ensureRaf();
			const m = resolveMeta(aheadSec);
			if (m) setMeta(m);
		};

		const onCanPlay = () => {
			if (!isVisible()) return;
			completeAndHide(L.ready);
		};

		const onPlaying = () => {
			if (videoEl.readyState >= 3) {
				completeAndHide(L.ready);
			}
		};

		const onTimeUpdate = () => {
			if (!videoEl.paused && videoEl.readyState >= 3 && isVisible()) {
				completeAndHide(L.ready);
			}
		};

		const onReset = () => {
			hideImmediate();
		};

		videoEl.addEventListener('loadstart', onLoadStart);
		videoEl.addEventListener('loadedmetadata', onLoadedMetadata);
		videoEl.addEventListener('waiting', onBuffering);
		videoEl.addEventListener('stalled', onBuffering);
		videoEl.addEventListener('seeking', onBuffering);
		videoEl.addEventListener('progress', onProgress);
		videoEl.addEventListener('loadeddata', onProgress);
		videoEl.addEventListener('canplay', onCanPlay);
		videoEl.addEventListener('canplaythrough', onCanPlay);
		videoEl.addEventListener('playing', onPlaying);
		videoEl.addEventListener('seeked', onPlaying);
		videoEl.addEventListener('timeupdate', onTimeUpdate);
		videoEl.addEventListener('error', onReset);
		videoEl.addEventListener('emptied', onReset);

		const unbind = () => {
			videoEl.removeEventListener('loadstart', onLoadStart);
			videoEl.removeEventListener('loadedmetadata', onLoadedMetadata);
			videoEl.removeEventListener('waiting', onBuffering);
			videoEl.removeEventListener('stalled', onBuffering);
			videoEl.removeEventListener('seeking', onBuffering);
			videoEl.removeEventListener('progress', onProgress);
			videoEl.removeEventListener('loadeddata', onProgress);
			videoEl.removeEventListener('canplay', onCanPlay);
			videoEl.removeEventListener('canplaythrough', onCanPlay);
			videoEl.removeEventListener('playing', onPlaying);
			videoEl.removeEventListener('seeked', onPlaying);
			videoEl.removeEventListener('timeupdate', onTimeUpdate);
			videoEl.removeEventListener('error', onReset);
			videoEl.removeEventListener('emptied', onReset);
		};

		unbindCallbacks.push(unbind);
		return () => {
			unbind();
			unbindCallbacks = unbindCallbacks.filter((fn) => fn !== unbind);
		};
	};

	const destroy = () => {
		clearHideTimer();
		stopRaf();
		unbindCallbacks.forEach((fn) => fn());
		unbindCallbacks = [];
		overlayEl.remove();
	};

	return {
		show,
		setMeta,
		completeAndHide,
		hideImmediate,
		isVisible,
		bindVideoEvents,
		destroy,
	};
}
