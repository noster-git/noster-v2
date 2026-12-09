import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { SHARE_CARD_SIZE } from "./site.js";

// Files from public/ the cards draw. Read from disk, so they are listed in next.config.mjs
// (outputFileTracingIncludes) to ship with the card routes.
const PUBLIC = join(process.cwd(), "public");

// A layer covering the whole card. Spelled out: the card renderer ignores `inset`, which left every shade
// layer at zero size, so none of them was drawn.
const FILL = { position: "absolute", top: 0, left: 0, width: SHARE_CARD_SIZE.width, height: SHARE_CARD_SIZE.height };

// The site's lime (--color-lime, app/(site)/globals.css).
const LIME = "#d3fd5e";

/** The Noster logo in lime, as an image the card renderer can draw. Read once. */
let logo;
async function limeLogo() {
	logo ??= readFile(join(PUBLIC, "noster-logo.svg"), "utf8").then(
		(svg) => `data:image/svg+xml;base64,${Buffer.from(svg.replaceAll('fill="black"', `fill="${LIME}"`)).toString("base64")}`,
	);
	return logo;
}

/**
 * A file in public/ as a JPEG the card renderer can draw (it reads JPEG and PNG, not WebP), or null when it
 * can't be read.
 *
 * @param {string} path its address on the site, such as "/video/home/poster.webp"
 */
export async function publicPhoto(path) {
	try {
		const jpeg = await sharp(await readFile(join(PUBLIC, path)))
			.resize(SHARE_CARD_SIZE.width, SHARE_CARD_SIZE.height, { fit: "cover" })
			.jpeg({ quality: 85 })
			.toBuffer();
		return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
	} catch {
		return null;
	}
}

/**
 * A share card, styled like the project hero: the photo, lightly shaded and darker under the type, with the
 * title at display size and a line under it, bottom-left, and the Noster logo in lime top-left (`mark`). Sent
 * as an 82% JPEG (about 150KB rather than a 2MB PNG), under WhatsApp's ~300KB limit for link previews. Type is Geist, the site font, which next/og
 * draws by default.
 *
 * The caller's address carries a fingerprint of what is drawn (lib/site.js, cardPath), so the card is cached
 * for good: anything new on it gives it a new address.
 *
 * @param {{ photo?: string | null, title: string, line?: string | null, mark?: boolean }} card
 * `photo`: a JPEG or PNG address or data URL, else a plain dark card.
 * @returns {Promise<Response>}
 */
export async function shareCard({ photo, title, line, mark = true }) {
	const { width, height } = SHARE_CARD_SIZE;
	// Display size, as on the hero; smaller for a long title so it stays on one or two lines.
	const size = title.length > 16 ? 96 : 128;
	const logoSrc = mark ? await limeLogo() : null;

	const png = new ImageResponse(
		(
			<div style={{ width, height, display: "flex", position: "relative", background: "#111", color: "#fff" }}>
				{/* eslint-disable-next-line @next/next/no-img-element -- drawn by next/og, not a page: next/image doesn't apply */}
				{photo && <img src={photo} width={width} height={height} alt="" style={{ ...FILL, objectFit: "cover" }} />}
				{/* A light 15% shade over the whole card. The real darkening is where the type sits, as on the hero:
				    a band along the bottom, deepest under the name and its line and gone by mid-card, and darker
				    corners bottom-left and, with the logo, top-left. The rest of the photo stays bright. */}
				<div style={{ ...FILL, background: "rgba(0,0,0,0.15)" }} />
				<div style={{ ...FILL, backgroundImage: "linear-gradient(to top, rgba(0,0,0,0.7), rgba(0,0,0,0.45) 25%, rgba(0,0,0,0) 60%)" }} />
				<div style={{ ...FILL, backgroundImage: "linear-gradient(to top right, rgba(0,0,0,0.45), rgba(0,0,0,0) 55%)" }} />
				{logoSrc && <div style={{ ...FILL, backgroundImage: "linear-gradient(to bottom right, rgba(0,0,0,0.45), rgba(0,0,0,0) 35%)" }} />}
				{/* eslint-disable-next-line @next/next/no-img-element -- drawn by next/og, not a page */}
				{logoSrc && <img src={logoSrc} width={170} height={30} alt="" style={{ position: "absolute", left: 48, top: 46 }} />}
				<div style={{ position: "absolute", left: 48, right: 48, bottom: 44, display: "flex", flexDirection: "column" }}>
					<div style={{ fontSize: size, lineHeight: 0.9, letterSpacing: "-0.055em" }}>{title}</div>
					{line && <div style={{ marginTop: 18, fontSize: 26, letterSpacing: "-0.025em" }}>{line}</div>}
				</div>
			</div>
		),
		SHARE_CARD_SIZE,
	);
	const jpeg = await sharp(Buffer.from(await png.arrayBuffer())).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
	return new Response(new Uint8Array(jpeg), {
		headers: {
			"Content-Type": "image/jpeg",
			"Cache-Control": "public, max-age=86400, s-maxage=31536000, stale-while-revalidate=86400",
		},
	});
}
