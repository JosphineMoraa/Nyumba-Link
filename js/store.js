"use strict";

const Nyumba = (function () {
  const KEY = "nyumbalink-v1";
  const CATEGORIES = ["Bedsitter", "Studio", "1 BR", "2 BR", "3 BR", "4 BR+", "Maisonette", "Bungalow"];
  const AMENITIES = ["Parking", "Water tank", "Borehole", "Security", "Wi-Fi", "Balcony", "Furnished"];
  const NEIGHBOURHOODS = ["Kahawa", "Karen", "Kasarani", "Kilimani", "Kitengela", "Rongai", "Ruaka", "South B", "Umoja", "Westlands"];

  function photo(id) {
    return "https://images.unsplash.com/" + id + "?auto=format&fit=crop&w=1200&q=70";
  }

  function seed() {
    return {
      sessionUserId: null,
      users: [
        {
          id: "usr-achieng",
          name: "Achieng Odhiambo",
          email: "landlord@nyumbalink.test",
          password: "landlord123",
          accountType: "Landlord / agent",
          phone: "0712 000 111"
        },
        {
          id: "usr-wanjiku",
          name: "Wanjiku Mwangi",
          email: "hunter@nyumbalink.test",
          password: "hunter123",
          accountType: "House hunter",
          phone: "0700 111 222"
        },
        {
          id: "usr-brian",
          name: "Brian Kamau",
          email: "member@nyumbalink.test",
          password: "member123",
          accountType: "Community member",
          phone: "0733 222 333"
        }
      ],
      listings: [
        {
          id: "lst-ruaka",
          ownerId: "usr-achieng",
          title: "One-bedroom with a balcony in Ruaka",
          description: "A bright one-bedroom close to the Ruaka stage and the expressway. The roof tank feeds the flat, and the balcony looks onto the court. The block is still filling up, so ask who manages repairs before you pay a deposit.",
          rent: 20000,
          location: "Ruaka town, near the stage",
          neighbourhood: "Ruaka",
          category: "1 BR",
          bedrooms: 1,
          bathrooms: 1,
          amenities: ["Water tank", "Balcony", "Security"],
          images: [photo("photo-1600585154340-be6161a56a0c"), photo("photo-1522708323590-d24dbb6b0267"), photo("photo-1564013799919-ab600027ffc6")],
          status: "Available",
          showContact: true,
          contactPhone: "0712 000 111",
          createdAt: "2026-11-28T09:00:00.000Z"
        },
        {
          id: "lst-kilimani",
          ownerId: "usr-achieng",
          title: "Furnished one-bedroom in Kilimani",
          description: "Furnished one-bedroom near the Argwings Kodhek shops. Visitors are signed in at the desk, fibre is already in the building, and the balcony faces the court. The rent is high for the size, which residents mention in their reviews.",
          rent: 32000,
          location: "Argwings Kodhek Road, Kilimani",
          neighbourhood: "Kilimani",
          category: "1 BR",
          bedrooms: 1,
          bathrooms: 1,
          amenities: ["Wi-Fi", "Security", "Balcony", "Furnished"],
          images: [photo("photo-1493809842364-78817add7ffb"), photo("photo-1560185007-cde436f6a4d0"), photo("photo-1545324418-cc1a3fa10c00")],
          status: "Available",
          showContact: true,
          contactPhone: "0712 000 111",
          createdAt: "2026-11-25T09:00:00.000Z"
        },
        {
          id: "lst-rongai",
          ownerId: "usr-brian",
          title: "Two-bedroom flat in a Rongai court",
          description: "Two-bedroom flat in a gated court off Magadi Road. There is parking for one car, a rooftop tank, and a guard at the gate. The walk to the stage is dusty in the dry months. Confirm the water schedule with someone who already lives there.",
          rent: 18000,
          location: "Magadi Road, Ongata Rongai",
          neighbourhood: "Rongai",
          category: "2 BR",
          bedrooms: 2,
          bathrooms: 1,
          amenities: ["Parking", "Water tank", "Security"],
          images: [photo("photo-1560448204-e02f11c3d0e2"), photo("photo-1536376072261-38c75010e6c9"), photo("photo-1600596542815-ffad4c1539a9")],
          status: "Available",
          showContact: true,
          contactPhone: "0733 222 333",
          createdAt: "2026-11-22T09:00:00.000Z"
        },
        {
          id: "lst-umoja",
          ownerId: "usr-achieng",
          title: "Sunny bedsitter near Umoja stage",
          description: "Ground-floor bedsitter a short walk from Umoja Innercore stage. A watchman covers the gate at night and the compound shares a rooftop tank. Residents say the water is strongest in the morning. Rent is paid to the caretaker.",
          rent: 8500,
          location: "Umoja Innercore, Embakasi",
          neighbourhood: "Umoja",
          category: "Bedsitter",
          bedrooms: 0,
          bathrooms: 1,
          amenities: ["Water tank", "Security"],
          images: [photo("photo-1502672260266-1c1ef2d93688"), photo("photo-1522708323590-d24dbb6b0267"), photo("photo-1460317442991-0ec209397118")],
          status: "Available",
          showContact: true,
          contactPhone: "0712 000 111",
          createdAt: "2026-11-20T09:00:00.000Z"
        },
        {
          id: "lst-kasarani",
          ownerId: "usr-brian",
          title: "Bedsitter behind the Kasarani shops",
          description: "Single room behind a row of shops in Kasarani. Parking is a shared yard. The landlord asks for one month deposit after a viewing, not before. Ask about the water days before you commit.",
          rent: 9000,
          location: "Kasarani, off Thika Road",
          neighbourhood: "Kasarani",
          category: "Bedsitter",
          bedrooms: 0,
          bathrooms: 1,
          amenities: ["Water tank", "Parking"],
          images: [photo("photo-1484154218962-a197022b5858"), photo("photo-1536376072261-38c75010e6c9"), photo("photo-1613490493576-7fde63acd811")],
          status: "Available",
          showContact: true,
          contactPhone: "0733 222 333",
          createdAt: "2026-11-18T09:00:00.000Z"
        },
        {
          id: "lst-karen",
          ownerId: "usr-achieng",
          title: "Three-bedroom cottage in Karen",
          description: "Three-bedroom cottage on a quiet lane in Karen, with a borehole, parking and a night guard. The rent reflects the address. Visit in the evening and time the drive from Ngong Road before you decide.",
          rent: 70000,
          location: "Karen, off Ngong Road",
          neighbourhood: "Karen",
          category: "3 BR",
          bedrooms: 3,
          bathrooms: 2,
          amenities: ["Parking", "Borehole", "Security", "Balcony"],
          images: [photo("photo-1600585154340-be6161a56a0c"), photo("photo-1560185007-cde436f6a4d0"), photo("photo-1600596542815-ffad4c1539a9")],
          status: "Available",
          showContact: true,
          contactPhone: "0712 000 111",
          createdAt: "2026-11-15T09:00:00.000Z"
        },
        {
          id: "lst-kahawa",
          ownerId: "usr-achieng",
          title: "Maisonette with a yard in Kahawa",
          description: "Three-bedroom maisonette in Kahawa with a small yard, borehole water and parking. Families on the court have stayed for years. Ask the agent what the service charge covers.",
          rent: 24000,
          location: "Kahawa West",
          neighbourhood: "Kahawa",
          category: "Maisonette",
          bedrooms: 3,
          bathrooms: 2,
          amenities: ["Parking", "Borehole", "Security"],
          images: [photo("photo-1493809842364-78817add7ffb"), photo("photo-1522708323590-d24dbb6b0267"), photo("photo-1545324418-cc1a3fa10c00")],
          status: "Available",
          showContact: true,
          contactPhone: "0712 000 111",
          createdAt: "2026-11-12T09:00:00.000Z"
        },
        {
          id: "lst-westlands",
          ownerId: "usr-brian",
          title: "Compact studio in Westlands",
          description: "Compact furnished studio in Westlands. It has Wi-Fi and a daytime guard. The home is marked taken so hunters can see how a filled listing looks. The contact stays visible for questions about the next vacancy.",
          rent: 27000,
          location: "Westlands, near the mall",
          neighbourhood: "Westlands",
          category: "Studio",
          bedrooms: 0,
          bathrooms: 1,
          amenities: ["Wi-Fi", "Furnished", "Security"],
          images: [photo("photo-1560448204-e02f11c3d0e2"), photo("photo-1536376072261-38c75010e6c9"), photo("photo-1564013799919-ab600027ffc6")],
          status: "Taken",
          showContact: true,
          contactPhone: "0733 222 333",
          createdAt: "2026-11-08T09:00:00.000Z"
        },
        {
          id: "lst-kitengela",
          ownerId: "usr-achieng",
          title: "Bungalow on an open compound in Kitengela",
          description: "Three-bedroom bungalow in Kitengela with parking and a tank. The compound opens to the road. Talk to neighbours about water deliveries in January. The lister has chosen not to publish a phone number on this page.",
          rent: 28000,
          location: "Kitengela town",
          neighbourhood: "Kitengela",
          category: "Bungalow",
          bedrooms: 3,
          bathrooms: 2,
          amenities: ["Parking", "Water tank"],
          images: [photo("photo-1502672260266-1c1ef2d93688"), photo("photo-1560185007-cde436f6a4d0"), photo("photo-1460317442991-0ec209397118")],
          status: "Available",
          showContact: false,
          contactPhone: "",
          createdAt: "2026-11-05T09:00:00.000Z"
        },
        {
          id: "lst-southb",
          ownerId: "usr-brian",
          title: "Four-bedroom apartment in South B",
          description: "Four-bedroom family apartment in South B, a short walk from the shops. The gate closes at 10pm, parking is inside, and a tank backs up the county water. Ask about the evening noise from the stage.",
          rent: 45000,
          location: "South B shopping centre",
          neighbourhood: "South B",
          category: "4 BR+",
          bedrooms: 4,
          bathrooms: 2,
          amenities: ["Parking", "Water tank", "Security"],
          images: [photo("photo-1484154218962-a197022b5858"), photo("photo-1522708323590-d24dbb6b0267"), photo("photo-1613490493576-7fde63acd811")],
          status: "Available",
          showContact: true,
          contactPhone: "0733 222 333",
          createdAt: "2026-11-03T09:00:00.000Z"
        }
      ],
      reviews: [
        {
          id: "rev-umoja",
          listingId: "lst-umoja",
          userId: "usr-wanjiku",
          author: "Wanjiku Mwangi",
          water: 3,
          security: 4,
          condition: 4,
          affordability: 5,
          recommend: true,
          explanation: "The room is simple and clean, and the rent is fair for Umoja Innercore.",
          neighbourhoodNote: "Water is best before 9am. The stage is noisy on Sundays, then the court settles.",
          reported: false,
          createdAt: "2026-11-21T15:00:00.000Z"
        },
        {
          id: "rev-rongai",
          listingId: "lst-rongai",
          userId: "usr-wanjiku",
          author: "Wanjiku Mwangi",
          water: 2,
          security: 4,
          condition: 3,
          affordability: 4,
          recommend: true,
          explanation: "I would send a friend here if they do not mind the dust on the way to the stage.",
          neighbourhoodNote: "The gate guard is present at night. The tank runs low on Thursdays.",
          reported: false,
          createdAt: "2026-11-23T15:00:00.000Z"
        },
        {
          id: "rev-kilimani",
          listingId: "lst-kilimani",
          userId: "usr-brian",
          author: "Brian Kamau",
          water: 5,
          security: 5,
          condition: 5,
          affordability: 2,
          recommend: false,
          explanation: "The flat is excellent, but I cannot recommend it to someone hunting on a tight budget.",
          neighbourhoodNote: "Shops are close and the street is well lit. Fibre was already connected at the viewing.",
          reported: false,
          createdAt: "2026-11-26T15:00:00.000Z"
        },
        {
          id: "rev-westlands",
          listingId: "lst-westlands",
          userId: "usr-wanjiku",
          author: "Wanjiku Mwangi",
          water: 4,
          security: 3,
          condition: 4,
          affordability: 3,
          recommend: true,
          explanation: "The studio was fine, though the block felt crowded when I visited.",
          neighbourhoodNote: "Security is daytime only. The street is busy until late.",
          reported: true,
          createdAt: "2026-11-09T15:00:00.000Z"
        }
      ],
      posts: [
        {
          id: "post-umoja-water",
          userId: "usr-brian",
          author: "Brian Kamau",
          type: "Question",
          title: "Is morning water the normal pattern in Umoja?",
          body: "I viewed a bedsitter near Umoja Innercore stage. The caretaker said the tank is shared and pressure is best early. Is that the whole estate, or only that court?",
          createdAt: "2026-11-19T08:30:00.000Z",
          comments: [
            {
              id: "c-umoja-1",
              userId: "usr-achieng",
              author: "Achieng Odhiambo",
              body: "Fill jerrycans early. The rooftop tank serves several rooms and it drops after breakfast.",
              createdAt: "2026-11-19T11:00:00.000Z",
              replies: [
                {
                  id: "r-umoja-1",
                  userId: "usr-wanjiku",
                  author: "Wanjiku Mwangi",
                  body: "That matches the viewing I did last week. I would still ask which day the bowser comes.",
                  createdAt: "2026-11-19T16:20:00.000Z"
                }
              ]
            }
          ]
        },
        {
          id: "post-kasarani-viewing",
          userId: "usr-wanjiku",
          author: "Wanjiku Mwangi",
          type: "Experience",
          title: "What I checked on a Kasarani viewing",
          body: "I looked at the bedsitter behind the shops. I checked the lock, the shared yard and whether they wanted money before I had seen the room. They only mentioned the deposit after the visit. I left to think about the water days.",
          createdAt: "2026-11-18T18:00:00.000Z",
          comments: [
            {
              id: "c-kasarani-1",
              userId: "usr-brian",
              author: "Brian Kamau",
              body: "Did they ask you to pay anything before you entered?",
              createdAt: "2026-11-18T19:10:00.000Z",
              replies: [
                {
                  id: "r-kasarani-1",
                  userId: "usr-wanjiku",
                  author: "Wanjiku Mwangi",
                  body: "No. The deposit came up after I had seen the room. I still did not pay on the spot.",
                  createdAt: "2026-11-18T19:40:00.000Z"
                }
              ]
            }
          ]
        },
        {
          id: "post-southb",
          userId: "usr-achieng",
          author: "Achieng Odhiambo",
          type: "Neighbourhood",
          title: "South B after dark",
          body: "The lane by the shopping centre is lit, and the apartment gate closes at 10pm. The stage is lively on Fridays. If you are viewing the four-bedroom, walk the route from the matatu once in the evening.",
          createdAt: "2026-11-11T20:00:00.000Z",
          comments: [
            {
              id: "c-southb-1",
              userId: "usr-brian",
              author: "Brian Kamau",
              body: "Is that the block with parking inside the gate?",
              createdAt: "2026-11-12T07:30:00.000Z",
              replies: [
                {
                  id: "r-southb-1",
                  userId: "usr-achieng",
                  author: "Achieng Odhiambo",
                  body: "Yes. The gate closes at 10pm and visitors are signed in after that.",
                  createdAt: "2026-11-12T08:05:00.000Z"
                }
              ]
            }
          ]
        },
        {
          id: "post-available",
          userId: "usr-achieng",
          author: "Achieng Odhiambo",
          type: "Available property",
          title: "Bedsitter in Umoja is open this month",
          body: "The sunny bedsitter near Umoja stage is still empty. Rent is KES 8,500 and the compound has a night watchman. Read the listing, then ask a resident about the morning water before you send a deposit.",
          createdAt: "2026-11-27T10:00:00.000Z",
          comments: []
        }
      ]
    };
  }

  function normalize(data) {
    const next = data && typeof data === "object" ? data : seed();
    next.users = Array.isArray(next.users) ? next.users : [];
    next.listings = Array.isArray(next.listings) ? next.listings : [];
    next.reviews = Array.isArray(next.reviews) ? next.reviews : [];
    next.posts = Array.isArray(next.posts) ? next.posts : [];
    next.sessionUserId = next.sessionUserId || null;
    return next;
  }

  function fillSeedPhotos(data) {
    const samples = {};
    seed().listings.forEach(function (item) {
      samples[item.id] = item.images;
    });
    let changed = false;
    (data.listings || []).forEach(function (item) {
      const sample = samples[item.id];
      if (!sample) return;
      const images = Array.isArray(item.images) ? item.images.filter(Boolean) : [];
      if (images.length >= 3) return;
      item.images = sample.slice();
      changed = true;
    });
    return changed;
  }

  function readState() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const data = normalize(JSON.parse(raw));
        if (fillSeedPhotos(data)) {
          try {
            localStorage.setItem(KEY, JSON.stringify(data));
          } catch (error) {
            /* The three photos still show on the page when storage is blocked. */
          }
        }
        return data;
      }
    } catch (error) {
      /* Reseed if saved data cannot be read. */
    }
    const fresh = seed();
    try {
      localStorage.setItem(KEY, JSON.stringify(fresh));
    } catch (error) {
      /* Keep the sample data in memory when storage is blocked. */
    }
    return fresh;
  }

  let state = readState();

  function commit() {
    const snapshot = localStorage.getItem(KEY);
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      return true;
    } catch (error) {
      try {
        state = snapshot ? normalize(JSON.parse(snapshot)) : seed();
      } catch (restoreError) {
        state = seed();
      }
      return false;
    }
  }

  function makeId(prefix) {
    return prefix + "-" + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
  }

  function publicUser(user) {
    if (!user) return null;
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      accountType: user.accountType,
      phone: user.phone || ""
    };
  }

function currentUser() {
  if (
    window.NyumbaApi &&
    typeof window.NyumbaApi.cachedUser === "function"
  ) {
    return window.NyumbaApi.cachedUser();
  }

  return publicUser(state.users.find(function (user) {
    return user.id === state.sessionUserId;
  }));
}
  function register(input) {
    const email = String(input.email || "").trim().toLowerCase();
    const name = String(input.name || "").trim();
    const password = String(input.password || "");
    const accountType = String(input.accountType || "");
    const allowed = ["House hunter", "Landlord / agent", "Community member"];
    if (name.length < 2) return { ok: false, error: "Enter the name you want on your posts." };
    if (!email.includes("@") || !email.includes(".")) return { ok: false, error: "Enter a valid email." };
    if (password.length < 6) return { ok: false, error: "Use a password of at least 6 characters." };
    if (allowed.indexOf(accountType) === -1) return { ok: false, error: "Choose an account type." };
    if (state.users.some(function (user) { return user.email.toLowerCase() === email; })) {
      return { ok: false, error: "That email is already registered. Sign in instead." };
    }
    const user = {
      id: makeId("usr"),
      name: name,
      email: email,
      password: password,
      accountType: accountType,
      phone: String(input.phone || "").trim()
    };
    state.users.push(user);
    state.sessionUserId = user.id;
    if (!commit()) return { ok: false, error: "This browser could not save the account." };
    return { ok: true, user: publicUser(user) };
  }

  function login(email, password) {
    const needle = String(email || "").trim().toLowerCase();
    const user = state.users.find(function (item) {
      return item.email.toLowerCase() === needle && item.password === String(password || "");
    });
    if (!user) return { ok: false, error: "No account matches that email and password." };
    state.sessionUserId = user.id;
    if (!commit()) return { ok: false, error: "This browser could not save the session." };
    return { ok: true, user: publicUser(user) };
  }

  function logout() {
    state.sessionUserId = null;
    commit();
  }

  function resetDemo() {
    try {
      localStorage.removeItem(KEY);
    } catch (error) {
      /* Fall through and reseed memory. */
    }
    state = readState();
  }

  function canList(user) {
    return user && user.accountType === "Landlord / agent";
  }

  function addListing(fields, user) {
    if (!user) return { ok: false, error: "Sign in before you list a home." };
    if (!canList(user)) {
      return { ok: false, error: "Only a landlord or agent can post a vacant house." };
    }
    const title = String(fields.title || "").trim();
    const description = String(fields.description || "").trim();
    const rent = Number(fields.rent);
    const location = String(fields.location || "").trim();
    const neighbourhood = String(fields.neighbourhood || "").trim();
    const category = String(fields.category || "").trim();
    const status = fields.status === "Taken" ? "Taken" : "Available";
    if (title.length < 4) return { ok: false, error: "Add a property title." };
    if (description.length < 20) return { ok: false, error: "Describe the home in at least a sentence." };
    if (!Number.isFinite(rent) || rent <= 0) return { ok: false, error: "Enter the monthly rent in Kenya shillings." };
    if (!location || !neighbourhood) return { ok: false, error: "Add the location and neighbourhood." };
    if (CATEGORIES.indexOf(category) === -1) return { ok: false, error: "Choose a category." };
    const showContact = Boolean(fields.showContact);
    const contactPhone = String(fields.contactPhone || "").trim();
    if (showContact && contactPhone.length < 7) {
      return { ok: false, error: "Add a phone number or leave contact hidden." };
    }
    const listing = {
      id: makeId("lst"),
      ownerId: user.id,
      title: title,
      description: description,
      rent: rent,
      location: location,
      neighbourhood: neighbourhood,
      category: category,
      bedrooms: Math.max(0, Number(fields.bedrooms) || 0),
      bathrooms: Math.max(0, Number(fields.bathrooms) || 0),
      amenities: Array.isArray(fields.amenities) ? fields.amenities.slice(0, 12) : [],
      images: Array.isArray(fields.images) ? fields.images.slice(0, 3) : [],
      status: status,
      showContact: showContact,
      contactPhone: showContact ? contactPhone : "",
      createdAt: new Date().toISOString()
    };
    state.listings.unshift(listing);
    if (!commit()) return { ok: false, error: "This browser could not store that listing. Try fewer or smaller photos." };
    return { ok: true, listing: listing };
  }

  function updateListing(id, changes, userId) {
    const listing = state.listings.find(function (item) { return item.id === id; });
    if (!listing) return { ok: false, error: "Listing not found." };
    if (listing.ownerId !== userId) return { ok: false, error: "You can only update your own listing." };
    const allowed = ["title", "description", "rent", "location", "neighbourhood", "category", "bedrooms", "bathrooms", "amenities", "images", "status", "showContact", "contactPhone"];
    allowed.forEach(function (key) {
      if (Object.prototype.hasOwnProperty.call(changes, key)) listing[key] = changes[key];
    });
    if (listing.status !== "Taken") listing.status = "Available";
    listing.showContact = Boolean(listing.showContact);
    if (!listing.showContact) listing.contactPhone = "";
    if (!commit()) return { ok: false, error: "This browser could not save the update. Try fewer or smaller photos." };
    return { ok: true, listing: listing };
  }

  function numberOrNull(value) {
    if (value === "" || value == null) return null;
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
  }

  function filterListings(listings, criteria) {
    const query = String((criteria && criteria.q) || "").trim().toLowerCase();
    const type = String((criteria && criteria.type) || "").trim();
    const area = String((criteria && criteria.area) || "").trim().toLowerCase();
    const min = numberOrNull(criteria && criteria.min);
    const max = numberOrNull(criteria && criteria.max);
    const beds = String((criteria && criteria.beds) || "");
    const amenities = (criteria && criteria.amenities) || [];
    const sort = (criteria && criteria.sort) || "newest";
    const result = listings.filter(function (item) {
      if (query) {
        const haystack = (item.title + " " + item.location + " " + item.neighbourhood).toLowerCase();
        if (haystack.indexOf(query) === -1) return false;
      }
      if (type && item.category !== type) return false;
      if (area && String(item.neighbourhood).toLowerCase() !== area) return false;
      if (min != null && item.rent < min) return false;
      if (max != null && item.rent > max) return false;
      if (beds === "0" && item.bedrooms !== 0) return false;
      if ((beds === "1" || beds === "2" || beds === "3") && String(item.bedrooms) !== beds) return false;
      if (beds === "4" && item.bedrooms < 4) return false;
      if (amenities.length && !amenities.every(function (name) { return item.amenities.indexOf(name) !== -1; })) return false;
      return true;
    });
    result.sort(function (a, b) {
      if (sort === "lowest") return a.rent - b.rent;
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
    return result;
  }

  function ratingFor(listingId) {
    const rows = state.reviews.filter(function (review) {
      return review.listingId === listingId && !review.reported;
    });
    if (!rows.length) return null;
    const keys = ["water", "security", "condition", "affordability"];
    const scores = {};
    keys.forEach(function (key) {
      scores[key] = rows.reduce(function (sum, review) { return sum + Number(review[key]); }, 0) / rows.length;
    });
    const average = keys.reduce(function (sum, key) { return sum + scores[key]; }, 0) / keys.length;
    return {
      average: average,
      count: rows.length,
      recommended: rows.filter(function (review) { return review.recommend; }).length,
      scores: scores
    };
  }

  function reportedCount(listingId) {
    return state.reviews.filter(function (review) {
      return review.listingId === listingId && review.reported;
    }).length;
  }

  function ownerOf(listing) {
    const owner = state.users.find(function (user) { return user.id === listing.ownerId; });
    if (!owner) return { name: "Lister", accountType: "Community member", email: "", phone: listing.contactPhone || "" };
    return publicUser(owner);
  }

  function addReview(fields, user) {
    if (!user) return { ok: false, error: "Sign in to review a home." };
    const listing = state.listings.find(function (item) { return item.id === fields.listingId; });
    if (!listing) return { ok: false, error: "That home is no longer listed." };
    if (listing.ownerId === user.id) return { ok: false, error: "You cannot review your own listing." };
    if (state.reviews.some(function (review) { return review.listingId === listing.id && review.userId === user.id; })) {
      return { ok: false, error: "You have already reviewed this home." };
    }
    const scores = ["water", "security", "condition", "affordability"].map(function (key) { return Number(fields[key]); });
    if (scores.some(function (score) { return !Number.isInteger(score) || score < 1 || score > 5; })) {
      return { ok: false, error: "Rate water, security, condition and affordability from 1 to 5." };
    }
    if (fields.recommend !== true && fields.recommend !== false) {
      return { ok: false, error: "Say whether you recommend this home." };
    }
    const explanation = String(fields.explanation || "").trim();
    const neighbourhoodNote = String(fields.neighbourhoodNote || "").trim();
    if (explanation.length < 8) return { ok: false, error: "Explain your recommendation." };
    if (neighbourhoodNote.length < 8) return { ok: false, error: "Add a note about the neighbourhood." };
    const review = {
      id: makeId("rev"),
      listingId: listing.id,
      userId: user.id,
      author: user.name,
      water: scores[0],
      security: scores[1],
      condition: scores[2],
      affordability: scores[3],
      recommend: fields.recommend,
      explanation: explanation,
      neighbourhoodNote: neighbourhoodNote,
      reported: false,
      createdAt: new Date().toISOString()
    };
    state.reviews.unshift(review);
    if (!commit()) return { ok: false, error: "This browser could not save the review." };
    return { ok: true, review: review };
  }

  function reportReview(reviewId, user) {
    if (!user) return { ok: false, error: "Sign in to report a review." };
    const review = state.reviews.find(function (item) { return item.id === reviewId; });
    if (!review) return { ok: false, error: "Review not found." };
    if (review.userId === user.id) return { ok: false, error: "You cannot report your own review." };
    review.reported = true;
    if (!commit()) return { ok: false, error: "This browser could not save the report." };
    return { ok: true };
  }

  function addPost(fields, user) {
    if (!user) return { ok: false, error: "Sign in to publish a post." };
    const allowed = ["Experience", "Available property", "Question", "Neighbourhood"];
    const type = String(fields.type || "");
    const title = String(fields.title || "").trim();
    const body = String(fields.body || "").trim();
    if (allowed.indexOf(type) === -1) return { ok: false, error: "Choose what kind of post this is." };
    if (title.length < 4) return { ok: false, error: "Add a title." };
    if (body.length < 12) return { ok: false, error: "Write a little more so neighbours can answer." };
    const post = {
      id: makeId("post"),
      userId: user.id,
      author: user.name,
      type: type,
      title: title,
      body: body,
      createdAt: new Date().toISOString(),
      comments: []
    };
    state.posts.unshift(post);
    if (!commit()) return { ok: false, error: "This browser could not save the post." };
    return { ok: true, post: post };
  }

  function addComment(postId, body, user) {
    if (!user) return { ok: false, error: "Sign in to comment." };
    const post = state.posts.find(function (item) { return item.id === postId; });
    if (!post) return { ok: false, error: "That post is no longer here." };
    const text = String(body || "").trim();
    if (text.length < 2) return { ok: false, error: "Write a comment first." };
    post.comments.push({
      id: makeId("c"),
      userId: user.id,
      author: user.name,
      body: text,
      createdAt: new Date().toISOString(),
      replies: []
    });
    if (!commit()) return { ok: false, error: "This browser could not save the comment." };
    return { ok: true };
  }

  function addReply(postId, commentId, body, user) {
    if (!user) return { ok: false, error: "Sign in to reply." };
    const post = state.posts.find(function (item) { return item.id === postId; });
    if (!post) return { ok: false, error: "That post is no longer here." };
    const comment = post.comments.find(function (item) { return item.id === commentId; });
    if (!comment) return { ok: false, error: "That comment is no longer here." };
    const text = String(body || "").trim();
    if (text.length < 2) return { ok: false, error: "Write a reply first." };
    comment.replies.push({
      id: makeId("r"),
      userId: user.id,
      author: user.name,
      body: text,
      createdAt: new Date().toISOString()
    });
    if (!commit()) return { ok: false, error: "This browser could not save the reply." };
    return { ok: true };
  }

  return {
    CATEGORIES: CATEGORIES,
    AMENITIES: AMENITIES,
    NEIGHBOURHOODS: NEIGHBOURHOODS,
    listings: function () { return state.listings; },
    posts: function () { return state.posts; },
    reviews: function () { return state.reviews; },
    currentUser: currentUser,
    register: register,
    login: login,
    logout: logout,
    resetDemo: resetDemo,
    addListing: addListing,
    updateListing: updateListing,
    filterListings: filterListings,
    ratingFor: ratingFor,
    reportedCount: reportedCount,
    ownerOf: ownerOf,
    addReview: addReview,
    reportReview: reportReview,
    addPost: addPost,
    addComment: addComment,
    addReply: addReply,
    listingsFor: function (userId) {
      return state.listings.filter(function (item) { return item.ownerId === userId; });
    },
    reviewsFor: function (userId) {
      return state.reviews.filter(function (item) { return item.userId === userId; });
    },
    listingById: function (id) {
      return state.listings.find(function (item) { return item.id === id; }) || null;
    },
    postById: function (id) {
      return state.posts.find(function (item) { return item.id === id; }) || null;
    }
  };
})();
