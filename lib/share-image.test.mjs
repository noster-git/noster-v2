// The share image rule (README, "Launch checklist"): a project page's Open Graph image is a card generated
// from its main photo, with its name and place on it, unless a sharing image is set on the project in the
// studio. These run before every build (npm run build), so a change that breaks the rule stops the deploy.
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { homeCardPath, pageMetadata, shareCardPath, SHARE_CARD_SIZE, worksCardPath } from "./site.js";

const hero = { asset: { _ref: "image-abc123-2000x1333-webp" }, hotspot: { x: 0.5, y: 0.5, width: 1, height: 1 } };
const own = { asset: { _ref: "image-own999-1200x630-jpg" }, alt: "Set in the studio" };
const card = shareCardPath({ slug: "litmus-7", name: "Litmus7", location: "Technopark, Trivandrum", image: hero });

test("a project with no sharing image of its own shares its generated card", () => {
	const meta = pageMetadata({ path: "/works/litmus-7", seo: {}, images: [hero], alt: "Litmus7 office interior", card });
	const [image] = meta.openGraph.images;
	assert.equal(image.url, card);
	assert.equal(image.width, SHARE_CARD_SIZE.width);
	assert.equal(image.height, SHARE_CARD_SIZE.height);
	assert.equal(image.alt, "Litmus7 office interior");
});

test("a sharing image set in the studio replaces the generated card", () => {
	const meta = pageMetadata({ path: "/works/litmus-7", seo: { image: own }, images: [hero], card });
	const [image] = meta.openGraph.images;
	assert.notEqual(image.url, card);
	assert.match(image.url, /own999/);
});

test("the card's address is the card route, and changes whenever what is drawn on it does", () => {
	assert.match(card, /^\/og\/works\/litmus-7\?v=[0-9a-z]+$/);
	assert.equal(card, shareCardPath({ slug: "litmus-7", name: "Litmus7", location: "Technopark, Trivandrum", image: hero }));
	const changes = [
		{ name: "Litmus 7" },
		{ location: "Kochi" },
		{ image: { ...hero, asset: { _ref: "image-def456-2000x1333-webp" } } },
		{ image: { ...hero, hotspot: { x: 0.2, y: 0.5, width: 1, height: 1 } } },
	];
	for (const change of changes) {
		assert.notEqual(shareCardPath({ slug: "litmus-7", name: "Litmus7", location: "Technopark, Trivandrum", image: hero, ...change }), card);
	}
});

test("the project page asks for its generated card, and the card route exists", async () => {
	const page = await readFile(new URL("../app/(site)/works/[slug]/page.jsx", import.meta.url), "utf8");
	assert.match(page, /card:\s*shareCardPath\(/, "project metadata must pass card: shareCardPath(...) to pageMetadata");
	const route = await readFile(new URL("../app/og/works/[slug]/route.jsx", import.meta.url), "utf8");
	assert.match(route, /export async function GET/);
	assert.match(route, /heroImage/, "the card is made from the project's main photo");
});

test("the home and Works pages ask for their generated cards, and the card routes exist", async () => {
	const home = await readFile(new URL("../app/(site)/page.jsx", import.meta.url), "utf8");
	assert.match(home, /card:\s*homeCardPath\(/, "home metadata must pass card: homeCardPath(...) to pageMetadata");
	const works = await readFile(new URL("../app/(site)/works/page.jsx", import.meta.url), "utf8");
	assert.match(works, /card:\s*worksCardPath\(/, "Works metadata must pass card: worksCardPath(...) to pageMetadata");
	for (const route of ["../app/og/home/route.jsx", "../app/og/works/route.jsx"]) {
		assert.match(await readFile(new URL(route, import.meta.url), "utf8"), /export async function GET/);
	}
});

test("the home and Works cards change address when their photo does", () => {
	assert.match(homeCardPath(null), /^\/og\/home\?v=[0-9a-z]+$/);
	assert.notEqual(homeCardPath(hero), homeCardPath(null));
	assert.match(worksCardPath("Our Works", hero), /^\/og\/works\?v=[0-9a-z]+$/);
	assert.notEqual(worksCardPath("Our Works", hero), worksCardPath("Our Works", { ...hero, asset: { _ref: "image-def456-2000x1333-webp" } }));
	assert.notEqual(worksCardPath("Our Works", hero), worksCardPath("Works", hero));
});
