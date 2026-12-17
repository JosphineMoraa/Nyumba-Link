
"use strict";

(function () {
  const feed = document.getElementById("feed");
  const form = document.getElementById("post-form");
  const message = document.getElementById("post-message");

  // Check API availability.
  function apiReady() {
    if (typeof NyumbaApi === "undefined") {
      showError("The blog server is unavailable. Please refresh the page.");
      return false;
    }

    return true;
  }

  // Extract arrays from API responses.
  function getArray(result, key) {
    if (Array.isArray(result)) return result;

    if (result && Array.isArray(result[key])) {
      return result[key];
    }

    if (result && result.data && Array.isArray(result.data[key])) {
      return result.data[key];
    }

    return [];
  }

  // Get post, comment or reply ID.
  function getId(item) {
    if (!item) return "";

    return String(item.id || item._id || "");
  }

  // Get author's name.
  function personName(value) {
    if (typeof value === "string" && value.trim()) {
      return value;
    }

    if (value && typeof value.name === "string" && value.name.trim()) {
      return value.name;
    }

    return "NyumbaLink";
  }

  // Display errors.
  function showError(error) {
    if (message) {
      Nyumba.showBanner(
        message,
        "bad",
        error || "Something went wrong. Please try again."
      );
    }
  }

  // Display success messages.
  function showSuccess(text) {
    if (message) {
      Nyumba.showBanner(message, "ok", text);
    }
  }

  // Check whether the current user is authenticated.
  async function getCurrentUser() {
    if (!apiReady()) return null;

    try {
      return await NyumbaApi.currentUser();
    } catch (error) {
      console.error("Authentication error:", error);
      return null;
    }
  }

  // Render posts from the backend.
  function render(posts) {
    if (!feed) return;

    posts = posts.slice().sort(function (a, b) {
      return new Date(b.createdAt || 0) -
        new Date(a.createdAt || 0);
    });

    if (!posts.length) {
      feed.innerHTML =
        '<div class="empty-state">' +
        '<h2>No posts yet</h2>' +
        '<p>Be the first to share what a neighbourhood is like.</p>' +
        '</div>';

      return;
    }

    feed.innerHTML = posts.map(function (post) {
      const postId = getId(post);

      // Render comments.
      const comments = (post.comments || []).map(function (comment) {
        const commentId = getId(comment);

        // Render replies.
        const replies = (comment.replies || []).map(function (reply) {
          return (
            '<article class="comment">' +
            '<p class="comment-meta">' +
            Nyumba.esc(personName(reply.author)) +
            " · " +
            Nyumba.esc(Nyumba.formatDate(reply.createdAt)) +
            '</p><p>' +
            Nyumba.escText(reply.body) +
            '</p></article>'
          );
        }).join("");

        return (
          '<article class="comment">' +
          '<p class="comment-meta">' +
          Nyumba.esc(personName(comment.author)) +
          " · " +
          Nyumba.esc(Nyumba.formatDate(comment.createdAt)) +
          '</p><p>' +
          Nyumba.escText(comment.body) +
          '</p>' +

          '<button class="btn ghost" type="button" data-reply-toggle="' +
          Nyumba.esc(commentId) +
          '">Reply</button>' +

          '<form class="inline-form" data-reply="' +
          Nyumba.esc(commentId) +
          '" data-post="' +
          Nyumba.esc(postId) +
          '" hidden>' +

          '<label class="field">Reply' +
          '<textarea name="body" required minlength="2" maxlength="600"></textarea>' +
          '</label>' +

          '<button class="btn small" type="submit">Post reply</button>' +
          '</form>' +

          '<div class="reply-list">' +
          replies +
          '</div>' +

          '</article>'
        );
      }).join("");

      return (
        '<article class="post-card" id="post-' +
        Nyumba.esc(postId) +
        '">' +

        '<p class="post-type">' +
        Nyumba.esc(post.type) +
        '</p>' +

        '<h2>' +
        Nyumba.esc(post.title) +
        '</h2>' +

        '<p class="post-meta">' +
        Nyumba.esc(personName(post.author)) +
        " · " +
        Nyumba.esc(Nyumba.formatDate(post.createdAt)) +
        '</p>' +

        '<p>' +
        Nyumba.escText(post.body) +
        '</p>' +

        '<h3>Comments</h3>' +

        (comments || "<p>No comments yet.</p>") +

        '<form class="inline-form" data-comment="' +
        Nyumba.esc(postId) +
        '">' +

        '<label class="field">Add a comment' +
        '<textarea name="body" required minlength="2" maxlength="600"></textarea>' +
        '</label>' +

        '<button class="btn small" type="submit">Comment</button>' +

        '</form>' +

        '</article>'
      );
    }).join("");

    // Scroll to a requested post.
    if (window.location.hash) {
      const target = document.querySelector(window.location.hash);

      if (target) {
        target.scrollIntoView();
      }
    }
  }

  // Retrieve posts from the backend.
  async function loadPosts() {
    if (!feed || !apiReady()) return;

    feed.innerHTML = "<p>Loading community posts...</p>";

    try {
      const result = await NyumbaApi.posts({
        limit: 50
      });

      if (!result || !result.ok) {
        throw new Error(
          result && result.error
            ? result.error
            : "Unable to retrieve community posts."
        );
      }

      const posts = getArray(result, "posts");

      render(posts);

    } catch (error) {
      console.error("Loading posts failed:", error);

      feed.innerHTML =
        '<div class="empty-state">' +
        '<h2>Unable to load posts</h2>' +
        '<p>We could not connect to the community blog. Please try again.</p>' +
        '<button class="btn" type="button" id="retry-posts">Try again</button>' +
        '</div>';
    }
  }

  // Retry loading posts.
  if (feed) {
    feed.addEventListener("click", function (event) {
      if (event.target.closest("#retry-posts")) {
        loadPosts();
      }
    });
  }

  // CREATE A POST.
  if (form) {
    form.addEventListener("submit", async function (event) {
      event.preventDefault();

      if (!form.reportValidity()) return;
      if (!apiReady()) return;

      const submit = form.querySelector("[type='submit']");

      if (submit) submit.disabled = true;

      try {
        // Verify backend authentication.
        const user = await getCurrentUser();

        if (!user) {
          showError("Please sign in before creating a post.");
          return;
        }

        const fields = {
          type: Nyumba.field(form, "type").value,
          title: Nyumba.field(form, "title").value.trim(),
          body: Nyumba.field(form, "body").value.trim()
        };

        if (!fields.type || !fields.title || !fields.body) {
          showError("Please complete all the post fields.");
          return;
        }

        if (fields.title.length < 3) {
          showError("Your post title must contain at least 3 characters.");
          return;
        }

        if (fields.body.length < 2) {
          showError("Your post must contain at least 2 characters.");
          return;
        }

        // Send post to MongoDB through the backend API.
        const result = await NyumbaApi.addPost(fields);

        if (!result || !result.ok) {
          showError(
            result && result.error
              ? result.error
              : "Your post could not be published. Please try again."
          );

          return;
        }

        // Confirm that the server returned a saved post.
        const savedPost =
          result.post ||
          (result.data && result.data.post);

        if (!savedPost) {
          showError(
            "The server responded, but did not return the saved post. Please refresh the blog before trying again."
          );

          return;
        }

        // Reset form only after successful server response.
        form.reset();

        showSuccess("Your post has been published successfully!");

        // Reload posts from the backend.
        await loadPosts();

      } catch (error) {
        console.error("Publishing post failed:", error);

        showError(
          "Could not publish your post. Check your connection and try again."
        );

      } finally {
        if (submit) submit.disabled = false;
      }
    });
  }

  // SHOW AND HIDE REPLY FORMS.
  if (feed) {
    feed.addEventListener("click", function (event) {
      const button = event.target.closest("[data-reply-toggle]");

      if (!button) return;

      const commentId = button.getAttribute("data-reply-toggle");

      const replyForm = Array.from(
        feed.querySelectorAll("[data-reply]")
      ).find(function (item) {
        return item.getAttribute("data-reply") === commentId;
      });

      if (!replyForm) return;

      replyForm.hidden = !replyForm.hidden;

      if (!replyForm.hidden) {
        replyForm.querySelector("textarea").focus();
      }
    });
  }

  // ADD COMMENTS AND REPLIES.
  if (feed) {
    feed.addEventListener("submit", async function (event) {
      const commentForm = event.target.closest("[data-comment]");
      const replyForm = event.target.closest("[data-reply]");

      if (!commentForm && !replyForm) return;

      event.preventDefault();

      const active = commentForm || replyForm;

      if (!active.reportValidity()) return;

      if (!apiReady()) return;

      const submit = active.querySelector("[type='submit']");

      if (submit) submit.disabled = true;

      try {
        // Verify backend authentication.
        const user = await getCurrentUser();

        if (!user) {
          showError("Please sign in before commenting or replying.");
          return;
        }

        const body = active.querySelector("textarea").value.trim();

        if (body.length < 2) {
          showError("Your comment must contain at least 2 characters.");
          return;
        }

        const postId = commentForm
          ? commentForm.getAttribute("data-comment")
          : replyForm.getAttribute("data-post");

        let result;

        if (commentForm) {
          // Save comment through the backend.
          result = await NyumbaApi.addComment(postId, body);
        } else {
          // Save reply through the backend.
          const commentId = replyForm.getAttribute("data-reply");

          result = await NyumbaApi.addReply(
            postId,
            commentId,
            body
          );
        }

        if (!result || !result.ok) {
          showError(
            result && result.error
              ? result.error
              : "Your response could not be submitted. Please try again."
          );

          return;
        }

        showSuccess(
          commentForm
            ? "Comment added successfully."
            : "Reply added successfully."
        );

        // Reload the updated comments from the server.
        await loadPosts();

      } catch (error) {
        console.error("Comment or reply failed:", error);

        showError(
          "Your response could not be submitted. Please try again."
        );

      } finally {
        if (submit) submit.disabled = false;
      }
    });
  }

  // INITIALISE BLOG.
  loadPosts();

})();
