import { cachedFetch } from "@/lib/sanity/live";
import { HOME } from "@/lib/sanity/queries";
import { hasImage, imageUrl } from "@/lib/sanity/image";
import { HOME_CARD, HOME_HERO_POSTER, SHARE_CARD_SIZE } from "@/lib/site";
import { publicPhoto, shareCard } from "@/lib/share-card";

/**
 * The home page's share card (lib/share-card.jsx): the hero picture, else the poster of the showreel that
 * plays there, with the studio's name. No logo in the corner: the name is the title. Set by the home page's
 * metadata (homeCardPath in lib/site.js) unless a sharing image is set on the home page in the studio.
 */
export async function GET() {
	const { data: home } = await cachedFetch({ query: HOME, perspective: "published", stega: false }).catch(() => ({ data: null }));
	const image = home?.sections?.find((section) => section?._type === "hero")?.image;
	const { width, height } = SHARE_CARD_SIZE;
	const photo = hasImage(image) ? imageUrl(image, { w: width, h: height, fm: "jpg", q: 85 }) : await publicPhoto(HOME_HERO_POSTER);
	return shareCard({ photo, ...HOME_CARD, mark: false });
}
