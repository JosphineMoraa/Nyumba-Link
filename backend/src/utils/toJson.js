// Shape documents like the frontend's store.js: `id` instead of `_id`, no __v.
// That way listingCard(), the review list and the blog feed work without changes.
export function applyJsonTransform(schema, hide = []) {
  schema.set("toJSON", {
    virtuals: false,
    versionKey: false,
    transform(_doc, ret) {
      ret.id = String(ret._id);
      delete ret._id;
      hide.forEach((key) => delete ret[key]);
      return ret;
    }
  });
}
