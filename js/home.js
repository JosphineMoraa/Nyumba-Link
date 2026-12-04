// Belinda: Display posts with the contributor's name and publication date.
"use strict";

(function () {
  const listings = Nyumba.listings();
  const homes = document.querySelector("[data-stat='homes']");
  const areas = document.querySelector("[data-stat='areas']");
  const reviewCount = document.querySelector("[data-stat='reviews']");
  const postCount = document.querySelector("[data-stat='posts']");
  if (homes) homes.textContent = String(listings.length);
  if (areas) {
    const seen = {};
    listings.forEach(function (item) { seen[item.neighbourhood] = true; });
    areas.textContent = String(Object.keys(seen).length);
  }
  if (reviewCount) reviewCount.textContent = String(Nyumba.reviews().length);
  if (postCount) postCount.textContent = String(Nyumba.posts().length);

  document.querySelectorAll("[data-count]").forEach(function (node) {
    const type = node.getAttribute("data-count");
    const total = listings.filter(function (item) { return item.category === type; }).length;
    node.textContent = Nyumba.plural(total, "home", "homes");
  });

  const featured = listings.filter(function (item) { return item.status === "Available"; })
    .sort(function (a, b) { return new Date(b.createdAt) - new Date(a.createdAt); })
    .slice(0, 3);
  const grid = document.getElementById("featured-grid");
  if (grid) {
    grid.innerHTML = featured.map(Nyumba.listingCard).join("");
    Nyumba.guardImages(grid);
  }

  const latest = Nyumba.posts().slice().sort(function (a, b) {
    return new Date(b.createdAt) - new Date(a.createdAt);
  }).slice(0, 3);
  const homePosts = document.getElementById("home-posts");
  if (homePosts) {
    homePosts.innerHTML = latest.map(function (post) {
      return "<li><a href=\"blog.html#post-" + Nyumba.esc(post.id) + "\">" + Nyumba.esc(post.title) + "</a><div class=\"post-meta\">" + Nyumba.esc(post.author) + " · " + Nyumba.esc(Nyumba.formatDate(post.createdAt)) + "</div></li>";
    }).join("");
  }
})();
