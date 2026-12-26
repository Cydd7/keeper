# Keeper

Keeper is a Google Keep–style note-taking web app built with React, Redux Toolkit and Firebase. Sign up with an email and password, jot down notes, and find them again with instant search. Notes are stored per user in Cloud Firestore and stay in sync across tabs and devices.

**Live demo:** <https://keep-model.web.app>. The sign-in form is prefilled with a demo account.

## Features

- **Accounts:** sign up and sign in with email and password (Firebase Authentication). Sessions persist across reloads.
- **Notes:** add notes with a title and a body, click a note to edit it in a pop-up (changes are saved when you close it), and delete it with the bin icon. **Undo** in the message that appears brings a deleted note back for six seconds, and a note you empty completely is deleted the same way.
- **Real-time sync:** notes are streamed from Firestore with a live listener, newest first. Editing a note moves it to the top.
- **Search:** the search bar filters notes by title and content as you type.
- **Masonry grid:** notes are laid out as cards in a staggered grid that re-flows by itself as notes change and the window resizes.
- **Keyboard support:** Tab moves through the notes and buttons with a visible focus ring, Enter or Space opens a note, Escape closes the editor and saves it, and Enter in a title moves on to the note's body.
- **Dark theme.**

## Tech stack

| Area | Tools |
| --- | --- |
| UI | React 19, bootstrapped with Create React App (`react-scripts` 5) |
| State | Redux Toolkit, React Redux |
| Routing | React Router 7 |
| Backend | Firebase 13: Authentication, Cloud Firestore, Analytics |
| Layout and widgets | masonry-layout, react-modal, MUI (loading spinner), Font Awesome icons |
| Hosting | Firebase Hosting |

## Getting started

### Prerequisites

- Node.js 24.12 or later (the minimum Firebase 13 requires) and npm
- A [Firebase](https://firebase.google.com/) project (the free Spark plan is enough)

### 1. Install dependencies

```bash
git clone https://github.com/Cydd7/keeper.git
cd keeper
npm install
```

### 2. Configure Firebase

In the [Firebase console](https://console.firebase.google.com/):

1. Create a project with **Google Analytics** enabled. The app initialises Analytics on start-up.
2. Register a **Web app** and keep the `firebaseConfig` values it shows you.
3. Under **Authentication → Sign-in method**, enable **Email/Password**.
4. Create a **Cloud Firestore** database and set its security rules so that each user can only reach their own notes:

   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /users/{userId}/notes/{noteId} {
         allow read, write: if request.auth != null && request.auth.uid == userId;
       }
     }
   }
   ```

### 3. Add your environment variables

Create a `.env` file in the project root (it is git-ignored) and replace each placeholder with the matching value from your web app's config:

```dotenv
REACT_APP_FIREBASE_API_KEY=<apiKey>
REACT_APP_FIREBASE_AUTH_DOMAIN=<authDomain>
REACT_APP_FIREBASE_PROJECT_ID=<projectId>
REACT_APP_FIREBASE_STORAGE_BUCKET=<storageBucket>
REACT_APP_FIREBASE_MESSAGING_SENDER_ID=<messagingSenderId>
REACT_APP_FIREBASE_APP_ID=<appId>
REACT_APP_FIREBASE_MEASUREMENT_ID=<measurementId>
```

These values are compiled into the JavaScript bundle. That is normal for Firebase web apps: the config only identifies your project, and the security rules above are what protect the data.

`npm start` and the tests read `.env`, but `npm run build` reads `.env.production` first. That file is committed with the original project's config (`keep-model`), and the GitHub Actions deploys build with it. If you deploy your own project, put your values in `.env.production` too.

### 4. Run the app

```bash
npm start
```

Then open <http://localhost:3000>. The sign-in form is prefilled with the live demo's account, which doesn't exist in your new project: enter an email and password and click **Sign up now** to create an account.

> **Blank page?** If the page stays empty and the browser console shows `Missing App configuration value` (`installations/missing-app-config-values`), the Firebase variables weren't loaded. Check that `.env` is in the project root, then restart `npm start`. Create React App only reads `.env` when it starts.

## Available scripts

| Command | What it does |
| --- | --- |
| `npm start` | Runs the development server at <http://localhost:3000> with hot reloading |
| `npm run build` | Builds an optimised production bundle into `build/` |
| `npm test` | Runs the Jest tests in watch mode; `CI=true npm test` runs them once |

## Deployment

The project is set up for [Firebase Hosting](https://firebase.google.com/docs/hosting): `firebase.json` serves the `build/` folder and rewrites every path to `index.html`, so client-side routes survive a page refresh.

```bash
npm install -g firebase-tools
firebase login
firebase use --add      # pick your Firebase project
npm run build
firebase deploy --only hosting
```

- `.firebaserc` points at the original project (`keep-model`). `firebase use --add` adds yours and switches to it.
- `npm run build` takes the Firebase config from `.env.production`, which is committed, so it doesn't need `.env` (see step 3).
- CI services such as GitHub Actions set `CI=true`, which makes Create React App treat lint warnings as errors, so a new warning fails the build there.

### Deploying with GitHub Actions

Two workflows in `.github/workflows` deploy the site from GitHub to the `keep-model` project. To deploy elsewhere, change `projectId` in both files.

- **Deploy to Live Site** (`firebase-hosting-merge.yml`) builds `main` and deploys it to the live site after every push to it, including a merged pull request.
- **Deploy to Preview Channel** (`firebase-hosting-pull-request.yml`) builds each pull request, deploys it to a temporary preview channel and comments its URL on the pull request. Previews expire after 7 days. Pull requests from forks don't get the secret below, so their runs fail at the deploy step.

Both build with the runner's own Node.js and take the app's Firebase config from `.env.production` (see step 3 above). Without that file, the sites they deploy would have no Firebase config and load blank.

Before the workflows can deploy, add a secret named `FIREBASE_SERVICE_ACCOUNT` under the repository's **Settings → Secrets and variables → Actions**. Its value is the JSON key of a Google Cloud service account that may deploy to Hosting:

1. In the Google Cloud console, open **IAM & Admin → Service Accounts** for your Firebase project and create a service account.
2. Give it these roles: **Firebase Hosting Admin**, **API Keys Viewer** and **Service Usage Consumer**, which deploying needs, and **Firebase Authentication Admin**, which lets each preview's address be added to Authentication's authorized domains.
3. On the account's **Keys** tab, choose **Add key → Create new key → JSON**. Paste the whole downloaded file as the secret's value, then delete the file.

The preview workflow adds its check and comment to the pull request with the repository's default token, so **Settings → Actions → General → Workflow permissions** must be set to **Read and write permissions**.

## Project structure

```
keeper/
├── public/
│   ├── index.html        HTML shell: loads Font Awesome and the theme stylesheet
│   └── evening.css       global dark theme
├── src/
│   ├── index.js          entry point: wraps <App> in the Redux store provider
│   ├── App.js            auth listener and routing: loading → sign-in → notes
│   ├── firebase.js       initialises Firebase from the REACT_APP_FIREBASE_* variables
│   ├── app/store.js      Redux store
│   ├── features/         Redux slice: signed-in user
│   ├── Screens/          LoginScreen, HomeScreen, LoadingScreen
│   ├── Areas/            Header (search, sign-out), CreateArea (note editor),
│   │                     NotesArea (grid and edit pop-up), Footer, RichTextbox
│   ├── components/       Note card, Loader, Utils (auth and Firestore helpers)
│   └── assets/images/    icons
├── .github/workflows/    GitHub Actions: deploy main live, pull requests to previews
├── .env.production       Firebase config for production builds
├── firebase.json         Firebase Hosting config
└── .firebaserc           default Firebase project
```

Component styles live in `.css` files alongside each component.

### Data model

Each user's notes live in their own Firestore sub-collection:

```
users/{uid}/notes/{noteId}
    title             string
    content           string
    createdTimestamp  number   Unix seconds; reset on every edit and used for newest-first ordering
```

### Routes

Both routes need a signed-in user; anyone signed out sees the sign-in screen.

| Path | Screen |
| --- | --- |
| `/` | Notes |
| `/r` | Experimental rich-text editor prototype (not linked from the UI) |

### Theme

`public/index.html` contains a time-of-day switcher meant to load `evening.css` at night and `morning.css` during the day. The hour is currently hard-coded to 19 and there is no `morning.css` yet, so the dark evening theme always loads.
