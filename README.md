# GITAMW Digital Campus

GITAMW Digital Campus is a role-based college portal for students, faculty, and administrators. It combines academic, communication, event, career, and campus-management features in a responsive React web application with Android support through Capacitor.

deployed link :- https://gitamw.vercel.app
## Features

- Role-based portals for students, faculty, and administrators
- Firebase authentication and Firestore data storage
- Student dashboard, subjects, attendance, assignments, timetable, and performance
- Study materials, certificates, projects, internships, hackathons, and career growth
- Faculty uploads for materials, assignments, attendance, marks, events, and timetable
- Admin user management, activity monitoring, attendance analytics, events, and certificates
- OTP-based email verification
- AI assistant and career/study-material API integrations
- Cloudinary media uploads
- Progressive Web App support
- Android application build through Capacitor

## Tech Stack

- React 19
- Vite 6
- React Router 7
- Firebase Authentication and Firestore
- Express and Vercel serverless API handlers
- Cloudinary
- Recharts
- SheetJS
- PDF.js and Tesseract.js
- Capacitor 9 for Android

## Practical Requirements

- Node.js 18 or newer
- npm
- Android Studio and a JDK for Android builds
- A Firebase project
- Optional SMTP, Cloudinary, Gemini/OpenAI, and secret configuration

## Installation

1. Clone the repository:

   ```bash
   git clone https://github.com/kumkumsingh1323/GITAMW-STD.git
   cd GITAMW-STD
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Create a `.env` or `.env.local` file in the project root.

## Environment Variables

Vite variables exposed to the browser must use the `VITE_` prefix.

```env
# Firebase
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_FIREBASE_MEASUREMENT_ID=

# Cloudinary
VITE_CLOUDINARY_CLOUD_NAME=
VITE_CLOUDINARY_UPLOAD_PRESET=

# OTP and role validation
OTP_SECRET=
STUDENT_SECRET=
FACULTY_SECRET=
ADMIN_SECRET=

# SMTP
SMTP_HOST=
SMTP_PORT=587
SMTP_SERVICE=
SMTP_USER=
SMTP_PASS=
SMTP_FROM=

# AI integrations
GEMINI_API_KEY=
GEMINI_MODEL=
OPENAI_API_KEY=
OPENAI_MODEL=

# API/server
PORT=5001
NODE_ENV=development
FIREBASE_PROJECT_ID=
FIREBASE_API_KEY=
```

Do not commit real secrets or service credentials. The application currently contains fallback Firebase and Cloudinary values for local compatibility, but production deployments should use environment variables.

## Running Locally

Start the Vite application and API middleware together:

```bash
npm run dev
```

The web application runs at `http://localhost:5000`.

To start the frontend and separate Express server together:

```bash
npm run dev:all
```

The Express server runs at `http://localhost:5001`.

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run dev:all` | Run the Express server and Vite concurrently |
| `npm run server` | Start only the Express server |
| `npm run build` | Create a production build in `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint |

## API Routes

The project provides API handlers for OTP verification, AI assistance, career data, study materials, events, and role-secret validation.

- `GET /api/health`
- `POST /api/request-otp`
- `POST /api/verify-otp`
- `POST /api/validate-secret`
- `POST /api/ai-assistant`
- `POST /api/career`
- `POST /api/study-material`
- `GET /api/events`

The Vite configuration includes API middleware during local development. The `api/` directory also contains handlers compatible with Vercel serverless deployment.

## Android Application

Build the web application and synchronize it with Android:

```bash
npm run build
npx cap sync android
npx cap open android
```

The Android project is located in `android/`. Use Android Studio to run or generate an APK/AAB.

## Deployment

### Vercel

```bash
npm run build
vercel
```

The included `vercel.json` rewrites non-API routes to `index.html`. Configure the required environment variables in the Vercel project settings.

### Static Web Host

Deploy the contents of `dist/` after running `npm run build`. Configure the host to rewrite all application routes to `index.html`.

## Project Structure

```text
api/                 Express-compatible serverless API handlers
android/             Android/Capacitor project
public/              PWA assets and static images
server/              Local Express server
src/
  auth/              Authentication context
  components/        Shared UI components
  layouts/           Student, faculty, and admin layouts
  pages/             Public and role-based pages
  utils/             Shared utility modules
```
