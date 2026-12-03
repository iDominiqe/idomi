import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, Cpu, Headphones, Link2, Sparkles, Wrench, X } from 'lucide-react';
import { useState } from 'react';
import { GARDEN_NOTES, UI_COPY } from '../data/gardenData';
import type { GardenNote, GardenTag, Lang, VibeMode } from '../types';

interface NowAndGardenProps {
	vibe: VibeMode;
	lang: Lang;
}

const TAG_LIST: GardenTag[] = ['all', 'thoughts', 'tools', 'design', 'life'];

export function NowAndGarden({ vibe, lang }: NowAndGardenProps) {
	const [activeTag, setActiveTag] = useState<GardenTag>('all');
	const [selectedNote, setSelectedNote] = useState<GardenNote | null>(null);
	const t = UI_COPY[lang].now;
	const isChaos = vibe === 'chaos';

	const filteredNotes = activeTag === 'all' ? GARDEN_NOTES : GARDEN_NOTES.filter((n) => n.tag === activeTag);

	const nowCards = [
		{
			icon: <Wrench className="h-4 w-4 text-emerald-400" />,
			label: t.buildingLabel,
			text: isChaos ? t.buildingChaos : t.buildingStrict,
		},
		{
			icon: <BookOpen className="h-4 w-4 text-blue-400" />,
			label: t.readingLabel,
			text: isChaos ? t.readingChaos : t.readingStrict,
		},
		{
			icon: <Headphones className="h-4 w-4 text-pink-400" />,
			label: t.listeningLabel,
			text: isChaos ? t.listeningChaos : t.listeningStrict,
		},
		{
			icon: <Cpu className="h-4 w-4 text-amber-400" />,
			label: t.hardwareLabel,
			text: isChaos ? t.hardwareChaos : t.hardwareStrict,
		},
	];

	return (
		<section
			id="now-garden"
			className={`border-y py-16 ${
				isChaos ? 'border-[#CCFF00]/30 bg-[#161126]/60' : 'border-white/10 bg-[#0d0d11]'
			}`}
		>
			<div className="mx-auto max-w-6xl px-4 sm:px-6">
				{/* Section Header */}
				<div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
					<div>
						<div
							className={`font-mono text-xs font-bold uppercase tracking-widest ${
								isChaos ? 'text-[#00F5D4]' : 'text-emerald-400'
							}`}
						>
							{isChaos ? t.eyebrowChaos : t.eyebrowStrict}
						</div>
						<h2 className="vibe-heading mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
							{isChaos ? t.titleChaos : t.titleStrict}
						</h2>
					</div>
					<span className="inline-flex w-fit items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 font-mono text-xs text-emerald-300">
						<span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
						/now · 2026-12
					</span>
				</div>

				{/* IndieWeb /now Bento Grid */}
				<div className="mb-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
					{nowCards.map((card) => (
						<div
							key={card.label}
							className={`p-4 transition-all ${
								isChaos
									? 'rounded-xl border-2 border-[#00F5D4] bg-[#1B1630] shadow-[4px_4px_0_#FF4D6D]'
									: 'rounded-xl border border-white/10 bg-[#111116]'
							}`}
						>
							<div className="mb-2 flex items-center gap-2 font-mono text-xs font-bold uppercase text-zinc-300">
								{card.icon}
								<span>{card.label}</span>
							</div>
							<p className="text-sm leading-relaxed text-zinc-200">{card.text}</p>
						</div>
					))}
				</div>

				{/* Filterable Digital Garden Notes */}
				<div className="mb-6 flex flex-wrap items-center justify-between gap-3">
					<h3 className="vibe-heading inline-flex items-center gap-2 text-xl font-bold">
						<Sparkles className={`h-4 w-4 ${isChaos ? 'text-[#CCFF00]' : 'text-blue-400'}`} />
						<span>Digital Garden ({filteredNotes.length})</span>
					</h3>

					<div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter garden notes">
						{TAG_LIST.map((tag) => {
							const active = activeTag === tag;
							return (
								<button
									key={tag}
									type="button"
									onClick={() => setActiveTag(tag)}
									data-testid={`garden-tag-${tag}`}
									className={`rounded-full px-3.5 py-1.5 font-mono text-xs font-bold transition-all ${
										active
											? isChaos
												? 'border-2 border-[#120F1D] bg-[#CCFF00] text-[#120F1D] shadow-[3px_3px_0_#00F5D4]'
												: 'bg-white text-zinc-950'
											: isChaos
												? 'border border-[#CCFF00]/40 bg-[#1B1630] text-purple-100 hover:border-[#CCFF00]'
												: 'border border-white/15 bg-white/5 text-zinc-300 hover:bg-white/10 hover:text-white'
									}`}
								>
									{t.tags[tag]}
								</button>
							);
						})}
					</div>
				</div>

				<motion.div layout className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
					<AnimatePresence mode="popLayout">
						{filteredNotes.map((note) => (
							<motion.button
								key={note.id}
								type="button"
								layout
								initial={{ opacity: 0, scale: 0.96 }}
								animate={{ opacity: 1, scale: 1 }}
								exit={{ opacity: 0, scale: 0.96 }}
								transition={{ duration: 0.2 }}
								onClick={() => setSelectedNote(note)}
								data-testid={`garden-note-${note.id}`}
								className={`group flex flex-col justify-between p-5 text-left transition-all ${
									isChaos
										? 'rounded-2xl border-2 border-[#CCFF00]/75 bg-[#1B1630] hover:-translate-y-1 hover:shadow-[5px_5px_0_#CCFF00]'
										: 'rounded-2xl border border-white/10 bg-[#111116] hover:border-blue-400/50 hover:bg-[#15151c]'
								}`}
							>
								<div>
									<div className="mb-3 flex items-center justify-between font-mono text-[11px]">
										<span
											className={`rounded px-2 py-0.5 uppercase ${
												isChaos ? 'bg-[#FF4D6D]/25 text-[#FF4D6D]' : 'bg-blue-500/15 text-blue-300'
											}`}
										>
											#{t.tags[note.tag]}
										</span>
										<span className="text-zinc-400">
											{note.date} · {note.readTime}
										</span>
									</div>
									<h4 className="vibe-heading text-base font-bold text-white group-hover:text-blue-300">
										{note.title[lang]}
									</h4>
									<p className="mt-2 text-xs leading-relaxed text-zinc-400">{note.excerpt[lang]}</p>
								</div>

								<div className="mt-4 flex items-center gap-1.5 font-mono text-[11px] text-emerald-400">
									<Link2 className="h-3.5 w-3.5" />
									<span>{note.linksTo.length} backlinks</span>
								</div>
							</motion.button>
						))}
					</AnimatePresence>
				</motion.div>
			</div>

			{/* Connected Digital Garden Note Modal */}
			<AnimatePresence>
				{selectedNote && (
					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						onClick={() => setSelectedNote(null)}
						className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
					>
						<motion.div
							initial={{ scale: 0.94, opacity: 0 }}
							animate={{ scale: 1, opacity: 1 }}
							exit={{ scale: 0.95, opacity: 0 }}
							onClick={(e) => e.stopPropagation()}
							className={`w-full max-w-xl p-6 ${
								isChaos
									? 'rounded-2xl border-2 border-[#00F5D4] bg-[#1B1630] shadow-[8px_8px_0_#CCFF00]'
									: 'rounded-2xl border border-white/15 bg-[#111116] shadow-2xl'
							}`}
						>
							<div className="mb-3 flex items-start justify-between gap-4">
								<span className="rounded bg-blue-500/20 px-2.5 py-0.5 font-mono text-xs font-bold uppercase text-blue-300">
									#{t.tags[selectedNote.tag]} · {selectedNote.date}
								</span>
								<button
									type="button"
									onClick={() => setSelectedNote(null)}
									aria-label="Close note"
									className="rounded-lg border border-white/15 p-1 text-zinc-300 hover:bg-white/10"
								>
									<X className="h-4 w-4" />
								</button>
							</div>

							<h3 className="vibe-heading text-2xl font-extrabold">{selectedNote.title[lang]}</h3>

							<div className="mt-4 space-y-3 text-sm leading-relaxed text-zinc-200">
								{selectedNote.body[lang].map((p) => (
									<p key={p}>{p}</p>
								))}
							</div>

							{selectedNote.linksTo.length > 0 && (
								<div className="mt-6 border-t border-white/10 pt-4">
									<div className="mb-2 font-mono text-xs text-zinc-400">{t.linkedPrefix}</div>
									<div className="flex flex-wrap gap-2">
										{selectedNote.linksTo.map((targetId) => {
											const target = GARDEN_NOTES.find((n) => n.id === targetId);
											if (!target) return null;
											return (
												<button
													key={targetId}
													type="button"
													onClick={() => setSelectedNote(target)}
													className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-emerald-300 hover:bg-white/10"
												>
													<Link2 className="h-3 w-3" />
													<span>{target.title[lang]}</span>
												</button>
											);
										})}
									</div>
								</div>
							)}
						</motion.div>
					</motion.div>
				)}
			</AnimatePresence>
		</section>
	);
}
