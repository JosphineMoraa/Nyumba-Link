"use strict";

(function () {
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

  if (form) {
    Nyumba.field(form, "q").value = criteria.q;
    if (criteria.type) Nyumba.field(form, "type").value = criteria.type;
    if (criteria.area) Nyumba.field(form, "area").value = criteria.area;
    Nyumba.field(form, "min").value = criteria.min;
    Nyumba.field(form, "max").value = criteria.max;
    Nyumba.field(form, "beds").value = criteria.beds;
    Nyumba.field(form, "sort").value = criteria.sort;
    form.querySelectorAll("input[name='amenity']").forEach(function (box) {
      box.checked = criteria.amenities.indexOf(box.value) !== -1;
    });
  }

  const matches = Nyumba.filterListings(Nyumba.listings(), criteria);
  if (count) count.textContent = "Showing " + Nyumba.plural(matches.length, "home", "homes");
  if (grid) {
    grid.innerHTML = matches.map(Nyumba.listingCard).join("");
    Nyumba.guardImages(grid);
    grid.hidden = matches.length === 0;
  }
  if (empty) empty.hidden = matches.length !== 0;
})();
