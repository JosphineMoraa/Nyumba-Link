import { ACCOUNT_TYPES, AMENITIES, CATEGORIES } from "../constants.js";

// Hand-written validation with the same messages as the frontend's store.js,
// so the UI shows identical errors whether data is saved locally or by the API.
const text = (value) => (typeof value === "string" ? value.trim() : "");

export function cleanRegistration(body = {}) {
  const fields = {
    name: text(body.name),
    email: text(body.email).toLowerCase(),
    password: typeof body.password === "string" ? body.password : "",
    accountType: text(body.accountType),
    phone: text(body.phone)
  };
  let error = null;
  if (fields.name.length < 2) error = "Enter the name you want on your posts.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) error = "Enter a valid email.";
  else if (fields.password.length < 6) error = "Use a password of at least 6 characters.";
  else if (fields.password.length > 72) error = "Use a password under 72 characters.";
  else if (!ACCOUNT_TYPES.includes(fields.accountType)) error = "Choose an account type.";
  else if (fields.phone.length > 20) error = "Use a phone number under 20 characters.";
  return { fields, error };
}

const safeImage = (src) =>
  typeof src === "string" && (src.startsWith("https://") || src.startsWith("http://") || src.startsWith("data:image/"));

// Accepts the raw request body and returns { fields, error }. Used for create and (after merging) update.
export function cleanListing(body = {}) {
  const showContact = body.showContact === true || body.showContact === "true";
  const contactPhone = text(body.contactPhone);
  const fields = {
    title: text(body.title),
    description: text(body.description),
    rent: Number(body.rent),
    location: text(body.location),
    neighbourhood: text(body.neighbourhood),
    category: text(body.category),
    bedrooms: Math.max(0, Number(body.bedrooms) || 0),
    bathrooms: Math.max(0, Number(body.bathrooms) || 0),
    amenities: (Array.isArray(body.amenities) ? body.amenities : []).filter((item) => AMENITIES.includes(item)).slice(0, 12),
    images: (Array.isArray(body.images) ? body.images : []).filter(safeImage).slice(0, 3),
    status: body.status === "Taken" ? "Taken" : "Available",
    showContact,
    contactPhone: showContact ? contactPhone : ""
  };
  let error = null;
  if (fields.title.length < 4) error = "Add a property title.";
  else if (fields.description.length < 20) error = "Describe the home in at least a sentence.";
  else if (!Number.isFinite(fields.rent) || fields.rent <= 0) error = "Enter the monthly rent in Kenya shillings.";
  else if (!fields.location || !fields.neighbourhood) error = "Add the location and neighbourhood.";
  else if (!CATEGORIES.includes(fields.category)) error = "Choose a category.";
  else if (showContact && contactPhone.length < 7) error = "Add a phone number or leave contact hidden.";
  return { fields, error };
}

export function cleanReview(body = {}) {
  const scores = ["water", "security", "condition", "affordability"].map((key) => Number(body[key]));
  const explanation = text(body.explanation);
  const neighbourhoodNote = text(body.neighbourhoodNote);
  let error = null;
  if (scores.some((score) => !Number.isInteger(score) || score < 1 || score > 5)) {
    error = "Rate water, security, condition and affordability from 1 to 5.";
  } else if (typeof body.recommend !== "boolean") error = "Say whether you recommend this home.";
  else if (explanation.length < 8) error = "Explain your recommendation.";
  else if (neighbourhoodNote.length < 8) error = "Add a note about the neighbourhood.";
  return {
    fields: {
      water: scores[0],
      security: scores[1],
      condition: scores[2],
      affordability: scores[3],
      recommend: body.recommend,
      explanation,
      neighbourhoodNote
    },
    error
  };
}

export function cleanShortText(value, min, message) {
  const body = text(value);
  return { body, error: body.length < min ? message : null };
}
