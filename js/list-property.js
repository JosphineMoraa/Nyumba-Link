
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
  let editingListing = null;

  function getArray(result, key) {
    if (Array.isArray(result)) return result;
    if (result && Array.isArray(result[key])) return result[key];
    if (result && result.data && Array.isArray(result.data[key])) {
      return result.data[key];
    }
    return [];
  }

  function normalizeListing(listing) {
    return {
      ...listing,
      id: listing.id || listing._id,
      ownerId: listing.ownerId && (
        listing.ownerId._id || listing.ownerId
      ),
      images: Array.isArray(listing.images) ? listing.images : [],
      amenities: Array.isArray(listing.amenities) ? listing.amenities : []
    };
  }

  function setValue(name, value) {
    const element = Nyumba.field(form, name);
    if (element) element.value = value == null ? "" : value;
  }

  function showMessage(element, type, text) {
    if (element) Nyumba.showBanner(element, type, text);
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

    const contactCheckbox = Nyumba.field(form, "showContact");
    if (contactCheckbox) {
      contactCheckbox.checked = Boolean(listing.showContact);
    }

    form.querySelectorAll("input[name='amenity']").forEach(function (box) {
      box.checked = listing.amenities.includes(box.value);
    });

    if (heading) heading.textContent = "Update your listing";

    const submit = form.querySelector("[type='submit']");
    if (submit) submit.textContent = "Save changes";

    if (preview) {
      preview.innerHTML = listing.images.map(function (src) {
        const image = document.createElement("img");
        image.src = src;
        image.alt = "Existing property photo";
        return image.outerHTML;
      }).join("");
    }
  }

  async function loadOwnListings() {
    if (!own) return;

    if (!NyumbaApi.isSignedIn()) {
      own.innerHTML =
        "<p>Sign in to see the homes you have listed and to change availability.</p>";
      return;
    }

    own.innerHTML = "<p>Loading your listings...</p>";

    const result = await NyumbaApi.myListings();

    if (!result.ok) {
      own.innerHTML = "";
      showMessage(ownMessage, "bad", result.error);
      return;
    }

    const rows = getArray(result, "listings").map(normalizeListing);

    if (!rows.length) {
      own.innerHTML = "<p>You have not posted a listing yet.</p>";
      return;
    }

    own.innerHTML = rows.map(function (listing) {
      const next = listing.status === "Available" ? "Taken" : "Available";
      const label = listing.status === "Available"
        ? "Mark taken"
        : "Mark available";

      return '<article class="own-card panel">' +
        '<div>' +
        '<a href="property.html?id=' + Nyumba.esc(listing.id) + '">' +
        '<strong>' + Nyumba.esc(listing.title) + '</strong></a>' +
        '<p class="card-meta">' +
        Nyumba.esc(listing.status) + " · " +
        Nyumba.money(listing.rent) +
        '</p></div>' +
        '<div class="own-actions">' +
        '<button class="btn small secondary" type="button" data-status="' +
        Nyumba.esc(listing.id) + '" data-next="' + next + '">' +
        label + '</button>' +
        '<a class="btn small" href="list-property.html?edit=' +
        Nyumba.esc(listing.id) + '">Edit</a>' +
        '</div></article>';
    }).join("");
  }

  async function loadListingForEdit() {
    if (!editId || !form) return;

    if (!NyumbaApi.isSignedIn()) {
      showMessage(message, "bad",
        "Sign in as the listing owner to update this home.");
      form.hidden = true;
      return;
    }

    const result = await NyumbaApi.listing(editId);

    if (!result.ok) {
      showMessage(message, "bad", result.error);
      form.hidden = true;
      return;
    }

    const listing = normalizeListing(
      result.listing || result.data?.listing || result.data || result
    );

    const current = NyumbaApi.cachedUser();
    const ownerId = String(listing.ownerId || "");
    const currentId = String(current?.id || current?._id || "");

    if (!currentId || ownerId !== currentId) {
      showMessage(message, "bad",
        "You can only update your own listing.");
      form.hidden = true;
      return;
    }

    editingListing = listing;
    fill(listing);
  }

  async function preparePhotos() {
    const photoInput = form ? Nyumba.field(form, "photos") : null;

    if (!photoInput) return;

    photoInput.addEventListener("change", function () {
      const files = Array.prototype.slice.call(
        photoInput.files || []
      ).slice(0, 3);

      if (preview) preview.innerHTML = "";

      pendingImages = [];

      if (!files.length) {
        imagesReady = true;
        return;
      }

      const oversized = files.some(function (file) {
        return file.size > 8000000;
      });

      if (oversized) {
        imagesReady = true;
        pendingImages = null;

        showMessage(message, "bad",
          "Each photo needs to be under 8 MB.");

        photoInput.value = "";
        return;
      }

      imagesReady = false;

      let remaining = files.length;

      function finished() {
        remaining -= 1;
        if (remaining === 0) imagesReady = true;
      }

      files.forEach(function (file) {
        const reader = new FileReader();

        reader.onload = function () {
          const image = new Image();

          image.onload = function () {
            const scale = Math.min(
              1,
              720 / Math.max(image.width, image.height)
            );

            const canvas = document.createElement("canvas");
            canvas.width = Math.max(
              1,
              Math.round(image.width * scale)
            );
            canvas.height = Math.max(
              1,
              Math.round(image.height * scale)
            );

            canvas.getContext("2d").drawImage(
              image, 0, 0, canvas.width, canvas.height
            );

            const url = canvas.toDataURL("image/jpeg", 0.62);

            pendingImages.push(url);

            if (preview) {
              const thumb = document.createElement("img");
              thumb.src = url;
              thumb.alt = "Selected property photo";
              preview.appendChild(thumb);
            }

            finished();
          };

          image.onerror = finished;
          image.src = reader.result;
        };

        reader.onerror = finished;
        reader.readAsDataURL(file);
      });
    });
  }

  function collectFields() {
    const contactCheckbox = Nyumba.field(form, "showContact");

    return {
      title: Nyumba.field(form, "title").value.trim(),
      description: Nyumba.field(form, "description").value.trim(),
      rent: Number(Nyumba.field(form, "rent").value),
      location: Nyumba.field(form, "location").value.trim(),
      neighbourhood: Nyumba.field(form, "neighbourhood").value.trim(),
      category: Nyumba.field(form, "category").value,
      bedrooms: Math.max(
        0, Number(Nyumba.field(form, "bedrooms").value) || 0
      ),
      bathrooms: Math.max(
        0, Number(Nyumba.field(form, "bathrooms").value) || 0
      ),
      amenities: Array.prototype.map.call(
        form.querySelectorAll("input[name='amenity']:checked"),
        function (box) {
          return box.value;
        }
      ),
      status: Nyumba.field(form, "status").value,
      showContact: Boolean(contactCheckbox?.checked),
      contactPhone: Nyumba.field(form, "contactPhone").value.trim()
    };
  }

  async function submitListing(event) {
    event.preventDefault();

    if (!form.reportValidity()) return;

    if (!imagesReady) {
      showMessage(message, "bad",
        "Photos are still preparing. Submit again in a moment.");
      return;
    }

    if (!NyumbaApi.isSignedIn()) {
      showMessage(message, "bad",
        "Please sign in before submitting a listing.");
      return;
    }

    const fields = collectFields();

    if (pendingImages && pendingImages.length) {
      fields.images = pendingImages.slice(0, 3);
    } else if (editingListing) {
      fields.images = editingListing.images;
    } else {
      fields.images = [];
    }

    const submit = form.querySelector("[type='submit']");
    if (submit) submit.disabled = true;

    try {
      const result = editingListing
        ? await NyumbaApi.updateListing(editingListing.id, fields)
        : await NyumbaApi.addListing(fields);

      if (!result.ok) {
        showMessage(message, "bad", result.error);
        return;
      }

      const saved = normalizeListing(
        result.listing || result.data?.listing || result.data || result
      );

      const link = document.createElement("a");
      link.href = "property.html?id=" + encodeURIComponent(saved.id);
      link.textContent = "View the listing.";

      if (message) {
        message.className = "banner ok";
        message.hidden = false;
        message.textContent = editingListing
          ? "Your listing is updated. "
          : "Your home is listed. ";
        message.appendChild(link);
      }

      if (!editingListing) {
        form.reset();
        pendingImages = null;
        if (preview) preview.innerHTML = "";

        const current = NyumbaApi.cachedUser();
        if (current?.phone) setValue("contactPhone", current.phone);
      } else {
        editingListing = saved;
      }

      await loadOwnListings();
    } catch (error) {
      showMessage(message, "bad",
        "Something went wrong while saving your listing. Please try again.");
    } finally {
      if (submit) submit.disabled = false;
    }
  }

  async function handleOwnListingClick(event) {
    const button = event.target.closest("[data-status]");
    if (!button) return;

    const id = button.getAttribute("data-status");
    const status = button.getAttribute("data-next");

    button.disabled = true;

    const result = await NyumbaApi.setStatus(id, status);

    if (!result.ok) {
      showMessage(ownMessage, "bad", result.error);
    } else {
      showMessage(ownMessage, "ok", "Availability updated.");
    }

    await loadOwnListings();
  }

  async function initialize() {
    if (form) {
      const current = NyumbaApi.cachedUser();

      if (current && !editId && current.phone) {
        setValue("contactPhone", current.phone);
      }

      await loadListingForEdit();
      await preparePhotos();

      form.addEventListener("submit", submitListing);
    }

    if (own) {
      own.addEventListener("click", handleOwnListingClick);
    }

    await loadOwnListings();
  }

  initialize();
})();
