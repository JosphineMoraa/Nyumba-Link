"use strict";

(function () {
  async function loadHomepage() {
    const grid = document.getElementById("featured-grid");
    const homePosts = document.getElementById("home-posts");

    try {
      // Fetch data from the deployed backend
      const [listingResult, postResult, statsResult] = await Promise.all([
        NyumbaApi.listings({ limit: 100 }),
        NyumbaApi.posts({ limit: 100 }),
        NyumbaApi.stats()
      ]);

      // Handle unsuccessful API responses
      if (!listingResult.ok || !postResult.ok || !statsResult.ok) {
        throw new Error(
          listingResult.error ||
          postResult.error ||
          statsResult.error ||
          "Could not load homepage data."
        );
      }

      // Support API responses returned as arrays or wrapped objects
      function getArray(result, keys) {
        if (Array.isArray(result)) return result;

        for (const key of keys) {
          if (Array.isArray(result[key])) return result[key];
          if (result.data && Array.isArray(result.data[key])) {
            return result.data[key];
          }
        }

        if (Array.isArray(result.data)) return result.data;
        return [];
      }

      const listings = getArray(listingResult, ["listings", "properties"]);
      const posts = getArray(postResult, ["posts"]);

      const stats = statsResult.stats || statsResult.data || statsResult;

      // Normalize MongoDB IDs for existing frontend helpers
      const normalizedListings = listings.map(function (item) {
        return {
          ...item,
          id: item.id || item._id
        };
      });

      const normalizedPosts = posts.map(function (post) {
        return {
          ...post,
          id: post.id || post._id
        };
      });

      // Homepage statistics
      const homes = document.querySelector("[data-stat='homes']");
      const areas = document.querySelector("[data-stat='areas']");
      const reviewCount = document.querySelector("[data-stat='reviews']");
      const postCount = document.querySelector("[data-stat='posts']");

      if (homes) {
        homes.textContent = String(
          stats.totalListings ??
          stats.listings ??
          stats.homes ??
          normalizedListings.length
        );
      }

      if (areas) {
        const seen = new Set();

        normalizedListings.forEach(function (item) {
          const area = item.neighbourhood || item.neighborhood || item.area;
          if (area) seen.add(area);
        });

        areas.textContent = String(
          stats.totalAreas ?? stats.areas ?? seen.size
        );
      }

      if (reviewCount) {
        reviewCount.textContent = String(
          stats.totalReviews ?? stats.reviews ?? stats.reviewCount ?? 0
        );
      }

      if (postCount) {
        postCount.textContent = String(
          stats.totalPosts ?? stats.posts ?? normalizedPosts.length
        );
      }

      // Category counts
      document.querySelectorAll("[data-count]").forEach(function (node) {
        const type = node.getAttribute("data-count");

        const total = normalizedListings.filter(function (item) {
          return String(item.category || "").toLowerCase() === type.toLowerCase();
        }).length;

        node.textContent = Nyumba.plural(total, "home", "homes");
      });

      // Featured available properties
      const featured = normalizedListings
        .filter(function (item) {
          return String(item.status || "").toLowerCase() === "available";
        })
        .sort(function (a, b) {
          return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
        })
        .slice(0, 3);

      if (grid) {
        grid.innerHTML = featured.length
          ? featured.map(Nyumba.listingCard).join("")
          : "<p>No featured properties available yet.</p>";

        Nyumba.guardImages(grid);
      }

      // Latest blog posts
      const latest = normalizedPosts
        .sort(function (a, b) {
          return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
        })
        .slice(0, 3);

      if (homePosts) {
        homePosts.innerHTML = latest.length
          ? latest.map(function (post) {
              const id = Nyumba.esc(post.id || "");
              const title = Nyumba.esc(post.title || "Untitled post");
              const author = Nyumba.esc(
                typeof post.author === "string"
                  ? post.author
                  : post.author?.name || "Nyumba-Link"
              );
              const date = Nyumba.esc(
                Nyumba.formatDate(post.createdAt)
              );

              return (
                '<li><a href="blog.html#post-' + id + '">' +
                title +
                '</a><div class="post-meta">' +
                author + " · " + date +
                "</div></li>"
              );
            }).join("")
          : "<li>No blog posts available yet.</li>";
      }
    } catch (error) {
      console.error("Homepage loading error:", error);

      if (grid) {
        grid.innerHTML = "<p>Unable to load properties. Please try again later.</p>";
      }

      if (homePosts) {
        homePosts.innerHTML = "<li>Unable to load blog posts.</li>";
      }
    }
  }

  loadHomepage();
})();