"use strict";

(function () {
  const article = document.getElementById("property-article");
  const section = document.getElementById("review-section");
  const summary = document.getElementById("rating-summary");
  const list = document.getElementById("review-list");
  const feedback = document.getElementById("feedback-list");
  const feedbackSection = document.getElementById("feedback-section");
  const form = document.getElementById("review-form");
  const gate = document.getElementById("review-gate");
  const message = document.getElementById("review-message");

  const params = new URLSearchParams(window.location.search);
  const listingId = params.get("id");

  let listing = null;
  let reviews = [];
  let tourStops = [];
  let tourIndex = 0;
  let existingBooking = null;

  function getId(value) {
    if (!value) return "";
    return String(typeof value === "object" ? value._id || value.id || "" : value);
  }

  function getAuthor(review) {
    return typeof review.author === "object" && review.author
      ? review.author.name || "Resident"
      : review.author || "Resident";
  }

  function phoneHref(phone) {
    return "tel:" + String(phone || "").replace(/[^\d+]/g, "");
  }

  function unwrapListing(result) {
    return result.listing || result.data?.listing || result.data || result;
  }

  function unwrapReviews(result) {
    if (Array.isArray(result)) return result;
    if (Array.isArray(result.reviews)) return result.reviews;
    if (Array.isArray(result.data)) return result.data;
    if (Array.isArray(result.data?.reviews)) return result.data.reviews;
    return [];
  }

  function normaliseReviews(result) {
    return unwrapReviews(result).map(function (review) {
      return {
        ...review,
        id: getId(review._id || review.id)
      };
    });
  }

  function scoreRow(label, value) {
    return "<li><span>" + Nyumba.esc(label) +
      "</span><strong>" + Number(value || 0).toFixed(1) +
      "</strong><span>" + Nyumba.stars(value || 0) + "</span></li>";
  }

  function renderSummary() {
    if (!summary) return;

    const visible = reviews.filter(function (review) {
      return !review.reported;
    });

    if (!visible.length) {
      const reportedCount = reviews.length - visible.length;

      summary.innerHTML =
        "<p>No resident ratings yet. Be the first to share what this home is like.</p>" +
        (reportedCount
          ? "<p>" + Nyumba.plural(reportedCount, "review was reported and left out of the score.", "reviews were reported and left out of the score.") + "</p>"
          : "");

      return;
    }

    const average = function (key) {
      return visible.reduce(function (total, review) {
        return total + Number(review[key] || 0);
      }, 0) / visible.length;
    };

    const recommended = visible.filter(function (review) {
      return review.recommend === true;
    }).length;

    const overall = (
      average("water") +
      average("security") +
      average("condition") +
      average("affordability")
    ) / 4;

    const reported = reviews.length - visible.length;

    summary.innerHTML =
      "<p class=\"price-xl\">" + overall.toFixed(1) +
      " <span class=\"card-rating\">" + Nyumba.stars(overall) +
      "</span></p>" +
      "<p>" + recommended + " of " +
      Nyumba.plural(visible.length, "review recommends", "reviews recommend") +
      " this home.</p>" +
      "<ul class=\"score-grid\">" +
      scoreRow("Water", average("water")) +
      scoreRow("Security", average("security")) +
      scoreRow("Condition", average("condition")) +
      scoreRow("Affordability", average("affordability")) +
      "</ul>" +
      (reported
        ? "<p>" + Nyumba.plural(reported, "reported review is hidden from this score.", "reported reviews are hidden from this score.") + "</p>"
        : "");
  }

  function renderFeedback(rows) {
    if (!feedback) return;

    const notes = rows.filter(function (review) {
      return !review.reported && String(review.neighbourhoodNote || "").trim();
    });

    const reported = rows.filter(function (review) {
      return review.reported;
    }).length;

    if (!notes.length && !reported) {
      feedback.innerHTML = "<p>No community feedback yet.</p>";
      return;
    }

    const cards = notes.map(function (review) {
      return "<article class=\"review-card\"><p class=\"post-meta\">" +
        Nyumba.esc(getAuthor(review)) + " · " +
        Nyumba.esc(Nyumba.formatDate(review.createdAt)) +
        "</p><p>" + Nyumba.escText(review.neighbourhoodNote) + "</p></article>";
    }).join("");

    const withheld = reported
      ? "<p>" + Nyumba.plural(reported, "reported note is not shown.", "reported notes are not shown.") + "</p>"
      : "";

    feedback.innerHTML = cards + withheld;
  }

  function renderReviews() {
    if (!list) return;

    const user = Nyumba.currentUser();
    const userId = getId(user);

    if (!reviews.length) {
      list.innerHTML = "<p>No reviews yet.</p>";
      renderFeedback(reviews);
      return;
    }

    list.innerHTML = reviews.map(function (review) {
      const reviewId = getId(review._id || review.id);
      const reviewUserId = getId(review.userId || review.user);
      const mine = userId && reviewUserId === userId;
      const author = getAuthor(review);

      const report = review.reported || mine
        ? ""
        : '<button class="btn ghost" type="button" data-report="' +
          Nyumba.esc(reviewId) + '">Report review</button>';

      const body = review.reported
        ? '<p class="reported-note">This review was reported and is hidden from the overall rating.</p>'
        : '<ul class="score-grid">' +
          scoreRow("Water", review.water) +
          scoreRow("Security", review.security) +
          scoreRow("Condition", review.condition) +
          scoreRow("Affordability", review.affordability) +
          '</ul><p><strong>' +
          (review.recommend ? "Recommends this home." : "Does not recommend this home.") +
          "</strong> " + Nyumba.escText(review.explanation || "") +
          '</p><p><strong>Neighbourhood.</strong> ' +
          Nyumba.escText(review.neighbourhoodNote || "") + "</p>";

      return '<article class="review-card' +
        (review.reported ? " review-reported" : "") +
        '"><p class="post-meta">' +
        Nyumba.esc(author) + " · " +
        Nyumba.esc(Nyumba.formatDate(review.createdAt)) +
        (mine ? " · Your review" : "") +
        "</p>" + body + report + "</article>";
    }).join("");

    renderFeedback(reviews);
  }

  function renderGate() {
    if (!form || !gate) return;

    const user = Nyumba.currentUser();
    const userId = getId(user);
    const ownerId = getId(listing.ownerId || listing.owner);

    if (form.elements.listingId) {
      form.elements.listingId.value = getId(listing._id || listing.id);
    }

    const already = user && reviews.some(function (review) {
      return getId(review.userId || review.user) === userId;
    });

    if (!user) {
      form.hidden = true;
      gate.hidden = false;
      gate.innerHTML =
        'Sign in to rate water, security, condition and affordability. <a href="account.html">Sign in</a>';
    } else if (userId === ownerId) {
      form.hidden = true;
      gate.hidden = false;
      gate.textContent =
        "You listed this home, so the review comes from other people.";
    } else if (already) {
      form.hidden = true;
      gate.hidden = false;
      gate.textContent = "You have already reviewed this home.";
    } else {
      form.hidden = false;
      gate.hidden = true;
    }
  }

  function todayISO() {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return now.getFullYear() + "-" + month + "-" + day;
  }

  function showDay(value) {
    const text = String(value || "");
    if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return Nyumba.formatDate(text + "T12:00:00") || text;
    return Nyumba.formatDate(text) || text;
  }

  function showStop(index) {
    if (!tourStops.length) return;

    tourIndex = (index + tourStops.length) % tourStops.length;
    const stop = tourStops[tourIndex];
    const mainImage = document.getElementById("gallery-main");
    const caption = document.getElementById("tour-caption");

    if (mainImage) {
      mainImage.src = stop.src;
      mainImage.alt = stop.alt;
    }

    if (caption) {
      caption.textContent = (tourIndex + 1) + " of " + tourStops.length + " · " + stop.label;
    }

    article.querySelectorAll("[data-thumb]").forEach(function (button) {
      const current = Number(button.getAttribute("data-thumb")) === tourIndex;

      if (current) button.setAttribute("aria-current", "true");
      else button.removeAttribute("aria-current");
    });
  }

  function bookHtml() {
    const user = Nyumba.currentUser();
    const available = String(listing.status || "").toLowerCase() === "available";

    if (!available) {
      return "<div class=\"panel book-panel\" id=\"book-panel\"><h2>Book this unit</h2><p>This unit is already taken.</p></div>";
    }

    const ownerId = getId(listing.ownerId || listing.owner);

    if (user && ownerId && ownerId === getId(user)) {
      return "<div class=\"panel book-panel\" id=\"book-panel\"><h2>Book this unit</h2><p>You listed this unit, so booking is for other people.</p></div>";
    }

    if (existingBooking) {
      return "<div class=\"panel book-panel\" id=\"book-panel\"><h2>Book this unit</h2><p>You asked to book this unit for " +
        Nyumba.esc(showDay(existingBooking.moveIn)) + ".</p>" +
        (existingBooking.note ? "<p>" + Nyumba.escText(existingBooking.note) + "</p>" : "") +
        "<p>The request is saved for your signed-in account.</p></div>";
    }

    if (!user) {
      const next = "property.html?id=" + encodeURIComponent(listing.id) + "&book=1";
      return "<div class=\"panel book-panel\" id=\"book-panel\"><h2>Book this unit</h2>" +
        "<p>You can look through this vacant unit without an account. Sign in when you want to book it.</p>" +
        "<a class=\"btn\" href=\"account.html?next=" + encodeURIComponent(next) + "\">Sign in to book</a></div>";
    }

    return "<div class=\"panel book-panel\" id=\"book-panel\"><h2>Book this unit</h2>" +
      "<p>Tell the landlord when you would like to move in.</p>" +
      "<form id=\"book-form\">" +
      "<label class=\"field\">Move-in date<input type=\"date\" name=\"moveIn\" required min=\"" + todayISO() + "\"></label>" +
      "<label class=\"field\">Note for the landlord<textarea name=\"note\" maxlength=\"400\" rows=\"3\" placeholder=\"How many people, and any question about water or the gate\"></textarea></label>" +
      "<button class=\"btn\" type=\"submit\">Book this unit</button></form>" +
      "<p id=\"book-message\" class=\"banner\" hidden role=\"status\"></p></div>";
  }

  async function submitBooking(form) {
    const messageNode = document.getElementById("book-message");
    const user = Nyumba.currentUser();

    if (!user) {
      Nyumba.showBanner(messageNode, "bad", "Sign in to book this unit.");
      return;
    }

    if (getId(listing.ownerId || listing.owner) === getId(user)) {
      Nyumba.showBanner(messageNode, "bad", "You listed this unit, so you cannot book it.");
      return;
    }

    if (!form.reportValidity()) return;

    const moveIn = String(new FormData(form).get("moveIn") || "");
    const note = String(new FormData(form).get("note") || "").trim();
    const submit = form.querySelector("[type='submit']");
    if (submit) submit.disabled = true;

    try {
      if (NyumbaApi.isSignedIn()) {
        const result = await NyumbaApi.bookListing(listing.id, { moveIn: moveIn, note: note });

        if (result && result.ok && result.booking) {
          existingBooking = result.booking;
          renderProperty();
          return;
        }

        if (result && (result.status === 400 || result.status === 401 || result.status === 403 || result.status === 409)) {
          throw new Error(result.error || "Could not book this unit.");
        }
      }

      const saved = Nyumba.saveBooking({
        listingId: listing.id,
        listingTitle: listing.title,
        userId: getId(user),
        name: user.name,
        moveIn: moveIn,
        note: note
      });

      if (!saved.ok) throw new Error(saved.error);

      existingBooking = saved.booking;
      renderProperty();
    } catch (error) {
      if (submit) submit.disabled = false;
      Nyumba.showBanner(messageNode, "bad", error.message);
    }
  }

  function renderProperty() {
    const owner = Nyumba.ownerOf(listing);
    const place = [listing.neighbourhood, listing.location].filter(function (part) {
      return String(part || "").trim();
    }).join(" · ");
    const description = String(listing.description || "").trim();
    tourStops = Nyumba.unitTour(listing);
    tourIndex = 0;

    const gallery = tourStops.length
      ? (String(listing.status || "").toLowerCase() === "available"
          ? "<p class=\"tour-kicker\">Walk through this vacant unit</p>"
          : "") +
        "<h2>" + (String(listing.status || "").toLowerCase() === "available" ? "Unit tour" : "Photos") + "</h2>" +
        "<div class=\"gallery unit-tour\"><img id=\"gallery-main\" src=\"" + Nyumba.esc(tourStops[0].src) + "\" alt=\"" + Nyumba.esc(tourStops[0].alt) + "\">" +
        "<p id=\"tour-caption\" class=\"tour-caption\">1 of " + tourStops.length + " · " + Nyumba.esc(tourStops[0].label) + "</p>" +
        (tourStops.length > 1
          ? "<div class=\"tour-nav\"><button class=\"btn secondary\" type=\"button\" data-tour=\"prev\">Previous</button><button class=\"btn secondary\" type=\"button\" data-tour=\"next\">Next</button></div>" +
            "<div class=\"thumbs\">" + tourStops.map(function (stop, index) {
              return "<button type=\"button\" data-thumb=\"" + index + "\" aria-label=\"" + Nyumba.esc(stop.label) + "\"" +
                (index === 0 ? " aria-current=\"true\"" : "") +
                "><img src=\"" + Nyumba.esc(stop.src) + "\" alt=\"\"><span>" + Nyumba.esc(stop.label) + "</span></button>";
            }).join("") + "</div>"
          : "") + "</div>"
      : "<h2>Photos</h2><div class=\"media-fallback large\">" + Nyumba.esc(listing.category || "Property") + "</div>";

    const photos = gallery;

    const descriptionHtml = "<h2>Description</h2><p>" +
      (description
        ? Nyumba.escText(description)
        : "No description has been added for this home.") + "</p>";

    const amenities = (listing.amenities || []).length
      ? listing.amenities.map(function (item) {
          return "<li>" + Nyumba.esc(item) + "</li>";
        }).join("")
      : "<li>No amenities listed</li>";

    const rooms = "<h2>Bedrooms and bathrooms</h2><p>Bedrooms: " +
      Nyumba.esc(Nyumba.bedroomLabel(listing)) +
      "</p><p>Bathrooms: " + Nyumba.esc(Nyumba.bathLabel(listing)) +
      "</p><p class=\"card-meta\">" + Nyumba.esc(listing.category || "") + "</p>";

    const amenityBlock = "<h2>Amenities</h2><ul class=\"amenity-list\">" + amenities + "</ul>";

    const authorisedPhone = Boolean(listing.showContact) && String(listing.contactPhone || "").trim();

    const contact = authorisedPhone
      ? "<h2>Landlord or agent</h2><p>" + Nyumba.esc(owner.name) +
        "</p><p>" + Nyumba.esc(owner.accountType) +
        "</p><p><a href=\"" + phoneHref(authorisedPhone) + "\">" +
        Nyumba.esc(authorisedPhone) + "</a></p>"
      : "<h2>Landlord or agent</h2><p>No phone number has been authorised for this home.</p>";

    const backHref = Nyumba.roleKey(Nyumba.currentUser()) === "landlord"
      ? "list-property.html"
      : "categories.html";

    const backLabel = backHref === "list-property.html"
      ? "Back to your listings"
      : "Back to categories";

    article.innerHTML =
      "<p><a href=\"" + backHref + "\">" + backLabel + "</a></p>" +
      "<div class=\"detail-layout\"><div>" + photos +
      "<h1>" + Nyumba.esc(listing.title) + "</h1>" +
      "<p class=\"price-xl\"><span class=\"card-meta\">Rent</span> " +
      Nyumba.money(listing.rent) +
      " <span class=\"card-meta\">/ month</span></p>" +
      "<p class=\"card-loc\">Location: " + Nyumba.esc(place || "Not listed") + "</p>" +
      "<p><span class=\"status status-inline " +
      (listing.status === "Available" ? "status-ok" : "status-off") + "\">" +
      Nyumba.esc(listing.status) + "</span></p>" +
      descriptionHtml + rooms + amenityBlock +
      "</div><aside class=\"detail-aside\"><div class=\"panel\">" +
      contact + "</div>" + bookHtml() + "</aside></div>";

    if (!article.dataset.bound) {
      article.dataset.bound = "true";

      article.addEventListener("click", function (event) {
        const thumb = event.target.closest("[data-thumb]");

        if (thumb) {
          showStop(Number(thumb.getAttribute("data-thumb")));
          return;
        }

        const step = event.target.closest("[data-tour]");
        if (!step) return;

        showStop(tourIndex + (step.getAttribute("data-tour") === "next" ? 1 : -1));
      });

      article.addEventListener("submit", function (event) {
        const bookingForm = event.target.closest("#book-form");
        if (!bookingForm) return;

        event.preventDefault();
        submitBooking(bookingForm);
      });
    }

    Nyumba.guardImages(article);

    if (new URLSearchParams(window.location.search).get("book") === "1") {
      const panel = document.getElementById("book-panel");
      if (panel) panel.scrollIntoView();
      const date = document.querySelector("#book-form [name=moveIn]");
      if (date) date.focus();
    }
  }

  async function findBooking(id) {
    const user = Nyumba.currentUser();
    if (!user) return null;

    const local = Nyumba.bookingFor(id, getId(user));

    if (!NyumbaApi.isSignedIn()) return local;

    try {
      const result = await NyumbaApi.myBooking(id);
      if (result && result.ok && result.booking) return result.booking;
    } catch (error) {
      /* Keep the booking saved in this browser. */
    }

    return local;
  }

  function localReviews(id) {
    return (typeof Nyumba.reviews === "function" ? Nyumba.reviews() : []).filter(function (review) {
      return review.listingId === id;
    });
  }

  function showMissing(text) {
    article.innerHTML =
      '<div class="empty-state"><h1>Unable to load this home</h1>' +
      "<p>" + Nyumba.esc(text) + "</p>" +
      '<a class="btn" href="categories.html">Browse categories</a></div>';

    if (section) section.hidden = true;
    if (feedbackSection) feedbackSection.hidden = true;
  }

  async function loadProperty() {
    if (!listingId) {
      article.innerHTML = "<p>No property ID was provided.</p>";
      if (section) section.hidden = true;
      if (feedbackSection) feedbackSection.hidden = true;
      return;
    }

    let loadedFromApi = false;

    try {
      const result = await NyumbaApi.listing(listingId);

      if (result && result.ok !== false) {
        const unwrapped = unwrapListing(result);

        if (unwrapped && (unwrapped._id || unwrapped.id)) {
          listing = unwrapped;
          loadedFromApi = true;
        }
      }
    } catch (error) {
      console.error("Property loading error:", error);
    }

    if (!loadedFromApi) {
      listing = Nyumba.listingById(listingId);
    }

    if (!listing || !(listing._id || listing.id)) {
      showMissing("That home is not on NyumbaLink.");
      return;
    }

    listing.id = getId(listing._id || listing.id);

    if (loadedFromApi) {
      try {
        const reviewResult = await NyumbaApi.reviews(listing.id);
        reviews = reviewResult && reviewResult.ok !== false ? normaliseReviews(reviewResult) : [];
      } catch (error) {
        reviews = [];
      }
    } else {
      reviews = localReviews(listing.id);
    }

    existingBooking = await findBooking(listing.id);
    document.title = listing.title + " | NyumbaLink";

    renderProperty();
    renderSummary();
    renderReviews();
    renderGate();

    if (section) section.hidden = false;
    if (feedbackSection) feedbackSection.hidden = false;
  }

  if (form) {
    form.addEventListener("submit", async function (event) {
      event.preventDefault();

      if (!form.reportValidity()) return;

      const data = new FormData(form);
      const choice = data.get("recommend");

      if (choice !== "yes" && choice !== "no") {
        Nyumba.showBanner(message, "bad", "Say whether you recommend this home.");
        return;
      }

      const fields = {
        water: Number(data.get("water")),
        security: Number(data.get("security")),
        condition: Number(data.get("condition")),
        affordability: Number(data.get("affordability")),
        recommend: choice === "yes",
        explanation: data.get("explanation"),
        neighbourhoodNote: data.get("neighbourhoodNote")
      };

      try {
        const result = await NyumbaApi.addReview(listing.id, fields);

        if (result.ok === false) {
          throw new Error(result.error || "Could not submit your review.");
        }

        const refreshed = await NyumbaApi.reviews(listing.id);

        if (refreshed.ok === false) {
          throw new Error(refreshed.error || "Review submitted, but could not refresh reviews.");
        }

        reviews = normaliseReviews(refreshed);

        form.reset();

        Nyumba.showBanner(message, "ok", "Your review is on this home.");

        renderSummary();
        renderReviews();
        renderGate();

      } catch (error) {
        Nyumba.showBanner(message, "bad", error.message);
      }
    });
  }

  if (list) {
    list.addEventListener("click", async function (event) {
      const button = event.target.closest("[data-report]");
      if (!button) return;

      button.disabled = true;

      try {
        const result = await NyumbaApi.reportReview(
          button.getAttribute("data-report")
        );

        if (result.ok === false) {
          throw new Error(result.error || "Could not report this review.");
        }

        const refreshed = await NyumbaApi.reviews(listing.id);

        if (refreshed.ok === false) {
          throw new Error(refreshed.error || "Could not refresh reviews.");
        }

        reviews = normaliseReviews(refreshed);

        Nyumba.showBanner(
          message,
          "ok",
          "The review was reported and left out of the overall rating."
        );

        renderSummary();
        renderReviews();

      } catch (error) {
        button.disabled = false;
        Nyumba.showBanner(message, "bad", error.message);
      }
    });
  }

  loadProperty();
})();