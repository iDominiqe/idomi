/* eslint-disable @typescript-eslint/no-explicit-any */

export interface TurboPumpHandle {
	stop: () => void;
	getSpeed: () => number;
}

interface BatchRange {
	start: number;
	end: number;
}

function withLaneParam(url: string, lane: number): string {
	return `${url}${url.includes('?') ? '&' : '?'}lane=${lane}`;
}

async function sha1Hex(data: Uint8Array): Promise<string> {
	const digest = await crypto.subtle.digest('SHA-1', data);
	const bytes = new Uint8Array(digest);
	let hex = '';
	for (let i = 0; i < bytes.length; i++) {
		hex += bytes[i].toString(16).padStart(2, '0');
	}
	return hex;
}

async function fetchRangeBytes(
	url: string,
	startByte: number,
	endByte: number,
	laneId: number,
	onBytes: (n: number) => void,
	isCancelled: () => boolean
): Promise<Uint8Array> {
	const expectedLen = endByte - startByte + 1;
	const res = await fetch(withLaneParam(url, laneId), {
		headers: {
			Range: `bytes=${startByte}-${endByte}`,
		},
	});
	if (!(res.status === 206 || (res.status === 200 && startByte === 0))) {
		throw new Error(`HTTP ${res.status}`);
	}

	const out = new Uint8Array(expectedLen);
	let written = 0;

	if (res.body && typeof res.body.getReader === 'function') {
		const reader = res.body.getReader();
		while (!isCancelled()) {
			const { done, value } = await reader.read();
			if (done) break;
			if (value && value.byteLength > 0) {
				const take = Math.min(value.byteLength, expectedLen - written);
				if (take > 0) {
					out.set(take === value.byteLength ? value : value.subarray(0, take), written);
					written += take;
					onBytes(take);
				}
				if (written >= expectedLen) {
					try {
						await reader.cancel();
					} catch {}
					break;
				}
			}
		}
		if (written < expectedLen && !isCancelled()) {
			throw new Error(`Short read: ${written}/${expectedLen}`);
		}
		return out;
	}

	const arr = new Uint8Array(await res.arrayBuffer());
	const take = Math.min(arr.byteLength, expectedLen);
	if (take < expectedLen) throw new Error(`Short buffer: ${take}/${expectedLen}`);
	out.set(take === arr.byteLength ? arr : arr.subarray(0, take), 0);
	onBytes(take);
	return out;
}

async function fetchByteSpan(
	seedBase: string,
	torrent: any,
	globalStart: number,
	globalEnd: number,
	laneId: number,
	onBytes: (n: number) => void,
	isCancelled: () => boolean
): Promise<Uint8Array> {
	const files: any[] = torrent.files || [];
	const spanLen = globalEnd - globalStart + 1;

	if (files.length <= 1) {
		const singleName = files[0]?.name || torrent.name || '';
		const targetUrl =
			seedBase.endsWith('/') && singleName ? `${seedBase}${encodeURIComponent(singleName)}` : seedBase;
		return fetchRangeBytes(targetUrl, globalStart, globalEnd, laneId, onBytes, isCancelled);
	}

	const overlapping = files.filter((f) => f.offset <= globalEnd && f.offset + f.length > globalStart);
	if (overlapping.length === 0) {
		throw new Error('No torrent files overlap byte span');
	}

	const merged = new Uint8Array(spanLen);
	const rootPrefix = String(torrent.path || '');

	for (const f of overlapping) {
		if (isCancelled()) throw new Error('cancelled');
		let relPath = String(f.path || f.name || '');
		if (rootPrefix && relPath.startsWith(rootPrefix)) {
			relPath = relPath.slice(rootPrefix.length);
		}
		relPath = relPath.replace(/^[/\\]+/, '');
		const encodedPath = relPath
			.split(/[/\\]/)
			.filter(Boolean)
			.map((seg) => encodeURIComponent(seg))
			.join('/');
		const fileUrl = `${seedBase}${seedBase.endsWith('/') ? '' : '/'}${encodedPath}`;

		const localStart = Math.max(0, globalStart - f.offset);
		const localEnd = Math.min(f.length - 1, globalEnd - f.offset);
		if (localEnd < localStart) continue;

		const partBytes = await fetchRangeBytes(fileUrl, localStart, localEnd, laneId, onBytes, isCancelled);
		const destOffset = Math.max(0, f.offset - globalStart);
		const copyLen = Math.min(partBytes.byteLength, spanLen - destOffset);
		if (copyLen > 0) {
			merged.set(copyLen === partBytes.byteLength ? partBytes : partBytes.subarray(0, copyLen), destOffset);
		}
	}

	return merged;
}

async function verifyAndCommitPiece(
	torrent: any,
	pieceIdx: number,
	pieceBytes: Uint8Array,
	isCancelled: () => boolean
): Promise<void> {
	if (isCancelled() || torrent.destroyed || !torrent.store || torrent.bitfield?.get(pieceIdx)) return;

	const expectedHash = torrent._hashes?.[pieceIdx];
	if (expectedHash) {
		const computed = await sha1Hex(pieceBytes);
		if (computed !== expectedHash) {
			return;
		}
	}

	await new Promise<void>((resolve) => {
		if (isCancelled() || torrent.destroyed || !torrent.store || torrent.bitfield?.get(pieceIdx)) {
			resolve();
			return;
		}
		try {
			torrent.store.put(pieceIdx, pieceBytes, (err: Error | null) => {
				if (!err && !isCancelled() && !torrent.destroyed && torrent.pieces && torrent.bitfield) {
					if (!torrent.bitfield.get(pieceIdx)) {
						torrent.received = (torrent.received || 0) + pieceBytes.byteLength;
						torrent._downloadSpeed?.(pieceBytes.byteLength);
						torrent.client?._downloadSpeed?.(pieceBytes.byteLength);
						torrent._markVerified?.(pieceIdx);
						(torrent.wires || []).forEach((w: any) => {
							try {
								w.have?.(pieceIdx);
							} catch {}
						});
						torrent._checkDone?.();
					}
				}
				resolve();
			});
		} catch {
			resolve();
		}
	});
}

export function startTurboWebSeedPump(
	torrent: any,
	targetFile: any,
	getPlayFraction: () => number
): TurboPumpHandle | null {
	if (!torrent || !targetFile || torrent.destroyed) return null;

	const seeds: string[] = Array.isArray(torrent.urlList)
		? torrent.urlList.filter((u: any) => typeof u === 'string' && /^https?:\/\//i.test(u))
		: [];
	if (seeds.length === 0) return null;

	const pieceLen: number = torrent.pieceLength || 262144;
	const numPieces: number = Array.isArray(torrent.pieces) ? torrent.pieces.length : 0;
	if (numPieces <= 0) return null;

	const startPiece =
		typeof targetFile._startPiece === 'number'
			? targetFile._startPiece
			: Math.floor((targetFile.offset || 0) / pieceLen);
	const endPiece =
		typeof targetFile._endPiece === 'number'
			? targetFile._endPiece
			: Math.floor(((targetFile.offset || 0) + Math.max(1, targetFile.length || 1) - 1) / pieceLen);

	if (endPiece < startPiece) return null;

	let cancelled = false;
	const isCancelled = () => cancelled || !!torrent.destroyed;

	const bytesWindow: Array<{ t: number; b: number }> = [];
	const recordBytes = (n: number) => {
		if (cancelled || n <= 0) return;
		const now = performance.now();
		bytesWindow.push({ t: now, b: n });
		const cutoff = now - 1600;
		while (bytesWindow.length > 0 && bytesWindow[0].t < cutoff) {
			bytesWindow.shift();
		}
	};

	const processBatch = async (batch: BatchRange, laneId: number): Promise<void> => {
		if (isCancelled()) return;

		let allDone = true;
		for (let p = batch.start; p <= batch.end; p++) {
			if (!torrent.bitfield?.get(p)) {
				allDone = false;
				break;
			}
		}
		if (allDone) return;

		const globalStart = batch.start * pieceLen;
		const globalEnd = Math.min(torrent.length, (batch.end + 1) * pieceLen) - 1;
		if (globalEnd < globalStart) return;

		const seedBase = seeds[laneId % seeds.length];
		const spanBytes = await fetchByteSpan(seedBase, torrent, globalStart, globalEnd, laneId, recordBytes, isCancelled);
		if (isCancelled()) return;

		let offsetInSpan = 0;
		for (let p = batch.start; p <= batch.end; p++) {
			const thisPieceLen = p === numPieces - 1 ? torrent.lastPieceLength : pieceLen;
			if (offsetInSpan + thisPieceLen <= spanBytes.byteLength && !torrent.bitfield?.get(p)) {
				const slice = spanBytes.slice(offsetInSpan, offsetInSpan + thisPieceLen);
				await verifyAndCommitPiece(torrent, p, slice, isCancelled);
			}
			offsetInSpan += thisPieceLen;
		}
	};

	// Partition targetFile into Head Boot (~1.5 MB), Tail moov Boot (~1 MB), and 16-piece (~2 MB) parallel batches
	const headEnd = Math.min(endPiece, startPiece + 11);
	const tailStart = Math.max(headEnd + 1, endPiece - 7);

	const bootBatches: BatchRange[] = [{ start: startPiece, end: headEnd }];
	if (tailStart <= endPiece) {
		bootBatches.push({ start: tailStart, end: endPiece });
	}

	const queue: BatchRange[] = [];
	const batchSize = 16;
	for (let p = headEnd + 1; p < tailStart; p += batchSize) {
		queue.push({ start: p, end: Math.min(tailStart - 1, p + batchSize - 1) });
	}

	const pickNextBatch = (): BatchRange | undefined => {
		if (queue.length === 0) return undefined;
		const frac = Math.max(0, Math.min(1, getPlayFraction()));
		if (frac <= 0.02) {
			return queue.shift();
		}
		const targetPiece = startPiece + Math.floor((endPiece - startPiece) * frac);
		let bestIdx = 0;
		for (let i = 0; i < queue.length; i++) {
			if (queue[i].end >= targetPiece) {
				bestIdx = i;
				break;
			}
		}
		return queue.splice(bestIdx, 1)[0];
	};

	// Launch Phase A boot batches immediately alongside 10 parallel worker lanes
	bootBatches.forEach((b, idx) => {
		processBatch(b, 10 + idx).catch(() => {});
	});

	const LANE_COUNT = 10;
	for (let lane = 0; lane < LANE_COUNT; lane++) {
		(async () => {
			while (!isCancelled()) {
				const next = pickNextBatch();
				if (!next) break;
				try {
					await processBatch(next, lane);
				} catch {
					// Transient network hiccup on one lane: let remaining lanes finish cleanly
				}
			}
		})();
	}

	return {
		stop() {
			cancelled = true;
			queue.length = 0;
			bytesWindow.length = 0;
		},
		getSpeed() {
			if (cancelled) return 0;
			const now = performance.now();
			const cutoff = now - 1600;
			while (bytesWindow.length > 0 && bytesWindow[0].t < cutoff) {
				bytesWindow.shift();
			}
			if (bytesWindow.length === 0) return 0;
			let total = 0;
			for (let i = 0; i < bytesWindow.length; i++) total += bytesWindow[i].b;
			const spanSec = Math.max(0.35, (now - bytesWindow[0].t) / 1000);
			return total / spanSec;
		},
	};
}
