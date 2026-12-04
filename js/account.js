// Kevin: Display relevant user activity, such as submitted listings and reviews.
"use strict";

(function () {
  const auth = document.getElementById("auth-panels");
  const profile = document.getElementById("profile");
  const registerForm = document.getElementById("register-form");
  const loginForm = document.getElementById("login-form");
  const message = document.getElementById("auth-message");
  const title = document.getElementById("account-title");
  const lede = document.getElementById("account-lede");
  const roleHelp = document.getElementById("role-help");
  const roleCopy = {
    "House hunter": "House hunters browse categories, open a home and leave a review.",
    "Landlord / agent": "Landlords and agents post vacant houses and update availability.",
    "Community member": "Community members ask questions, share neighbourhood notes and reply on the blog."
  };

  function shield(form) {
    Array.prototype.forEach.call(form.querySelectorAll("input"), function (field) {
      field.setAttribute("readonly", "readonly");
      field.addEventListener("focus", function () {
        field.removeAttribute("readonly");
      });
    });
  }

  function clearForm(form) {
    form.reset();
    Array.prototype.forEach.call(form.querySelectorAll("input"), function (field) {
      field.value = "";
      field.setAttribute("readonly", "readonly");
    });
  }

  shield(loginForm);
  shield(registerForm);

  function render() {
    const user = Nyumba.currentUser();
    if (!user) {
      auth.hidden = false;
      profile.hidden = true;
      title.textContent = "Sign in";
      lede.textContent = "Sign in first. A house hunter goes to categories. A landlord or agent goes to list a property. A community member goes to the blog.";
      return;
    }
    auth.hidden = true;
    profile.hidden = false;
    title.textContent = user.name;
    lede.textContent = roleCopy[user.accountType] || "";
    document.getElementById("profile-type").textContent = user.accountType;
    document.getElementById("profile-name").textContent = user.name;
    document.getElementById("profile-list-note").textContent = roleCopy[user.accountType] || "";
    const listings = Nyumba.listingsFor(user.id);
    const reviews = Nyumba.reviewsFor(user.id);
    document.getElementById("my-listings").innerHTML = listings.length
      ? listings.map(function (listing) {
        return "<article class=\"activity-card panel\"><div><a href=\"property.html?id=" + Nyumba.esc(listing.id) + "\">" + Nyumba.esc(listing.title) + "</a><p class=\"card-meta\">" + Nyumba.esc(listing.status) + " · " + Nyumba.money(listing.rent) + "</p></div><a href=\"list-property.html?edit=" + Nyumba.esc(listing.id) + "\">Edit</a></article>";
      }).join("")
      : "<p>You have not posted a listing yet.</p>";
    document.getElementById("my-reviews").innerHTML = reviews.length
      ? reviews.map(function (review) {
        const listing = Nyumba.listingById(review.listingId);
        const heading = listing ? listing.title : "A removed listing";
        return "<article class=\"activity-card panel\"><div><a href=\"property.html?id=" + Nyumba.esc(review.listingId) + "\">" + Nyumba.esc(heading) + "</a><p class=\"card-meta\">" + (review.recommend ? "Recommends" : "Does not recommend") + " · " + Nyumba.esc(Nyumba.formatDate(review.createdAt)) + (review.reported ? " · Reported" : "") + "</p></div></article>";
      }).join("")
      : "<p>You have not written a review yet.</p>";
  }

  document.getElementById("account-type").addEventListener("change", function (event) {
    roleHelp.textContent = roleCopy[event.target.value] || "House hunters browse categories and review homes. Landlords and agents list vacant houses. Community members ask questions and share neighbourhood notes on the blog.";
  });

  registerForm.addEventListener("submit", function (event) {
    event.preventDefault();
    if (!registerForm.reportValidity()) return;
    if (Nyumba.field(registerForm, "password").value !== Nyumba.field(registerForm, "confirm").value) {
      Nyumba.showBanner(message, "bad", "The two passwords do not match.");
      return;
    }
    const result = Nyumba.register({
      name: Nyumba.field(registerForm, "name").value,
      email: Nyumba.field(registerForm, "email").value,
      phone: Nyumba.field(registerForm, "phone").value,
      accountType: Nyumba.field(registerForm, "accountType").value,
      password: Nyumba.field(registerForm, "password").value
    });
    if (!result.ok) {
      Nyumba.showBanner(message, "bad", result.error);
      return;
    }
    clearForm(registerForm);
    location.replace(Nyumba.destination(result.user));
  });

  loginForm.addEventListener("submit", function (event) {
    event.preventDefault();
    if (!loginForm.reportValidity()) return;
    const result = Nyumba.login(Nyumba.field(loginForm, "email").value, Nyumba.field(loginForm, "password").value);
    if (!result.ok) {
      Nyumba.showBanner(message, "bad", result.error);
      return;
    }
    clearForm(loginForm);
    location.replace(Nyumba.destination(result.user));
  });

  document.getElementById("logout").addEventListener("click", function () {
    Nyumba.logout();
    clearForm(loginForm);
    clearForm(registerForm);
    Nyumba.mountChrome();
    Nyumba.showBanner(message, "ok", "You are signed out.");
    render();
  });

  document.getElementById("reset-demo").addEventListener("click", function () {
    Nyumba.resetDemo();
    clearForm(loginForm);
    clearForm(registerForm);
    Nyumba.mountChrome();
    Nyumba.showBanner(message, "ok", "Starter homes and posts are restored. Sign in again with your own account.");
    render();
  });

  render();
})();
