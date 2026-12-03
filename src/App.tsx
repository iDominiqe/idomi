import { MotionConfig } from 'framer-motion';
import { useEffect, useState } from 'react';
import { CaseStudies } from './components/CaseStudies';
import { EasterEggModal } from './components/EasterEggModal';
import { Footer } from './components/Footer';
import { Guestbook } from './components/Guestbook';
import { Hero } from './components/Hero';
import { Navbar } from './components/Navbar';
import { NowAndGarden } from './components/NowAndGarden';
import type { Lang, VibeMode } from './types';

const VIBE_KEY = 'idomi_vibe_v1';
const LANG_KEY = 'idomi_lang_v1';

export default function App() {
	const [vibe, setVibe] = useState<VibeMode>(() => {
		try {
			return localStorage.getItem(VIBE_KEY) === 'chaos' ? 'chaos' : 'strict';
		} catch {
			return 'strict';
		}
	});

	const [lang, setLang] = useState<Lang>(() => {
		try {
			if (localStorage.getItem(LANG_KEY) === 'ru') return 'ru';
			return navigator.language.toLowerCase().startsWith('ru') ? 'ru' : 'en';
		} catch {
			return 'en';
		}
	});

	const [secretOpen, setSecretOpen] = useState(false);

	useEffect(() => {
		document.documentElement.setAttribute('data-vibe', vibe);
		try {
			localStorage.setItem(VIBE_KEY, vibe);
		} catch {}
	}, [vibe]);

	useEffect(() => {
		document.documentElement.setAttribute('lang', lang);
		try {
			localStorage.setItem(LANG_KEY, lang);
		} catch {}
	}, [lang]);

	// Global keyboard Easter Egg: type "dominique" anywhere outside form inputs
	useEffect(() => {
		let buffer = '';
		const onKeyDown = (e: KeyboardEvent) => {
			const tag = (e.target as HTMLElement | null)?.tagName;
			if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
			if (e.key.length === 1) {
				buffer = (buffer + e.key.toLowerCase()).slice(-9);
				if (buffer === 'dominique') {
					buffer = '';
					setSecretOpen(true);
				}
			}
		};
		window.addEventListener('keydown', onKeyDown);
		return () => window.removeEventListener('keydown', onKeyDown);
	}, []);

	return (
		<MotionConfig reducedMotion="user">
			<div data-vibe={vibe} className="min-h-screen transition-colors duration-300">
				<Navbar
					vibe={vibe}
					onToggleVibe={() => setVibe((v) => (v === 'strict' ? 'chaos' : 'strict'))}
					lang={lang}
					onToggleLang={() => setLang((l) => (l === 'en' ? 'ru' : 'en'))}
				/>
				<main>
					<Hero vibe={vibe} lang={lang} />
					<CaseStudies vibe={vibe} lang={lang} />
					<NowAndGarden vibe={vibe} lang={lang} />
					<Guestbook vibe={vibe} lang={lang} />
				</main>
				<Footer vibe={vibe} lang={lang} onTriggerSecret={() => setSecretOpen(true)} />
				<EasterEggModal open={secretOpen} onClose={() => setSecretOpen(false)} vibe={vibe} lang={lang} />
			</div>
		</MotionConfig>
	);
}
