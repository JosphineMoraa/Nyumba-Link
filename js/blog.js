// Belinda: Implement comments and replies on community posts.
// Belinda: Display posts with the contributor's name and publication date.
"use strict";

(function () {
  const feed = document.getElementById("feed");
  const form = document.getElementById("post-form");
  const message = document.getElementById("post-message");

  function render() {
    const posts = Nyumba.posts().slice().sort(function (a, b) {
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
    if (!posts.length) {
      feed.innerHTML = "<div class=\"empty-state\"><h2>No posts yet</h2><p>Be the first to share what a neighbourhood is like.</p></div>";
      return;
    }
    feed.innerHTML = posts.map(function (post) {
      const comments = (post.comments || []).map(function (comment) {
        const replies = (comment.replies || []).map(function (reply) {
          return "<article class=\"comment\"><p class=\"comment-meta\">" + Nyumba.esc(reply.author) + " · " + Nyumba.esc(Nyumba.formatDate(reply.createdAt)) + "</p><p>" + Nyumba.escText(reply.body) + "</p></article>";
        }).join("");
        return "<article class=\"comment\"><p class=\"comment-meta\">" + Nyumba.esc(comment.author) + " · " + Nyumba.esc(Nyumba.formatDate(comment.createdAt)) + "</p><p>" + Nyumba.escText(comment.body) + "</p><button class=\"btn ghost\" type=\"button\" data-reply-toggle=\"" + Nyumba.esc(comment.id) + "\">Reply</button><form class=\"inline-form\" data-reply=\"" + Nyumba.esc(comment.id) + "\" data-post=\"" + Nyumba.esc(post.id) + "\" hidden><label class=\"field\">Reply<textarea name=\"body\" required minlength=\"2\"></textarea></label><button class=\"btn small\" type=\"submit\">Post reply</button></form><div class=\"reply-list\">" + replies + "</div></article>";
      }).join("");
      return "<article class=\"post-card\" id=\"post-" + Nyumba.esc(post.id) + "\"><p class=\"post-type\">" + Nyumba.esc(post.type) + "</p><h2>" + Nyumba.esc(post.title) + "</h2><p class=\"post-meta\">" + Nyumba.esc(post.author) + " · " + Nyumba.esc(Nyumba.formatDate(post.createdAt)) + "</p><p>" + Nyumba.escText(post.body) + "</p><h3>Comments</h3>" + (comments || "<p>No comments yet.</p>") + "<form class=\"inline-form\" data-comment=\"" + Nyumba.esc(post.id) + "\"><label class=\"field\">Add a comment<textarea name=\"body\" required minlength=\"2\"></textarea></label><button class=\"btn small\" type=\"submit\">Comment</button></form></article>";
    }).join("");
    if (window.location.hash) {
      const target = document.querySelector(window.location.hash);
      if (target) target.scrollIntoView();
    }
  }

  if (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const result = Nyumba.addPost({
        type: Nyumba.field(form, "type").value,
        title: Nyumba.field(form, "title").value,
        body: Nyumba.field(form, "body").value
      }, Nyumba.currentUser());
      if (!result.ok) {
        Nyumba.showBanner(message, "bad", result.error);
        return;
      }
      form.reset();
      Nyumba.showBanner(message, "ok", "Your post is on the blog.");
      render();
    });
  }

  if (feed) {
    feed.addEventListener("click", function (event) {
      const button = event.target.closest("[data-reply-toggle]");
      if (!button) return;
      const replyForm = feed.querySelector("[data-reply='" + button.getAttribute("data-reply-toggle") + "']");
      if (!replyForm) return;
      replyForm.hidden = !replyForm.hidden;
      if (!replyForm.hidden) replyForm.querySelector("textarea").focus();
    });

    feed.addEventListener("submit", function (event) {
      const commentForm = event.target.closest("[data-comment]");
      const replyForm = event.target.closest("[data-reply]");
      if (!commentForm && !replyForm) return;
      event.preventDefault();
      const active = commentForm || replyForm;
      if (!active.reportValidity()) return;
      const text = active.body.value;
      const result = commentForm
        ? Nyumba.addComment(commentForm.getAttribute("data-comment"), text, Nyumba.currentUser())
        : Nyumba.addReply(replyForm.getAttribute("data-post"), replyForm.getAttribute("data-reply"), text, Nyumba.currentUser());
      if (!result.ok) {
        Nyumba.showBanner(message, "bad", result.error);
        return;
      }
      Nyumba.showBanner(message, "ok", commentForm ? "Comment added." : "Reply added.");
      render();
    });
  }

  render();
})();
