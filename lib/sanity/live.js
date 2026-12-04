import "server-only";
import { cache } from "react";
import { cookies, draftMode } from "next/headers";
import { cacheLife, cacheTag } from "next/cache";
import { defineLive, resolvePerspectiveFromCookies } from "next-sanity/live";
import { client } from "./client";
import { dataOrNull } from "./fetch";
import { withImageUrls } from "./image";

// A Viewer token. The dataset is private, so the server reads published content with it too (it is set on
// the server's client, and sent for drafts in draft mode); <SanityLive> gives it to the browser only when
// drafts are included (draft mode), never to visitors.
const token = process.env.SANITY_API_READ_TOKEN;

/**
 * sanityFetch: a query that tags its cache entry with the documents it read, so a publish refreshes it.
 * SanityLive: listens for published changes in the browser and refreshes the pages they touch, with no
 * rebuild. Both need the perspective and stega set on every call.
 */
// no-store: Next would otherwise also keep each CMS response in its fetch cache, which outlives a publish and
// is carried from one build to the next (Vercel restores it): a deploy then built pages from content that had
// since changed, photos that had been deleted included. Responses are cached once, by "use cache" (cachedFetch,
// hourlyFetch), whose entries a publish expires. defineLive passes no fetch options, so this is set on the client.
const server = client.withConfig({ token, fetch: { cache: "no-store" } });

export const { sanityFetch, SanityLive } = defineLive({
	client: server,
	serverToken: token,
	browserToken: token,
	strict: true,
});

/**
 * One tag on every cached content read, so a publish can expire all of it at once from the Sanity webhook
 * (app/api/revalidate/route.js) even when no visitor has the page open to tell SanityLive. The site is small
 * enough that refreshing everything on a publish costs less than working out which pages a change touched.
 */
export const CONTENT_TAG = "cms";

/**
 * @typedef {{ perspective: import("next-sanity/live").LivePerspective, stega: boolean }} FetchOptions
 */

/**
 * Published content and no click-to-edit markers for visitors; in draft mode, the perspective the studio
 * picked (drafts by default) with the markers on. Reads the request (draft mode, cookies), so call it
 * outside any "use cache" scope and pass the result in.
 *
 * @returns {Promise<FetchOptions>}
 */
export async function fetchOptions() {
	const { isEnabled } = await draftMode();
	if (!isEnabled) return { perspective: "published", stega: false };
	const perspective = await resolvePerspectiveFromCookies({ cookies: await cookies() });
	return { perspective: perspective ?? "drafts", stega: true };
}

/**
 * The cached content fetch every page reads through. Cached until a publish expires its tags. Images in
 * the result come with their address and size (withImageUrls).
 *
 * @param {{ query: string, params?: Record<string, unknown> } & FetchOptions} options
 * @returns {Promise<{ data: any }>}
 */
export async function cachedFetch({ query, params, perspective, stega }) {
	"use cache";
	const { data } = await sanityFetch({ query, params, perspective, stega, tags: [CONTENT_TAG] });
	return { data: withImageUrls(data) };
}

/**
 * Published content for files no browser keeps open (the sitemap, llms.txt), so no visitor's live connection
 * refreshes them: re-read from the CMS every hour, or sooner when the publish webhook expires CONTENT_TAG.
 *
 * @param {{ query: string, params?: Record<string, unknown> }} options
 * @returns {Promise<{ data: any }>}
 */
export async function hourlyFetch({ query, params = {} }) {
	"use cache";
	cacheLife("hours");
	cacheTag(CONTENT_TAG);
	const data = await server.fetch(query, params, { perspective: "published", stega: false });
	return { data };
}

/**
 * One read per request for each query: a page and its metadata, or a page and the footer, ask for the same
 * document and share the answer. That matters in draft mode, where nothing is cached and every read goes to
 * the CMS. Keyed by plain values (React compares arguments by identity), so params and perspective come as JSON.
 */
const readOnce = cache((query, params, perspective, stega) =>
	dataOrNull(cachedFetch({ query, params: params && JSON.parse(params), perspective: perspective && JSON.parse(perspective), stega })),
);

/**
 * A page's document through the cached fetch, or null when there is none (lib/sanity/fetch.js). Read once
 * per request, however many places ask for it.
 *
 * @param {{ query: string, params?: Record<string, unknown> } & FetchOptions} options
 */
export function fetchOrNull({ query, params, perspective, stega }) {
	return readOnce(query, params && JSON.stringify(params), JSON.stringify(perspective), stega);
}
