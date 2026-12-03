# Mukoma Rent

Mukoma Rent is a responsive rental platform for Zimbabwe. Landlords can publish rental listings and viewing times; renters can browse, save homes, request viewings, and review completed visits. Admins can verify landlords and moderate listings and reports.

## Features

- Public rental search with city, suburb, price, bedroom, property type and currency filters.
- Landlord dashboards for listing management, viewing slots, requests, and reviews.
- Renter dashboards for viewing requests, saved listings, and completed-viewing reviews.
- Atomic viewing-slot bookings, in-app notifications, landlord verification, and admin moderation.
- ImgBB photo uploads and responsive layouts for mobile and desktop.

## Local setup

1. Install Node.js and npm.
2. In the project directory, run:

   ```sh
   npm install
   ```

3. Enable Email/Password sign-in in Firebase Authentication and create a Firestore database.
4. Copy `.env.example` to `.env` and set your ImgBB API key:

   ```dotenv
   VITE_IMGBB_API_KEY=your_imgbb_api_key
   ```

   The key is used by the browser to upload listing photos. Never commit `.env`.
5. Start the development server:

   ```sh
   npm run dev
   ```

6. Validate the production bundle and lint:

   ```sh
   npm run build
   npm run lint
   ```

## Creating an admin account

Admin registration is not available in the app. In the Firebase console:

1. Create the account under **Authentication → Users** and copy its UID.
2. In **Firestore Database**, create `users/{uid}` using that exact UID.
3. Set `fullName`, `phone`, and `email` to strings; `role` to `admin`; `isVerified` to `false`; and `createdAt` to a timestamp.
4. Sign in with that account to open `/admin`.

Create admin accounts only for trusted operators.

## Firestore rules and deployment

Review `firestore.rules` before deploying. It enforces role-aware access to users, listings, viewing slots, bookings, reviews, reports, notifications, and saved listings.

`firebase.json` configures Hosting to serve the Vite `dist` directory and rewrite app routes to `index.html`. Install and authenticate the Firebase CLI, select the correct Firebase project, then deploy when ready:

```sh
npm run build
firebase deploy --only firestore:rules,hosting
```

The app's Firebase client configuration in `src/firebase.ts` must point to the Firebase project selected for deployment.
