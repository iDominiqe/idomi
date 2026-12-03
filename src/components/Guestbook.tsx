import { AnimatePresence, motion } from 'framer-motion';
import { MessageSquarePlus, RotateCcw, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { SEED_GUESTBOOK, STICKER_OPTIONS, UI_COPY } from '../data/gardenData';
import type { GuestbookEntry, Lang, VibeMode } from '../types';

const GUESTBOOK_KEY = 'idomi_guestbook_v1';

interface GuestbookProps {
	vibe: VibeMode;
	lang: Lang;
}

function loadEntries(): GuestbookEntry[] {
	try {
		const raw = localStorage.getItem(GUESTBOOK_KEY);
		if (!raw) return SEED_GUESTBOOK;
		const parsed = JSON.parse(raw) as GuestbookEntry[];
		return Array.isArray(parsed) && parsed.length > 0 ? parsed : SEED_GUESTBOOK;
	} catch {
		return SEED_GUESTBOOK;
	}
}

export function Guestbook({ vibe, lang }: GuestbookProps) {
	const [entries, setEntries] = useState<GuestbookEntry[]>(() => loadEntries());
	const [author, setAuthor] = useState('');
	const [message, setMessage] = useState('');
	const [sticker, setSticker] = useState(STICKER_OPTIONS[0]);
	const t = UI_COPY[lang].guestbook;
	const isChaos = vibe === 'chaos';

	useEffect(() => {
		try {
			localStorage.setItem(GUESTBOOK_KEY, JSON.stringify(entries));
		} catch {}
	}, [entries]);

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();
		const cleanMsg = message.trim();
		if (!cleanMsg) return;
		const cleanAuthor = author.trim() || (lang === 'ru' ? 'Гость' : 'Visitor');
		const next: GuestbookEntry = {
			id: `user-${Date.now()}`,
			author: cleanAuthor,
			sticker,
			message: cleanMsg,
			createdAt: new Date().toISOString().slice(0, 10),
			vibe,
			isUser: true,
		};
		setEntries((prev) => [next, ...prev]);
		setMessage('');
	};

	const removeEntry = (id: string) => {
		setEntries((prev) => prev.filter((item) => item.id !== id));
	};

	const resetEntries = () => {
		setEntries(SEED_GUESTBOOK);
	};

	return (
		<section id="guestbook" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
			<div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
				<div>
					<div
						className={`font-mono text-xs font-bold uppercase tracking-widest ${
							isChaos ? 'text-[#FF4D6D]' : 'text-blue-400'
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

			<div className="grid gap-8 lg:grid-cols-12">
				{/* Form */}
				<form
					onSubmit={handleSubmit}
					className={`lg:col-span-5 ${
						isChaos
							? 'rounded-2xl border-2 border-[#CCFF00] bg-[#1B1630] p-5 shadow-[6px_6px_0_#FF4D6D]'
							: 'rounded-2xl border border-white/12 bg-[#111116] p-5'
					}`}
				>
					<div className="space-y-4">
						<div>
							<label htmlFor="gb-author" className="mb-1.5 block font-mono text-xs text-zinc-400">
								{t.namePh}
							</label>
							<input
								id="gb-author"
								type="text"
								maxLength={40}
								value={author}
								onChange={(e) => setAuthor(e.target.value)}
								placeholder={t.namePh}
								className="w-full rounded-xl border border-white/15 bg-black/30 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-blue-400"
							/>
						</div>

						<div>
							<span className="mb-1.5 block font-mono text-xs text-zinc-400">
								{lang === 'ru' ? 'Стикер' : 'Sticker'}
							</span>
							<div className="flex flex-wrap gap-2">
								{STICKER_OPTIONS.map((emoji) => (
									<button
										key={emoji}
										type="button"
										onClick={() => setSticker(emoji)}
										className={`flex h-9 w-9 items-center justify-center rounded-lg text-base transition-transform ${
											sticker === emoji
												? isChaos
													? 'scale-110 border-2 border-[#120F1D] bg-[#CCFF00]'
													: 'scale-110 border border-blue-400 bg-blue-500/20'
												: 'border border-white/10 bg-white/5 hover:bg-white/10'
										}`}
									>
										{emoji}
									</button>
								))}
							</div>
						</div>

						<div>
							<label htmlFor="gb-msg" className="mb-1.5 block font-mono text-xs text-zinc-400">
								{lang === 'ru' ? 'Сообщение' : 'Note'}
							</label>
							<textarea
								id="gb-msg"
								rows={3}
								maxLength={240}
								required
								value={message}
								onChange={(e) => setMessage(e.target.value)}
								placeholder={t.msgPh}
								className="w-full rounded-xl border border-white/15 bg-black/30 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-blue-400"
							/>
						</div>

						<div className="flex flex-wrap items-center justify-between gap-2 pt-1">
							<button
								type="submit"
								data-testid="guestbook-submit"
								className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-bold transition-transform hover:-translate-y-0.5 ${
									isChaos
										? 'rounded-xl border-2 border-[#120F1D] bg-[#CCFF00] text-[#120F1D] shadow-[4px_4px_0_#00F5D4]'
										: 'rounded-xl bg-white text-zinc-950 hover:bg-zinc-200'
								}`}
							>
								<MessageSquarePlus className="h-4 w-4" />
								<span>{t.postBtn}</span>
							</button>

							<button
								type="button"
								onClick={resetEntries}
								className="inline-flex items-center gap-1 font-mono text-[11px] text-zinc-400 hover:text-white"
							>
								<RotateCcw className="h-3 w-3" />
								<span>{t.clearBtn}</span>
							</button>
						</div>
					</div>
				</form>

				{/* Live Wall Cards */}
				<div className="grid gap-3 sm:grid-cols-2 lg:col-span-7">
					<AnimatePresence mode="popLayout">
						{entries.map((item) => (
							<motion.article
								key={item.id}
								layout
								initial={{ opacity: 0, y: 12 }}
								animate={{ opacity: 1, y: 0 }}
								exit={{ opacity: 0, scale: 0.92 }}
								className={`flex flex-col justify-between p-4 ${
									isChaos
										? 'rounded-2xl border-2 border-[#00F5D4]/60 bg-[#1B1630]'
										: 'rounded-2xl border border-white/10 bg-[#111116]'
								}`}
							>
								<div className="flex items-start justify-between gap-2">
									<div className="flex items-center gap-2.5">
										<span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-base">
											{item.sticker}
										</span>
										<div>
											<div className="text-sm font-bold text-white">{item.author}</div>
											<div className="font-mono text-[10px] text-zinc-400">{item.createdAt}</div>
										</div>
									</div>

									{item.isUser && (
										<button
											type="button"
											onClick={() => removeEntry(item.id)}
											aria-label="Delete your entry"
											className="rounded p-1 text-zinc-400 hover:bg-white/10 hover:text-rose-400"
										>
											<Trash2 className="h-3.5 w-3.5" />
										</button>
									)}
								</div>

								<p className="mt-3 text-xs leading-relaxed text-zinc-200">{item.message}</p>
							</motion.article>
						))}
					</AnimatePresence>
				</div>
			</div>
		</section>
	);
}
