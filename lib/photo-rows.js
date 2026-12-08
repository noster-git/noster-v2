/**
 * How wide each photo is on desk, so photos sit in pairs of exactly equal height that together fill the
 * row, with nothing cropped: each photo of a pair takes a share of the row (less the gap between them) in
 * proportion to its width over its height. A photo left over at the end (an odd count) has the row to
 * itself if it is landscape, else half of it.
 *
 * `share` is the photo's part of the row less the gap (0–1), rounded down so a pair never adds up to more
 * than the row and wraps; `alone` marks the leftover photo; `grow` (its shape) lets the pair take up the
 * last fraction of a pixel in proportion.
 *
 * @param {Array<{ width?: number, height?: number }>} photos
 * @returns {Array<{ share: number, alone: boolean, grow: number }>}
 */
export function photoRows(photos) {
	const shape = photos.map((photo) => (photo.width && photo.height ? photo.width / photo.height : 1.5));
	return shape.map((ratio, i) => {
		const partner = i % 2 === 0 ? i + 1 : i - 1;
		if (partner >= shape.length) return { share: ratio >= 1 ? 1 : 0.5, alone: true, grow: 0 };
		return { share: Math.floor((ratio / (ratio + shape[partner])) * 1e5) / 1e5, alone: false, grow: ratio };
	});
}
