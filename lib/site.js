import { stegaClean } from "next-sanity";
import { hasImage, imageUrl } from "./sanity/image.js";

// Public address of the site: canonical links, sitemap, structured data. Override per environment.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.noster.in").replace(/\/$/, "");
export const SITE_NAME = "Noster Associates";
export const DEFAULT_TITLE = "Office Interior Design & Build in Kerala | Noster Associates";

// The footer's newsletter sign-up. Off until a mailing-list provider is connected (lib/subscribe.js):
// while off, the form isn't shown and the server action refuses every request.
export const NEWSLETTER = false;

// The page colour, also used for the browser UI around the page (theme colour, manifest background).
export const PAPER = "#ffffff";

export const DEFAULT_DESCRIPTION =
	"Office interior design and build studio in Trivandrum, Kochi and Hyderabad. We design, construct and furnish workspaces for technology companies.";

/**
 * Open Graph fields every page shares. A page's openGraph replaces the layout's whole object rather than
 * merging into it, so each page spreads this in before its own fields.
 */
export const OPEN_GRAPH = { siteName: SITE_NAME, locale: "en_IN", type: "website" };

/**
 * The Open Graph image for a page: the first image with a photo, cropped to 1200 × 630 (the 1.91:1 that
 * link previews use) around its hotspot and sent as an 80% JPEG, light enough for WhatsApp's ~300KB preview
 * limit; otherwise the site's default card. Each entry is an image field or null.
 *
 * @param {Array<import("./sanity/image.js").SanityImage | null | undefined>} images
 * @param {string} [alt]
 */
export function shareImage(images, alt = SITE_NAME) {
	const image = images.find((img) => hasImage(img));
	if (!image) return { url: "/noster-meta.png", width: 1200, height: 628, alt: SITE_NAME };
	const url = imageUrl(image, { w: 1200, h: 630, fm: "jpg", q: 80 });
	return { url, width: 1200, height: 630, alt: image.alt || alt };
}

/** The size of every share card: the 1.91:1 that link previews use. */
export const SHARE_CARD_SIZE = { width: 1200, height: 630 };

/**
 * The look of every share card (lib/share-card.jsx). Raise it when the design changes, so cards already
 * cached by CDNs and link previews under the old look are fetched again.
 */
const CARD_DESIGN = 3;

/** The photo shown behind the home hero's video while it loads, used when no hero picture is set. */
export const HOME_HERO_POSTER = "/video/home/geeky-wolf-hero-poster.webp";

/** What of an image shows on a card: the file and how it is cropped. */
const drawnImage = (image) => [image?.asset?._ref || image?.asset?._id || "", image?.crop ?? null, image?.hotspot ?? null];

/**
 * The address of a generated share card: its route with `v`, a fingerprint of everything drawn on it, so
 * link previews and CDNs never keep an old card.
 *
 * @param {string} route the card's route, such as "/og/home"
 * @param {unknown[]} drawn everything that shows on the card
 */
export function cardPath(route, drawn) {
	const text = JSON.stringify([CARD_DESIGN, ...stegaClean(drawn)]);
	// FNV-1a: a short, stable fingerprint, the same on the server and in tests.
	let hash = 0x811c9dc5;
	for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
	return `${route}?v=${(hash >>> 0).toString(36)}`;
}

/**
 * The address of a project's generated share card (app/og/works/[slug]/route.jsx): its main photo with its
 * name and place set over it like the project hero. `v` changes whenever anything drawn on the card does
 * (the photo, its crop or hotspot, the name, the place). This card is the default; a sharing image set on
 * the project in the studio replaces it.
 *
 * @param {{ slug: string, name?: string, location?: string, image?: import("./sanity/image.js").SanityImage | null }} card
 */
export function shareCardPath({ slug, name = "", location = "", image }) {
	const clean = stegaClean({ slug, name, location, image });
	return cardPath(`/og/works/${encodeURIComponent(clean.slug)}`, [clean.name, clean.location, ...drawnImage(clean.image)]);
}

/**
 * The home page's share card (app/og/home/route.jsx): the hero picture, else the showreel's poster, with
 * the studio's name.
 *
 * @param {import("./sanity/image.js").SanityImage | null | undefined} image the hero picture, if one is set
 */
export const homeCardPath = (image) => cardPath("/og/home", [HOME_CARD.title, HOME_CARD.line, hasImage(image) ? drawnImage(image) : HOME_HERO_POSTER]);

/** What the home card says. */
export const HOME_CARD = { title: SITE_NAME, line: "Office interior design & build · Trivandrum, Kochi, Hyderabad" };

/**
 * The Works page's share card (app/og/works/route.jsx): the first project's main photo, with the page's
 * heading.
 *
 * @param {string} title the Works page's heading
 * @param {import("./sanity/image.js").SanityImage | null | undefined} image the first project's main photo
 */
export const worksCardPath = (title, image) => cardPath("/og/works", [title, drawnImage(image)]);

/** Absolute URL for a site path. */
export const absolute = (path = "/") => `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;

/** First `max` characters of plain text, cut at a word, for meta descriptions. */
export function excerpt(text, max = 155) {
	const clean = (text || "").replace(/\s+/g, " ").trim();
	if (clean.length <= max) return clean;
	return `${clean.slice(0, clean.lastIndexOf(" ", max - 1))}…`;
}

/**
 * A page's metadata: its title, description, canonical address and Open Graph card. Each comes from the
 * page's own search fields (`seo`), else the page's own fallback given here (`title`, `description`, `images`,
 * such as a project's name and photo), else the defaults in Settings, else the site's.
 * Values are read without click-to-edit markers.
 *
 * @param {{
 *   path: string,
 *   seo?: { title?: string | null, description?: string | null, image?: import("./sanity/image.js").SanityImage | null, noIndex?: boolean | null } | null,
 *   settings?: { seo?: { title?: string | null, description?: string | null, image?: import("./sanity/image.js").SanityImage | null } | null } | null,
 *   title?: string,
 *   description?: string,
 *   images?: Array<import("./sanity/image.js").SanityImage | null | undefined>,
 *   alt?: string,
 *   card?: string,
 *   type?: "website" | "article",
 * }} page
 * `card`: the address of a generated share card (shareCardPath). When given, it is the page's share image
 * unless the page has its own sharing image set in the studio, which always wins.
 */
export function pageMetadata({ path, seo, settings, title, description, images = [], alt, card, type }) {
	const own = stegaClean(seo);
	const site = stegaClean(settings?.seo);
	const pageTitle = own?.title || title || site?.title || DEFAULT_TITLE;
	const pageDescription = own?.description || description || site?.description || DEFAULT_DESCRIPTION;
	return {
		title: pageTitle,
		description: pageDescription,
		// "Hide from search engines" on: kept out of search results; its links are still followed.
		...(own?.noIndex && { robots: { index: false, follow: true } }),
		alternates: { canonical: path },
		openGraph: {
			...OPEN_GRAPH,
			...(type && { type }),
			url: path,
			title: pageTitle,
			description: pageDescription,
			images: [
				card && !hasImage(own?.image)
					? { url: card, ...SHARE_CARD_SIZE, alt: alt || SITE_NAME }
					: shareImage([own?.image, ...stegaClean(images), site?.image], alt),
			],
		},
	};
}
