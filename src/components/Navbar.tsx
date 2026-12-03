import { motion } from 'framer-motion';
import { Globe, Sparkles, Terminal, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { UI_COPY } from '../data/gardenData';
import type { Lang, VibeMode } from '../types';

interface NavbarProps {
	vibe: VibeMode;
	onToggleVibe: () => void;
	lang: Lang;
	onToggleLang: () => void;
}

export function Navbar({ vibe, onToggleVibe, lang, onToggleLang }: NavbarProps) {
	const [menuOpen, setMenuOpen] = useState(false);
	const t = UI_COPY[lang].nav;
	const isChaos = vibe === 'chaos';

	const navLinks = [
		{ href: '#case-studies', label: t.work },
		{ href: '#now-garden', label: t.now },
		{ href: '#guestbook', label: t.guestbook },
	];

	return (
		<header
			className={`sticky top-0 z-40 border-b backdrop-blur-xl transition-colors duration-300 ${
				isChaos
					? 'border-[#CCFF00]/40 bg-[#120F1D]/85'
					: 'border-white/10 bg-[#09090B]/80'
			}`}
		>
			<div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
				{/* Brand */}
				<a href="#top" className="group flex min-w-0 items-center gap-2 text-white no-underline">
					<span
						className={`flex h-8 w-8 shrink-0 items-center justify-center text-xs font-extrabold transition-transform group-hover:scale-105 ${
							isChaos
								? 'rotate-[-4deg] rounded-lg border-2 border-[#CCFF00] bg-[#FF4D6D] text-white shadow-[3px_3px_0_#CCFF00]'
								: 'rounded-lg border border-white/20 bg-white/5 text-blue-400'
						}`}
					>
						iD
					</span>
					<span className="vibe-heading truncate text-sm font-bold tracking-tight sm:text-base">
						idominiqe
						{isChaos && <span className="ml-1 hidden text-[#CCFF00] sm:inline">.garden</span>}
					</span>
				</a>

				{/* Desktop Nav Links */}
				<nav className="hidden items-center gap-6 md:flex">
					{navLinks.map((link) => (
						<a
							key={link.href}
							href={link.href}
							className={`text-sm font-medium transition-colors ${
								isChaos
									? 'text-purple-100/80 hover:text-[#CCFF00]'
									: 'text-zinc-400 hover:text-white'
							}`}
						>
							{link.label}
						</a>
					))}
				</nav>

				{/* Vibe Switcher + Lang Toggle */}
				<div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
					<button
						type="button"
						onClick={onToggleVibe}
						data-testid="vibe-switcher"
						aria-label="Toggle Vibe Mode"
						className={`relative flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold transition-all ${
							isChaos
								? 'border-2 border-[#00F5D4] bg-[#CCFF00] text-[#120F1D] shadow-[3px_3px_0_#FF4D6D]'
								: 'border border-white/15 bg-white/5 text-zinc-100 hover:border-blue-400/50 hover:bg-white/10'
						}`}
					>
						<motion.span
							key={vibe}
							initial={{ rotate: -20, scale: 0.7 }}
							animate={{ rotate: 0, scale: 1 }}
							transition={{ type: 'spring', stiffness: 400, damping: 20 }}
							className="inline-flex"
						>
							{isChaos ? <Sparkles className="h-3.5 w-3.5" /> : <Terminal className="h-3.5 w-3.5 text-blue-400" />}
						</motion.span>
						<span>{isChaos ? t.chaosLabel : t.strictLabel}</span>
					</button>

					<button
						type="button"
						onClick={onToggleLang}
						data-testid="lang-toggle"
						aria-label="Switch Language"
						className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 font-mono text-[11px] font-bold uppercase transition-colors ${
							isChaos
								? 'border-2 border-[#CCFF00]/60 bg-[#1B1630] text-[#CCFF00] hover:bg-[#241C42]'
								: 'border border-white/15 bg-white/5 text-zinc-300 hover:text-white'
						}`}
					>
						<Globe className="h-3 w-3" />
						<span>{lang}</span>
					</button>

					<button
						type="button"
						onClick={() => setMenuOpen((o) => !o)}
						className="inline-flex rounded-lg border border-white/15 p-1.5 text-zinc-300 md:hidden"
						aria-label="Toggle mobile menu"
					>
						{menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
					</button>
				</div>
			</div>

			{/* Mobile Drawer */}
			{menuOpen && (
				<div
					className={`border-t px-4 py-3 md:hidden ${
						isChaos ? 'border-[#CCFF00]/30 bg-[#1B1630]' : 'border-white/10 bg-[#111116]'
					}`}
				>
					<div className="flex flex-col gap-2">
						{navLinks.map((link) => (
							<a
								key={link.href}
								href={link.href}
								onClick={() => setMenuOpen(false)}
								className="rounded-lg px-3 py-2 text-sm font-medium text-white/90 hover:bg-white/10"
							>
								{link.label}
							</a>
						))}
					</div>
				</div>
			)}
		</header>
	);
}
