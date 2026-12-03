import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Layers, X } from 'lucide-react';
import { useState } from 'react';
import { CASE_STUDIES, ECOSYSTEM_LINKS, UI_COPY } from '../data/gardenData';
import type { CaseStudy, Lang, VibeMode } from '../types';
import { BeforeAfterSlider } from './BeforeAfterSlider';

interface CaseStudiesProps {
	vibe: VibeMode;
	lang: Lang;
}

export function CaseStudies({ vibe, lang }: CaseStudiesProps) {
	const [activeStudy, setActiveStudy] = useState<CaseStudy | null>(null);
	const t = UI_COPY[lang].cases;
	const isChaos = vibe === 'chaos';

	return (
		<section id="case-studies" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
			<div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
				<div>
					<div
						className={`font-mono text-xs font-bold uppercase tracking-widest ${
							isChaos ? 'text-[#CCFF00]' : 'text-blue-400'
						}`}
					>
						{isChaos ? t.eyebrowChaos : t.eyebrowStrict}
					</div>
					<h2 className="vibe-heading mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
						{isChaos ? t.titleChaos : t.titleStrict}
					</h2>
				</div>
				<p className="max-w-md text-sm text-zinc-400">{isChaos ? t.subtitleChaos : t.subtitleStrict}</p>
			</div>

			{/* Interactive Case Study Cards */}
			<div className="grid gap-6 lg:grid-cols-3">
				{CASE_STUDIES.map((study, idx) => (
					<motion.article
						key={study.id}
						layout
						initial={{ opacity: 0, y: 16 }}
						whileInView={{ opacity: 1, y: 0 }}
						viewport={{ once: true, amount: 0.2 }}
						transition={{ duration: 0.35, delay: idx * 0.05 }}
						className={`flex flex-col justify-between gap-4 p-5 transition-all ${
							isChaos
								? 'rounded-2xl border-2 border-[#CCFF00] bg-[#1B1630] shadow-[5px_5px_0_#00F5D4]'
								: 'rounded-2xl border border-white/12 bg-[#111116] hover:border-white/25'
						}`}
					>
						<div>
							<div className="mb-3 flex items-center justify-between gap-2">
								<span
									className={`px-2.5 py-0.5 font-mono text-[11px] font-bold ${
										isChaos
											? 'rounded border border-[#FF4D6D] bg-[#FF4D6D]/20 text-[#FF4D6D]'
											: 'rounded-full bg-white/10 text-zinc-200'
									}`}
								>
									{study.role[lang]} · {study.year}
								</span>
								<span className="font-mono text-[11px] text-emerald-400">
									{isChaos ? study.metricChaos[lang] : study.metricStrict[lang]}
								</span>
							</div>

							<h3 className="vibe-heading text-xl font-bold">{study.title}</h3>
							<p className="mt-1.5 text-sm text-zinc-300">
								{isChaos ? study.taglineChaos[lang] : study.taglineStrict[lang]}
							</p>

							<div className="mt-4">
								<BeforeAfterSlider study={study} vibe={vibe} lang={lang} />
							</div>

							<div className="mt-4 flex flex-wrap gap-1.5">
								{study.stack.map((tech) => (
									<span
										key={tech}
										className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-[11px] text-zinc-300"
									>
										{tech}
									</span>
								))}
							</div>
						</div>

						<div className="flex items-center justify-between gap-2 border-t border-white/10 pt-3">
							<button
								type="button"
								onClick={() => setActiveStudy(study)}
								data-testid={`open-study-${study.id}`}
								className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
									isChaos
										? 'bg-[#CCFF00] text-[#120F1D] hover:bg-[#d8ff38]'
										: 'bg-white/10 text-white hover:bg-white/20'
								}`}
							>
								<Layers className="h-3.5 w-3.5" />
								<span>{t.inspect}</span>
							</button>

							<a
								href={study.liveUrl}
								target="_blank"
								rel="noopener noreferrer"
								className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-300 hover:text-white"
							>
								<span>{t.live}</span>
								<ArrowUpRight className="h-3.5 w-3.5" />
							</a>
						</div>
					</motion.article>
				))}
			</div>

			{/* Live Subdomain Strip */}
			<div className="mt-10">
				<div className="mb-3 font-mono text-xs font-bold uppercase tracking-wider text-zinc-400">
					{lang === 'ru' ? 'Живые поддомены и хабы экосистемы' : 'Live Ecosystem Subdomains & Hubs'}
				</div>
				<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
					{ECOSYSTEM_LINKS.map((item) => (
						<a
							key={item.name}
							href={item.url}
							target={item.url.startsWith('http') ? '_blank' : undefined}
							rel={item.url.startsWith('http') ? 'noopener noreferrer' : undefined}
							className={`group flex items-center justify-between gap-3 px-4 py-3 transition-all ${
								isChaos
									? 'rounded-xl border-2 border-[#00F5D4]/60 bg-[#1B1630] hover:-translate-y-0.5 hover:border-[#CCFF00]'
									: 'rounded-xl border border-white/10 bg-[#111116] hover:border-white/25 hover:bg-[#18181f]'
							}`}
						>
							<div className="min-w-0">
								<div className="truncate text-sm font-bold text-white">{item.name}</div>
								<div className="truncate text-xs text-zinc-400">{item.tag[lang]}</div>
							</div>
							<span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-zinc-300 group-hover:text-white">
								{item.badge}
								<ArrowUpRight className="h-3 w-3" />
							</span>
						</a>
					))}
				</div>
			</div>

			{/* Expandable Problem -> Process -> Result Modal */}
			<AnimatePresence>
				{activeStudy && (
					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						onClick={() => setActiveStudy(null)}
						role="dialog"
						aria-modal="true"
						className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
					>
						<motion.div
							initial={{ scale: 0.94, opacity: 0 }}
							animate={{ scale: 1, opacity: 1 }}
							exit={{ scale: 0.95, opacity: 0 }}
							onClick={(e) => e.stopPropagation()}
							className={`max-h-[90vh] w-full max-w-2xl overflow-y-auto p-6 ${
								isChaos
									? 'rounded-2xl border-2 border-[#CCFF00] bg-[#1B1630] shadow-[8px_8px_0_#FF4D6D]'
									: 'rounded-2xl border border-white/15 bg-[#111116] shadow-2xl'
							}`}
						>
							<div className="mb-4 flex items-start justify-between gap-4">
								<div>
									<div className="font-mono text-xs text-emerald-400">
										{activeStudy.role[lang]} · {activeStudy.year}
									</div>
									<h3 className="vibe-heading mt-1 text-2xl font-extrabold">{activeStudy.title}</h3>
								</div>
								<button
									type="button"
									onClick={() => setActiveStudy(null)}
									aria-label="Close case study modal"
									className="rounded-lg border border-white/15 p-1.5 text-zinc-300 hover:bg-white/10"
								>
									<X className="h-4 w-4" />
								</button>
							</div>

							<BeforeAfterSlider study={activeStudy} vibe={vibe} lang={lang} />

							<div className="mt-5 grid gap-4 sm:grid-cols-3">
								<div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5">
									<div className="font-mono text-[11px] font-bold uppercase text-rose-300">{t.problem}</div>
									<p className="mt-1.5 text-xs leading-relaxed text-zinc-200">{activeStudy.problem[lang]}</p>
								</div>
								<div className="rounded-xl border border-blue-500/30 bg-blue-500/10 p-3.5">
									<div className="font-mono text-[11px] font-bold uppercase text-blue-300">{t.process}</div>
									<p className="mt-1.5 text-xs leading-relaxed text-zinc-200">{activeStudy.process[lang]}</p>
								</div>
								<div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5">
									<div className="font-mono text-[11px] font-bold uppercase text-emerald-300">{t.result}</div>
									<p className="mt-1.5 text-xs leading-relaxed text-zinc-200">{activeStudy.result[lang]}</p>
								</div>
							</div>

							<div className="mt-5 flex flex-wrap justify-end gap-2">
								<a
									href={activeStudy.repoUrl}
									target="_blank"
									rel="noopener noreferrer"
									className="rounded-lg border border-white/15 px-3.5 py-2 text-xs font-semibold text-zinc-200 hover:bg-white/10"
								>
									GitHub Repo
								</a>
								<a
									href={activeStudy.liveUrl}
									target="_blank"
									rel="noopener noreferrer"
									className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-zinc-200"
								>
									<span>{t.live}</span>
									<ArrowUpRight className="h-3.5 w-3.5" />
								</a>
							</div>
						</motion.div>
					</motion.div>
				)}
			</AnimatePresence>
		</section>
	);
}
