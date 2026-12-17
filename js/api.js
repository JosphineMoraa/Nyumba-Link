
"use strict";

const BASE = (
  (typeof window !== "undefined" && window.NYUMBA_API_URL) ||
  "https://nyumba-link-1.onrender.com/api"
).replace(/\/$/, "");

const TOKEN_KEY = "nyumbalink-token";
const USER_KEY = "nyumbalink-user";

// -------------------------------
// LOCAL STORAGE HELPERS
// -------------------------------

function read(key) {
  try {
    return localStorage.getItem(key);
  } catch (error) {
    return null;
  }
}

function write(key, value) {
  try {
    if (value == null) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, value);
    }
  } catch (error) {
    console.warn("Could not access local storage:", error);
  }
}

// -------------------------------
// QUERY PARAMETERS
// -------------------------------

function query(params = {}) {
  const search = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (Array.isArray(value)) {
      value.forEach(item => search.append(key, item));
    } else if (value !== "" && value != null) {
      search.set(key, value);
    }
  });

  const text = search.toString();

  return text ? "?" + text : "";
}

// -------------------------------
// MAIN API REQUEST FUNCTION
// -------------------------------

async function request(method, path, body) {
  const headers = {
    Accept: "application/json"
  };

  const token = read(TOKEN_KEY);

  // Attach authentication token.
  if (token) {
    headers.Authorization = "Bearer " + token;
  }

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  let response;

  try {
    response = await fetch(BASE + path, {
      method,
      headers,
      body: body === undefined
        ? undefined
        : JSON.stringify(body)
    });

  } catch (error) {
    console.error("API connection error:", error);

    return {
      ok: false,
      error: "Could not reach the server. Check your connection and try again."
    };
  }

  let data = {};

  try {
    const responseText = await response.text();

    if (responseText) {
      data = JSON.parse(responseText);
    }

  } catch (error) {
    console.error("Invalid server response:", error);

    if (response.ok) {
      return {
        ok: false,
        status: response.status,
        error: "The server returned an invalid response."
      };
    }
  }

  // Handle expired authentication.
  if (
    response.status === 401 &&
    token &&
    path !== "/auth/login" &&
    path !== "/auth/register"
  ) {
    write(TOKEN_KEY, null);
    write(USER_KEY, null);
  }

  // Handle failed requests.
  if (!response.ok) {
    return {
      ok: false,
      status: response.status,
      error:
        data.error ||
        data.message ||
        "Something went wrong. Please try again."
    };
  }

  return data;
}

// -------------------------------
// AUTHENTICATION SESSION
// -------------------------------

function startSession(result) {
  if (result && result.ok) {
    if (result.token && result.user) {
      write(TOKEN_KEY, result.token);
      write(USER_KEY, JSON.stringify(result.user));
    }
  }

  return result;
}

// -------------------------------
// API METHODS
// -------------------------------

const api = {

  baseUrl: BASE,

  // AUTHENTICATION

  register(fields) {
    return request(
      "POST",
      "/auth/register",
      fields
    ).then(startSession);
  },

  login(email, password) {
    return request(
      "POST",
      "/auth/login",
      {
        email,
        password
      }
    ).then(startSession);
  },

  logout() {
    write(TOKEN_KEY, null);
    write(USER_KEY, null);
  },

  isSignedIn() {
    return Boolean(read(TOKEN_KEY));
  },

  cachedUser() {
    try {
      return JSON.parse(read(USER_KEY) || "null");
    } catch (error) {
      return null;
    }
  },

  async currentUser() {
    if (!read(TOKEN_KEY)) {
      return null;
    }

    const result = await request(
      "GET",
      "/auth/me"
    );

    if (!result || !result.ok || !result.user) {
      return null;
    }

    write(
      USER_KEY,
      JSON.stringify(result.user)
    );

    return result.user;
  },

  updateProfile(fields) {
    return request(
      "PUT",
      "/users/me",
      fields
    );
  },

  // LISTINGS

  listings(filters = {}) {
    return request(
      "GET",
      "/listings" + query(filters)
    );
  },

  listing(id) {
    return request(
      "GET",
      "/listings/" + encodeURIComponent(id)
    );
  },

  addListing(fields) {
    return request(
      "POST",
      "/listings",
      fields
    );
  },

  updateListing(id, fields) {
    return request(
      "PUT",
      "/listings/" + encodeURIComponent(id),
      fields
    );
  },

  setStatus(id, status) {
    return request(
      "PATCH",
      "/listings/" + encodeURIComponent(id) + "/status",
      { status }
    );
  },

  deleteListing(id) {
    return request(
      "DELETE",
      "/listings/" + encodeURIComponent(id)
    );
  },

  myListings() {
    return request(
      "GET",
      "/users/me/listings"
    );
  },

  bookListing(id, fields) {
    return request(
      "POST",
      "/listings/" + encodeURIComponent(id) + "/bookings",
      fields
    );
  },

  myBooking(id) {
    return request(
      "GET",
      "/listings/" + encodeURIComponent(id) + "/bookings/mine"
    );
  },

  myBookings() {
    return request(
      "GET",
      "/users/me/bookings"
    );
  },

  // REVIEWS

  reviews(listingId) {
    return request(
      "GET",
      "/listings/" + encodeURIComponent(listingId) + "/reviews"
    );
  },

  addReview(listingId, fields) {
    return request(
      "POST",
      "/listings/" + encodeURIComponent(listingId) + "/reviews",
      fields
    );
  },

  reportReview(reviewId) {
    return request(
      "POST",
      "/reviews/" + encodeURIComponent(reviewId) + "/report"
    );
  },

  myReviews() {
    return request(
      "GET",
      "/users/me/reviews"
    );
  },

  // BLOG POSTS

  posts(filters = {}) {
    return request(
      "GET",
      "/posts" + query(filters)
    );
  },

  post(id) {
    return request(
      "GET",
      "/posts/" + encodeURIComponent(id)
    );
  },

  addPost(fields) {
    return request(
      "POST",
      "/posts",
      fields
    );
  },

  updatePost(id, fields) {
    return request(
      "PUT",
      "/posts/" + encodeURIComponent(id),
      fields
    );
  },

  deletePost(id) {
    return request(
      "DELETE",
      "/posts/" + encodeURIComponent(id)
    );
  },

  // COMMENTS

  addComment(postId, body) {
    return request(
      "POST",
      "/posts/" + encodeURIComponent(postId) + "/comments",
      { body }
    );
  },

  // REPLIES

  addReply(postId, commentId, body) {
    return request(
      "POST",
      "/posts/" +
      encodeURIComponent(postId) +
      "/comments/" +
      encodeURIComponent(commentId) +
      "/replies",
      { body }
    );
  },

  // HOME PAGE STATISTICS

  stats() {
    return request(
      "GET",
      "/stats"
    );
  }

};

// Make API available to other JavaScript files.
if (typeof window !== "undefined") {
  window.NyumbaApi = api;
}
