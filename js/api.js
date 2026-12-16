"use strict";

const BASE = "https://nyumba-link-1.onrender.com/api";

const TOKEN_KEY = "nyumbalink-token";
const USER_KEY = "nyumbalink-user"; // cached so the header can render before /auth/me answers

function read(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function write(key, value) {
  try {
    if (value == null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch { /* storage blocked: the session just will not survive a refresh */ }
}

function query(params = {}) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (Array.isArray(value)) value.forEach((item) => search.append(key, item));
    else if (value !== "" && value != null) search.set(key, value);
  });
  const text = search.toString();
  return text ? "?" + text : "";
}

async function request(method, path, body) {
  const headers = {};
  const token = read(TOKEN_KEY);
  if (token) headers.Authorization = "Bearer " + token;
  if (body !== undefined) headers["Content-Type"] = "application/json";
  let response;
  try {
    response = await fetch(BASE + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    return { ok: false, error: "Could not reach the server. Check your connection and try again." };
  }
  let data = {};
  try { data = await response.json(); } catch { /* empty body */ }
  if (response.status === 401 && token && path !== "/auth/login") {
    write(TOKEN_KEY, null); // expired or invalid token: drop the session
    write(USER_KEY, null);
  }
  if (!response.ok) return { ok: false, status: response.status, error: data.error || "Something went wrong. Try again." };
  return data;
}

function startSession(result) {
  if (result.ok) {
    write(TOKEN_KEY, result.token);
    write(USER_KEY, JSON.stringify(result.user));
  }
  return result;
}

const api = {
  baseUrl: BASE,

  // --- session ---
  register: (fields) => request("POST", "/auth/register", fields).then(startSession),
  login: (email, password) => request("POST", "/auth/login", { email, password }).then(startSession),
  logout() { write(TOKEN_KEY, null); write(USER_KEY, null); },
  isSignedIn: () => Boolean(read(TOKEN_KEY)),
  cachedUser() {
    try { return JSON.parse(read(USER_KEY) || "null"); } catch { return null; }
  },
  async currentUser() {
    if (!read(TOKEN_KEY)) return null;
    const result = await request("GET", "/auth/me");
    if (!result.ok) return null;
    write(USER_KEY, JSON.stringify(result.user));
    return result.user;
  },
  updateProfile: (fields) => request("PUT", "/users/me", fields),

  // --- listings ---
  // filters: { q, type, area, min, max, beds, amenity: [..], sort, page, limit }
  listings: (filters) => request("GET", "/listings" + query(filters)),
  listing: (id) => request("GET", "/listings/" + encodeURIComponent(id)),
  addListing: (fields) => request("POST", "/listings", fields),
  updateListing: (id, fields) => request("PUT", "/listings/" + encodeURIComponent(id), fields),
  setStatus: (id, status) => request("PATCH", "/listings/" + encodeURIComponent(id) + "/status", { status }),
  deleteListing: (id) => request("DELETE", "/listings/" + encodeURIComponent(id)),
  myListings: () => request("GET", "/users/me/listings"),
  bookListing: (id, fields) => request("POST", "/listings/" + encodeURIComponent(id) + "/bookings", fields),
  myBooking: (id) => request("GET", "/listings/" + encodeURIComponent(id) + "/bookings/mine"),
  myBookings: () => request("GET", "/users/me/bookings"),

  // --- reviews ---
  reviews: (listingId) => request("GET", "/listings/" + encodeURIComponent(listingId) + "/reviews"),
  addReview: (listingId, fields) => request("POST", "/listings/" + encodeURIComponent(listingId) + "/reviews", fields),
  reportReview: (reviewId) => request("POST", "/reviews/" + encodeURIComponent(reviewId) + "/report"),
  myReviews: () => request("GET", "/users/me/reviews"),

  // --- blog ---
  posts: (filters) => request("GET", "/posts" + query(filters)),
  post: (id) => request("GET", "/posts/" + encodeURIComponent(id)),
  addPost: (fields) => request("POST", "/posts", fields),
  updatePost: (id, fields) => request("PUT", "/posts/" + encodeURIComponent(id), fields),
  deletePost: (id) => request("DELETE", "/posts/" + encodeURIComponent(id)),
  addComment: (postId, body) => request("POST", "/posts/" + encodeURIComponent(postId) + "/comments", { body }),
  addReply: (postId, commentId, body) =>
    request("POST", "/posts/" + encodeURIComponent(postId) + "/comments/" + encodeURIComponent(commentId) + "/replies", { body }),

  // --- home page numbers ---
  stats: () => request("GET", "/stats")
};

if (typeof window !== "undefined") window.NyumbaApi = api;
