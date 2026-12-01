import type { MusicTrack } from './types';

function sanitizeFileName(name: string): string {
	return name
		.replace(/[\\/:*?"<>|]+/g, ' ')
		.replace(/\s+/g, ' ')
		.trim()
		.slice(0, 120);
}

function inferExtension(track: MusicTrack, contentType = ''): string {
	const lowerUrl = track.streamUrl.toLowerCase();
	const lowerCt = contentType.toLowerCase();
	if (track.codec === 'FLAC' || lowerUrl.includes('.flac') || lowerCt.includes('flac')) return 'flac';
	if (track.codec === 'AAC' || lowerUrl.includes('.m4a') || lowerUrl.includes('.m4p') || lowerUrl.includes('.aac') || lowerCt.includes('mp4') || lowerCt.includes('aac')) {
		return 'm4a';
	}
	if (lowerUrl.includes('.wav') || lowerCt.includes('wav')) return 'wav';
	return 'mp3';
}

export interface DownloadResult {
	ok: boolean;
	method: 'blob' | 'direct' | 'blocked';
	filename?: string;
	message: string;
}

export async function downloadTrackFile(
	track: MusicTrack,
	onProgress?: (pct: number | null) => void
): Promise<DownloadResult> {
	if (track.isLive) {
		return {
			ok: false,
			method: 'blocked',
			message: 'Live radio stream cannot be saved as a static file.',
		};
	}
	if (!track.streamUrl) {
		return {
			ok: false,
			method: 'blocked',
			message: 'No audio URL available yet — play track first.',
		};
	}

	const baseName = sanitizeFileName(`${track.artist} - ${track.title}`) || 'soundbeats-track';

	try {
		onProgress?.(0);
		const res = await fetch(track.streamUrl, { mode: 'cors' });
		if (!res.ok) {
			if (res.status === 404 || res.status === 410 || res.status >= 500) {
				onProgress?.(null);
				return {
					ok: false,
					method: 'blocked',
					message: `Stream unavailable on source (HTTP ${res.status}) — try another track.`,
				};
			}
			throw new Error(`HTTP ${res.status}`);
		}

		const ct = res.headers.get('content-type') || '';
		const ext = inferExtension(track, ct);
		const filename = `${baseName}.${ext}`;

		const totalBytes = Number(res.headers.get('content-length') || '0');
		let blob: Blob;

		if (res.body && totalBytes > 0) {
			const reader = res.body.getReader();
			const chunks: BlobPart[] = [];
			let loaded = 0;
			while (true) {
				const { done, value } = await reader.read();
				if (done) break;
				if (value) {
					chunks.push(value);
					loaded += value.byteLength;
					onProgress?.(Math.min(100, Math.round((loaded / totalBytes) * 100)));
				}
			}
			blob = new Blob(chunks, { type: ct || 'audio/mpeg' });
		} else {
			onProgress?.(50);
			blob = await res.blob();
			onProgress?.(100);
		}

		const blobUrl = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = blobUrl;
		a.download = filename;
		document.body.appendChild(a);
		a.click();
		a.remove();
		setTimeout(() => URL.revokeObjectURL(blobUrl), 8000);

		return { ok: true, method: 'blob', filename, message: `Downloaded ${filename}` };
	} catch (_) {
		// CORS blocked blob download — trigger clean browser download link / new tab
		const ext = inferExtension(track);
		const filename = `${baseName}.${ext}`;
		const a = document.createElement('a');
		a.href = track.streamUrl;
		a.download = filename;
		a.target = '_blank';
		a.rel = 'noopener noreferrer';
		document.body.appendChild(a);
		a.click();
		a.remove();
		onProgress?.(null);

		return {
			ok: true,
			method: 'direct',
			filename,
			message: `Opened direct stream for ${filename} (host disallows CORS blob fetch).`,
		};
	}
}
