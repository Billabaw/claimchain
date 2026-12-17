# ClaimChain

ClaimChain is a working React/Vite educational insurance claims dashboard for a Fintech group project. It demonstrates how an append-only event trail, SHA-256 fingerprints and claim decision timelines can make unauthorized edits and missed review steps visible.

## Included

- Responsive dashboard with claims, approval/rejection, filters and detail drawer.
- Claim decision TAT rules: 30 days for standard review and 90 days after a case is sent to investigation.
- Investigation transition with approve/reject actions for both standard and investigation cases.
- Genesis block plus fictional sample claims.
- Real SHA-256 hashing via the browser Web Crypto API.
- Append-only status updates: prior claim events are never overwritten.
- Local browser persistence through `localStorage`.
- Full-chain verification of stored hashes and previous-hash links.
- Tampering simulation and reset controls.
- Presentation guide and clear educational-simulation disclaimer.

## Run locally

```bash
pnpm install
pnpm dev
```

Then open the local URL shown by Vite. Build a production bundle with:

```bash
pnpm build
pnpm preview
```

## Local presentation workflow

This project is designed to run locally; a public domain is not required.

1. Start the app with `pnpm dev`.
2. Open the local URL shown by Vite, normally `http://localhost:5173/`.
3. Test the presentation flow: submit a claim → review the 30-day TAT → send it to investigation for a 90-day TAT → approve or reject it → verify the chain → simulate tampering → verify again → reset.

No environment variables, paid APIs, wallets or external blockchain services are required. A Vercel deployment is optional if a public URL is needed later.

## GitHub Pages submission URL

GitHub Pages can provide a free public URL without buying a domain. For the GitHub account shown in the project setup, `Billabaw`, and repository name `claimchain`, the URL will be:

`https://billabaw.github.io/claimchain/`

To publish:

1. Create a **public** GitHub repository named `claimchain`.
2. Push the project to the repository's `main` branch.
3. In the repository, open **Settings → Pages** and choose **GitHub Actions** as the source if GitHub has not enabled it automatically.
4. The `Deploy ClaimChain to GitHub Pages` workflow will build and publish the site after every push to `main`.

## Project team

- Sourav Nayak — FT272034
- Abhinav Birajdar — FT271057
- Sahaskrut Iyer — FT271011
- Sai Rahul Rajagopalan — FT271034

The app is intentionally described as an educational browser simulation, not a production decentralized network.
