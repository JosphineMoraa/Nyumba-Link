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

  function renderProperty() {
    const owner = Nyumba.ownerOf(listing);
    const images = (listing.images || []).map(Nyumba.safeImage).filter(Boolean);
    const place = [listing.neighbourhood, listing.location].filter(function (part) {
      return String(part || "").trim();
    }).join(" · ");
    const description = String(listing.description || "").trim();

    const gallery = images.length
      ? "<div class=\"gallery\"><img id=\"gallery-main\" src=\"" + Nyumba.esc(images[0]) + "\" alt=\"" + Nyumba.esc(listing.title) + "\">" +
        (images.length > 1
          ? "<div class=\"thumbs\">" + images.map(function (src, index) {
              return "<button type=\"button\" data-thumb=\"" + index + "\" aria-label=\"Show photo " + (index + 1) + "\"><img src=\"" + Nyumba.esc(src) + "\" alt=\"\"></button>";
            }).join("") + "</div>"
          : "") + "</div>"
      : "<div class=\"media-fallback large\">" + Nyumba.esc(listing.category || "Property") + "</div>";

    const photos = "<h2>Photos</h2>" + gallery;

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
      contact + "</div></aside></div>";

    const mainImage = document.getElementById("gallery-main");

    article.addEventListener("click", function (event) {
      const button = event.target.closest("[data-thumb]");
      if (!button || !mainImage) return;

      const thumb = button.querySelector("img");
      if (thumb) mainImage.src = thumb.src;
    });

    Nyumba.guardImages(article);
  }

  async function loadProperty() {
    if (!listingId) {
      article.innerHTML = "<p>No property ID was provided.</p>";
      if (section) section.hidden = true;
      if (feedbackSection) feedbackSection.hidden = true;
      return;
    }

    try {
      const result = await NyumbaApi.listing(listingId);

      if (result.ok === false) {
        throw new Error(result.error || "Could not load this property.");
      }

      listing = unwrapListing(result);

      if (!listing || !(listing._id || listing.id)) {
        throw new Error("Property not found.");
      }

      listing.id = getId(listing._id || listing.id);

      const reviewResult = await NyumbaApi.reviews(listing.id);

      if (reviewResult.ok === false) {
        throw new Error(reviewResult.error || "Could not load reviews.");
      }

      reviews = normaliseReviews(reviewResult);

      document.title = listing.title + " | NyumbaLink";

      renderProperty();
      renderSummary();
      renderReviews();
      renderGate();

      if (section) section.hidden = false;
      if (feedbackSection) feedbackSection.hidden = false;

    } catch (error) {
      console.error("Property loading error:", error);

      article.innerHTML =
        '<div class="empty-state"><h1>Unable to load this home</h1>' +
        "<p>" + Nyumba.esc(error.message) + "</p>" +
        '<a class="btn" href="categories.html">Browse categories</a></div>';

      if (section) section.hidden = true;
      if (feedbackSection) feedbackSection.hidden = true;
    }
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