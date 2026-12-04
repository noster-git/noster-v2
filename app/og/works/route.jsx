import { cachedFetch } from "@/lib/sanity/live";
import { WORKS } from "@/lib/sanity/queries";
import { getProjects } from "@/lib/projects";
import { hasImage, imageUrl } from "@/lib/sanity/image";
import { SHARE_CARD_SIZE } from "@/lib/site";
import { shareCard } from "@/lib/share-card";

const published = { perspective: "published", stega: false };

/**
 * The Works page's share card (lib/share-card.jsx): the main photo of the first project in the Works order,
 * with the page's heading and the Noster logo. Set by the Works page's metadata (worksCardPath in
 * lib/site.js) unless a sharing image is set on the Works page in the studio.
 */
export async function GET() {
	const [{ data: page }, projects] = await Promise.all([cachedFetch({ query: WORKS, ...published }).catch(() => ({ data: null })), getProjects(published)]);
	const image = projects.find((project) => hasImage(project?.image))?.image;
	const { width, height } = SHARE_CARD_SIZE;
	const photo = image ? imageUrl(image, { w: width, h: height, fm: "jpg", q: 85 }) : null;
	return shareCard({ photo, title: page?.title || "Our Works", line: "Office interiors by Noster Associates" });
}
