const DEFAULT_FAVICON_HREF = '/favicon.svg';
const SIZE = 64;

const isMobileTouch =
	typeof window !== 'undefined' &&
	(window.matchMedia('(pointer: coarse)').matches || /iPhone|iPad|iPod|Android/i.test(navigator.userAgent));

let favCanvas: HTMLCanvasElement | null = null;

function ensureFaviconLink(): HTMLLinkElement {
	let link = document.getElementById('cat-favicon') as HTMLLinkElement | null;
	if (!link) {
		link = document.createElement('link');
		link.id = 'cat-favicon';
		link.rel = 'icon';
		document.head.appendChild(link);
	}
	return link;
}

export function updateDynamicFavicon(options: {
	enabled: boolean;
	isPlaying: boolean;
	accentRgb: string;
}): void {
	const link = ensureFaviconLink();
	if (isMobileTouch || !options.enabled || !options.isPlaying) {
		if (!link.getAttribute('href')?.endsWith('favicon.svg')) {
			link.type = 'image/svg+xml';
			link.href = DEFAULT_FAVICON_HREF;
		}
		return;
	}

	if (!favCanvas) {
		favCanvas = document.createElement('canvas');
		favCanvas.width = SIZE;
		favCanvas.height = SIZE;
	}
	const ctx = favCanvas.getContext('2d');
	if (!ctx) return;

	const rgb = options.accentRgb || '56, 189, 248';
	ctx.clearRect(0, 0, SIZE, SIZE);

	// Outer glowing vinyl ring tinted by track cover color
	const grad = ctx.createRadialGradient(32, 32, 8, 32, 32, 30);
	grad.addColorStop(0, `rgb(${rgb})`);
	grad.addColorStop(1, '#09111d');

	ctx.beginPath();
	ctx.arc(32, 32, 30, 0, Math.PI * 2);
	ctx.fillStyle = grad;
	ctx.fill();

	ctx.lineWidth = 3;
	ctx.strokeStyle = 'rgba(255,255,255,0.85)';
	ctx.stroke();

	// Crisp white play triangle / active status dot
	ctx.fillStyle = '#ffffff';
	ctx.beginPath();
	ctx.moveTo(25, 20);
	ctx.lineTo(45, 32);
	ctx.lineTo(25, 44);
	ctx.closePath();
	ctx.fill();

	// Bright mint live dot
	ctx.beginPath();
	ctx.arc(51, 51, 7, 0, Math.PI * 2);
	ctx.fillStyle = '#6ee7b7';
	ctx.fill();

	try {
		link.type = 'image/png';
		link.href = favCanvas.toDataURL('image/png');
	} catch (_) {}
}

export function resetDynamicFavicon(): void {
	const link = document.getElementById('cat-favicon') as HTMLLinkElement | null;
	if (link) {
		link.type = 'image/svg+xml';
		link.href = DEFAULT_FAVICON_HREF;
	}
}
