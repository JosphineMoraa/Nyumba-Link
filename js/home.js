"use strict";

(function () {
  async function loadHomepage() {
    const grid = document.getElementById("featured-grid");
    const homePosts = document.getElementById("home-posts");

    function getArray(result, keys) {
      if (Array.isArray(result)) return result;

      for (const key of keys) {
        if (result && Array.isArray(result[key])) return result[key];
        if (result && result.data && Array.isArray(result.data[key])) {
          return result.data[key];
        }
      }

      if (result && Array.isArray(result.data)) return result.data;
      return [];
    }

    async function fromApi(request, keys) {
      try {
        const result = await request;
        if (!result || result.ok === false) return null;
        return getArray(result, keys);
      } catch (error) {
        return null;
      }
    }

    try {
      const [apiListings, apiPosts, statsResult] = await Promise.all([
        fromApi(NyumbaApi.listings({ limit: 100 }), ["listings", "properties"]),
        fromApi(NyumbaApi.posts({ limit: 100 }), ["posts"]),
        NyumbaApi.stats().catch(function () { return null; })
      ]);

      const listings = apiListings || Nyumba.listings();
      const posts = apiPosts || Nyumba.posts();
      const stats = (statsResult && statsResult.ok !== false && (statsResult.stats || statsResult.data)) || {};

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
          stats.totalReviews ??
          stats.reviews ??
          stats.reviewCount ??
          (typeof Nyumba.reviews === "function" ? Nyumba.reviews().length : 0)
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
              const authorName = typeof post.author === "string"
                ? post.author
                : (post.author && post.author.name) || "NyumbaLink";
              const author = Nyumba.esc(authorName);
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