
"use strict";

Nyumba.esc = function (value) {
  return String(value == null ? "" : value).replace(/[&<>"']/g, function (character) {
    return {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[character];
  });
};

Nyumba.escText = function (value) {
  return Nyumba.esc(value).replace(/\n/g, "<br>");
};

Nyumba.money = function (amount) {
  return "KES " + Number(amount || 0).toLocaleString("en-KE");
};

Nyumba.formatDate = function (iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleDateString("en-KE", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
};

Nyumba.stars = function (value) {
  const score = Math.max(0, Math.min(5, Math.round(Number(value) || 0)));
  return "★★★★★".slice(0, score) + "☆☆☆☆☆".slice(0, 5 - score);
};

Nyumba.bedroomLabel = function (listing) {
  if (listing.category === "Bedsitter") return "Single room";
  if (listing.category === "Studio") return "Studio room";
  if (Number(listing.bedrooms) === 1) return "1 bedroom";

  return Number(listing.bedrooms) + " bedrooms";
};

Nyumba.bathLabel = function (listing) {
  const count = Number(listing.bathrooms) || 0;

  if (count === 0) return "Shared bathroom";
  if (count === 1) return "1 bathroom";

  return count + " bathrooms";
};

Nyumba.safeImage = function (src) {
  const value = String(src || "");

  if (
    value.indexOf("https://") === 0 ||
    value.indexOf("http://") === 0 ||
    value.indexOf("data:image/") === 0
  ) {
    return value;
  }

  return "";
};

Nyumba.plural = function (count, singular, plural) {
  return count + " " + (count === 1 ? singular : plural);
};

Nyumba.showBanner = function (node, type, text) {
  if (!node) return;

  node.className = "banner " + type;
  node.textContent = text;
  node.hidden = !text;
};

// Property cards now use live backend listing data.
// Demo ratings have been removed.
Nyumba.listingCard = function (listing) {
  const id = listing.id || listing._id || "";
  const title = listing.title || "Untitled property";
  const category = listing.category || "Property";
  const status = listing.status || "Available";
  const statusClass =
    String(status).toLowerCase() === "available"
      ? "status-ok"
      : "status-off";

  const images = Array.isArray(listing.images) ? listing.images : [];
  const source = Nyumba.safeImage(images[0]);

  const media = source
    ? '<img src="' + Nyumba.esc(source) + '" alt="' + Nyumba.esc(title) + '">'
    : '<div class="media-fallback">' + Nyumba.esc(category) + "</div>";

  return (
    '<article class="listing-card">' +
      '<a href="property.html?id=' + encodeURIComponent(id) + '">' +
        '<div class="card-media">' +
          media +
          '<span class="type-badge">' + Nyumba.esc(category) + "</span>" +
          '<span class="status ' + statusClass + '">' +
            Nyumba.esc(status) +
          "</span>" +
        "</div>" +

        '<div class="card-body">' +
          '<p class="card-rent">' +
            Nyumba.money(listing.rent) +
            " <span>/ month</span>" +
          "</p>" +

          "<h3>" + Nyumba.esc(title) + "</h3>" +

          '<p class="card-loc">' +
            Nyumba.esc(listing.neighbourhood || listing.neighborhood || "") +
            " · " +
            Nyumba.esc(listing.location || "") +
          "</p>" +

          '<p class="card-meta">' +
            Nyumba.esc(Nyumba.bedroomLabel(listing)) +
            " · " +
            Nyumba.esc(Nyumba.bathLabel(listing)) +
          "</p>" +

          '<p class="card-rating"><span>View property and reviews</span></p>' +
        "</div>" +
      "</a>" +
    "</article>"
  );
};

Nyumba.field = function (form, name) {
  return form.elements.namedItem(name);
};

Nyumba.guardImages = function (root) {
  if (!root) return;

  root.querySelectorAll("img").forEach(function (image) {
    const swap = function () {
      if (!image.isConnected) return;

      if (image.closest(".card-media, .gallery")) {
        const fallback = document.createElement("div");

        fallback.className = image.closest(".gallery")
          ? "media-fallback large"
          : "media-fallback";

        fallback.textContent = image.alt || "Photo unavailable";
        image.replaceWith(fallback);
      } else {
        image.remove();
      }
    };

    image.addEventListener("error", swap);

    if (
      image.complete &&
      image.naturalWidth === 0 &&
      image.getAttribute("src")
    ) {
      swap();
    }
  });
};

Nyumba.pageName = function () {
  const file = (location.pathname.split("/").pop() || "index.html")
    .split("?")[0]
    .toLowerCase();

  return file || "index.html";
};

Nyumba.roleKey = function (user) {
  if (!user) return "guest";
  if (user.accountType === "Landlord / agent") return "landlord";
  if (user.accountType === "Community member") return "member";

  return "hunter";
};

Nyumba.destination = function (user) {
  const key = Nyumba.roleKey(user);

  if (key === "landlord") return "list-property.html";
  if (key === "member") return "blog.html";
  if (key === "hunter") return "categories.html";

  return "account.html";
};

Nyumba.guardPage = function () {
  const page = Nyumba.pageName();
  const user = Nyumba.currentUser();
  const key = Nyumba.roleKey(user);
  const openToEveryone = {
    "index.html": true,
    "categories.html": true,
    "property.html": true,
    "blog.html": true,
    "account.html": true
  };

  // Listing a house still needs a landlord account. Everyone else goes back to the units.
  if (page === "list-property.html" && key !== "landlord") {
    location.replace(key === "guest" ? "categories.html" : Nyumba.destination(user));
    return false;
  }

  // Window shoppers can browse homes and the blog.
  if (!user && !openToEveryone[page]) {
    location.replace("account.html");
    return false;
  }

  if (key === "landlord" && page === "categories.html") {
    location.replace("list-property.html");
    return false;
  }

  return true;
};

Nyumba.mountChrome = function () {
  const link = document.querySelector(".account-link");
  const user = Nyumba.currentUser();
  const key = Nyumba.roleKey(user);

  document.body.classList.remove(
    "role-guest",
    "role-hunter",
    "role-landlord",
    "role-member"
  );

  document.body.classList.add("role-" + key);

  if (link) {
    if (user) {
      const firstName = (user.name || "Account").split(" ")[0];

      link.textContent = firstName;
      link.setAttribute("aria-label", "Your profile, " + (user.name || ""));
    } else {
      link.textContent = "Sign in";
      link.setAttribute("aria-label", "Sign in");
    }
  }

  document.querySelectorAll("[data-nav]").forEach(function (item) {
    const kind = item.getAttribute("data-nav");

    const show = kind === "categories" ? key !== "landlord" : key === "landlord";

    item.hidden = !show;
  });

  const nav = document.querySelector(".site-nav");
  const burger = document.querySelector(".nav-burger");

  if (nav) nav.hidden = false;
  if (burger) burger.hidden = false;

  const toggle = document.querySelector(".nav-toggle");

  if (toggle && burger && !burger.dataset.ready) {
    burger.dataset.ready = "true";

    const sync = function () {
      burger.setAttribute(
        "aria-expanded",
        toggle.checked ? "true" : "false"
      );
    };

    toggle.addEventListener("change", sync);
    sync();
  }
};

Nyumba.mountSubscribe = function () {
  const form = document.getElementById("footer-subscribe");

  if (!form || form.dataset.ready) return;

  form.dataset.ready = "true";

  form.addEventListener("submit", function (event) {
    event.preventDefault();

    const input = form.querySelector("input[type=email]");
    const note = document.getElementById("subscribe-note");

    if (!input || !input.value.trim()) return;

    try {
      localStorage.setItem(
        "nyumbalink-subscribe",
        input.value.trim()
      );
    } catch (error) {
      console.error("Could not save subscription locally:", error);
    }

    input.value = "";

    if (note) {
      note.hidden = false;
      note.textContent =
        "Saved on this device. Email subscriptions are not connected yet.";
    }
  });
};

Nyumba.photoUrl = function (id) {
  return "https://images.unsplash.com/" + id + "?auto=format&fit=crop&w=1200&q=70";
};

Nyumba.unitTour = function (listing) {
  const title = listing.title || "Unit";
  const own = (Array.isArray(listing.images) ? listing.images : [])
    .map(Nyumba.safeImage)
    .filter(Boolean);
  const vacant = String(listing.status || "Available").toLowerCase() === "available";

  if (!vacant) {
    return own.map(function (src, index) {
      return {
        src: src,
        label: "Photo " + (index + 1),
        alt: title + " photo " + (index + 1)
      };
    });
  }

  const rooms = [
    {
      label: "Approach",
      pool: [
        "photo-1545324418-cc1a3fa10c00",
        "photo-1460317442991-0ec209397118",
        "photo-1600596542815-ffad4c1539a9",
        "photo-1564013799919-ab600027ffc6"
      ]
    },
    {
      label: "Living area",
      pool: [
        "photo-1600585154340-be6161a56a0c",
        "photo-1493809842364-78817add7ffb",
        "photo-1560448204-e02f11c3d0e2",
        "photo-1502672260266-1c1ef2d93688"
      ]
    },
    {
      label: "Sleeping area",
      pool: [
        "photo-1522708323590-d24dbb6b0267",
        "photo-1536376072261-38c75010e6c9",
        "photo-1616594039964-ae9021a400a0",
        "photo-1505693416388-ac5ce068fe85"
      ]
    },
    {
      label: "Kitchen",
      pool: [
        "photo-1556911220-bff31c812dba",
        "photo-1556909114-f6e7ad7d3136",
        "photo-1600489000022-c2086d79f9d4",
        "photo-1556912173-3bb406ef7e77"
      ]
    },
    {
      label: "Bathroom",
      pool: [
        "photo-1584622650111-993a426fbf0a",
        "photo-1552321554-5fefe8c9ef14",
        "photo-1620626011761-996317b8d101",
        "photo-1600566753086-00f18fb6b3ea"
      ]
    },
    {
      label: "Balcony or compound",
      pool: [
        "photo-1600585154526-990dced4db0d",
        "photo-1600607687939-ce8a6c25118c",
        "photo-1600047509807-ba8f99d2cdbc",
        "photo-1600210492486-724fe5c67fb0"
      ]
    }
  ];

  const key = String(listing.id || listing._id || title);
  let seed = 0;

  for (let index = 0; index < key.length; index += 1) {
    seed = (seed * 33 + key.charCodeAt(index)) >>> 0;
  }

  return rooms.map(function (room, index) {
    const src = own[index] || Nyumba.photoUrl(room.pool[(seed + index) % room.pool.length]);

    return {
      src: src,
      label: room.label,
      alt: title + ", " + room.label
    };
  });
};

Nyumba.readBookings = function () {
  try {
    const rows = JSON.parse(localStorage.getItem("nyumbalink-bookings") || "[]");
    return Array.isArray(rows) ? rows : [];
  } catch (error) {
    return [];
  }
};

Nyumba.bookingFor = function (listingId, userId) {
  return Nyumba.readBookings().find(function (row) {
    return row.listingId === listingId && row.userId === userId;
  }) || null;
};

Nyumba.bookingsFor = function (userId) {
  return Nyumba.readBookings().filter(function (row) {
    return row.userId === userId;
  });
};

Nyumba.saveBooking = function (fields) {
  const listingId = String(fields.listingId || "");
  const userId = String(fields.userId || "");
  const moveIn = String(fields.moveIn || "");
  const note = String(fields.note || "").trim();

  if (!listingId || !userId) return { ok: false, error: "Sign in to book this unit." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(moveIn)) return { ok: false, error: "Choose a move-in date." };
  if (note.length > 400) return { ok: false, error: "Keep the note under 400 characters." };

  const rows = Nyumba.readBookings();

  if (rows.some(function (row) {
    return row.listingId === listingId && row.userId === userId;
  })) {
    return { ok: false, error: "You have already asked to book this unit." };
  }

  const booking = {
    id: "book-" + Date.now().toString(36),
    listingId: listingId,
    listingTitle: String(fields.listingTitle || "Unit"),
    userId: userId,
    name: String(fields.name || ""),
    moveIn: moveIn,
    note: note,
    status: "Requested",
    createdAt: new Date().toISOString()
  };

  rows.unshift(booking);

  try {
    localStorage.setItem("nyumbalink-bookings", JSON.stringify(rows));
  } catch (error) {
    return { ok: false, error: "This browser could not save the booking." };
  }

  return { ok: true, booking: booking };
};

if (Nyumba.guardPage()) {
  Nyumba.mountChrome();
  Nyumba.mountSubscribe();
  Nyumba.guardImages(document);
}
