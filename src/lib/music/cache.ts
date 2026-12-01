const CACHE_PREFIX = 'sb_cache_v1:';
export const TTL_SEARCH_MS = 15 * 60 * 1000;
export const TTL_META_MS = 7 * 24 * 60 * 60 * 1000;

interface CacheEnvelope<T> {
	exp: number;
	val: T;
}

const memoryCache = new Map<string, CacheEnvelope<unknown>>();

export function cacheGet<T>(key: string): T | null {
	const fullKey = CACHE_PREFIX + key;
	const now = Date.now();

	const mem = memoryCache.get(fullKey);
	if (mem) {
		if (mem.exp > now) return mem.val as T;
		memoryCache.delete(fullKey);
	}

	try {
		const raw = localStorage.getItem(fullKey);
		if (!raw) return null;
		const parsed = JSON.parse(raw) as CacheEnvelope<T>;
		if (!parsed || typeof parsed.exp !== 'number' || parsed.exp <= now) {
			localStorage.removeItem(fullKey);
			return null;
		}
		memoryCache.set(fullKey, parsed);
		return parsed.val;
	} catch (_) {
		return null;
	}
}

export function cacheSet<T>(key: string, value: T, ttlMs: number = TTL_SEARCH_MS): void {
	const fullKey = CACHE_PREFIX + key;
	const envelope: CacheEnvelope<T> = { exp: Date.now() + ttlMs, val: value };
	memoryCache.set(fullKey, envelope);
	try {
		localStorage.setItem(fullKey, JSON.stringify(envelope));
	} catch (_) {
		// Evict expired cache entries if storage quota is tight
		try {
			const keysToDrop: string[] = [];
			for (let i = 0; i < localStorage.length; i += 1) {
				const k = localStorage.key(i);
				if (k && k.startsWith(CACHE_PREFIX)) keysToDrop.push(k);
			}
			keysToDrop.slice(0, Math.ceil(keysToDrop.length / 2)).forEach((k) => localStorage.removeItem(k));
			localStorage.setItem(fullKey, JSON.stringify(envelope));
		} catch (_) {}
	}
}

export function clearMusicCache(): number {
	let removed = memoryCache.size;
	memoryCache.clear();
	try {
		const toDelete: string[] = [];
		for (let i = 0; i < localStorage.length; i += 1) {
			const k = localStorage.key(i);
			if (k && k.startsWith(CACHE_PREFIX)) toDelete.push(k);
		}
		toDelete.forEach((k) => localStorage.removeItem(k));
		removed = Math.max(removed, toDelete.length);
	} catch (_) {}
	return removed;
}
