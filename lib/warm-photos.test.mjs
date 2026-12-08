import assert from "node:assert/strict";
import { test } from "node:test";
import { photoAddresses, warmPhotos } from "./warm-photos.js";

const a = "/_next/image?url=https%3A%2F%2Fcdn.sanity.io%2Fa.webp&amp;w=384&amp;q=90";
const b = "/_next/image?url=https%3A%2F%2Fcdn.sanity.io%2Fa.webp&amp;w=640&amp;q=90";

test("photoAddresses finds every width in src and srcset, decoded and once each", () => {
	const html = `<img src="${b}" srcset="${a} 384w, ${b} 640w"><link rel="preload" imagesrcset="${a} 384w">`;
	assert.deepEqual(photoAddresses(html), [
		"/_next/image?url=https%3A%2F%2Fcdn.sanity.io%2Fa.webp&w=640&q=90",
		"/_next/image?url=https%3A%2F%2Fcdn.sanity.io%2Fa.webp&w=384&q=90",
	]);
});

test("warmPhotos opens each page and asks for each photo once, as a browser would", async () => {
	const calls = [];
	const fetchImpl = async (url, init) => {
		calls.push({ path: url.pathname + url.search, accept: init.headers.accept });
		if (url.pathname === "/missing") return new Response("", { status: 404 });
		if (url.pathname.startsWith("/_next/image")) return new Response("x");
		return new Response(`<img srcset="${a} 384w, ${b} 640w">`);
	};
	const result = await warmPhotos({
		origin: "https://site.test",
		paths: ["/", "/works", "/missing", "/"],
		deadline: Date.now() + 10_000,
		fetchImpl,
	});
	assert.deepEqual(result, { pages: 2, photos: 2 });
	const photos = calls.filter((call) => call.path.startsWith("/_next/image"));
	assert.equal(photos.length, 2);
	assert.ok(photos.every((call) => call.accept.includes("image/webp")));
});

test("warmPhotos starts nothing after its deadline", async () => {
	let called = 0;
	const result = await warmPhotos({
		origin: "https://site.test",
		paths: ["/"],
		deadline: Date.now() - 1,
		fetchImpl: async () => (called++, new Response("")),
	});
	assert.equal(called, 0);
	assert.deepEqual(result, { pages: 0, photos: 0 });
});
