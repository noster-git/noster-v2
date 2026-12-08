/**
 * Warming the image optimizer after a publish. The first request for a photo at a given width makes that
 * file from the original (a second or two each); after that it is cached for a year. Without warming, the
 * first visitor after a publish waited for every new photo. warmPhotos opens each page the way a browser
 * would and asks for every photo file it offers (each width in each srcset), so the files are made before
 * anyone visits. It also renders each page, which a publish has just expired.
 */

// What a browser sends: the optimizer picks the format, and so the cached file, from it.
const ACCEPT = "image/avif,image/webp,image/apng,image/*,*/*;q=0.8";
const PAGES_AT_ONCE = 2;
const PHOTOS_AT_ONCE = 6;

/**
 * Every image-optimizer address in a page's HTML (src, srcset and preload links), once each.
 *
 * @param {string} html
 * @returns {string[]}
 */
export function photoAddresses(html) {
	const found = html.match(/\/_next\/image\?[^"'\s,\\<>]+/g) ?? [];
	return [...new Set(found.map((address) => address.replaceAll("&amp;", "&")))].filter(
		(address) => address.includes("url=") && address.includes("w="),
	);
}

/**
 * Runs `work` over `items`, `limit` at a time, and starts none after `deadline` (a time in ms).
 *
 * @template T
 * @param {T[]} items
 * @param {number} limit
 * @param {number} deadline
 * @param {(item: T) => Promise<void>} work
 */
async function inTurn(items, limit, deadline, work) {
	let next = 0;
	const worker = async () => {
		while (next < items.length && Date.now() < deadline) {
			const item = items[next++];
			await work(item).catch(() => {});
		}
	};
	await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
}

/**
 * Opens each page on `origin` and fetches every photo file it uses, so each is made and cached. Photos
 * shared by pages are asked for once. Stops starting new requests at `deadline`.
 *
 * @param {{ origin: string, paths: string[], deadline: number, fetchImpl?: typeof fetch }} options
 * @returns {Promise<{ pages: number, photos: number }>}
 */
export async function warmPhotos({ origin, paths, deadline, fetchImpl = fetch }) {
	const asked = new Set();
	let pages = 0;
	await inTurn([...new Set(paths)], PAGES_AT_ONCE, deadline, async (path) => {
		const response = await fetchImpl(new URL(path, origin), { headers: { accept: "text/html" } });
		if (!response.ok) return;
		pages++;
		const fresh = photoAddresses(await response.text()).filter((address) => !asked.has(address));
		fresh.forEach((address) => asked.add(address));
		await inTurn(fresh, PHOTOS_AT_ONCE, deadline, async (address) => {
			const photo = await fetchImpl(new URL(address, origin), { headers: { accept: ACCEPT } });
			// Read to the end: the optimizer caches the file once it has sent it.
			await photo.arrayBuffer();
		});
	});
	return { pages, photos: asked.size };
}
