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
  const listing = Nyumba.listingById(params.get("id"));

  function phoneHref(phone) {
    return "tel:" + String(phone || "").replace(/[^\d+]/g, "");
  }

  function scoreRow(label, value) {
    return "<li><span>" + label + "</span><strong>" + Number(value).toFixed(1) + "</strong><span>" + Nyumba.stars(value) + "</span></li>";
  }

  function renderSummary(current) {
    const rating = Nyumba.ratingFor(current.id);
    const reported = Nyumba.reportedCount(current.id);
    if (!rating) {
      summary.innerHTML = "<p>No resident ratings yet. Be the first to share what this home is like.</p>" + (reported ? "<p>" + Nyumba.plural(reported, "review was reported and left out of the score.", "reviews were reported and left out of the score.") + "</p>" : "");
      return;
    }
    summary.innerHTML = "<p class=\"price-xl\">" + rating.average.toFixed(1) + " <span class=\"card-rating\">" + Nyumba.stars(rating.average) + "</span></p><p>" + rating.recommended + " of " + Nyumba.plural(rating.count, "review recommends", "reviews recommend") + " this home.</p><ul class=\"score-grid\">" + scoreRow("Water", rating.scores.water) + scoreRow("Security", rating.scores.security) + scoreRow("Condition", rating.scores.condition) + scoreRow("Affordability", rating.scores.affordability) + "</ul>" + (reported ? "<p>" + Nyumba.plural(reported, "reported review is hidden from this score.", "reported reviews are hidden from this score.") + "</p>" : "");
  }

  function renderReviews(current) {
    const user = Nyumba.currentUser();
    const rows = Nyumba.reviews().filter(function (review) { return review.listingId === current.id; });
    if (!rows.length) {
      list.innerHTML = "<p>No reviews yet.</p>";
      renderFeedback(rows);
      return;
    }
    list.innerHTML = rows.map(function (review) {
      const mine = user && review.userId === user.id;
      const report = review.reported || mine
        ? ""
        : "<button class=\"btn ghost\" type=\"button\" data-report=\"" + Nyumba.esc(review.id) + "\">Report review</button>";
      const body = review.reported
        ? "<p class=\"reported-note\">This review was reported and is hidden from the overall rating.</p>"
        : "<ul class=\"score-grid\">" + scoreRow("Water", review.water) + scoreRow("Security", review.security) + scoreRow("Condition", review.condition) + scoreRow("Affordability", review.affordability) + "</ul><p><strong>" + (review.recommend ? "Recommends this home." : "Does not recommend this home.") + "</strong> " + Nyumba.escText(review.explanation) + "</p>";
      return "<article class=\"review-card" + (review.reported ? " review-reported" : "") + "\"><p class=\"post-meta\">" + Nyumba.esc(review.author) + " · " + Nyumba.esc(Nyumba.formatDate(review.createdAt)) + (mine ? " · Your review" : "") + "</p>" + body + report + "</article>";
    }).join("");
    renderFeedback(rows);
  }

  function renderFeedback(rows) {
    if (!feedback) return;
    const notes = rows.filter(function (review) {
      return !review.reported && String(review.neighbourhoodNote || "").trim();
    });
    const reported = rows.filter(function (review) { return review.reported; }).length;
    if (!notes.length && !reported) {
      feedback.innerHTML = "<p>No community feedback yet.</p>";
      return;
    }
    const cards = notes.map(function (review) {
      return "<article class=\"review-card\"><p class=\"post-meta\">" + Nyumba.esc(review.author) + " · " + Nyumba.esc(Nyumba.formatDate(review.createdAt)) + "</p><p>" + Nyumba.escText(review.neighbourhoodNote) + "</p></article>";
    }).join("");
    const withheld = reported ? "<p>" + Nyumba.plural(reported, "reported note is not shown.", "reported notes are not shown.") + "</p>" : "";
    feedback.innerHTML = cards + withheld;
  }

  function renderGate(current) {
    const user = Nyumba.currentUser();
    form.listingId.value = current.id;
    const already = user && Nyumba.reviews().some(function (review) {
      return review.listingId === current.id && review.userId === user.id;
    });
    if (!user) {
      form.hidden = true;
      gate.hidden = false;
      gate.innerHTML = "Sign in to rate water, security, condition and affordability. <a href=\"account.html\">Sign in</a>";
    } else if (user.id === current.ownerId) {
      form.hidden = true;
      gate.hidden = false;
      gate.textContent = "You listed this home, so the review comes from other people.";
    } else if (already) {
      form.hidden = true;
      gate.hidden = false;
      gate.textContent = "You have already reviewed this home.";
    } else {
      form.hidden = false;
      gate.hidden = true;
    }
  }

  if (!listing) {
    article.innerHTML = "<div class=\"empty-state\"><h1>That home is not on NyumbaLink</h1><p>It may have been removed. Browse categories to see homes people have shared.</p><a class=\"btn\" href=\"categories.html\">Browse categories</a></div>";
    section.hidden = true;
    if (feedbackSection) feedbackSection.hidden = true;
    return;
  }

  document.title = listing.title + " | NyumbaLink";
  const owner = Nyumba.ownerOf(listing);
  const images = (listing.images || []).map(Nyumba.safeImage).filter(Boolean);
  const place = [listing.neighbourhood, listing.location].filter(function (part) {
    return String(part || "").trim();
  }).join(" · ");
  const description = String(listing.description || "").trim();
  const gallery = images.length
    ? "<div class=\"gallery\"><img id=\"gallery-main\" src=\"" + Nyumba.esc(images[0]) + "\" alt=\"" + Nyumba.esc(listing.title) + "\">" + (images.length > 1 ? "<div class=\"thumbs\">" + images.map(function (src, index) { return "<button type=\"button\" data-thumb=\"" + index + "\" aria-label=\"Show photo " + (index + 1) + "\"><img src=\"" + Nyumba.esc(src) + "\" alt=\"\">" + "</button>"; }).join("") + "</div>" : "") + "</div>"
    : "<div class=\"media-fallback large\">" + Nyumba.esc(listing.category) + "</div>";
  const photos = "<h2>Photos</h2>" + gallery;
  const descriptionHtml = "<h2>Description</h2><p>" + (description ? Nyumba.escText(description) : "No description has been added for this home.") + "</p>";
  const amenities = (listing.amenities || []).length
    ? (listing.amenities || []).map(function (item) { return "<li>" + Nyumba.esc(item) + "</li>"; }).join("")
    : "<li>No amenities listed</li>";
  const rooms = "<h2>Bedrooms and bathrooms</h2><p>Bedrooms: " + Nyumba.esc(Nyumba.bedroomLabel(listing)) + "</p><p>Bathrooms: " + Nyumba.esc(Nyumba.bathLabel(listing)) + "</p><p class=\"card-meta\">" + Nyumba.esc(listing.category) + "</p>";
  const amenityBlock = "<h2>Amenities</h2><ul class=\"amenity-list\">" + amenities + "</ul>";
  const authorisedPhone = Boolean(listing.showContact) && String(listing.contactPhone || "").trim();
  const contact = authorisedPhone
    ? "<h2>Landlord or agent</h2><p>" + Nyumba.esc(owner.name) + "</p><p>" + Nyumba.esc(owner.accountType) + "</p><p><a href=\"" + phoneHref(authorisedPhone) + "\">" + Nyumba.esc(authorisedPhone) + "</a></p>"
    : "<h2>Landlord or agent</h2><p>No phone number has been authorised for this home.</p>";
  const backHref = Nyumba.roleKey(Nyumba.currentUser()) === "landlord" ? "list-property.html" : "categories.html";
  const backLabel = backHref === "list-property.html" ? "Back to your listings" : "Back to categories";

  article.innerHTML = "<p><a href=\"" + backHref + "\">" + backLabel + "</a></p><div class=\"detail-layout\"><div>" + photos + "<h1>" + Nyumba.esc(listing.title) + "</h1><p class=\"price-xl\"><span class=\"card-meta\">Rent</span> " + Nyumba.money(listing.rent) + " <span class=\"card-meta\">/ month</span></p><p class=\"card-loc\">Location: " + Nyumba.esc(place || "Not listed") + "</p><p><span class=\"status status-inline " + (listing.status === "Available" ? "status-ok" : "status-off") + "\">" + Nyumba.esc(listing.status) + "</span></p>" + descriptionHtml + rooms + amenityBlock + "</div><aside class=\"detail-aside\"><div class=\"panel\">" + contact + "</div></aside></div>";

  const mainImage = document.getElementById("gallery-main");
  article.addEventListener("click", function (event) {
    const button = event.target.closest("[data-thumb]");
    if (!button || !mainImage) return;
    const thumb = button.querySelector("img");
    if (thumb) mainImage.src = thumb.src;
  });
  Nyumba.guardImages(article);

  renderSummary(listing);
  renderReviews(listing);
  renderGate(listing);

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const choice = data.get("recommend");
    if (choice !== "yes" && choice !== "no") {
      Nyumba.showBanner(message, "bad", "Say whether you recommend this home.");
      return;
    }
    const result = Nyumba.addReview({
      listingId: data.get("listingId"),
      water: data.get("water"),
      security: data.get("security"),
      condition: data.get("condition"),
      affordability: data.get("affordability"),
      recommend: choice === "yes",
      explanation: data.get("explanation"),
      neighbourhoodNote: data.get("neighbourhoodNote")
    }, Nyumba.currentUser());
    if (!result.ok) {
      Nyumba.showBanner(message, "bad", result.error);
      return;
    }
    form.reset();
    Nyumba.showBanner(message, "ok", "Your review is on this home.");
    renderSummary(listing);
    renderReviews(listing);
    renderGate(listing);
  });

  list.addEventListener("click", function (event) {
    const button = event.target.closest("[data-report]");
    if (!button) return;
    const result = Nyumba.reportReview(button.getAttribute("data-report"), Nyumba.currentUser());
    if (!result.ok) {
      Nyumba.showBanner(message, "bad", result.error);
      return;
    }
    Nyumba.showBanner(message, "ok", "The review was reported and left out of the overall rating.");
    renderSummary(listing);
    renderReviews(listing);
  });
})();
