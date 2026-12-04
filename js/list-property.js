"use strict";

(function () {
  const form = document.getElementById("listing-form");
  const message = document.getElementById("form-message");
  const own = document.getElementById("own-listings");
  const ownMessage = document.getElementById("own-message");
  const preview = document.getElementById("photo-preview");
  const heading = document.getElementById("list-heading");
  const params = new URLSearchParams(window.location.search);
  const editId = params.get("edit");
  let pendingImages = null;
  let imagesReady = true;

  function renderOwn() {
    const current = Nyumba.currentUser();
    if (!own) return;
    if (!current) {
      own.innerHTML = "<p>Sign in to see the homes you have listed and to change availability.</p>";
      return;
    }
    const rows = Nyumba.listingsFor(current.id);
    if (!rows.length) {
      own.innerHTML = "<p>You have not posted a listing yet.</p>";
      return;
    }
    own.innerHTML = rows.map(function (listing) {
      const next = listing.status === "Available" ? "Taken" : "Available";
      const label = listing.status === "Available" ? "Mark taken" : "Mark available";
      return '<article class="own-card panel"><div><a href="property.html?id=' + Nyumba.esc(listing.id) + '"><strong>' + Nyumba.esc(listing.title) + "</strong></a><p class=\"card-meta\">" + Nyumba.esc(listing.status) + " · " + Nyumba.money(listing.rent) + "</p></div><div class=\"own-actions\"><button class=\"btn small secondary\" type=\"button\" data-status=\"" + Nyumba.esc(listing.id) + "\" data-next=\"" + next + "\">" + label + "</button><a class=\"btn small\" href=\"list-property.html?edit=" + Nyumba.esc(listing.id) + "\">Edit</a></div></article>";
    }).join("");
  }

  function setValue(name, value) {
    const element = Nyumba.field(form, name);
    if (element) element.value = value;
  }

  function fill(listing) {
    setValue("title", listing.title);
    setValue("description", listing.description);
    setValue("rent", listing.rent);
    setValue("location", listing.location);
    setValue("neighbourhood", listing.neighbourhood);
    setValue("category", listing.category);
    setValue("bedrooms", listing.bedrooms);
    setValue("bathrooms", listing.bathrooms);
    setValue("status", listing.status);
    setValue("contactPhone", listing.contactPhone || "");
    Nyumba.field(form, "showContact").checked = Boolean(listing.showContact);
    form.querySelectorAll("input[name='amenity']").forEach(function (box) {
      box.checked = listing.amenities.indexOf(box.value) !== -1;
    });
    if (heading) heading.textContent = "Update your listing";
    form.querySelector("[type='submit']").textContent = "Save changes";
  }

  const signedIn = Nyumba.currentUser();
  if (signedIn && form && !editId && signedIn.phone) setValue("contactPhone", signedIn.phone);

  if (editId && form) {
    const listing = Nyumba.listingById(editId);
    if (!signedIn) Nyumba.showBanner(message, "bad", "Sign in as the listing owner to update this home.");
    else if (!listing || listing.ownerId !== signedIn.id) Nyumba.showBanner(message, "bad", "You can only update your own listing.");
    else fill(listing);
  }

  const photoInput = form ? Nyumba.field(form, "photos") : null;
  if (form && photoInput) {
    photoInput.addEventListener("change", function () {
      const files = Array.prototype.slice.call(photoInput.files || []).slice(0, 3);
      preview.innerHTML = "";
      pendingImages = [];
      if (!files.length) {
        imagesReady = true;
        return;
      }
      const oversized = files.some(function (file) { return file.size > 8000000; });
      if (oversized) {
        imagesReady = true;
        pendingImages = null;
        Nyumba.showBanner(message, "bad", "Each photo needs to be under 8 MB.");
        photoInput.value = "";
        return;
      }
      imagesReady = false;
      let remaining = files.length;
      files.forEach(function (file) {
        const reader = new FileReader();
        reader.onload = function () {
          const image = new Image();
          image.onload = function () {
            const scale = Math.min(1, 720 / Math.max(image.width, image.height));
            const canvas = document.createElement("canvas");
            canvas.width = Math.max(1, Math.round(image.width * scale));
            canvas.height = Math.max(1, Math.round(image.height * scale));
            canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
            const url = canvas.toDataURL("image/jpeg", 0.62);
            pendingImages.push(url);
            const thumb = document.createElement("img");
            thumb.src = url;
            thumb.alt = "";
            preview.appendChild(thumb);
            remaining -= 1;
            if (remaining === 0) imagesReady = true;
          };
          image.onerror = function () {
            remaining -= 1;
            if (remaining === 0) imagesReady = true;
          };
          image.src = reader.result;
        };
        reader.onerror = function () {
          remaining -= 1;
          if (remaining === 0) imagesReady = true;
        };
        reader.readAsDataURL(file);
      });
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!form.reportValidity()) return;
      if (!imagesReady) {
        Nyumba.showBanner(message, "bad", "Photos are still preparing. Submit again in a moment.");
        return;
      }
      const current = Nyumba.currentUser();
      const existing = editId ? Nyumba.listingById(editId) : null;
      const fields = {
        title: Nyumba.field(form, "title").value,
        description: Nyumba.field(form, "description").value,
        rent: Number(Nyumba.field(form, "rent").value),
        location: Nyumba.field(form, "location").value,
        neighbourhood: Nyumba.field(form, "neighbourhood").value,
        category: Nyumba.field(form, "category").value,
        bedrooms: Math.max(0, Number(Nyumba.field(form, "bedrooms").value) || 0),
        bathrooms: Math.max(0, Number(Nyumba.field(form, "bathrooms").value) || 0),
        amenities: Array.prototype.map.call(form.querySelectorAll("input[name='amenity']:checked"), function (box) { return box.value; }),
        status: Nyumba.field(form, "status").value,
        showContact: Nyumba.field(form, "showContact").checked,
        contactPhone: Nyumba.field(form, "contactPhone").value
      };
      if (pendingImages && pendingImages.length) fields.images = pendingImages.slice(0, 3);
      else if (existing) fields.images = existing.images;
      else fields.images = [];

      const result = existing && current && existing.ownerId === current.id
        ? Nyumba.updateListing(existing.id, fields, current.id)
        : Nyumba.addListing(fields, current);
      if (!result.ok) {
        Nyumba.showBanner(message, "bad", result.error);
        return;
      }
      message.className = "banner ok";
      message.hidden = false;
      message.textContent = existing ? "Your listing is updated. " : "Your home is listed. ";
      const link = document.createElement("a");
      link.href = "property.html?id=" + result.listing.id;
      link.textContent = "View the listing.";
      message.appendChild(link);
      if (!existing) {
        form.reset();
        pendingImages = null;
        preview.innerHTML = "";
        if (current && current.phone) setValue("contactPhone", current.phone);
      }
      renderOwn();
    });
  }

  if (own) {
    own.addEventListener("click", function (event) {
      const button = event.target.closest("[data-status]");
      if (!button) return;
      const current = Nyumba.currentUser();
      if (!current) return;
      const result = Nyumba.updateListing(button.getAttribute("data-status"), { status: button.getAttribute("data-next") }, current.id);
      if (!result.ok) Nyumba.showBanner(ownMessage, "bad", result.error);
      else Nyumba.showBanner(ownMessage, "ok", "Availability updated.");
      renderOwn();
    });
  }

  renderOwn();
})();
