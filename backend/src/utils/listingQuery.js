import { escapeRegex, str, toNumberOrNull } from "./text.js";

// Turns ?q=&type=&area=&min=&max=&beds=&amenity=&sort= into a MongoDB filter + sort.
// Same rules as Nyumba.filterListings() in the frontend. Pure, so it is unit tested.
export function buildListingQuery(query = {}) {
  const filter = {};

  const q = str(query.q);
  if (q) {
    const pattern = new RegExp(escapeRegex(q), "i");
    filter.$or = [{ title: pattern }, { location: pattern }, { neighbourhood: pattern }];
  }

  const type = str(query.type);
  if (type) filter.category = type;

  const area = str(query.area);
  if (area) filter.neighbourhood = new RegExp("^" + escapeRegex(area) + "$", "i");

  const min = toNumberOrNull(str(query.min));
  const max = toNumberOrNull(str(query.max));
  if (min != null || max != null) {
    filter.rent = {};
    if (min != null) filter.rent.$gte = min;
    if (max != null) filter.rent.$lte = max;
  }

  const beds = str(query.beds);
  if (beds === "0") filter.bedrooms = 0;
  else if (["1", "2", "3"].includes(beds)) filter.bedrooms = Number(beds);
  else if (beds === "4") filter.bedrooms = { $gte: 4 };

  // ?amenity=Parking&amenity=Wi-Fi  or  ?amenity=Parking,Wi-Fi
  const raw = Array.isArray(query.amenity) ? query.amenity : [query.amenity];
  const amenities = raw
    .flatMap((value) => str(value).split(","))
    .map((value) => value.trim())
    .filter(Boolean);
  if (amenities.length) filter.amenities = { $all: amenities };

  const sort = str(query.sort) === "lowest" ? { rent: 1, _id: -1 } : { createdAt: -1, _id: -1 };

  return { filter, sort };
}

export function readPagination(query = {}, defaults = { page: 1, limit: 12, maxLimit: 50 }) {
  const page = Math.max(1, parseInt(str(query.page), 10) || defaults.page);
  const limit = Math.min(defaults.maxLimit, Math.max(1, parseInt(str(query.limit), 10) || defaults.limit));
  return { page, limit, skip: (page - 1) * limit };
}
