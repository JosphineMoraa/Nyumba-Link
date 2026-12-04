"use strict";

(function () {
  async function loadCategories() {
    const form = document.getElementById("filter-form");
    const grid = document.getElementById("listing-grid");
    const empty = document.getElementById("empty-message");
    const count = document.getElementById("result-count");

    const params = new URLSearchParams(window.location.search);

    const criteria = {
      q: params.get("q") || "",
      type: params.get("type") || "",
      area: params.get("area") || "",
      min: params.get("min") || "",
      max: params.get("max") || "",
      beds: params.get("beds") || "",
      amenities: params.getAll("amenity"),
      sort: params.get("sort") === "lowest" ? "lowest" : "newest"
    };

    // Restore the selected filters in the form
    if (form) {
      Nyumba.field(form, "q").value = criteria.q;
      Nyumba.field(form, "type").value = criteria.type;
      Nyumba.field(form, "area").value = criteria.area;
      Nyumba.field(form, "min").value = criteria.min;
      Nyumba.field(form, "max").value = criteria.max;
      Nyumba.field(form, "beds").value = criteria.beds;
      Nyumba.field(form, "sort").value = criteria.sort;

      form.querySelectorAll("input[name='amenity']").forEach(function (box) {
        box.checked = criteria.amenities.includes(box.value);
      });
    }

    try {
      // Request filtered properties from the backend
      const result = await NyumbaApi.listings({
        q: criteria.q,
        type: criteria.type,
        area: criteria.area,
        min: criteria.min,
        max: criteria.max,
        beds: criteria.beds,
        amenity: criteria.amenities,
        sort: criteria.sort
      });

      if (!result.ok) {
        throw new Error(result.error || "Could not load properties.");
      }

      // Support different API response structures
      let listings = [];

      if (Array.isArray(result)) {
        listings = result;
      } else if (Array.isArray(result.listings)) {
        listings = result.listings;
      } else if (Array.isArray(result.properties)) {
        listings = result.properties;
      } else if (Array.isArray(result.data)) {
        listings = result.data;
      } else if (result.data && Array.isArray(result.data.listings)) {
        listings = result.data.listings;
      } else if (result.data && Array.isArray(result.data.properties)) {
        listings = result.data.properties;
      }

      // Normalize MongoDB IDs for existing property-card functions
      listings = listings.map(function (item) {
        return {
          ...item,
          id: item.id || item._id
        };
      });

      if (count) {
        count.textContent =
          "Showing " + Nyumba.plural(listings.length, "home", "homes");
      }

      if (grid) {
        grid.innerHTML = listings.length
          ? listings.map(Nyumba.listingCard).join("")
          : "";

        Nyumba.guardImages(grid);
        grid.hidden = listings.length === 0;
      }

      if (empty) {
        empty.hidden = listings.length !== 0;
      }

    } catch (error) {
      console.error("Categories loading error:", error);

      if (count) {
        count.textContent = "Unable to load properties.";
      }

      if (grid) {
        grid.innerHTML = "";
        grid.hidden = true;
      }

      if (empty) {
        empty.hidden = false;
        empty.textContent = "Could not load properties. Please try again later.";
      }
    }
  }

  loadCategories();
})();