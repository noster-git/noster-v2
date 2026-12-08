"use client";

import { useEffect, useRef, useState } from "react";
import Img from "./Img";

/**
 * A photo that comes into focus: its blurred preview (`lqip`, the tiny version Sanity keeps with every
 * upload) shows at once, and the photo fades in over it once it has loaded and been decoded, so the swap is
 * a soft crossfade rather than a jump. 0.9s on the site's expo.out curve (lib/motion.js); instant with reduced
 * motion. A photo already in the browser's cache shows without the fade.
 *
 * `className` and `style` size the frame (it takes the photo's shape from its width and height); the photo
 * fills it. Other props go to the photo (Img), except data-* props (click-to-edit markers), which go on the
 * frame so it is what the studio outlines.
 *
 * @param {React.ComponentProps<typeof Img> & { lqip?: string | null }} props
 */
export default function FadeImg({ image, lqip, className = "", style, ...props }) {
	const ref = useRef(/** @type {HTMLImageElement | null} */ (null));
	// "cached": complete before the page was interactive, shown without the fade.
	const [state, setState] = useState(/** @type {"loading" | "loaded" | "cached"} */ ("loading"));

	useEffect(() => {
		const img = ref.current;
		if (img?.complete && img.naturalWidth) setState("cached");
	}, []);

	const frameProps = Object.fromEntries(Object.entries(props).filter(([key]) => key.startsWith("data-")));
	const imgProps = Object.fromEntries(Object.entries(props).filter(([key]) => !key.startsWith("data-")));

	if (!image?.src) return null;
	const shown = state !== "loading";

	return (
		<span
			{...frameProps}
			className={`relative block overflow-hidden ${className}`}
			style={{ aspectRatio: image.width && image.height ? `${image.width} / ${image.height}` : undefined, ...style }}
		>
			{lqip && (
				<span
					aria-hidden
					className="absolute inset-0 scale-110 bg-cover bg-center blur-xl"
					style={{ backgroundImage: `url("${lqip}")` }}
				/>
			)}
			<Img
				ref={ref}
				image={image}
				{...imgProps}
				onLoad={(e) => {
					const img = e.currentTarget;
					// Wait until it is decoded, so the fade starts with the photo ready to paint.
					img
						.decode()
						.catch(() => {})
						.then(() => setState((now) => (now === "loading" ? "loaded" : now)));
				}}
				className={`relative block h-full w-full ${shown ? "opacity-100" : "opacity-0"} ${
					state === "loaded" ? "transition-opacity duration-900 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none" : ""
				}`}
			/>
		</span>
	);
}
