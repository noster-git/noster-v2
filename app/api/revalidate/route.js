import { revalidateTag } from "next/cache";
import { after } from "next/server";
import { parseBody } from "next-sanity/webhook";
import { CONTENT_TAG } from "@/lib/sanity/live";

// How long after a publish the cache is expired a second time.
const SECOND_PASS_MS = 15_000;

/**
 * Called by a Sanity webhook on every publish, unpublish or delete. Expires all cached content
 * (CONTENT_TAG), so the next visit to any page renders the published state. SanityLive does the same from
 * a visitor's open page, but only for pages someone has open; without this, a page nobody was viewing kept
 * its old copy, including photos that had since been deleted.
 *
 * The webhook signs each call with SANITY_REVALIDATE_SECRET; unsigned or wrongly signed calls are refused.
 * Setup: README, "Publishing refreshes the site".
 */
export async function POST(request) {
	const secret = process.env.SANITY_REVALIDATE_SECRET;
	if (!secret) return new Response("Revalidation is not set up: SANITY_REVALIDATE_SECRET is missing", { status: 500 });

	// parseBody also waits a few seconds, so the CDN serves the new content by the time pages re-read it.
	const { isValidSignature, body } = await parseBody(request, secret);
	if (!isValidSignature) return new Response("Invalid signature", { status: 401 });

	// expire: 0, not "max": the next visit waits for fresh content rather than being served the old page
	// (whose images may already be gone) while it refreshes.
	revalidateTag(CONTENT_TAG, { expire: 0 });
	// And once more a little later: a page visited in those first seconds can still be handed the old answer
	// by Sanity's CDN and cache it again (seen with the home page right after a publish).
	after(async () => {
		await new Promise((resolve) => setTimeout(resolve, SECOND_PASS_MS));
		revalidateTag(CONTENT_TAG, { expire: 0 });
	});
	return Response.json({ revalidated: true, document: body?._id ?? null });
}
