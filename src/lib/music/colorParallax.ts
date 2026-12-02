import { cacheGet, cacheSet, TTL_META_MS } from './cache';

export interface DominantPalette {
	c1: string;
	c2: string;
	c3: string;
}

const DEFAULT_PALETTE: DominantPalette = {
	c1: '20, 118, 168',
	c2: '15, 78, 120',
	c3: '112, 214, 178',
};

const isMobileTouch = () =>
	typeof window !== 'undefined' &&
	(window.matchMedia('(pointer: coarse)').matches || /iPhone|iPad|iPod|Android/i.test(navigator.userAgent));

function hashSeedPalette(seed: string): DominantPalette {
	let h = 2166136261;
	for (let i = 0; i < seed.length; i += 1) {
		h ^= seed.charCodeAt(i);
		h = Math.imul(h, 16777619);
	}
	const hue = Math.abs(h) % 360;
	const hslToRgb = (deg: number, s: number, l: number): string => {
		const c = (1 - Math.abs(2 * l - 1)) * s;
		const x = c * (1 - Math.abs(((deg / 60) % 2) - 1));
		const m = l - c / 2;
		let r = 0;
		let g = 0;
		let b = 0;
		if (deg < 60) [r, g, b] = [c, x, 0];
		else if (deg < 120) [r, g, b] = [x, c, 0];
		else if (deg < 180) [r, g, b] = [0, c, x];
		else if (deg < 240) [r, g, b] = [0, x, c];
		else if (deg < 300) [r, g, b] = [x, 0, c];
		else [r, g, b] = [c, 0, x];
		return `${Math.round((r + m) * 255)}, ${Math.round((g + m) * 255)}, ${Math.round((b + m) * 255)}`;
	};
	return {
		c1: hslToRgb(hue, 0.72, 0.44),
		c2: hslToRgb((hue + 42) % 360, 0.65, 0.34),
		c3: hslToRgb((hue + 145) % 360, 0.58, 0.62),
	};
}

export async function extractDominantColors(imageUrl: string, seed = ''): Promise<DominantPalette> {
	if (!imageUrl) return seed ? hashSeedPalette(seed) : DEFAULT_PALETTE;
	const cacheKey = `palette:${imageUrl}`;
	const cached = cacheGet<DominantPalette>(cacheKey);
	if (cached) return cached;

	return new Promise((resolve) => {
		const img = new Image();
		img.crossOrigin = 'anonymous';
		const timer = setTimeout(() => {
			resolve(hashSeedPalette(seed || imageUrl));
		}, 2600);

		img.onload = () => {
			clearTimeout(timer);
			try {
				const canvas = document.createElement('canvas');
				canvas.width = 24;
				canvas.height = 24;
				const ctx = canvas.getContext('2d', { willReadFrequently: true });
				if (!ctx) throw new Error('no ctx');
				ctx.drawImage(img, 0, 0, 24, 24);
				const data = ctx.getImageData(0, 0, 24, 24).data;

				let r1 = 0;
				let g1 = 0;
				let b1 = 0;
				let n1 = 0;
				let r2 = 0;
				let g2 = 0;
				let b2 = 0;
				let n2 = 0;

				for (let i = 0; i < data.length; i += 4) {
					const r = data[i];
					const g = data[i + 1];
					const b = data[i + 2];
					const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
					const sat = Math.max(r, g, b) - Math.min(r, g, b);
					if (lum > 35 && lum < 225 && sat > 22) {
						r1 += r;
						g1 += g;
						b1 += b;
						n1 += 1;
					} else if (lum > 18) {
						r2 += r;
						g2 += g;
						b2 += b;
						n2 += 1;
					}
				}

				const pal: DominantPalette = n1 > 4
					? {
							c1: `${Math.round(r1 / n1)}, ${Math.round(g1 / n1)}, ${Math.round(b1 / n1)}`,
							c2:
								n2 > 4
									? `${Math.round(r2 / n2)}, ${Math.round(g2 / n2)}, ${Math.round(b2 / n2)}`
									: `${Math.max(20, Math.round((r1 / n1) * 0.62))}, ${Math.max(30, Math.round((g1 / n1) * 0.72))}, ${Math.max(45, Math.round((b1 / n1) * 0.85))}`,
							c3: `${Math.min(255, Math.round((r1 / n1) * 0.8 + 48))}, ${Math.min(255, Math.round((g1 / n1) * 0.85 + 75))}, ${Math.min(255, Math.round((b1 / n1) * 0.75 + 60))}`,
						}
					: hashSeedPalette(seed || imageUrl);

				cacheSet(cacheKey, pal, TTL_META_MS);
				canvas.width = 0;
				canvas.height = 0;
				img.src = '';
				resolve(pal);
			} catch (_) {
				const fallback = hashSeedPalette(seed || imageUrl);
				cacheSet(cacheKey, fallback, TTL_META_MS);
				img.src = '';
				resolve(fallback);
			}
		};

		img.onerror = () => {
			clearTimeout(timer);
			img.src = '';
			resolve(hashSeedPalette(seed || imageUrl));
		};

		img.src = imageUrl;
	});
}

let activeLayerIndex = 0;
let lastBeatTs = 0;

export async function applyDynamicBackdrop(root: HTMLElement, coverUrl: string, seed = ''): Promise<DominantPalette> {
	const layerA = root.querySelector('#sb-bg-a') as HTMLElement | null;
	const layerB = root.querySelector('#sb-bg-b') as HTMLElement | null;

	if (isMobileTouch()) {
		if (coverUrl && layerA) {
			const safeUrl = coverUrl.replace(/"/g, '\\"');
			layerA.style.backgroundImage = `url("${safeUrl}")`;
			layerA.classList.add('is-active');
		}
		layerB?.classList.remove('is-active');
	} else {
		const nextLayer = activeLayerIndex === 0 ? layerB : layerA;
		const prevLayer = activeLayerIndex === 0 ? layerA : layerB;

		if (coverUrl && nextLayer) {
			const safeUrl = coverUrl.replace(/"/g, '\\"');
			nextLayer.style.backgroundImage = `url("${safeUrl}")`;
			nextLayer.classList.add('is-active');
			prevLayer?.classList.remove('is-active');
			activeLayerIndex = activeLayerIndex === 0 ? 1 : 0;
		}
	}

	const palette = await extractDominantColors(coverUrl, seed);
	root.style.setProperty('--sb-c1', palette.c1);
	root.style.setProperty('--sb-c2', palette.c2);
	root.style.setProperty('--sb-c3', palette.c3);
	return palette;
}

export function setBackgroundBeatLevel(root: HTMLElement, level: number, bgAnimEnabled: boolean): void {
	if (isMobileTouch() || !bgAnimEnabled) {
		root.style.setProperty('--sb-beat', '0');
		return;
	}
	const now = performance.now();
	if (now - lastBeatTs < 50 && level > 0.01) return;
	lastBeatTs = now;
	root.style.setProperty('--sb-beat', Math.max(0, Math.min(1, level)).toFixed(3));
}

export function initParallaxEngine(
	root: HTMLElement,
	isParallaxEnabled: () => boolean,
	isBgAnimEnabled: () => boolean
): () => void {
	const mobile = isMobileTouch();
	const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	let targetX = 0;
	let targetY = 0;
	let curX = 0;
	let curY = 0;
	let rafId = 0;

	const syncAnimAttr = () => {
		root.dataset.sbBgAnim = !mobile && !reduced && isBgAnimEnabled() ? 'on' : 'off';
	};
	syncAnimAttr();

	if (mobile || reduced) {
		root.style.setProperty('--sb-px', '0px');
		root.style.setProperty('--sb-py', '0px');
		root.style.setProperty('--sb-sy', '0px');
		return () => {};
	}

	const startTick = () => {
		if (!rafId && !document.hidden) {
			rafId = requestAnimationFrame(tick);
		}
	};

	const onMouseMove = (e: MouseEvent) => {
		syncAnimAttr();
		if (!isParallaxEnabled()) {
			root.style.setProperty('--sb-px', '0px');
			root.style.setProperty('--sb-py', '0px');
			return;
		}
		const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
		const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
		targetX = nx * 18;
		targetY = ny * 14;
		startTick();
	};

	const scrollEl = root.querySelector('#sb-center-scroll') as HTMLElement | null;
	const onScroll = () => {
		if (!scrollEl || !isParallaxEnabled()) {
			root.style.setProperty('--sb-sy', '0px');
			return;
		}
		const sy = Math.min(48, scrollEl.scrollTop * 0.22);
		root.style.setProperty('--sb-sy', `${sy.toFixed(2)}px`);
	};

	const onCardMove = (e: PointerEvent) => {
		if (!isParallaxEnabled()) return;
		const card = (e.target as Element | null)?.closest('.sb-tilt') as HTMLElement | null;
		if (!card) return;
		const rect = card.getBoundingClientRect();
		if (rect.width < 10 || rect.height < 10) return;
		const px = (e.clientX - rect.left) / rect.width - 0.5;
		const py = (e.clientY - rect.top) / rect.height - 0.5;
		card.style.setProperty('--rx', `${(-py * 5.2).toFixed(2)}deg`);
		card.style.setProperty('--ry', `${(px * 6.4).toFixed(2)}deg`);
	};

	const onCardLeave = (e: PointerEvent) => {
		const card = (e.target as Element | null)?.closest('.sb-tilt') as HTMLElement | null;
		if (!card) return;
		card.style.setProperty('--rx', '0deg');
		card.style.setProperty('--ry', '0deg');
	};

	const tick = () => {
		if (document.hidden || !isParallaxEnabled()) {
			rafId = 0;
			return;
		}
		curX += (targetX - curX) * 0.08;
		curY += (targetY - curY) * 0.08;
		root.style.setProperty('--sb-px', `${curX.toFixed(2)}px`);
		root.style.setProperty('--sb-py', `${curY.toFixed(2)}px`);
		if (Math.abs(targetX - curX) < 0.08 && Math.abs(targetY - curY) < 0.08) {
			rafId = 0;
			return;
		}
		rafId = requestAnimationFrame(tick);
	};

	const onVisibility = () => {
		syncAnimAttr();
		if (document.hidden && rafId) {
			cancelAnimationFrame(rafId);
			rafId = 0;
		}
	};

	window.addEventListener('mousemove', onMouseMove, { passive: true });
	document.addEventListener('visibilitychange', onVisibility);
	scrollEl?.addEventListener('scroll', onScroll, { passive: true });
	root.addEventListener('pointermove', onCardMove, { passive: true });
	root.addEventListener('pointerout', onCardLeave, { passive: true });

	return () => {
		if (rafId) cancelAnimationFrame(rafId);
		window.removeEventListener('mousemove', onMouseMove);
		document.removeEventListener('visibilitychange', onVisibility);
		scrollEl?.removeEventListener('scroll', onScroll);
		root.removeEventListener('pointermove', onCardMove);
		root.removeEventListener('pointerout', onCardLeave);
	};
}
