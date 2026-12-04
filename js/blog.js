
"use strict";

(function () {
  const feed = document.getElementById("feed");
  const form = document.getElementById("post-form");
  const message = document.getElementById("post-message");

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

  function getId(item) {
    return String(item.id || item._id || "");
  }

  function showError(error) {
    if (message) {
      Nyumba.showBanner(
        message,
        "bad",
        error || "Something went wrong. Please try again."
      );
    }
  }

  function showSuccess(text) {
    if (message) {
      Nyumba.showBanner(message, "ok", text);
    }
  }

  function render(posts) {
    if (!feed) return;

    posts = posts.slice().sort(function (a, b) {
      return new Date(b.createdAt) - new Date(a.createdAt);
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

      const comments = (post.comments || []).map(function (comment) {
        const commentId = getId(comment);

        const replies = (comment.replies || []).map(function (reply) {
          return '<article class="comment">' +
            '<p class="comment-meta">' +
            Nyumba.esc(reply.author) + " · " +
            Nyumba.esc(Nyumba.formatDate(reply.createdAt)) +
            '</p><p>' + Nyumba.escText(reply.body) +
            '</p></article>';
        }).join("");

        return '<article class="comment">' +
          '<p class="comment-meta">' +
          Nyumba.esc(comment.author) + " · " +
          Nyumba.esc(Nyumba.formatDate(comment.createdAt)) +
          '</p><p>' + Nyumba.escText(comment.body) +
          '</p>' +
          '<button class="btn ghost" type="button" data-reply-toggle="' +
          Nyumba.esc(commentId) + '">Reply</button>' +
          '<form class="inline-form" data-reply="' +
          Nyumba.esc(commentId) +
          '" data-post="' + Nyumba.esc(postId) +
          '" hidden>' +
          '<label class="field">Reply' +
          '<textarea name="body" required minlength="2" maxlength="600"></textarea>' +
          '</label>' +
          '<button class="btn small" type="submit">Post reply</button>' +
          '</form>' +
          '<div class="reply-list">' + replies + '</div>' +
          '</article>';
      }).join("");

      return '<article class="post-card" id="post-' +
        Nyumba.esc(postId) + '">' +
        '<p class="post-type">' + Nyumba.esc(post.type) + '</p>' +
        '<h2>' + Nyumba.esc(post.title) + '</h2>' +
        '<p class="post-meta">' +
        Nyumba.esc(post.author) + " · " +
        Nyumba.esc(Nyumba.formatDate(post.createdAt)) +
        '</p>' +
        '<p>' + Nyumba.escText(post.body) + '</p>' +
        '<h3>Comments</h3>' +
        (comments || "<p>No comments yet.</p>") +
        '<form class="inline-form" data-comment="' +
        Nyumba.esc(postId) + '">' +
        '<label class="field">Add a comment' +
        '<textarea name="body" required minlength="2" maxlength="600"></textarea>' +
        '</label>' +
        '<button class="btn small" type="submit">Comment</button>' +
        '</form>' +
        '</article>';
    }).join("");

    if (window.location.hash) {
      const target = document.querySelector(window.location.hash);
      if (target) target.scrollIntoView();
    }
  }

  async function loadPosts() {
    if (!feed) return;

    feed.innerHTML = "<p>Loading community posts...</p>";

    try {
      const result = await NyumbaApi.posts({ limit: 50 });

      if (!result.ok) {
        showError(result.error);
        feed.innerHTML =
          '<div class="empty-state"><h2>Unable to load posts</h2>' +
          '<p>Please refresh the page and try again.</p></div>';
        return;
      }

      const posts = getArray(result, "posts");
      render(posts);
    } catch (error) {
      showError("Could not connect to the community blog.");
      feed.innerHTML =
        '<div class="empty-state"><h2>Unable to load posts</h2>' +
        '<p>Please check your connection and try again.</p></div>';
    }
  }

  if (form) {
    form.addEventListener("submit", async function (event) {
      event.preventDefault();

      if (!form.reportValidity()) return;

      if (!NyumbaApi.isSignedIn()) {
        showError("Please sign in before creating a post.");
        return;
      }

      const submit = form.querySelector("[type='submit']");
      if (submit) submit.disabled = true;

      try {
        const result = await NyumbaApi.addPost({
          type: Nyumba.field(form, "type").value,
          title: Nyumba.field(form, "title").value.trim(),
          body: Nyumba.field(form, "body").value.trim()
        });

        if (!result.ok) {
          showError(result.error);
          return;
        }

        form.reset();
        showSuccess("Your post is on the blog.");

        await loadPosts();
      } catch (error) {
        showError("Could not publish your post. Please try again.");
      } finally {
        if (submit) submit.disabled = false;
      }
    });
  }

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

    feed.addEventListener("submit", async function (event) {
      const commentForm = event.target.closest("[data-comment]");
      const replyForm = event.target.closest("[data-reply]");

      if (!commentForm && !replyForm) return;

      event.preventDefault();

      const active = commentForm || replyForm;

      if (!active.reportValidity()) return;

      if (!NyumbaApi.isSignedIn()) {
        showError("Please sign in before commenting or replying.");
        return;
      }

      const submit = active.querySelector("[type='submit']");
      if (submit) submit.disabled = true;

      const body = active.querySelector("textarea").value.trim();

      try {
        let result;

        if (commentForm) {
          const postId = commentForm.getAttribute("data-comment");

          result = await NyumbaApi.addComment(postId, body);
        } else {
          const postId = replyForm.getAttribute("data-post");
          const commentId = replyForm.getAttribute("data-reply");

          result = await NyumbaApi.addReply(
            postId,
            commentId,
            body
          );
        }

        if (!result.ok) {
          showError(result.error);
          return;
        }

        showSuccess(
          commentForm ? "Comment added." : "Reply added."
        );

        await loadPosts();
      } catch (error) {
        showError("Your response could not be submitted. Try again.");
      } finally {
        if (submit) submit.disabled = false;
      }
    });
  }

  loadPosts();
})();
