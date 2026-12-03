import type { CaseStudy, EcosystemQuickLink, GardenNote, GuestbookEntry } from '../types';

export const UI_COPY = {
	en: {
		nav: {
			work: 'Case Studies',
			now: '/now & Garden',
			guestbook: 'Guestbook',
			strictLabel: 'Strict / Pro',
			chaosLabel: 'Creative Chaos',
		},
		hero: {
			badgeStrict: 'M.Sc. UTM (DMIB) · Telecom & Systems Engineer · Available for Freelance',
			badgeChaos: '⚡ telecom engineer by day · pixel & microcontroller tinkerer by night',
			subStrict:
				'I architect high-performance web applications, 3D WebGL showcases, cross-platform Android/Windows software, and custom ESP32 / STM32 hardware — transparently scoped and built without agency markup.',
			subChaos:
				'Ex-biomedical metrology engineer & UTM grad currently keeping telecom networks alive — and building 3D cities, Spatial audio apps, Android tools & solder-fume ESP32 boards for humans who actually care about craft.',
			ctaPrimary: 'Start a Project on Telegram',
			ctaSecondary: 'WhatsApp Ping',
			ctaScroll: 'Explore Case Studies',
			statusTitleStrict: 'Engineering Credentials',
			statusTitleChaos: 'Currently in Dominique’s Lab',
		},
		cases: {
			eyebrowStrict: '01 / ENGINEERING CASE STUDIES',
			eyebrowChaos: '01 / BEFORE → AFTER LAB LOGS',
			titleStrict: 'Interactive Architecture Transformations',
			titleChaos: 'How messy problems turned into fast products',
			subtitleStrict: 'Drag the comparison slider on each build or open the full technical breakdown.',
			subtitleChaos: 'Slide left ↔ right to see the glow-up. No fake dribble shots — live production apps.',
			problem: 'Problem',
			process: 'Process',
			result: 'Result',
			inspect: 'Deep-Dive Spec',
			live: 'Live App',
		},
		now: {
			eyebrowStrict: '02 / STATUS & DIGITAL GARDEN',
			eyebrowChaos: '02 / THE /NOW CORNER & BRAIN DUMP',
			titleStrict: 'Current Focus & Engineering Notes',
			titleChaos: 'What I’m building, reading & overthinking in Dec 2026',
			buildingLabel: 'Building',
			readingLabel: 'Reading',
			listeningLabel: 'Listening',
			hardwareLabel: 'Bench / Hardware',
			buildingStrict: 'Digital Garden architecture, React 18 interactive case studies, and STM32 telemetry firmware.',
			buildingChaos: 'Teaching this website two completely opposite personalities & tuning ESP32 packets at 2 AM.',
			readingStrict: 'Designing Data-Intensive Applications (Kleppmann) & STM32 HAL DMA reference manuals.',
			readingChaos: 'Distributed systems notes + deep dives into Apple VisionOS spatial shader math.',
			listeningStrict: 'The Weeknd · 320k Synthwave mixes via Soundbeats & SomaFM Groove Salad.',
			listeningChaos: '24/7 Sonic loops on my own Soundbeats player (with zero Safari crashes now lol).',
			hardwareStrict: 'ESP32-S3 LoRa sensor nodes & custom KiCad calibration jigs.',
			hardwareChaos: 'Two half-soldered ESP32-S3 boards and an STM32 BluePill refusing to flash nicely.',
			tags: {
				all: 'All Notes',
				thoughts: 'Thoughts',
				tools: 'Tools',
				design: 'Design',
				life: 'Life',
			},
			linkedPrefix: 'Linked notes:',
		},
		guestbook: {
			eyebrowStrict: '03 / VISITOR LEDGER',
			eyebrowChaos: '03 / RETRO-MODERN WALL',
			titleStrict: 'Sign the Guestbook',
			titleChaos: 'Stick a note on the Digital Wall',
			subtitleStrict: 'Leave feedback, partnership inquiries, or a quick note persisted in local storage.',
			subtitleChaos: 'Pick an emoji sticker, drop a hot take or hello — it sticks right onto your browser wall!',
			namePh: 'Your name or @handle',
			msgPh: 'Leave a quick thought, review, or project spark...',
			postBtn: 'Post to Wall',
			clearBtn: 'Reset custom entries',
		},
		footer: {
			taglineStrict: 'Built with React, TypeScript, Tailwind CSS & Framer Motion · Hosted on Cloudflare Anycast.',
			taglineChaos: 'Hand-crafted by Dominique · Try typing "dominique" anywhere or click that tiny dot →',
			archiveLabel: 'Legacy VisionOS Archive',
			musicLabel: 'Soundbeats Music',
			trailersLabel: 'Trailers Theater',
		},
	},
	ru: {
		nav: {
			work: 'Кейсы',
			now: '/now и Сад',
			guestbook: 'Стена',
			strictLabel: 'Strict / Pro',
			chaosLabel: 'Creative Chaos',
		},
		hero: {
			badgeStrict: 'M.Sc. UTM (DMIB) · Инженер телекома и систем · Открыт к проектам',
			badgeChaos: '⚡ инженер телекома днём · сборщик 3D-сайтов и ESP32-железа ночью',
			subStrict:
				'Проектирую быстрые веб-приложения, 3D WebGL-витрины, софт под Android и Windows, а также кастомные устройства на Arduino, ESP32 и STM32 — без завышенных чеков и с фокусом на надёжный результат.',
			subChaos:
				'Бывший метролог медоборудования и биоинженер из UTM (DMIB), сейчас работаю в телекоме — а в свободное время собираю сайты, мобильные приложения, пространственные плееры и паяю платы для людей, которым нужен живой продукт.',
			ctaPrimary: 'Написать в Telegram',
			ctaSecondary: 'Пинг в WhatsApp',
			ctaScroll: 'Смотреть кейсы До/После',
			statusTitleStrict: 'Инженерный профиль',
			statusTitleChaos: 'Сейчас в лаборатории Доминика',
		},
		cases: {
			eyebrowStrict: '01 / ИНЖЕНЕРНЫЕ КЕЙСЫ',
			eyebrowChaos: '01 / ЛАБОРАТОРИЯ ДО → ПОСЛЕ',
			titleStrict: 'Интерактивный разбор архитектуры',
			titleChaos: 'Как из хаоса и багов получались живые продукты',
			subtitleStrict: 'Потяните ползунок «До / После» на карточке или откройте полный технический разбор.',
			subtitleChaos: 'Тяни слайдер влево ↔ вправо — все проекты реально работают в проде.',
			problem: 'Проблема',
			process: 'Процесс',
			result: 'Результат',
			inspect: 'Подробнее',
			live: 'Открыть сайт',
		},
		now: {
			eyebrowStrict: '02 / СЕЙЧАС И ЦИФРОВОЙ САД',
			eyebrowChaos: '02 / РАЗДЕЛ /NOW И ЗАМЕТКИ',
			titleStrict: 'Текущий фокус и база знаний',
			titleChaos: 'Что я сейчас пилю, читаю и слушаю в декабре 2026',
			buildingLabel: 'Собираю',
			readingLabel: 'Читаю',
			listeningLabel: 'Слушаю',
			hardwareLabel: 'На столе / Железо',
			buildingStrict: 'Цифровой сад на React 18, интерактивные кейсы «До / После» и телеметрию на STM32.',
			buildingChaos: 'Научил один сайт жить в двух полярных режимах + кручу пакеты на ESP32 в 2 ночи.',
			readingStrict: 'Высоконагруженные приложения (Kleppmann) и даташиты DMA на STM32.',
			readingChaos: 'Заметки по edge-архитектуре + математика шейдеров VisionOS.',
			listeningStrict: 'The Weeknd · 320k Synthwave в Soundbeats и SomaFM Groove Salad.',
			listeningChaos: 'Кручу миксы 24/7 в своём Soundbeats (который больше не вылетает на iPhone).',
			hardwareStrict: 'Узлы LoRa на ESP32-S3 и отладочные стенды в KiCad.',
			hardwareChaos: 'Две полу-распаянные платы ESP32-S3 и капризный STM32 BluePill.',
			tags: {
				all: 'Все заметки',
				thoughts: 'Мысли',
				tools: 'Инструменты',
				design: 'Дизайн',
				life: 'Жизнь',
			},
			linkedPrefix: 'Связанные заметки:',
		},
		guestbook: {
			eyebrowStrict: '03 / КНИГА ОТЗЫВОВ',
			eyebrowChaos: '03 / СТЕНА ГОСТЕЙ',
			titleStrict: 'Оставить запись',
			titleChaos: 'Приклей стикер на стену',
			subtitleStrict: 'Оставьте отзыв, идею сотрудничества или пару слов — записи сохраняются локально.',
			subtitleChaos: 'Выбери эмодзи-стикер и оставь привет — всё сохраняется прямо у тебя в браузере!',
			namePh: 'Твоё имя или @ник',
			msgPh: 'Оставь пару слов, идею проекта или фидбек...',
			postBtn: 'Прикрепить на стену',
			clearBtn: 'Сбросить мои записи',
		},
		footer: {
			taglineStrict: 'Создано на React, TypeScript, Tailwind CSS и Framer Motion · Cloudflare Anycast.',
			taglineChaos: 'Собрано руками Доминика · Набери «dominique» с клавиатуры или кликни 5 раз по точке →',
			archiveLabel: 'Архив VisionOS',
			musicLabel: 'Музыка Soundbeats',
			trailersLabel: 'Кинохаб Трейлеров',
		},
	},
} as const;

export const CASE_STUDIES: CaseStudy[] = [
	{
		id: 'aegis-cs2',
		slug: 'aegis-cs2',
		title: 'AEGIS // CS2 5v5 Hub & Live Telemetry',
		role: { en: 'Full-Stack & Edge Architect', ru: 'Full-Stack и Edge-архитектор' },
		year: '2026',
		stack: ['React 18', 'TypeScript', 'Cloudflare Workers + D1', 'Steam / A2S'],
		liveUrl: 'https://cs2.idominiqe.com/',
		repoUrl: 'https://github.com/iDominiqe/cs2',
		accent: '#f97316',
		metricStrict: { en: '0 KV quota lockouts · 15,000+ indexed items', ru: '0 лимитов KV · 15 000+ предметов в базе' },
		metricChaos: { en: 'Zero daily-limit crashes + live server ping!', ru: 'Никаких блокировок лимитов + живой пинг!' },
		taglineStrict: {
			en: 'Edge SQL migration removing daily write quotas for 5v5 matchmaking & P2P market.',
			ru: 'Миграция на Edge SQL сняла суточные лимиты для 5v5 матчинга и P2P-маркета.',
		},
		taglineChaos: {
			en: 'When Cloudflare KV free tier choked on chat & trades, D1 SQLite saved the whole arena.',
			ru: 'Когда лимиты KV душили чат и обмены, перевод на D1 SQLite спас всю арену.',
		},
		problem: {
			en: 'Free Cloudflare KV daily write limits broke real-time visitor chat and dynamic skin pricing whenever traffic spiked.',
			ru: 'Дневные лимиты записи бесплатного Cloudflare KV обрубали живой чат и обновления цен при росте трафика.',
		},
		process: {
			en: 'Architected a Cloudflare D1 relational schema for messages, server heartbeats, and P2P listings paired with Steam / UDP A2S status polling.',
			ru: 'Спроектировал реляционную схему в Cloudflare D1 для сообщений, состояния серверов и лотов, объединив её с опросом UDP A2S.',
		},
		result: {
			en: 'Eliminated quota errors completely while scaling cleanly across 5v5 squad veto rooms and a 15,000+ item wiki.',
			ru: 'Ошибки квоты исчезли полностью, а 5v5 лобби и вики на 15 000+ скинов работают стабильно без платных тарифов.',
		},
		beforeVisual: {
			label: { en: 'BEFORE · KV Botched Limits', ru: 'ДО · Лимиты Cloudflare KV' },
			headline: { en: 'HTTP 429 · KV Write Quota Exceeded', ru: 'HTTP 429 · Исчерпан лимит записи KV' },
			bullets: {
				en: ['1,000 writes/day ceiling', 'Static JSON polled manually', 'No relational trade filtering'],
				ru: ['Потолок 1 000 записей в сутки', 'Ручное обновление статического JSON', 'Нет реляционных фильтров маркета'],
			},
			latency: '429 Blocked',
		},
		afterVisual: {
			label: { en: 'AFTER · Cloudflare D1 Edge SQL', ru: 'ПОСЛЕ · Cloudflare D1 Edge SQL' },
			headline: { en: '5M reads/day · Indexed Live D1 + A2S', ru: '5M чтений/день · Индексы D1 + A2S' },
			bullets: {
				en: ['Sub-25ms edge SQL queries', 'Real-time Telegram & Web sync', '15k+ searchable wiki + P2P escrow'],
				ru: ['Edge-запросы быстрее 25 мс', 'Мгновенная связка Web ↔ Telegram', 'Поиск по 15k+ скинам и P2P-маркет'],
			},
			latency: '22 ms Edge',
		},
	},
	{
		id: 'soundbeats-spatial',
		slug: 'soundbeats-spatial',
		title: 'Soundbeats Hi-Res Spatial Audio',
		role: { en: 'Audio DSP & Frontend Lead', ru: 'Audio DSP и Frontend-инженер' },
		year: '2026',
		stack: ['Web Audio API', 'TypeScript', 'Canvas FFT', '5-Band EQ'],
		liveUrl: 'https://idominiqe.com/music/',
		repoUrl: 'https://github.com/iDominiqe/idomi',
		accent: '#10b981',
		metricStrict: { en: '9 Open Providers · -75% Mobile GPU Layer Load', ru: '9 аудио-источников · -75% нагрузки GPU на iOS' },
		metricChaos: { en: 'iPhone 14 stopped crashing & glass actually glows!', ru: 'iPhone 14 перестал вылетать, а стекло реально прозрачное!' },
		taglineStrict: {
			en: 'Client-side FLAC/320k aggregator with 5-band BiquadFilter DSP and zero-crash iOS rendering.',
			ru: 'Клиентский агрегатор FLAC/320k с 5-полосным эквалайзером и защитой памяти для iOS Safari.',
		},
		taglineChaos: {
			en: 'Tamed iOS WebKit GPU crashes, fixed the stuck top-4 Discover loop & added 12 genre rabbit holes.',
			ru: 'Укротил вылеты iOS Safari, починил зациклившийся топ-4 Discover и добавил 12 жанров.',
		},
		problem: {
			en: 'Heavy backdrop blur layers + dual preloaded audio buffers caused iPhone 14 Safari tab crashes, while top tracks repeated in Discover.',
			ru: 'Тяжёлые слои blur и двойная предзагрузка аудио приводили к вылетам Safari на iPhone 14, а топ-4 трека в Discover повторялись.',
		},
		process: {
			en: 'Implemented single-layer mobile backdrop capping, ResizeObserver visualizer throttling, round-robin provider mixing, and 5-band Web Audio DSP.',
			ru: 'Урезал мобильные слои blur и кэшировал градиенты FFT, ввёл ротацию запросов и round-robin перемешивание 9 провайдеров.',
		},
		result: {
			en: 'Zero horizontal overflow, crisp frosted translucency, fresh tracks on every Refresh, and silky playback across desktop and iPhone.',
			ru: 'Ноль вылетов и переполнений, по-настоящему прозрачный плеер и свежие треки при каждом нажатии Refresh.',
		},
		beforeVisual: {
			label: { en: 'BEFORE · Heavy Uncached Pipeline', ru: 'ДО · Тяжёлый рендер и повторы' },
			headline: { en: 'Opaque Dark Dock · Repeated Top-4', ru: 'Тёмный непрозрачный бар · Топ-4 застрял' },
			bullets: {
				en: ['Double blur + 60fps cat canvas loop', 'Archive FLAC permanently locked #1–#4', 'Dual audio preloading on iOS'],
				ru: ['Двойной blur + 60fps фоновый цикл', 'Archive FLAC намертво занимал №1–4', 'Лишний буфер аудио в RAM на iOS'],
			},
			latency: 'WebKit OOM Risk',
		},
		afterVisual: {
			label: { en: 'AFTER · Frosted DSP & Smart Feed', ru: 'ПОСЛЕ · Матовое стекло и Smart-лента' },
			headline: { en: 'Spec-Light Frosted Glass · 12 Genres', ru: 'Полупрозрачное стекло · 12 жанров' },
			bullets: {
				en: ['Zero idle rAF & iOS 28fps throttled FFT', 'Round-robin unseen-first track rotation', 'Live 5-band EQ + ReadableStream DL'],
				ru: ['0% простоев CPU и адаптивный FFT на iOS', 'Умная ротация непрослушанных треков', '5-полосный EQ и скачивание по байтам'],
			},
			latency: '60 FPS Smooth',
		},
	},
	{
		id: 'rmo-skyhub',
		slug: 'rmo-skyhub',
		title: 'RMO SkyHub 3D Airport (LUKK)',
		role: { en: '3D WebGL & Systems Designer', ru: '3D WebGL-разработчик' },
		year: '2026',
		stack: ['React Three Fiber', 'Three.js', 'TypeScript', 'GLSL'],
		liveUrl: 'https://airportprototype.idominiqe.com/',
		repoUrl: 'https://github.com/iDominiqe/airportprototype',
		accent: '#38bdf8',
		metricStrict: { en: 'Real-Time LUKK Dual-Runway + 3D Route Engine', ru: '3D-сцена LUKK с двумя ВПП и калькулятором' },
		metricChaos: { en: 'Literally Chișinău Airport in your browser tab.', ru: 'Весь аэропорт Кишинёва в одной вкладке браузера.' },
		taglineStrict: {
			en: 'Interactive digital twin of Chișinău International Airport with route pricing and cabin UX.',
			ru: 'Интерактивный 3D-двойник аэропорта Кишинёва с расчётом маршрутов и выбором мест A–F.',
		},
		taglineChaos: {
			en: 'Bored of boring flight forms — built runway lighting, jet bridges, and QR boarding passes.',
			ru: 'Скучные формы билетов достали — собрал ВПП, телетрапы, глобус маршрутов и QR-талон.',
		},
		problem: {
			en: 'Flight booking and airport info interfaces usually feel like sterile spreadsheets rather than intuitive spatial journeys.',
			ru: 'Интерфейсы рейсов и бронирования обычно выглядят как сухие таблицы, без пространственной наглядности.',
		},
		process: {
			en: 'Modeled Chișinău (RMO / LUKK) terminal geometry, instanced runway lighting, interactive A–F seat selection, and 3D globe distance math.',
			ru: 'Смоделировал 3D-терминал RMO / LUKK, огни полос 08L/08R, интерактивную схему салона A–F и 3D-глобус перелётов.',
		},
		result: {
			en: 'Delivers gate pushback, taxi, V2 rotation & climbout choreography straight on consumer laptops without native installs.',
			ru: 'Полный цикл вылета от телетрапа до набора высоты плавно работает прямо в браузере без установок.',
		},
		beforeVisual: {
			label: { en: 'BEFORE · Flat Booking Form', ru: 'ДО · Обычная таблица рейсов' },
			headline: { en: 'Static HTML Table · Zero Context', ru: 'Сухой список вылетов без контекста' },
			bullets: {
				en: ['Disconnected seat numbers', 'Text-only distance & duration', 'No terminal orientation'],
				ru: ['Безликие номера мест A–F', 'Только сухие цифры дистанции', 'Нет понимания схемы терминала'],
			},
			latency: 'Static UI',
		},
		afterVisual: {
			label: { en: 'AFTER · Interactive 3D Twin', ru: 'ПОСЛЕ · Интерактивный 3D-двойник' },
			headline: { en: 'LUKK Dual Runway · Cinematic V2', ru: 'Две ВПП LUKK · Взлёт и 3D-салон' },
			bullets: {
				en: ['Interactive 3D cabin seat map', 'Instant QR boarding pass render', 'Procedural postprocessing glow'],
				ru: ['Выбор кресел прямо в 3D-салоне', 'Мгновенный QR-посадочный талон', 'Процедурный свет полос и Bloom FX'],
			},
			latency: '3D WebGL',
		},
	},
];

export const ECOSYSTEM_LINKS: EcosystemQuickLink[] = [
	{
		name: 'Atelier Lumière 3D',
		url: 'https://atelierstudio.idominiqe.com/',
		tag: { en: '3D Print & Apparel', ru: '3D Ателье и Одежда' },
		badge: 'R3F PBR',
	},
	{
		name: 'NEO Smart-City v3',
		url: 'https://smartcity-v3.idominiqe.com/',
		tag: { en: 'Daylight 3D Twin', ru: '3D Умный город' },
		badge: 'WASM',
	},
	{
		name: 'BLAZE // RE41 HUD',
		url: 'https://blaze.idominiqe.com/',
		tag: { en: 'Tactical WebGL UI', ru: 'Тактический HUD' },
		badge: 'Web Audio',
	},
	{
		name: 'CYBER OF X',
		url: 'https://cyber.idominiqe.com/',
		tag: { en: 'Metaverse Portal', ru: 'Метавселенная FX' },
		badge: 'Overdrive',
	},
	{
		name: 'Soundbeats Music',
		url: '/music/',
		tag: { en: 'Hi-Res + 5-Band EQ', ru: 'Плеер и 5-band EQ' },
		badge: '320k / FLAC',
	},
	{
		name: 'Movie Trailers Hub',
		url: '/trailers/',
		tag: { en: 'KinoCheck + Apple', ru: 'Трейлеры фильмов' },
		badge: 'VisionOS',
	},
];

export const GARDEN_NOTES: GardenNote[] = [
	{
		id: 'kv-to-d1',
		tag: 'tools',
		date: '2026-12-01',
		readTime: '3 min',
		title: {
			en: 'Why migrating Cloudflare KV → D1 SQLite ended my quota headaches',
			ru: 'Почему переход с Cloudflare KV на D1 SQLite спас мои пет-проекты',
		},
		excerpt: {
			en: 'Free KV caps at 1,000 writes/day. Moving live chat and state to D1 gave me SQL joins and 100k writes/day for $0.',
			ru: 'Бесплатный KV упирается в 1 000 записей в день. Переезд в D1 дал нормальный SQL и 100k записей бесплатно.',
		},
		body: {
			en: [
				'When visitors started messaging me directly through the homepage Telegram bridge backed by KV, hitting the daily free write cap became a recurring blocker.',
				'Switching the Cloudflare Worker to D1 SQLite kept latency under 30ms at the edge, eliminated key-list scanning, and opened up multi-table queries for CS2 skins and telemetry.',
			],
			ru: [
				'Когда посетители начали активно писать в мой виджет Telegram-чата на главной, лимит Cloudflare KV на 1 000 записей в сутки стал узким местом.',
				'Перенос хранения в D1 SQLite снизил задержку до ~25 мс на Edge-узлах и полностью снял суточные блокировки.',
			],
		},
		linksTo: ['hardware-fair-pricing', 'ios-blur-vram'],
	},
	{
		id: 'ios-blur-vram',
		tag: 'design',
		date: '2026-12-02',
		readTime: '4 min',
		title: {
			en: 'Glassmorphism without crashing iPhone 14 Safari',
			ru: 'Настоящее матовое стекло без вылетов на iPhone 14 Safari',
		},
		excerpt: {
			en: 'Stacking two backdrop-filter layers + a 60fps canvas blows iOS WebKit memory. Here is the exact checklist that fixed it.',
			ru: 'Двойной backdrop-filter и фоновый canvas съедают память iOS WebKit. Мой чеклист оптимизации без потери красоты.',
		},
		body: {
			en: [
				'Translucent UI only reads as glass when something bright sits behind it AND blurs are capped cleanly on high-DPR mobile displays.',
				'On mobile (pointer: coarse), hiding the duplicate crossfade layer, capping blur radius to 16px, and throttling FFT visualizers to 28fps kept 60fps scroll fluidity with zero crashes.',
			],
			ru: [
				'Стеклянный эффект ощущается настоящим, когда под карточкой есть светлый градиент и видны размытые очертания контента.',
				'Отказ от второго фонового слоя и лишнего предзагрузчика аудио на телефонах убрал скачки памяти и вылеты вкладки.',
			],
		},
		linksTo: ['kv-to-d1', 'dual-vibe-ux'],
	},
	{
		id: 'hardware-fair-pricing',
		tag: 'life',
		date: '2026-11-28',
		readTime: '3 min',
		title: {
			en: 'From biomedical metrology to telecom & honest freelance partnerships',
			ru: 'От метролога медоборудования к телекому и честному фрилансу',
		},
		excerpt: {
			en: 'Why I never inflate project quotes: building long-term trust with clients, partners & custom ESP32/STM32 hardware.',
			ru: 'Почему я не накручиваю ценники: мне важнее довольные клиенты, сильное окружение и сложные проекты.',
		},
		body: {
			en: [
				'Graduating with an M.Sc. from Universitatea Tehnică a Moldovei (DMIB), calibrating medical devices, and maintaining telecom infrastructure taught me that reliability beats hype.',
				'In freelance work — whether a website, Android/Windows app, or an ESP32/STM32 hardware prototype — fair pricing builds partners who return.',
			],
			ru: [
				'Магистратура UTM (департамент микроэлектроники и биоинженерии DMIB), работа инспектором-метрологом и биоинженером, а теперь и телеком привили уважение к надёжным системам.',
				'Делая сайты, софт под Android/Windows или железки на Arduino/ESP32/STM32 в свободное время, я ставлю на честную цену и долгосрочное партнёрство.',
			],
		},
		linksTo: ['stm32-bench-notes', 'two-vibe-philosophy'],
	},
	{
		id: 'dual-vibe-ux',
		tag: 'design',
		date: '2026-12-03',
		readTime: '2 min',
		title: {
			en: 'Designing one portfolio for two audiences: HR vs Explorers',
			ru: 'Один сайт для двух аудиторий: Strict для HR и Chaos для своих',
		},
		excerpt: {
			en: 'Recruiters want metrics and scannable grids in 8 seconds; fellow devs want easter eggs, raw notes, and personality.',
			ru: 'Клиентам и HR нужны метрики за 8 секунд, а друзьям и гикам — пасхалки, стикеры и живой характер.',
		},
		body: {
			en: [
				'Instead of watering down personality to satisfy everyone, a live Vibe Switcher lets CSS custom properties and Framer Motion re-skin typography, copy, and geometry on demand.',
				'Try switching modes mid-scroll — both modes stay strictly readable and mobile-safe.',
			],
			ru: [
				'Вместо скучного компромисса проще дать переключатель прямо в шапке: меняются шрифты, сетка, подача текстов и даже акценты.',
				'Попробуйте переключить Vibe посреди скролла — анимация плавно перестроит всю страницу.',
			],
		},
		linksTo: ['ios-blur-vram'],
	},
	{
		id: 'stm32-bench-notes',
		tag: 'tools',
		date: '2026-11-24',
		readTime: '4 min',
		title: {
			en: 'Bridging ESP32 & STM32 sensors directly to a browser dashboard',
			ru: 'Мост от датчиков ESP32 и STM32 прямо в браузерный дашборд',
		},
		excerpt: {
			en: 'WebSerial + WebSocket telemetry lets custom embedded prototypes visualize live waveforms with zero native drivers.',
			ru: 'WebSerial и WebSocket позволяют рисовать графики с микроконтроллера прямо в браузере без драйверов.',
		},
		body: {
			en: [
				'Whenever a custom hardware device leaves my workbench, pairing an ESP32 WebSocket stream or STM32 USB-CDC feed with a React + Canvas frontend saves weeks of desktop Qt boilerplate.',
				'Hardware feels magical the moment you plug it in and immediately see clean telemetry.',
			],
			ru: [
				'Когда нужно быстро показать заказчику живые графики с датчиков на ESP32 или STM32, связка WebSerial / WebSocket с React экономит недели на разработке нативного софта.',
			],
		},
		linksTo: ['hardware-fair-pricing'],
	},
	{
		id: 'two-vibe-philosophy',
		tag: 'thoughts',
		date: '2026-11-29',
		readTime: '2 min',
		title: {
			en: 'Why shipping imperfect experiments beats endless Notion drafts',
			ru: 'Почему публиковать живые эксперименты лучше идеальных черновиков',
		},
		excerpt: {
			en: 'Every subdomain on idominiqe.com started as a weekend curiosity that turned into reusable craft.',
			ru: 'Почти каждый поддомен на idominiqe.com вырос из субботнего эксперимента, который превратился в опыт.',
		},
		body: {
			en: [
				'A Digital Garden works better than a static resume: notes stay alive, broken things get fixed in public, and ideas link naturally across disciplines.',
			],
			ru: [
				'Цифровой сад честнее мёртвого PDF-резюме: здесь видны и реальные проекты, и ход инженерных мыслей.',
			],
		},
		linksTo: ['dual-vibe-ux'],
	},
];

export const STICKER_OPTIONS = ['⚡', '🚀', '🎧', '🛠️', '🔥', '👾', '🌿', '💎'];

export const SEED_GUESTBOOK: GuestbookEntry[] = [
	{
		id: 'gb-1',
		author: 'alex_dev',
		sticker: '⚡',
		message: 'The Vibe Switcher caught me off guard — switched straight from Swiss grid to Neon Chaos mid-scroll.',
		createdAt: '2026-12-03',
		vibe: 'chaos',
	},
	{
		id: 'gb-2',
		author: 'elena.pm',
		sticker: '💎',
		message: 'Clean D1 migration breakdown on AEGIS CS2. Rare to see real latency metrics + working apps.',
		createdAt: '2026-12-02',
		vibe: 'strict',
	},
	{
		id: 'gb-3',
		author: 'radu_rf',
		sticker: '🛠️',
		message: 'UTM DMIB represent! Loved the biomedical metrology to telecom story & ESP32 notes.',
		createdAt: '2026-12-01',
		vibe: 'chaos',
	},
	{
		id: 'gb-4',
		author: 'soundwaves',
		sticker: '🎧',
		message: 'Soundbeats runs super smoothly on my phone now, and the new VisionOS Trailers hub is slick.',
		createdAt: '2026-11-30',
		vibe: 'strict',
	},
];
