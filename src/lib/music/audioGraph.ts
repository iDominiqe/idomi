import type { EqPresetId, VisualizerMode } from './types';

export const EQ_FREQUENCIES = [60, 230, 910, 3600, 14000] as const;

export const EQ_PRESETS: Record<Exclude<EqPresetId, 'custom'>, [number, number, number, number, number]> = {
	flat: [0, 0, 0, 0, 0],
	bass: [7, 5, 0, 1, 2],
	vocal: [-2, -1, 4, 5, 2],
	electronic: [6, 4, -1, 3, 6],
	acoustic: [3, 2, 1, 3, 4],
};

export interface AudioGraphController {
	ensureContext: () => void;
	setEqEnabled: (enabled: boolean) => void;
	setEqGains: (gains: [number, number, number, number, number]) => void;
	setVisualizerMode: (mode: VisualizerMode) => void;
	setTrackSeed: (seed: string) => void;
	notifyPlaybackState: (playing: boolean) => void;
	setUsingCorsAudio: (usingCors: boolean) => void;
	destroy: () => void;
}

function buildTrackPeaks(seed: string, count = 72): number[] {
	let h = 2166136261;
	for (let i = 0; i < seed.length; i += 1) {
		h ^= seed.charCodeAt(i);
		h = Math.imul(h, 16777619);
	}
	const out: number[] = [];
	for (let i = 0; i < count; i += 1) {
		h ^= i * 2654435761;
		h = Math.imul(h, 16777619);
		const norm = ((h >>> 0) % 1000) / 1000;
		// Symmetrical pleasing envelope
		const env = 0.35 + 0.65 * Math.sin((i / count) * Math.PI);
		out.push(Math.max(0.16, Math.min(1, (0.28 + norm * 0.72) * env)));
	}
	return out;
}

export function createAudioGraph(
	corsAudio: HTMLAudioElement,
	directAudio: HTMLAudioElement,
	visCanvas: HTMLCanvasElement | null,
	onBeatLevel: (level: number) => void,
	onSeekFraction: (fraction: number) => void
): AudioGraphController {
	let ctx: AudioContext | null = null;
	let sourceNode: MediaElementAudioSourceNode | null = null;
	let filters: BiquadFilterNode[] = [];
	let analyser: AnalyserNode | null = null;
	let freqData: Uint8Array<ArrayBuffer> | null = null;
	let graphWired = false;

	let eqEnabled = true;
	let currentGains: [number, number, number, number, number] = [0, 0, 0, 0, 0];
	let visMode: VisualizerMode = 'soundcloud';
	let isPlaying = false;
	let usingCors = true;
	let trackPeaks: number[] = buildTrackPeaks('Soundbeats', 72);
	let peakCaps: number[] = new Array(48).fill(0);
	let rafId = 0;
	let lastDrawTs = 0;
	let cachedW = 0;
	let cachedH = 0;
	let cachedSpecGrad: CanvasGradient | null = null;
	let cachedSpecGradH = 0;
	const isMobileTouch =
		typeof window !== 'undefined' &&
		(window.matchMedia('(pointer: coarse)').matches || /iPhone|iPad|iPod|Android/i.test(navigator.userAgent));
	const dpr = isMobileTouch ? 1 : Math.min(window.devicePixelRatio || 1, 2);

	const activeAudio = (): HTMLAudioElement => (usingCors ? corsAudio : directAudio);

	const applyFilterRouting = () => {
		if (!ctx || !sourceNode || !analyser || filters.length === 0) return;
		try {
			sourceNode.disconnect();
			filters.forEach((f) => f.disconnect());
			analyser.disconnect();
		} catch (_) {}

		if (eqEnabled) {
			sourceNode.connect(filters[0]);
			for (let i = 0; i < filters.length - 1; i += 1) {
				filters[i].connect(filters[i + 1]);
			}
			filters[filters.length - 1].connect(analyser);
		} else {
			sourceNode.connect(analyser);
		}
		analyser.connect(ctx.destination);
	};

	const ensureContext = () => {
		if (!graphWired) {
			const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
			if (!AudioCtx) return;
			ctx = new AudioCtx();
			sourceNode = ctx.createMediaElementSource(corsAudio);
			analyser = ctx.createAnalyser();
			analyser.fftSize = 256;
			analyser.smoothingTimeConstant = 0.78;
			freqData = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));

			filters = EQ_FREQUENCIES.map((freq, idx) => {
				const f = ctx!.createBiquadFilter();
				f.type = idx === 0 ? 'lowshelf' : idx === EQ_FREQUENCIES.length - 1 ? 'highshelf' : 'peaking';
				f.frequency.value = freq;
				f.Q.value = 1.05;
				f.gain.value = currentGains[idx] || 0;
				return f;
			});

			graphWired = true;
			applyFilterRouting();
		}
		if (ctx && ctx.state === 'suspended') {
			ctx.resume().catch(() => {});
		}
	};

	const resizeVisCanvas = () => {
		if (!visCanvas) return;
		if (cachedW === 0 || cachedH === 0) {
			const rect = visCanvas.getBoundingClientRect();
			cachedW = rect.width;
			cachedH = rect.height;
		}
		const w = Math.max(160, Math.round(cachedW * dpr));
		const h = Math.max(36, Math.round(cachedH * dpr));
		if (visCanvas.width !== w || visCanvas.height !== h) {
			visCanvas.width = w;
			visCanvas.height = h;
			cachedSpecGrad = null;
		}
	};

	let resizeObs: ResizeObserver | null = null;
	if (visCanvas && typeof ResizeObserver !== 'undefined') {
		resizeObs = new ResizeObserver((entries) => {
			for (const entry of entries) {
				if (entry.contentRect.width > 0) {
					cachedW = entry.contentRect.width;
					cachedH = entry.contentRect.height || 36;
				}
			}
		});
		resizeObs.observe(visCanvas);
	}

	const stopLoop = () => {
		if (rafId) {
			cancelAnimationFrame(rafId);
			rafId = 0;
		}
		onBeatLevel(0);
	};

	const drawFrame = (now = performance.now()) => {
		if (document.hidden || !visCanvas || visMode === 'classic' || visMode === 'off') {
			stopLoop();
			return;
		}

		if (isMobileTouch && isPlaying && now - lastDrawTs < 36) {
			rafId = requestAnimationFrame(drawFrame);
			return;
		}
		lastDrawTs = now;

		resizeVisCanvas();
		const c = visCanvas.getContext('2d');
		if (!c) return;

		const w = visCanvas.width;
		const h = visCanvas.height;
		c.clearRect(0, 0, w, h);

		let bassAvg = 0;
		if (analyser && freqData && isPlaying && usingCors) {
			analyser.getByteFrequencyData(freqData);
			let sum = 0;
			for (let i = 0; i < 8; i += 1) sum += freqData[i];
			bassAvg = sum / (8 * 255);
			onBeatLevel(bassAvg);
		} else if (isPlaying && !usingCors) {
			// Gentle deterministic visual pulse when fallback non-CORS stream is active
			const t = performance.now() * 0.004;
			bassAvg = 0.32 + 0.22 * Math.sin(t * 1.7);
			onBeatLevel(bassAvg);
		} else {
			onBeatLevel(0);
		}

		const aud = activeAudio();
		const dur = Number.isFinite(aud.duration) && aud.duration > 0 ? aud.duration : 1;
		const playFrac = Math.max(0, Math.min(1, aud.currentTime / dur));
		let bufFrac = playFrac;
		if (aud.buffered.length > 0 && dur > 0) {
			bufFrac = Math.max(playFrac, Math.min(1, aud.buffered.end(aud.buffered.length - 1) / dur));
		}

		if (visMode === 'soundcloud') {
			const bars = trackPeaks.length;
			const gap = Math.max(1.5, w * 0.003);
			const barW = Math.max(2, (w - gap * (bars - 1)) / bars);
			const midY = h * 0.56;

			for (let i = 0; i < bars; i += 1) {
				const frac = i / bars;
				const fftMod =
					freqData && isPlaying && usingCors
						? 0.84 + (freqData[(i * 2) % freqData.length] / 255) * 0.42
						: isPlaying
							? 0.92 + Math.sin(performance.now() * 0.005 + i * 0.45) * 0.1
							: 1;
				const totalH = Math.max(4, trackPeaks[i] * h * 0.82 * fftMod);
				const topH = totalH * 0.65;
				const botH = totalH * 0.35;
				const x = i * (barW + gap);

				if (frac <= playFrac) {
					c.fillStyle = '#6ee7b7';
				} else if (frac <= bufFrac) {
					c.fillStyle = 'rgba(255, 255, 255, 0.46)';
				} else {
					c.fillStyle = 'rgba(255, 255, 255, 0.2)';
				}

				c.fillRect(x, midY - topH, barW, topH - 1);
				c.globalAlpha = 0.55;
				c.fillRect(x, midY + 1, barW, botH);
				c.globalAlpha = 1;
			}
		} else if (visMode === 'spectrum') {
			const bars = 48;
			const gap = Math.max(2, w * 0.0045);
			const barW = Math.max(2, (w - gap * (bars - 1)) / bars);

			if (!cachedSpecGrad || cachedSpecGradH !== h) {
				cachedSpecGrad = c.createLinearGradient(0, h, 0, 0);
				cachedSpecGrad.addColorStop(0, '#38bdf8');
				cachedSpecGrad.addColorStop(1, '#6ee7b7');
				cachedSpecGradH = h;
			}
			for (let i = 0; i < bars; i += 1) {
				let amp = trackPeaks[i % trackPeaks.length] * 0.25;
				if (freqData && isPlaying && usingCors) {
					amp = freqData[Math.min(freqData.length - 1, Math.floor((i / bars) * (freqData.length * 0.72)))] / 255;
				} else if (isPlaying) {
					amp = 0.25 + 0.55 * Math.abs(Math.sin(performance.now() * 0.004 + i * 0.35));
				}
				const barH = Math.max(3, amp * (h - 6));
				if (barH > peakCaps[i]) peakCaps[i] = barH;
				else peakCaps[i] = Math.max(barH, peakCaps[i] - 0.8);

				const x = i * (barW + gap);
				c.fillStyle = cachedSpecGrad;
				c.fillRect(x, h - barH, barW, barH);

				c.fillStyle = '#ffffff';
				c.fillRect(x, Math.max(0, h - peakCaps[i] - 2), barW, 2);
			}
		} else if (visMode === 'pulse') {
			const t = performance.now() * 0.0028;
			const midY = h * 0.5;
			const amp = isPlaying ? Math.max(0.22, bassAvg) * (h * 0.38) : 4;

			// Background progress track
			c.fillStyle = 'rgba(255,255,255,0.14)';
			c.fillRect(0, midY - 1, w, 2);
			c.fillStyle = '#6ee7b7';
			c.fillRect(0, midY - 1.5, w * playFrac, 3);

			// Minimalist smooth audio ribbon
			c.strokeStyle = 'rgba(110, 231, 183, 0.85)';
			c.lineWidth = Math.max(2, h * 0.05);
			c.beginPath();
			for (let x = 0; x <= w; x += 6) {
				const u = x / w;
				const env = Math.sin(u * Math.PI);
				const y = midY + Math.sin(u * 14 + t * 2.2) * amp * env;
				if (x === 0) c.moveTo(x, y);
				else c.lineTo(x, y);
			}
			c.stroke();
		}

		if (isPlaying || visMode === 'soundcloud') {
			// Continuous animation while playing; single static frame if paused on SoundCloud wave
			if (isPlaying) {
				rafId = requestAnimationFrame(drawFrame);
			} else {
				rafId = 0;
			}
		}
	};

	const triggerRender = () => {
		if (document.hidden || visMode === 'classic' || visMode === 'off') {
			stopLoop();
			return;
		}
		if (!rafId) {
			rafId = requestAnimationFrame(drawFrame);
		}
	};

	const onVisibility = () => {
		if (document.hidden) stopLoop();
		else if (isPlaying) triggerRender();
	};
	document.addEventListener('visibilitychange', onVisibility);

	// Click or drag to seek directly on visualizer canvas
	if (visCanvas) {
		let seeking = false;
		const emitSeek = (e: PointerEvent) => {
			const rect = visCanvas.getBoundingClientRect();
			if (rect.width <= 0) return;
			const frac = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
			onSeekFraction(frac);
			triggerRender();
		};
		visCanvas.addEventListener('pointerdown', (e) => {
			seeking = true;
			visCanvas.setPointerCapture(e.pointerId);
			emitSeek(e);
		});
		visCanvas.addEventListener('pointermove', (e) => {
			if (seeking) emitSeek(e);
		});
		visCanvas.addEventListener('pointerup', () => {
			seeking = false;
		});
		visCanvas.addEventListener('pointercancel', () => {
			seeking = false;
		});
	}

	return {
		ensureContext,
		setEqEnabled(enabled: boolean) {
			eqEnabled = enabled;
			applyFilterRouting();
		},
		setEqGains(gains: [number, number, number, number, number]) {
			currentGains = [...gains];
			filters.forEach((f, idx) => {
				if (ctx) f.gain.setTargetAtTime(currentGains[idx] || 0, ctx.currentTime, 0.03);
				else f.gain.value = currentGains[idx] || 0;
			});
		},
		setVisualizerMode(mode: VisualizerMode) {
			visMode = mode;
			if (visCanvas) {
				visCanvas.hidden = mode === 'classic' || mode === 'off';
			}
			triggerRender();
		},
		setTrackSeed(seed: string) {
			trackPeaks = buildTrackPeaks(seed, 72);
			triggerRender();
		},
		notifyPlaybackState(playing: boolean) {
			isPlaying = playing;
			if (playing) triggerRender();
			else {
				onBeatLevel(0);
				if (visMode === 'soundcloud') triggerRender();
				else stopLoop();
			}
		},
		setUsingCorsAudio(flag: boolean) {
			usingCors = flag;
		},
		destroy() {
			stopLoop();
			resizeObs?.disconnect();
			document.removeEventListener('visibilitychange', onVisibility);
			if (ctx) ctx.close().catch(() => {});
		},
	};
}
