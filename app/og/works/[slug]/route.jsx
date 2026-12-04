import { cachedFetch } from "@/lib/sanity/live";
import { PROJECT_BY_SLUG } from "@/lib/sanity/queries";
import { describeProject } from "@/lib/content";
import { hasImage, imageUrl } from "@/lib/sanity/image";
import { SHARE_CARD_SIZE } from "@/lib/site";
import { shareCard } from "@/lib/share-card";

/**
 * A project's share card, made on request (lib/share-card.jsx): its main photo, darkened like the project
 * hero, with the project name at display size and its place under it, bottom-left. Set as the page's share
 * image by its metadata (shareCardPath in lib/site.js) unless the project has a sharing image of its own in
 * the studio.
 */
export async function GET(_request, { params }) {
	const { slug } = await params;
	const { data: project } = await cachedFetch({ query: PROJECT_BY_SLUG, params: { slug }, perspective: "published", stega: false }).catch(() => ({ data: null }));
	if (!project) return new Response("Not found", { status: 404 });

	const { name, location } = describeProject(project);
	const { width, height } = SHARE_CARD_SIZE;
	// JPEG: the card renderer reads JPEG and PNG, not WebP. Cropped around the hotspot set in the studio.
	const photo = hasImage(project.heroImage) ? imageUrl(project.heroImage, { w: width, h: height, fm: "jpg", q: 85 }) : null;
	return shareCard({ photo, title: name, line: location });
}
