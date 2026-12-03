import { motion, useMotionTemplate, useMotionValue, useSpring } from 'framer-motion';
import { ArrowDownRight, Cpu, MessageCircle, Radio, Send, Sparkles } from 'lucide-react';
import { UI_COPY } from '../data/gardenData';
import type { Lang, VibeMode } from '../types';

interface HeroProps {
	vibe: VibeMode;
	lang: Lang;
}

export function Hero({ vibe, lang }: HeroProps) {
	const t = UI_COPY[lang].hero;
	const isChaos = vibe === 'chaos';

	// Spring-smoothed cursor spotlight (disabled on touch devices via pointer check)
	const mouseX = useMotionValue(50);
	const mouseY = useMotionValue(35);
	const smoothX = useSpring(mouseX, { stiffness: 120, damping: 25 });
	const smoothY = useSpring(mouseY, { stiffness: 120, damping: 25 });

	const spotlightBg = useMotionTemplate`radial-gradient(620px circle at ${smoothX}% ${smoothY}%, ${
		isChaos ? 'rgba(204, 255, 0, 0.16)' : 'rgba(59, 130, 246, 0.15)'
	}, transparent 60%)`;

	const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
		if (e.pointerType === 'touch') return;
		const rect = e.currentTarget.getBoundingClientRect();
		if (rect.width <= 0 || rect.height <= 0) return;
		mouseX.set(((e.clientX - rect.left) / rect.width) * 100);
		mouseY.set(((e.clientY - rect.top) / rect.height) * 100);
	};

	const tgUrl = `https://t.me/idominiqe?text=${encodeURIComponent(
		lang === 'ru'
			? 'Привет, Доминик! Пишу с idominiqe.com по поводу проекта.'
			: 'Hi Dominique! Reaching out from idominiqe.com about a project.'
	)}`;
	const waUrl = `https://wa.me/?text=${encodeURIComponent(
		lang === 'ru'
			? 'Привет! Увидел твой Digital Garden на idominiqe.com — хочу обсудить проект.'
			: 'Hey Dominique! Saw your Digital Garden on idominiqe.com — let’s collaborate.'
	)}`;

	return (
		<section
			id="top"
			onPointerMove={handlePointerMove}
			className={`relative overflow-hidden border-b py-16 sm:py-24 ${
				isChaos ? 'chaos-dots-bg border-[#CCFF00]/35' : 'strict-grid-bg border-white/10'
			}`}
		>
			{/* Cursor-Following Interactive Mesh */}
			<motion.div
				aria-hidden="true"
				style={{ background: spotlightBg }}
				className="pointer-events-none absolute inset-0"
			/>

			<div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
				<div className="grid min-w-0 items-center gap-10 lg:grid-cols-12">
					<div className="min-w-0 lg:col-span-8">
						{/* Eyebrow / Vibe Badge */}
						<motion.div
							key={`${vibe}-${lang}-badge`}
							initial={{ opacity: 0, y: 10 }}
							animate={{ opacity: 1, y: 0 }}
							transition={{ duration: 0.35 }}
							className={`mb-5 inline-flex max-w-full min-w-0 items-center gap-2 px-3 py-1.5 font-mono text-[11px] font-medium sm:text-xs ${
								isChaos
									? 'rotate-[-1deg] rounded-lg border-2 border-[#CCFF00] bg-[#1B1630] text-[#CCFF00] shadow-[3px_3px_0_#FF4D6D]'
									: 'rounded-full border border-white/15 bg-white/5 text-blue-300'
							}`}
						>
							<span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400 animate-pulse" />
							<span className="min-w-0 whitespace-normal break-words leading-snug">{isChaos ? t.badgeChaos : t.badgeStrict}</span>
						</motion.div>

						{/* Kinetic Brand Headline */}
						<motion.h1
							initial={{ opacity: 0, y: 18 }}
							animate={{ opacity: 1, y: 0 }}
							transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
							className={`vibe-heading break-words text-3xl font-extrabold tracking-tight sm:text-6xl lg:text-7xl ${
								isChaos ? 'leading-[1.02]' : 'leading-[1.03]'
							}`}
						>
							<motion.span
								className="inline-block"
								whileHover={{ scale: 1.02 }}
								transition={{ type: 'spring', stiffness: 320 }}
							>
								idominiqe
							</motion.span>
							<span className={isChaos ? 'text-[#CCFF00]' : 'text-blue-500'}>.</span>
							<br />
							<span
								className={`text-xl font-bold sm:text-3xl lg:text-4xl ${
									isChaos ? 'text-[#00F5D4]' : 'text-zinc-400'
								}`}
							>
								{lang === 'ru'
									? isChaos
										? 'Цифровой Сад · 3D · Железо'
										: 'Инженерия Веба, 3D и Железа'
									: isChaos
										? 'Digital Garden · 3D · Hardware'
										: 'Creative Systems & Digital Garden'}
							</span>
						</motion.h1>

						<motion.p
							key={`${vibe}-${lang}-sub`}
							initial={{ opacity: 0 }}
							animate={{ opacity: 1 }}
							transition={{ duration: 0.35, delay: 0.1 }}
							className={`mt-5 max-w-2xl text-base leading-relaxed sm:text-lg ${
								isChaos ? 'text-purple-100/90' : 'text-zinc-300'
							}`}
						>
							{isChaos ? t.subChaos : t.subStrict}
						</motion.p>

						{/* CTA Action Row */}
						<div className="mt-8 flex flex-wrap items-center gap-3">
							<a
								href={tgUrl}
								target="_blank"
								rel="noopener noreferrer"
								className={`inline-flex items-center gap-2 px-5 py-3 text-sm font-bold transition-transform hover:-translate-y-0.5 ${
									isChaos
										? 'rounded-xl border-2 border-[#120F1D] bg-[#CCFF00] text-[#120F1D] shadow-[4px_4px_0_#FF4D6D]'
										: 'rounded-xl bg-white text-zinc-950 hover:bg-zinc-200'
								}`}
							>
								<Send className="h-4 w-4" />
								<span>{t.ctaPrimary}</span>
							</a>

							<a
								href={waUrl}
								target="_blank"
								rel="noopener noreferrer"
								className={`inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold transition-all hover:-translate-y-0.5 ${
									isChaos
										? 'rounded-xl border-2 border-[#00F5D4] bg-[#1B1630] text-[#00F5D4] shadow-[4px_4px_0_#00F5D4]'
										: 'rounded-xl border border-white/15 bg-white/5 text-white hover:bg-white/10'
								}`}
							>
								<MessageCircle className="h-4 w-4" />
								<span>{t.ctaSecondary}</span>
							</a>

							<a
								href="#case-studies"
								className={`inline-flex items-center gap-1.5 px-4 py-3 text-sm font-semibold ${
									isChaos ? 'text-[#CCFF00] underline decoration-wavy underline-offset-4' : 'text-zinc-300 hover:text-white'
								}`}
							>
								<span>{t.ctaScroll}</span>
								<ArrowDownRight className="h-4 w-4" />
							</a>
						</div>
					</div>

					{/* Right Credential / Lab Card */}
					<motion.aside
						layout
						className={`min-w-0 lg:col-span-4 ${
							isChaos
								? 'rotate-[1deg] rounded-2xl border-2 border-[#CCFF00] bg-[#1B1630] p-5 shadow-[6px_6px_0_#FF4D6D]'
								: 'rounded-2xl border border-white/12 bg-[#111116]/90 p-5 shadow-2xl'
						}`}
					>
						<div className="mb-4 flex items-center justify-between">
							<span className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-400">
								{isChaos ? t.statusTitleChaos : t.statusTitleStrict}
							</span>
							{isChaos ? (
								<Sparkles className="h-4 w-4 text-[#CCFF00]" />
							) : (
								<Cpu className="h-4 w-4 text-blue-400" />
							)}
						</div>

						<div className="space-y-3 text-xs sm:text-sm">
							<div className="flex items-start justify-between gap-2 border-b border-white/10 pb-2.5">
								<span className="text-zinc-400">{lang === 'ru' ? 'Образование' : 'Degree'}</span>
								<span className="text-right font-semibold">M.Sc. UTM · DMIB</span>
							</div>
							<div className="flex items-start justify-between gap-2 border-b border-white/10 pb-2.5">
								<span className="text-zinc-400">{lang === 'ru' ? 'Опыт' : 'Track'}</span>
								<span className="text-right font-semibold">
									{lang === 'ru' ? 'Метролог → Биоинженер → Телеком' : 'Metrology → Biomed → Telecom'}
								</span>
							</div>
							<div className="flex items-start justify-between gap-2 border-b border-white/10 pb-2.5">
								<span className="text-zinc-400">{lang === 'ru' ? 'Стек' : 'Platforms'}</span>
								<span className="text-right font-mono text-xs font-semibold text-emerald-400">
									Web · Android · Win · ESP32/STM32
								</span>
							</div>
							<div className="flex items-center justify-between gap-2 pt-1">
								<span className="inline-flex items-center gap-1.5 text-zinc-400">
									<Radio className="h-3.5 w-3.5 text-emerald-400" />
									{lang === 'ru' ? 'Живые сервисы' : 'Live Hubs'}
								</span>
								<div className="flex gap-2 font-mono text-xs">
									<a href="/music/" className="rounded bg-white/10 px-2 py-0.5 text-emerald-300 hover:bg-white/20">
										Music
									</a>
									<a href="/trailers/" className="rounded bg-white/10 px-2 py-0.5 text-sky-300 hover:bg-white/20">
										Trailers
									</a>
								</div>
							</div>
						</div>
					</motion.aside>
				</div>
			</div>
		</section>
	);
}
