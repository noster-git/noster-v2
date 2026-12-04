@AGENTS.md

## Rules for this project

- **Share images (Open Graph) are generated from the project's main photo, always.** A project page's share image is the card made on request by `app/og/works/[slug]/route.jsx`: the hero photo, darkened like the project hero, with the project name and its area and city bottom-left in Geist. A sharing image set on the project in the studio replaces it, and nothing else does. Don't hardcode share images, don't upload generated cards to Sanity's sharing field, and keep `lib/share-image.test.mjs` passing (it runs before every build). Home (`app/og/home`) and Works (`app/og/works`) have generated cards too, drawn by the same renderer (`lib/share-card.jsx`); any new page type with a hero photo gets the same treatment. Raise `CARD_DESIGN` in `lib/site.js` whenever the card design changes. Full list: README, "Launch checklist".
