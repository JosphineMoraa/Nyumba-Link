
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

  function personName(value) {
    if (typeof value === "string" && value.trim()) return value;

    if (value && typeof value.name === "string" && value.name.trim()) {
      return value.name;
    }

    return "NyumbaLink";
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
            Nyumba.esc(personName(reply.author)) + " · " +
            Nyumba.esc(Nyumba.formatDate(reply.createdAt)) +
            '</p><p>' + Nyumba.escText(reply.body) +
            '</p></article>';
        }).join("");

        return '<article class="comment">' +
          '<p class="comment-meta">' +
          Nyumba.esc(personName(comment.author)) + " · " +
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
        Nyumba.esc(personName(post.author)) + " · " +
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

  function localPosts() {
    return typeof Nyumba.posts === "function" ? Nyumba.posts() : [];
  }

  function showLocalFeed(note) {
    const posts = Nyumba.visiblePosts(localPosts());
    render(posts);

    if (posts.length) {
      Nyumba.showBanner(message, "note", note);
    } else {
      showError("Could not connect to the community blog.");
    }
  }

  async function loadPosts() {
    if (!feed) return;

    feed.innerHTML = "<p>Loading community posts...</p>";

    try {
      const result = await NyumbaApi.posts({ limit: 50 });

      if (!result || result.ok === false) {
        showLocalFeed("Showing community posts saved in this browser. The blog server did not respond.");
        return;
      }

      const remote = getArray(result, "posts");
      render(Nyumba.visiblePosts(remote.length ? remote : localPosts()));
    } catch (error) {
      showLocalFeed("Showing community posts saved in this browser. The blog server did not respond.");
    }
  }

  if (form) {
    form.addEventListener("submit", async function (event) {
      event.preventDefault();

      if (!form.reportValidity()) return;

      const user = Nyumba.currentUser();

      if (!user) {
        showError("Sign in before creating a post.");
        return;
      }

      const submit = form.querySelector("[type='submit']");
      if (submit) submit.disabled = true;

      const fields = {
        type: Nyumba.field(form, "type").value,
        title: Nyumba.field(form, "title").value.trim(),
        body: Nyumba.field(form, "body").value.trim()
      };

      try {
        let published = null;
        let onDevice = false;

        if (NyumbaApi.isSignedIn()) {
          const result = await NyumbaApi.addPost(fields);

          if (result && result.ok) {
            published = result.post || {
              id: "echo-" + Date.now(),
              userId: user.id || user._id || "",
              author: user.name,
              type: fields.type,
              title: fields.title,
              body: fields.body,
              createdAt: new Date().toISOString(),
              comments: []
            };
          } else if (result && (result.status === 400 || result.status === 409)) {
            showError(result.error || "Could not publish your post.");
            return;
          }
        }

        if (!published) {
          const saved = Nyumba.addPost(fields, user);

          if (!saved.ok) {
            showError(saved.error);
            return;
          }

          published = saved.post;
          onDevice = true;
        }

        Nyumba.rememberPost(published);
        form.reset();
        showSuccess(onDevice
          ? "Your post is listed below. It is saved on this device."
          : "Your post is on the blog.");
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

      const user = Nyumba.currentUser();

      if (!user) {
        showError("Sign in before commenting or replying.");
        return;
      }

      const submit = active.querySelector("[type='submit']");
      if (submit) submit.disabled = true;

      const body = active.querySelector("textarea").value.trim();

      try {
        const postId = commentForm
          ? commentForm.getAttribute("data-comment")
          : replyForm.getAttribute("data-post");
        let sent = false;

        if (NyumbaApi.isSignedIn()) {
          const result = commentForm
            ? await NyumbaApi.addComment(postId, body)
            : await NyumbaApi.addReply(postId, replyForm.getAttribute("data-reply"), body);

          if (result && result.ok) {
            sent = true;
            showSuccess(commentForm ? "Comment added." : "Reply added.");
            await loadPosts();
          } else if (result && result.status && result.status !== 404) {
            showError(result.error || "Your response could not be submitted. Try again.");
            return;
          }
        }

        if (sent) return;

        const saved = commentForm
          ? Nyumba.addComment(postId, body, user)
          : Nyumba.addReply(
            postId,
            replyForm.getAttribute("data-reply"),
            body,
            user
          );

        if (!saved.ok) {
          showError(saved.error);
          return;
        }

        if (typeof Nyumba.postById === "function") {
          Nyumba.rememberPost(Nyumba.postById(postId));
        }

        showSuccess(commentForm ? "Comment added on this device." : "Reply added on this device.");
        showLocalFeed("Showing community posts saved in this browser.");
      } catch (error) {
        showError("Your response could not be submitted. Try again.");
      } finally {
        if (submit) submit.disabled = false;
      }
    });
  }

  loadPosts();
})();
