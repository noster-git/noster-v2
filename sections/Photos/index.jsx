import FadeImg from "@/components/FadeImg";
import Ordered from "@/components/Ordered";
import { hasImage } from "@/lib/sanity/image";
import { item, scope } from "@/lib/sanity/edit";
import { editProps } from "@/lib/sanity/edit-props";
import { photoRows } from "@/lib/photo-rows";

/**
 * Photos in pairs on desk, one to a row on compact. Each photo keeps its own shape, so nothing is cropped:
 * the two of a pair share the row in proportion to their shapes, so they are the same height and every row
 * has straight edges (lib/photo-rows.js). A photo left over at the end has the row to itself if landscape,
 * else half of it, centred. 6px gaps, page-margin sides and a page margin clear of the stone brief above;
 * every photo has the 4px corner radius.
 * Photos start downloading when the page opens, at low priority so the hero comes first, rather than when
 * they near the screen: a quick scroll would otherwise reach empty boxes. Until each arrives it shows its
 * blurred preview, and fades into focus when loaded (components/FadeImg.jsx).
 * A project page shows its own photos with it (context.projectName names the photos that have no alt text);
 * any page can add it as a section.
 * In the studio's live preview each photo opens its entry, and can be dragged to a new place. As a
 * section, it and its photo list are then two elements (the section in the page margins, the list in its rows), so
 * each opens as itself. Widths follow the order the page was rendered in: a dragged photo takes its new
 * pair's sizes when the preview re-renders, a moment later.
 *
 * @param {{ section: { photos?: Array<import("@/lib/sanity/image").SanityImage & { _key: string, lqip?: string | null }> | null }, context?: { projectName?: string }, edit: import("@/lib/sanity/edit").Edit }} props
 */
const Photos = ({ section, context, edit }) => {
	const photos = scope(edit, "photos");
	const shown = (section.photos ?? []).filter((photo) => hasImage(photo));
	const rows = photoRows(shown);
	const list = (
		<Ordered
			edit={photos}
			items={shown.map((photo, i) => {
				const { share, alone, grow } = rows[i];
				return {
					key: photo._key,
					node: (
						<FadeImg
							key={photo._key}
							image={photo}
							fallbackAlt={context?.projectName ? `${context.projectName} office interior, photo ${i + 1}` : ""}
							sizes={`(max-width: 767px) 100vw, ${Math.ceil(share * 100)}vw`}
							loading="eager"
							fetchPriority="low"
							lqip={photo.lqip}
							{...editProps(photos(item(photo._key)))}
							style={{
								"--w": alone ? `${share * 100}%` : `calc((100% - var(--spacing-g)) * ${share})`,
								"--grow": grow,
							}}
							className={`w-full rounded-ui desk:w-(--w) desk:grow-(--grow)${alone ? " desk:mx-auto" : ""}`}
						/>
					),
				};
			})}
		/>
	);
	// Visitors, and a project's own photos (`edit` is the project itself, not a section): one element, which
	// in the live preview opens the photos field and holds them for dragging.
	if (!edit.doc || !edit.path?.length) {
		return (
			<div className="flex flex-wrap gap-g px-m pt-m" {...editProps(photos())}>
				{list}
			</div>
		);
	}
	return (
		<div className="px-m pt-m" {...editProps(edit())}>
			<div className="flex flex-wrap gap-g" {...editProps(photos())}>
				{list}
			</div>
		</div>
	);
};

export default Photos;
