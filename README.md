# MediCare Premium Clinic

**Tagline:** Your Health, Our Priority.  
**Location:** 450 Park Avenue South, Suite 1200, New York, NY 10016

A multi-specialty healthcare clinic web application featuring an appointment booking system, searchable specialist doctor and medical service directories, interactive Google Maps integration, dynamic SEO metadata + JSON-LD structured data, and a role-protected Firebase **Super Admin & Complete Website Control System**.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Backend Server:** Node.js + Express (`server.ts`) for Vite dev middleware, static production hosting, and optional appointment email notifications
- **Database & Auth:** Firebase Firestore + Firebase Authentication (Email/Password + Google Sign-In)
- **Maps:** Google Maps Platform via `@vis.gl/react-google-maps` (`AdvancedMarker` & `InfoWindow`)

---

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` and populate your runtime keys:
   - `VITE_GOOGLE_MAPS_API_KEY` — Browser key restricted to HTTP referrers and Maps JavaScript API.
   - `RESEND_API_KEY` *(optional, server-side only)* — Enables email confirmation dispatch from `POST /api/notifications/appointment`.
   - `CLINIC_NOTIFICATION_FROM` / `CLINIC_NOTIFICATION_TO` *(optional)* — Sender and clinic notification email addresses.

3. **Firebase configuration & Email/Password Auth:**
   Ensure `firebase-applet-config.json` contains your Firebase project configuration (`projectId`, `apiKey`, `authDomain`, `firestoreDatabaseId`, `appId`) and deploy the security rules:
   ```bash
   npx eslint firestore.rules
   firebase deploy --only firestore:rules
   ```
   To enable Email/Password login and password resets for Super Admin and Staff accounts:
   - Open **Firebase Console → Authentication → Sign-in method**.
   - Enable **Email/Password** and save. *(Google Sign-In works immediately without extra steps.)*

4. **Start development server (port 3000):**
   ```bash
   npm run dev
   ```

---

## Super Admin Access & Role-Based Control (RBAC)

1. Navigate to `#admin` (or click **Admin** in the top navigation bar).
2. **Primary Super Admin Account:** `iconicdigitalservics@gmail.com` (co-protected alongside project owner `hossinmdarafat693@gmail.com`).
   - Use **Sign In** with Email/Password or Google Account.
   - On first use with Email/Password, click **First Setup** in the Admin Sign-In screen to register a password and verify your email address, or use **Reset** to trigger a password recovery email.
3. **Database-Enforced User Roles (`/user_roles` & `/role_invites`):**
   - `SUPER_ADMIN` — Full control over website branding, logo, colors, homepage hero/banners, SEO meta tags, navigation menu, footer copy, all clinical operations, and administrator/editor accounts.
   - `CLINIC_ADMIN` — Manage appointments, specialist doctors, medical services, testimonials, and media assets.
   - `EDITOR` — Edit homepage hero/banners, About Us content, service descriptions, testimonials, and media uploads.
4. **Protected Developer Ownership:**
   - Developer Super Admin accounts (`iconicdigitalservics@gmail.com`, `hossinmdarafat693@gmail.com`) are stored in `/user_roles` independent of public `/website_settings`, and `firestore.rules` rejects any downgrade, suspension, or deletion of those accounts.
5. **Firestore Collections:**
   - `website_settings`, `profiles`, `user_roles`, `role_invites`, `doctors`, `services`, `appointments`, `contact_messages`, `testimonials`, `media`, `activity_logs`.

---

## Production Build & Deployment

### Build & Lint
```bash
npm run lint
npm run build
```

### Vercel Deployment
1. Push the repository to GitHub/GitLab and import into **Vercel**.
2. Set Framework Preset to **Vite** (`Build Command: npm run build`, `Output Directory: dist`).
3. Add `VITE_GOOGLE_MAPS_API_KEY` (and optional `RESEND_API_KEY` if adapting `/api/notifications/appointment` as a Vercel Serverless Function under `api/`).
4. Add your deployed Vercel domain to:
   - **Firebase Console → Authentication → Settings → Authorized domains**
   - **Google Cloud Console → Credentials → API Key HTTP referrer restrictions**

### Node / Cloud Run Deployment
```bash
npm run build
NODE_ENV=production npm start
```
The Express server listens on port `3000` and serves the built `dist/` bundle alongside `/api/*` routes.
