import { MoveHorizontal } from 'lucide-react';
import { useState } from 'react';
import type { CaseStudy, Lang, VibeMode } from '../types';

interface BeforeAfterSliderProps {
	study: CaseStudy;
	vibe: VibeMode;
	lang: Lang;
}

export function BeforeAfterSlider({ study, vibe, lang }: BeforeAfterSliderProps) {
	const [split, setSplit] = useState(52);
	const isChaos = vibe === 'chaos';

	return (
		<div className="relative select-none overflow-hidden rounded-xl border border-white/15 bg-[#0a0a0e]">
			{/* AFTER Layer (Base full width) */}
			<div className="relative flex min-h-[195px] flex-col justify-between bg-gradient-to-br from-emerald-950/60 via-[#0d161b] to-blue-950/60 p-4">
				<div className="flex items-center justify-between gap-2">
					<span className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
						{study.afterVisual.label[lang]}
					</span>
					<span className="font-mono text-[11px] font-bold text-emerald-300">{study.afterVisual.latency}</span>
				</div>
				<div className="my-2">
					<div className="text-sm font-bold text-white">{study.afterVisual.headline[lang]}</div>
					<ul className="mt-2 space-y-1 text-xs text-zinc-200">
						{study.afterVisual.bullets[lang].map((b) => (
							<li key={b} className="flex items-center gap-1.5">
								<span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
								<span>{b}</span>
							</li>
						))}
					</ul>
				</div>
			</div>

			{/* BEFORE Layer (Clipped by split%) */}
			<div
				style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}
				className="pointer-events-none absolute inset-0 flex flex-col justify-between bg-gradient-to-br from-rose-950/90 via-[#191116] to-zinc-900/95 p-4"
			>
				<div className="flex items-center justify-between gap-2">
					<span className="rounded-full border border-rose-400/40 bg-rose-500/20 px-2.5 py-0.5 font-mono text-[10px] font-bold text-rose-200">
						{study.beforeVisual.label[lang]}
					</span>
					<span className="font-mono text-[11px] font-bold text-rose-300">{study.beforeVisual.latency}</span>
				</div>
				<div className="my-2">
					<div className="text-sm font-bold text-rose-100">{study.beforeVisual.headline[lang]}</div>
					<ul className="mt-2 space-y-1 text-xs text-rose-100/80">
						{study.beforeVisual.bullets[lang].map((b) => (
							<li key={b} className="flex items-center gap-1.5">
								<span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
								<span>{b}</span>
							</li>
						))}
					</ul>
				</div>
			</div>

			{/* Vertical Divider Line + Handle */}
			<div
				style={{ left: `${split}%` }}
				className="pointer-events-none absolute inset-y-0 z-10 w-0.5 -translate-x-1/2 bg-white/80"
			>
				<div
					className={`absolute top-1/2 flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full shadow-lg ${
						isChaos ? 'border-2 border-[#120F1D] bg-[#CCFF00] text-[#120F1D]' : 'bg-white text-zinc-900'
					}`}
				>
					<MoveHorizontal className="h-3.5 w-3.5" />
				</div>
			</div>

			{/* Accessible Range Input Overlay */}
			<input
				type="range"
				min={8}
				max={92}
				value={split}
				onChange={(e) => setSplit(Number(e.target.value))}
				aria-label={`Before and After comparison slider for ${study.title}`}
				data-testid={`slider-${study.id}`}
				className="absolute inset-0 z-20 h-full w-full cursor-ew-resize opacity-0"
			/>
		</div>
	);
}
