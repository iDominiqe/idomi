import { ExternalLink, Film, Music } from 'lucide-react';
import { useState } from 'react';
import { UI_COPY } from '../data/gardenData';
import type { Lang, VibeMode } from '../types';

interface FooterProps {
	vibe: VibeMode;
	lang: Lang;
	onTriggerSecret: () => void;
}

export function Footer({ vibe, lang, onTriggerSecret }: FooterProps) {
	const [pixelClicks, setPixelClicks] = useState(0);
	const t = UI_COPY[lang].footer;
	const isChaos = vibe === 'chaos';

	const handlePixelTap = () => {
		const next = pixelClicks + 1;
		if (next >= 5) {
			setPixelClicks(0);
			onTriggerSecret();
		} else {
			setPixelClicks(next);
		}
	};

	return (
		<footer
			className={`border-t py-10 ${
				isChaos ? 'border-[#CCFF00]/30 bg-[#120F1D]' : 'border-white/10 bg-[#09090B]'
			}`}
		>
			<div className="mx-auto flex max-w-6xl flex-col justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6">
				<div>
					<div className="vibe-heading text-lg font-extrabold text-white">idominiqe.com</div>
					<div className="mt-1 flex items-center gap-2 text-xs text-zinc-400">
						<span>{isChaos ? t.taglineChaos : t.taglineStrict}</span>
						<button
							type="button"
							onClick={handlePixelTap}
							data-testid="secret-pixel"
							aria-label="Hidden Easter Egg dot"
							title={`${pixelClicks}/5`}
							className={`h-2.5 w-2.5 rounded-full transition-transform hover:scale-150 ${
								pixelClicks > 0 ? 'bg-[#CCFF00]' : 'bg-zinc-600 hover:bg-emerald-400'
							}`}
						/>
					</div>
				</div>

				<div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
					<a
						href="/music/"
						className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-emerald-300 hover:bg-white/10"
					>
						<Music className="h-3.5 w-3.5" />
						<span>{t.musicLabel}</span>
					</a>
					<a
						href="/trailers/"
						className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-sky-300 hover:bg-white/10"
					>
						<Film className="h-3.5 w-3.5" />
						<span>{t.trailersLabel}</span>
					</a>
					<a
						href="/v-visionos/"
						className="inline-flex items-center gap-1 rounded-full border border-white/10 px-3 py-1.5 text-zinc-400 hover:text-white"
					>
						<span>{t.archiveLabel}</span>
						<ExternalLink className="h-3 w-3" />
					</a>
					<a
						href="https://github.com/iDominiqe"
						target="_blank"
						rel="noopener noreferrer"
						className="text-zinc-400 hover:text-white"
					>
						GitHub
					</a>
					<a
						href="https://t.me/idominiqe"
						target="_blank"
						rel="noopener noreferrer"
						className="text-zinc-400 hover:text-white"
					>
						Telegram
					</a>
				</div>
			</div>
		</footer>
	);
}
