import { AnimatePresence, motion } from 'framer-motion';
import { Gift, Sparkles, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Lang, VibeMode } from '../types';

interface EasterEggModalProps {
	open: boolean;
	onClose: () => void;
	vibe: VibeMode;
	lang: Lang;
}

const CONFETTI_COLORS = ['#CCFF00', '#00F5D4', '#FF4D6D', '#3B82F6', '#F59E0B', '#FFFFFF'];

interface Piece {
	id: number;
	leftPct: number;
	delay: number;
	drift: number;
	color: string;
}

export function EasterEggModal({ open, onClose, vibe, lang }: EasterEggModalProps) {
	const [pieces, setPieces] = useState<Piece[]>([]);
	const isChaos = vibe === 'chaos';

	useEffect(() => {
		if (!open) {
			setPieces([]);
			return;
		}
		setPieces(
			Array.from({ length: 34 }, (_, idx) => ({
				id: idx,
				leftPct: Math.round((idx / 34) * 96 + Math.random() * 4),
				delay: (idx % 7) * 0.04,
				drift: ((idx % 2 === 0 ? 1 : -1) * (18 + (idx % 5) * 12)),
				color: CONFETTI_COLORS[idx % CONFETTI_COLORS.length],
			}))
		);
	}, [open]);

	const secretTg = `https://t.me/idominiqe?text=${encodeURIComponent(
		'SECRET_CODE: DOMINIQUE_GARDEN — claiming my priority collaborator perk!'
	)}`;

	return (
		<AnimatePresence>
			{open && (
				<motion.div
					initial={{ opacity: 0 }}
					animate={{ opacity: 1 }}
					exit={{ opacity: 0 }}
					onClick={onClose}
					role="dialog"
					aria-modal="true"
					data-testid="easter-egg-modal"
					className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-black/80 p-4 backdrop-blur-md"
				>
					{/* Animated Confetti Burst */}
					<div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
						{pieces.map((p) => (
							<motion.span
								key={p.id}
								initial={{ y: -20, x: 0, opacity: 1, rotate: 0 }}
								animate={{ y: '105vh', x: p.drift, opacity: [1, 1, 0], rotate: 360 }}
								transition={{ duration: 2.3, delay: p.delay, ease: 'easeOut' }}
								style={{ left: `${p.leftPct}%`, backgroundColor: p.color }}
								className="absolute top-0 h-2.5 w-2.5 rounded-sm"
							/>
						))}
					</div>

					<motion.div
						initial={{ scale: 0.88, opacity: 0 }}
						animate={{ scale: 1, opacity: 1 }}
						exit={{ scale: 0.9, opacity: 0 }}
						onClick={(e) => e.stopPropagation()}
						className={`glitch-active relative z-10 w-full max-w-md p-6 ${
							isChaos
								? 'rounded-2xl border-2 border-[#CCFF00] bg-[#1B1630] shadow-[8px_8px_0_#00F5D4]'
								: 'rounded-2xl border border-emerald-400/40 bg-[#111116] shadow-2xl'
						}`}
					>
						<div className="mb-4 flex items-center justify-between">
							<span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 font-mono text-xs font-bold text-emerald-300">
								<Sparkles className="h-3.5 w-3.5" />
								UNLOCKED // DOMINIQUE GARDEN
							</span>
							<button
								type="button"
								onClick={onClose}
								aria-label="Close secret modal"
								className="rounded-lg border border-white/15 p-1 text-zinc-300 hover:bg-white/10"
							>
								<X className="h-4 w-4" />
							</button>
						</div>

						<h3 className="vibe-heading text-2xl font-extrabold text-white">
							{lang === 'ru' ? 'Ты нашёл секретный уровень!' : 'Secret Builder Terminal Unlocked!'}
						</h3>

						<blockquote className="mt-3 rounded-xl border border-white/10 bg-black/30 p-3.5 font-mono text-xs leading-relaxed text-zinc-200">
							“Great software & custom electronics don’t need bloated agency fees — just curiosity, clean telemetry, and people who love what they ship.” — Dominique
						</blockquote>

						<p className="mt-3 text-sm text-zinc-300">
							{lang === 'ru'
								? 'Упомяни код DOMINIQUE_GARDEN в Telegram — сделаю бесплатный аудит идеи или приятную скидку партнёрам и друзьям.'
								: 'Drop the code DOMINIQUE_GARDEN on Telegram for a free architecture audit or a partner/friend build discount.'}
						</p>

						<div className="mt-5 flex flex-wrap gap-2">
							<a
								href={secretTg}
								target="_blank"
								rel="noopener noreferrer"
								className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#CCFF00] px-4 py-2.5 text-sm font-extrabold text-[#120F1D] hover:bg-[#d8ff38]"
							>
								<Gift className="h-4 w-4" />
								<span>{lang === 'ru' ? 'Забрать бонус в Telegram' : 'Claim on Telegram'}</span>
							</a>
						</div>
					</motion.div>
				</motion.div>
			)}
		</AnimatePresence>
	);
}
