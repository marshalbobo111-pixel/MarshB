Make the following changes to the Mukoma Rent app. The current visual design (cards, typography, colors, dashboards) is approved, so do NOT restyle existing content. Do not change Firebase config or touch .env. Install no new packages. Check the existing code first and only change what is needed. Run `npm run build` and `npm run lint` after each part and fix errors. Do NOT run firebase deploy.

PART 1: PROPER FOOTER
Create src/components/Footer.tsx, rendered once in the shared layout on every page (including landing, login and signup), replacing any existing footer.
1. Design: a dark-green gradient (green-950 to green-900) with a thin lighter-green top accent line, light text (white headings, green-100 or slate-200 body), generous padding, max-w-6xl container with px-4 sm:px-6 lg:px-8. Text contrast must pass WCAG AA.
2. Layout on desktop, 4 columns:
   - Brand: "Mukoma Rent" logo text with the home icon chip, a one-sentence description ("Find a place to call home across Zimbabwe, and meet the landlord in person."), and a "Made in Zimbabwe" line.
   - For renters: Browse homes, Create an account, Log in as a renter.
   - For landlords: List your place, Log in as a landlord, Manage viewing times.
   - Help and safety: Stay safe when renting (links to the landing page safety section), Frequently asked questions (landing FAQ), Report a listing (explains it is done from any listing