# Khalil Djaidja — Portfolio

A responsive, dark-first personal portfolio built with Vite, React, TypeScript, and Tailwind CSS. The site is deployed to GitHub Pages.

## Run locally

Requires Node.js 20 or newer.

```sh
npm ci
npm run dev
```

Vite prints a local URL (usually `http://localhost:5173`). To make and inspect a production build:

```sh
npm run build
npm run preview
```

Run the configured lint checks with `npm run lint`.
Run the contact API tests with `npm test` on Node.js 22 or newer. The tests mock Formspree and send no email.

## Edit portfolio content

Portfolio copy, experience, skill, contact, and metadata content lives in [`src/data/content.ts`](./src/data/content.ts). The project catalog has one source of truth in [`src/data/projects.ts`](./src/data/projects.ts); the project cards, showroom, and interactive phone preview all read from that typed data.

To add a project, add one entry to the `portfolioProjects` array in `src/data/projects.ts` with its title, description, technologies, categories, icon, and repository status. Add `repoUrl`, `liveUrl`, or `image` only when you have real values. The showroom is generated from the same records that contain its scene data. For a public repository, set `repoUrl` and `status: 'available'`; private and not-yet-ready repositories render clear badges rather than placeholder URLs. Add LinkedIn and Upwork URLs to their profile objects when available.

The hero portrait is stored at `public/khalil-profile.webp`. Replace that file to use a different image, and update `heroImage.alt` in `src/data/content.ts` to describe it.

The CV button expects a PDF at `public/Khalil_CV.pdf`. Add your CV file there before publishing; the repository intentionally does not contain a fabricated CV.

The color theme is switched with the sun/moon button and saved in browser local storage.

## Contact form on Vercel

The form submits to the Vercel function at `/api/contact`. The function validates the fields, adds a UTC submission timestamp, and posts to Formspree. The GitHub Pages site uses the same Vercel endpoint. Formspree handles email notifications, spam filtering, and the shared rate limit.

1. Create a [free Formspree account](https://formspree.io/register) with `khalildjaidja510@gmail.com` and verify the address.
2. In the [Formspree dashboard](https://formspree.io/forms), choose **+ → New Form**. Select `khalildjaidja510@gmail.com` as the target email and check that the Email action is enabled in **Workflow**. The `email` submission field sets Reply-To.
3. Under **Integration**, copy the ID from `https://formspree.io/f/<form-id>`. In the existing Vercel project's **Settings → Environment Variables**, set `FORMSPREE_FORM_ID` to the ID for **Production**. This integration does not require a Formspree API key.
4. For an additional spam check, set **Restrict to Domain** to `khalil-djaidja.vercel.app` in Formspree's project settings. The Vercel function sends that site's referrer on behalf of the website. If a hosted CAPTCHA challenge is enabled, it must support AJAX submissions without redirecting visitors. The form also rejects filled honeypot fields before forwarding them.
5. Push to `main` or redeploy the existing production deployment after editing the environment variable. Submit one clearly labeled test on the live site. Check its entry in Formspree, receipt in Gmail, and the Reply-To header. Formspree acceptance and Gmail delivery are separate checks.

For local delivery testing, use `vercel dev` linked to the existing project and configure a separate development form ID. Vite's standalone development and preview servers only serve the frontend.

## Project showroom

The Projects section lazy-loads a CSS 3D showroom for KHdamli, MediLink DZ, and ALIAS · UNIVENT. Each product has its own scoped palette, screenshot pickers, project details, and repository status. The desktop stage pairs a browser-screen deck with a phone coverflow; on narrow screens use the Web view/Mobile view buttons to browse the same screens as a compact carousel. The pause control stops motion, and reduced-motion preferences disable it automatically.

Project copy, palettes, labels, emblems, repository information, and screen lists are typed alongside each project in [`src/data/projects.ts`](./src/data/projects.ts). A project can appear in the cards and phone preview without showroom scene data; add its showroom fields and screens only when those previews are available. To add or update a screenshot, update the `SHOTS` data in [`references/Project showroom – 3D preview.html`](./references/Project%20showroom%20%E2%80%93%203D%20preview.html) and run:

```sh
npm run extract:showroom
```

The script writes optimized WebP files under `public/projects/` (web images capped at 1000px wide, mobile images at 480px) and refreshes [`src/data/project-screens.generated.json`](./src/data/project-screens.generated.json). Keep the original aspect ratio and do not crop or recolor screenshots. KHdamli's three web screens are locally rendered concept components in `src/components/showroom/khdamli-web/`; replace them with real screenshots in `src/data/projects.ts` when they are available.

## Deploy to GitHub Pages

The workflow in [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml) builds and deploys the site whenever a commit is pushed to `main`, or when manually started from GitHub Actions. In the repository settings, configure **Pages → Build and deployment → Source** as **GitHub Actions**.

The Vite base path is `/`, matching this `KHALIL-hub5.github.io` repository.

## TODO before publishing

- Add the LinkedIn and Upwork profile URLs in `src/data/content.ts`.
- Update experience dates in [`src/data/experience.ts`](./src/data/experience.ts) when a placement changes.
- Add the Gestion Maintenance short description.
- Add the Gestion Maintenance repository URL in place of `[url]`.
- Add the ALIAS and Networking Lab repository URLs in place of `[url]`.
- Add `public/Khalil_CV.pdf` so the Download CV button serves the real CV.
- Confirm the social/contact links and project descriptions before launch.
- Replace the KHdamli web concept screens with real web screenshots when available.
- Confirm the ALIAS · UNIVENT repository link.
- Verify the UNIVENT (web) versus UNIEVENT (mobile sign-in screenshot) spelling.
