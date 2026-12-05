# NyumbaLink

NyumbaLink is a community for house hunters, landlords, agents and residents. People list vacant homes, review water, security, condition and affordability, and talk about neighbourhoods on the blog.

Team: Array of seven · IYF Weekend Academy, Season 12

Tagline: Find a home. Connect. Share. Belong.

## Screenshots

### Landing page
![NyumbaLink landing page](docs/screenshots/05.12.2026_00.20.05_REC.png)

### The problem section
![House hunting is stressful](docs/screenshots/05.12.2026_00.23.45_REC.png)

### Categories / Listings
![Property listings](docs/screenshots/05.12.2026_00.20.58_REC.png)

### Community Blog
![Community blog / recent discussions](docs/screenshots/05.12.2026_00.21.30_REC.png)

### User Account page
![User account page](docs/screenshots/05.12.2026_00.20.36_REC.png)

## Live links

| | URL |
| --- | --- |
| Live frontend | https://nyumba-link-eta.vercel.app |
| Live backend API | https://nyumba-link-1.onrender.com/api |
| API health check | https://nyumba-link-1.onrender.com/api/health |

**Deployment confirmed (4 December 2026):** the frontend is hosted on Vercel and the API on Render. The health check returns `{"ok":true,"service":"nyumbalink-api"}`, and `GET /api/listings` returns the seeded homes from MongoDB Atlas. Render's free tier sleeps when idle, so the first request after a pause can take about a minute.


## Project structure

```
Nyumba-Link/
├── index.html, categories.html, list-property.html,
│   property.html, blog.html, account.html     # frontend pages
├── css/styles.css                             # shared styles
├── js/
│   ├── store.js      # browser data layer (localStorage)
│   ├── ui.js         # shared helpers, navigation, role guards
│   ├── api.js        # client for the backend API
│   └── home.js, categories.js, list-property.js,
│       property.js, blog.js, account.js       # one script per page
├── backend/                                   # Express + MongoDB + JWT API
│   ├── src/ (config, models, middleware, routes, utils, seed.js)
│   ├── tests/                                 # Vitest unit tests
│   ├── .env.example
│   └── README.md                              # full endpoint reference
└── README.md
```

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | HTML5, CSS3, vanilla JavaScript |
| Backend | Node.js 20+, Express |
| Database | MongoDB (Atlas) with Mongoose |
| Authentication | bcrypt password hashing, JSON Web Tokens |
| Security | helmet, CORS allow-list, rate limiting, input validation |
| Testing | Vitest, Supertest |
| Deployment | Render or Railway (API), Vercel or Netlify (frontend) |

## Pages

The primary navigation is Home, Categories, List property and Blog. Property details and accounts open from those pages.

| Page | File | Owner in the proposal |
| --- | --- | --- |
| Home, navigation, about, footer, shared styles | `index.html`, `css/styles.css` | Moraa |
| Categories, search, filters and sorting | `categories.html` | Carlos |
| List a vacant house, photos, cards, availability | `list-property.html` | Stacy |
| Blog, posts, comments and replies | `blog.html` | Register, sign in, profiles and shared data | `account.html`, `js/store.js` | Belinda |
| Property details and authorised contact | `property.html` | Antony |
| Reviews, ratings, neighbourhood notes and reporting | `property.html` | Stephen |
| Register, sign in, profiles and shared data | `account.html`, `js/store.js` 
| API, database, authentication | `backend/` | Team |

Each allocated task is marked with a single-line comment naming the person.

## Features

- Register and sign in as a house hunter, landlord or agent, or community member
- Browse homes by category, neighbourhood, rent range, bedrooms and amenities, sorted by newest or lowest rent
- List a vacant house with photos, amenities and availability, and update it later
- Rate water, security, condition and affordability, and recommend or not recommend a home
- Report inappropriate reviews (reported reviews are left out of the score)
- Blog with posts, comments and replies
- Phone contact shown only when the lister chooses to share it

## Run it

### 1. Backend

You need Node.js 20 or newer and a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster (or a local MongoDB).

```bash
cd backend
npm install
cp .env.example .env     # fill in MONGODB_URI and JWT_SECRET
npm run seed             # optional: load the starter homes, reviews and posts
npm run dev              # http://localhost:5000/api/health
npm test                 # unit tests, no database needed
```

On Windows PowerShell use `copy .env.example .env`.

Generate a `JWT_SECRET` with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### 2. Frontend

Pages share data, so open the folder through a local server rather than as separate files.

```powershell
cd C:\Users\Administrator\Documents\Nyumba-Link
python -m http.server 8765
```

Then visit `http://localhost:8765`. The default `CLIENT_ORIGIN` in `.env.example` already allows this address.

## Accounts

The first screen is sign-in. Create an account there. Passwords are not listed on the site.

- A house hunter is taken to Categories and does not see List property.
- A landlord or agent is taken to List property and does not see Categories.
- A community member is taken to the Blog. Their work is questions, neighbourhood notes and replies.

After `npm run seed` these demo accounts exist: `landlord@nyumbalink.test`, `hunter@nyumbalink.test` and `member@nyumbalink.test`. Their passwords are in `backend/src/seed-data.json` and are for demo data only.

A signed-in person can restore the starter homes and posts from the account page. That signs them out.

## API overview

All responses are `{ ok: true, ... }` or `{ ok: false, error }`. Protected routes need `Authorization: Bearer <token>`. The full table is in [`backend/README.md`](backend/README.md).

| Area | Endpoints |
| --- | --- |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` |
| Users | `GET/PUT /api/users/me`, `GET /api/users/me/listings`, `GET /api/users/me/reviews`, `GET /api/users/:id/posts` |
| Listings | `GET /api/listings` (search, filters, sort, pages), `GET/PUT/DELETE /api/listings/:id`, `POST /api/listings`, `PATCH /api/listings/:id/status` |
| Reviews | `GET/POST /api/listings/:id/reviews`, `POST /api/reviews/:id/report` |
| Blog | `GET/POST /api/posts`, `GET/PUT/DELETE /api/posts/:id`, `POST /api/posts/:id/comments`, `POST /api/posts/:id/comments/:commentId/replies` |
| Other | `GET /api/stats`, `GET /api/health` |

## Project status

| Part | Status |
| --- | --- |
| Frontend pages (Weeks 1–7 skills) | Complete, using `localStorage` through `js/store.js` |
| Backend API: Express, CRUD, middleware (Week 10) | Complete |
| Database, authentication, authorization (Week 11) | Complete |
| CORS, environment variables, API client `js/api.js` (Week 12) | Complete |
| Pages calling the API instead of `localStorage` | In progress: each call becomes `await` and `ui.js` role guards read the cached API user |
| Deployment | See below |

## Deployment

**Backend (Render):** New Web Service, root directory `backend`, build command `npm install`, start command `npm start`. Set these environment variables:

| Variable | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `MONGODB_URI` | Your Atlas connection string |
| `JWT_SECRET` | A long random string |
| `CLIENT_ORIGIN` | Your deployed frontend URL |

In Atlas, open Network Access and allow the host's outbound addresses. Render's free tier sleeps when idle, so the first request after a pause is slow.

**Frontend (Vercel or Netlify):** set `window.NYUMBA_API_URL = "https://<your-api>.onrender.com/api"` before loading `js/api.js`, then deploy the folder.

## Security notes

- Passwords are stored only as bcrypt hashes and are never returned by the API.
- Secrets live in `.env`, which is git-ignored. Never commit it.
- User text must go through `Nyumba.esc()` before it is written with `innerHTML`.
- Query values are forced to strings and search text is escaped before it reaches MongoDB.
- A listing's owner cannot report reviews of their own home, so they cannot hide bad reviews.

## Team workflow

Work happens on feature branches. Open a pull request, get a teammate's review, then merge. Do not push to `main`. Each member adds a weekly entry to `CONTRIBUTORS.md` in their own PR, listing the PRs they opened, the PRs they reviewed and the issues they closed.

## Contributors

See [`CONTRIBUTORS.md`](CONTRIBUTORS.md).
