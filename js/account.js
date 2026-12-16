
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
    "House hunter": "House hunters browse vacant units, book a home and leave a review.",
    "Landlord / agent": "Landlords and agents post vacant houses and update availability.",
    "Community member": "Community members ask questions, share neighbourhood notes and reply on the blog."
  };

  function shield(form) {
    if (!form) return;

    Array.prototype.forEach.call(
      form.querySelectorAll("input"),
      function (field) {
        field.setAttribute("readonly", "readonly");

        field.addEventListener("focus", function () {
          field.removeAttribute("readonly");
        });
      }
    );
  }

  function clearForm(form) {
    if (!form) return;

    form.reset();

    Array.prototype.forEach.call(
      form.querySelectorAll("input"),
      function (field) {
        field.value = "";
        field.setAttribute("readonly", "readonly");
      }
    );
  }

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

  function getId(value) {
    if (!value) return "";
    return String(value._id || value.id || value);
  }

  function showError(error) {
    Nyumba.showBanner(
      message,
      "bad",
      error || "Something went wrong. Please try again."
    );
  }

  function setText(id, value) {
    const element = document.getElementById(id);
    if (element) element.textContent = value || "";
  }

  function renderListings(listings) {
    const container = document.getElementById("my-listings");
    if (!container) return;

    if (!listings.length) {
      container.innerHTML = "<p>You have not posted a listing yet.</p>";
      return;
    }

    container.innerHTML = listings.map(function (listing) {
      const id = getId(listing);
      return '<article class="activity-card panel">' +
        '<div><a href="property.html?id=' +
        encodeURIComponent(id) + '">' +
        Nyumba.esc(listing.title) +
        '</a><p class="card-meta">' +
        Nyumba.esc(listing.status) + " · " +
        Nyumba.money(listing.rent) +
        '</p></div><a href="list-property.html?edit=' +
        encodeURIComponent(id) + '">Edit</a></article>';
    }).join("");
  }

  function renderReviews(reviews) {
    const container = document.getElementById("my-reviews");
    if (!container) return;

    if (!reviews.length) {
      container.innerHTML = "<p>You have not written a review yet.</p>";
      return;
    }

    container.innerHTML = reviews.map(function (review) {
      const listingId = getId(review.listingId);
      const listingTitle =
        review.listingTitle ||
        (review.listing && review.listing.title) ||
        "View reviewed home";

      return '<article class="activity-card panel">' +
        '<div><a href="property.html?id=' +
        encodeURIComponent(listingId) + '">' +
        Nyumba.esc(listingTitle) +
        '</a><p class="card-meta">' +
        (review.recommend ? "Recommends" : "Does not recommend") +
        " · " +
        Nyumba.esc(Nyumba.formatDate(review.createdAt)) +
        (review.reported ? " · Reported" : "") +
        '</p></div></article>';
    }).join("");
  }

  async function render() {
    const user = await NyumbaApi.currentUser();

    if (!user) {
      if (auth) auth.hidden = false;
      if (profile) profile.hidden = true;

      if (title) title.textContent = "Sign in";

      if (lede) {
        lede.textContent =
          "You can browse vacant units without an account. Sign in to book a unit, leave a review, post a home, or write on the blog.";
      }

      return;
    }

    if (auth) auth.hidden = true;
    if (profile) profile.hidden = false;

    if (title) title.textContent = user.name;

    if (lede) {
      lede.textContent = roleCopy[user.accountType] || "";
    }

    setText("profile-type", user.accountType);
    setText("profile-name", user.name);
    setText(
      "profile-list-note",
      roleCopy[user.accountType] || ""
    );

    const [listingResult, reviewResult] = await Promise.all([
      NyumbaApi.myListings(),
      NyumbaApi.myReviews()
    ]);

    if (!listingResult.ok) {
      showError(listingResult.error);
    }

    if (!reviewResult.ok) {
      showError(reviewResult.error);
    }

    const listings = listingResult.ok
      ? getArray(listingResult, "listings")
      : [];

    const reviews = reviewResult.ok
      ? getArray(reviewResult, "reviews")
      : [];

    renderListings(listings);
    renderReviews(reviews);

    let bookings = Nyumba.bookingsFor(getId(user));
    const bookingResult = await NyumbaApi.myBookings();

    if (bookingResult && bookingResult.ok && Array.isArray(bookingResult.bookings) && bookingResult.bookings.length) {
      bookings = bookingResult.bookings;
    }

    renderBookings(bookings);
  }

  function renderBookings(rows) {
    const container = document.getElementById("my-bookings");
    if (!container) return;

    if (!rows.length) {
      container.innerHTML = "<p>You have not asked to book a unit yet.</p>";
      return;
    }

    container.innerHTML = rows.map(function (booking) {
      const listingId = getId(booking.listingId);
      const title = booking.listingTitle || "View unit";

      return '<article class="activity-card panel"><div><a href="property.html?id=' +
        encodeURIComponent(listingId) + '">' +
        Nyumba.esc(title) +
        '</a><p class="card-meta">Requested · move-in ' +
        Nyumba.esc(booking.moveIn || "") +
        "</p></div></article>";
    }).join("");
  }

  function afterSignIn(user) {
    const next = new URLSearchParams(window.location.search).get("next") || "";

    if (/^[a-z0-9-]+\.html(\?[a-zA-Z0-9._~%=&+-]*)?$/.test(next)) {
      if (next.indexOf("list-property.html") === 0 && Nyumba.roleKey(user) !== "landlord") {
        location.replace(Nyumba.destination(user));
        return;
      }

      location.replace(next);
      return;
    }

    location.replace(Nyumba.destination(user));
  }

  if (registerForm) {
    shield(registerForm);

    registerForm.addEventListener("submit", async function (event) {
      event.preventDefault();

      if (!registerForm.reportValidity()) return;

      const password = Nyumba.field(registerForm, "password").value;
      const confirm = Nyumba.field(registerForm, "confirm").value;

      if (password !== confirm) {
        showError("The two passwords do not match.");
        return;
      }

      const submit = registerForm.querySelector("[type='submit']");
      if (submit) submit.disabled = true;

      try {
        const result = await NyumbaApi.register({
          name: Nyumba.field(registerForm, "name").value.trim(),
          email: Nyumba.field(registerForm, "email").value.trim(),
          phone: Nyumba.field(registerForm, "phone").value.trim(),
          accountType: Nyumba.field(registerForm, "accountType").value,
          password: password
        });

        if (!result.ok) {
          showError(result.error);
          return;
        }

        clearForm(registerForm);

        afterSignIn(result.user);
      } catch (error) {
        showError("Registration failed. Please try again.");
      } finally {
        if (submit) submit.disabled = false;
      }
    });
  }

  if (loginForm) {
    shield(loginForm);

    loginForm.addEventListener("submit", async function (event) {
      event.preventDefault();

      if (!loginForm.reportValidity()) return;

      const submit = loginForm.querySelector("[type='submit']");
      if (submit) submit.disabled = true;

      try {
        const result = await NyumbaApi.login(
          Nyumba.field(loginForm, "email").value.trim(),
          Nyumba.field(loginForm, "password").value
        );

        if (!result.ok) {
          showError(result.error);
          return;
        }

        clearForm(loginForm);

        afterSignIn(result.user);
      } catch (error) {
        showError("Sign in failed. Please try again.");
      } finally {
        if (submit) submit.disabled = false;
      }
    });
  }

  const accountType = document.getElementById("account-type");

  if (accountType && roleHelp) {
    accountType.addEventListener("change", function (event) {
      roleHelp.textContent =
        roleCopy[event.target.value] ||
        "House hunters browse categories and review homes. Landlords and agents list vacant houses. Community members ask questions and share neighbourhood notes on the blog.";
    });
  }

  const logoutButton = document.getElementById("logout");

  if (logoutButton) {
    logoutButton.addEventListener("click", function () {
      NyumbaApi.logout();

      clearForm(loginForm);
      clearForm(registerForm);

      render();

      Nyumba.showBanner(message, "ok", "You are signed out.");
    });
  }

  // Demo reset is not available on the production backend.
  const resetButton = document.getElementById("reset-demo");

  if (resetButton) {
    resetButton.hidden = true;
  }

  render();
})();
