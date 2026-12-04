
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

  if (key === "guest" && page !== "account.html") {
    location.replace("account.html");
    return false;
  }

  if (key === "landlord" && page === "categories.html") {
    location.replace("list-property.html");
    return false;
  }

  if (
    key !== "landlord" &&
    key !== "guest" &&
    page === "list-property.html"
  ) {
    location.replace(Nyumba.destination(user));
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

    const show =
      kind === "categories"
        ? key === "hunter" || key === "member"
        : key === "landlord";

    item.hidden = !show;
  });

  const nav = document.querySelector(".site-nav");
  const burger = document.querySelector(".nav-burger");

  if (nav) nav.hidden = key === "guest";
  if (burger) burger.hidden = key === "guest";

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

if (Nyumba.guardPage()) {
  Nyumba.mountChrome();
  Nyumba.mountSubscribe();
  Nyumba.guardImages(document);
}
