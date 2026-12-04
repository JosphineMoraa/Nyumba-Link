# NyumbaLink API (Weeks 10–12)

Express + MongoDB (Mongoose) + JWT. Goes in the team repo as `backend/`, next to `frontend/`.

## Run it

```bash
cd backend
npm install
cp .env.example .env      # then fill in MONGODB_URI and JWT_SECRET
npm run seed              # optional: loads the starter homes, reviews and posts
npm run dev               # http://localhost:5000/api/health
npm test                  # Vitest, no database needed
```

Demo logins after seeding: `landlord@nyumbalink.test`, `hunter@nyumbalink.test`, `member@nyumbalink.test`.
Their passwords are in `src/seed-data.json` (demo data only; `npm run seed` refuses to run when `NODE_ENV=production`).

## Endpoints

Every response is `{ ok: true, ... }` or `{ ok: false, error }`. 🔒 = needs `Authorization: Bearer <token>`.

| Method | Path | What it does |
| --- | --- | --- |
| GET | `/api/health` | Is the server up |
| POST | `/api/auth/register` | Create an account, returns `token` + `user` |
| POST | `/api/auth/login` | Sign in, returns `token` + `user` |
| GET | `/api/auth/me` 🔒 | Restore the session from a token |
| GET / PUT | `/api/users/me` 🔒 | Read or update your name and phone |
| GET | `/api/users/me/listings` 🔒 | Your listings (account page) |
| GET | `/api/users/me/reviews` 🔒 | Your reviews (account page) |
| GET | `/api/users/:id/posts` | A neighbour's blog posts |
| GET | `/api/listings` | Search, filter, sort, paginate (see below) |
| GET | `/api/listings/:id` | One home + owner contact (only if shared) + rating |
| POST | `/api/listings` 🔒 | Post a vacant house (Landlord / agent only) |
| PUT | `/api/listings/:id` 🔒 | Update your listing |
| PATCH | `/api/listings/:id/status` 🔒 | Mark `Available` / `Taken` |
| DELETE | `/api/listings/:id` 🔒 | Delete your listing and its reviews |
| GET | `/api/listings/:id/reviews` | Reviews + overall rating |
| POST | `/api/listings/:id/reviews` 🔒 | Review a home (not your own, once each) |
| POST | `/api/reviews/:id/report` 🔒 | Report a review (hidden from the score) |
| GET | `/api/posts` | Blog feed (`?type=Question&page=1`) |
| GET | `/api/posts/:id` | One post |
| POST | `/api/posts` 🔒 | Publish a post |
| PUT / DELETE | `/api/posts/:id` 🔒 | Edit or delete your own post |
| POST | `/api/posts/:id/comments` 🔒 | Comment |
| POST | `/api/posts/:id/comments/:commentId/replies` 🔒 | Reply |
| DELETE | `/api/posts/:id/comments/:commentId` 🔒 | Remove your comment (or any on your post) |
| GET | `/api/stats` | Home page counts and per-category totals |

Listing filters: `q`, `type`, `area`, `min`, `max`, `beds` (0–4), `amenity` (repeat or comma-separate), `sort=newest|lowest`, `page`, `limit`.

## Where each course requirement lives

| Week | Requirement | File |
| --- | --- | --- |
| 10 | Express server, GET routes, query strings, route params | `src/app.js`, `src/routes/*` |
| 10 | Full CRUD (listings, posts, comments) | `src/routes/listings.js`, `posts.js` |
| 10 | Custom middleware, error handling, request logging | `src/middleware/*` |
| 11 | Mongoose schemas with validation | `src/models/*` |
| 11 | bcrypt hashing, JWT, protected routes, input validation | `src/routes/auth.js`, `src/middleware/auth.js`, `src/utils/validators.js` |
| 11 | Authorization: edit only your own posts / listings | ownership checks in `posts.js`, `listings.js` |
| 11 | Secrets in environment variables | `.env.example`, `src/config/env.js` |
| 12 | CORS, env variables | `src/app.js`, `.env.example` |
| 12 | Frontend connection | `js/api.js` |
| 12 | Deployment | see below |
| 7/12 | A few unit tests | `tests/*` |

## Deploy (Week 12)

**Backend on Render:** New Web Service → root directory `backend` → build `npm install` → start `npm start`.
Environment: `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `CLIENT_ORIGIN=https://<your-frontend>.vercel.app`.
In MongoDB Atlas → Network Access, allow Render's outbound IPs (or `0.0.0.0/0` for the course project).
**Frontend:** set `VITE_API_URL=https://<your-api>.onrender.com/api` (React) or `window.NYUMBA_API_URL` (plain pages), then deploy to Vercel/Netlify.
Render's free tier sleeps when idle, so the first request after a pause is slow.

## Security notes

- Passwords are stored only as bcrypt hashes; `passwordHash` is stripped from every JSON response.
- Query-string values are forced to strings and search text is regex-escaped (no NoSQL injection).
- `helmet` headers, a login/register rate limit, a 5 MB body limit and a CORS allow-list are on by default.
- The token is kept in `localStorage`, which is fine here because the frontend escapes all user text. Never render user text with `innerHTML` without `Nyumba.esc()`.
- A listing's owner cannot report reviews of their own home, otherwise they could hide every bad review.
