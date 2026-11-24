# Gorgeous International BD

Static HTML, CSS and JavaScript website for the Dhaka real estate agency. The logo and office information come from the supplied attachments. Architectural photography is illustrative and appears outside the property inventory.

## Run locally

From this directory run `python -m http.server 8000 --directory dist`, then open http://localhost:8000. Serve the site over HTTP so that the browser can load its JSON files.

## Folder structure

- `dist/*.html` contains the public pages.
- `dist/css/site.css` contains shared styles.
- `dist/js/site.js` contains search, filtering, detail views, browser storage, calculations and forms.
- `dist/data/` holds JSON inventories and agency settings.
- `dist/assets/` holds the supplied logo and can store listing photography.
- `dist/sitemap.xml` and `dist/robots.txt` hold crawl metadata.

## Deploy to Vercel

Import the Git repository in Vercel, use the Other framework preset, leave the build command empty and set the output directory to `dist`. For Netlify, use the same publish directory without a build command. GitHub Pages uses the root of the main branch. The root index redirects to the website in `dist/`. The project sitemap is at https://sumon-infinity.github.io/Gorgeous-International-BD/dist/sitemap.xml. If you deploy the project to another host, update the public base URL in the HTML metadata and sitemap, and publish a matching robots.txt at the origin root.

## Update content

Add entries to `dist/data/properties.json` and keep IDs unique. Property fields include `id`, `title`, `mode` (buy or rent), `type` (Residential flat, Commercial floor, Land), `location`, `price`, `beds`, `baths`, `size` in square feet, `date` (ISO date), `featured`, `description`, `amenities`, `tourUrl` and `images`. Use numeric prices and dimensions. Omit unknown fields. Each image can be an object with `src` and `alt`. Store verified photos under `dist/assets/images/` and reference them as `assets/images/example.webp`.

Add business posts to `posts.json` with `id`, `title`, `date`, `summary`, `body`, and `images`. Route property listings to properties, announcements about projects to projects, and testimonials to testimonials. Add agent names, roles and images to agents, and image objects to gallery. Empty arrays preserve the empty states until verified records are available.

In `settings.json`, add Formspree endpoints by form key (`contact`, `sell`, `newsletter`) to accept submissions online. Until configured, the forms prepare email drafts for visitors to send. The property inquiry button pre-fills the contact form.

## Missing Information

- The business-info Markdown file, Facebook post export, and Facebook image directory specified in the brief.
- Verified listings, current prices and availability, listing photo rights, amenities, exact map locations and virtual tours.
- Project records, team profiles, testimonials and company statistics.
- Official Facebook and LinkedIn profile URLs and a confirmed WhatsApp contact.
- Formspree endpoints and a mailing-list provider for online delivery and subscriptions.
- Confirmation of additional services and owner approval of final privacy and terms wording.
- Seven Google share URLs did not resolve in reference research.

The photography reference is Mitchell Luo on Unsplash (https://unsplash.com/photos/CyBOeNdFHto). Rents.com informed the service and contact structure.
