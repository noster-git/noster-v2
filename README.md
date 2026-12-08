# Noster

The Noster website: Next.js, with every page's text and photos edited in Sanity.

## Setup

Create `.env.local` with:

- `NEXT_PUBLIC_SANITY_PROJECT_ID`: the Sanity project.
- `NEXT_PUBLIC_SANITY_DATASET`: the dataset, `production` by default.
- `SANITY_API_READ_TOKEN`: a Viewer token from the Sanity project's API settings. The dataset is private, so the site reads all its content with it.
- `SANITY_REVALIDATE_SECRET`: a long random string, the same one set on the Sanity webhook (see "Publishing refreshes the site").
- `NEXT_PUBLIC_SITE_URL`: the address the deploy is served at, such as `https://noster-v2-staging.vercel.app`. Canonical links, the sitemap and share images use it; without it they point at `https://www.noster.in`.

Set the first three in Vercel for both Production and Preview, and the other two on each deploy that is public. A production build stops if the project ID or the token is missing. Never commit tokens.

Then run `npm run dev` and open [http://localhost:3000](http://localhost:3000).

## Editing content

Open `/studio` on the site (for example [http://localhost:3000/studio](http://localhost:3000/studio)) and sign in with your Sanity account. The Presentation tab shows the site beside the editor: click any text or photo to edit it, and unpublished changes appear as you type.

All uploaded photos and videos are in the **Media** tab (beside Structure and Presentation): search them, tag them, see where each is used, edit an image's alt text and credit, and delete ones nothing uses. An image field's "Select" opens the same library.

The studio's menu, top to bottom: **Pages**: Home, Works (its title and the order projects are listed in), the privacy policy, and other pages. **Projects**. **Navigation**: the menu links and the button at the top of every page. **Footer**: the footer's headings. **Library**: clients, sectors, services, cities and offices, the records projects and pages point at. **Settings**: the company's name and contact details (email, phone numbers, offices, social links, shown in the footer, the Contact section and to search engines) and the default search and sharing fields. A project picks its client, sector, city, services and next project from the Library rather than typing them, so a name is fixed in one place; a new record can be made straight from the picker. A project or record that is in use (picked on a project, a page or in Settings) can't be deleted until it is removed from where it is used.

A new page (Pages › Other pages) is built from the same sections as Home (Hero, Our Approach, Collaborators, Featured Works, Contact, Photos), lives at its own address (`/about`) and is added to the sitemap and `/llms.txt` once published. Projects can add sections under their photos.

Every button is a Button: its words and where it goes: a page, a project, another website, a place on the page (`contact`, the contact details at the foot of every page), a phone number or an email address. Menu links work the same way.

In the Presentation tab, sections, project photos, menu links, phone numbers, offices and social links can be dragged into a new order on the page (hover one and use its handle). Right-click a section (or any item in a list) for its menu: move it, duplicate or remove it, or insert a new one before or after it.

Publishing updates the live site within a few seconds, with no rebuild (see "Publishing refreshes the site").

### Publishing refreshes the site

Pages are cached until content changes. Two things expire the cache on a publish: a visitor's open page (SanityLive), and a Sanity webhook that calls `/api/revalidate` (`app/api/revalidate/route.js`) and refreshes everything. The webhook is what refreshes pages nobody has open; without it they keep their old copy, including photos that have since been deleted. Set it up once per public deploy, at sanity.io/manage › the project › API › Webhooks › Create webhook:

- **URL**: `https://<the deploy>/api/revalidate`, for example `https://noster-v2-staging.vercel.app/api/revalidate`. Not a Vercel preview address: those sit behind Vercel's login, which turns the webhook away.
- **Dataset**: the site's. **Trigger on**: Create, Update, Delete. **Filter**: `!(_id in path("drafts.**")) && !(_id in path("versions.**"))`. **Projection**: `{_id, _type}`. **HTTP method**: POST. **Drafts**: off.
- **Secret**: the deploy's `SANITY_REVALIDATE_SECRET`. Calls without a valid signature are refused.

After each publish the webhook also opens every page in the background and requests each photo file on it (`lib/warm-photos.js`), so the image optimizer has new photos ready before the first visitor arrives. Its count shows in the deploy's function logs ("Warmed … photo files on … pages").

The sitemap and `/llms.txt` also refresh every hour.

Each address the studio or site runs on (for example `http://localhost:3000`, `https://www.noster.in`, a new domain) must be added to the Sanity project's CORS origins, with credentials allowed.

## Code

Content queries and fetching live in `lib/sanity/`, the studio's schema in `sanity/`. Each page section (`sections/`) is a component keyed by its type in `sections/index.js`; a project's facts are written from its details in `lib/project-facts.js`. `npm test` runs the tests, `npm run lint` the linter.

## Launch checklist

Check these before every launch and on every build. The ones marked *enforced* run as tests before `npm run build`, so a build that breaks them stops.

- **Share images (Open Graph) are made from the project's main photo** *(enforced: `lib/share-image.test.mjs`)*. A project page's share image is generated on request at `/og/works/<slug>` (`app/og/works/[slug]/route.jsx`): the main photo, darkened like the project hero, with the project name at display size and its area and city under it, bottom-left, in Geist. It is a 1200 × 630 JPEG, kept under WhatsApp's ~300KB preview limit. A **sharing image set on the project in the studio (Search and sharing) always replaces it**; leave that field empty to use the generated card. Never set a fixed image in code or upload a made-up card to the studio in place of the generated one.
- **Home and Works have generated cards too** *(enforced)*: `/og/home` (the hero picture, else the showreel poster, with the studio name) and `/og/works` (the first project's photo, with the page heading). A sharing image set on the page in the studio replaces them. Project and Works cards carry the Noster logo top-left. When the card design changes, raise `CARD_DESIGN` in `lib/site.js` so cached cards are fetched again.
- **`NEXT_PUBLIC_SITE_URL` is set on the deploy**, or share images and canonical links point at another site.
- **The publish webhook is set up** for the deploy ("Publishing refreshes the site"): publish a small change and open a page nobody had open.
- After changing photos, open a project's `/og/works/<slug>` to see its card, and test a link in a preview tool (for example opengraph.xyz) or by pasting it into WhatsApp or Slack.
