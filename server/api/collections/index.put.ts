import { defineEventHandler, readBody, createError } from "h3";
import { updateCollection } from "~/server/utils/db";
import { broadcastEvent } from "~/server/utils/sse";

export default defineEventHandler(async (event) => {
  const body = (await readBody(event).catch(() => ({}))) || {};
  const id = typeof body.id === "string" ? body.id.trim() : "";

  if (!id) {
    throw createError({
      statusCode: 400,
      statusMessage: "Collection 'id' is required.",
    });
  }

  if (id === "all" || id === "uncategorized") {
    throw createError({
      statusCode: 400,
      statusMessage: `Cannot modify '${id}' collection.`,
    });
  }

  const name = typeof body.name === "string" ? body.name.trim() : undefined;
  if (name !== undefined && name.length > 100) {
    throw createError({
      statusCode: 400,
      statusMessage: "Collection 'name' must be 100 characters or fewer.",
    });
  }

  const icon = typeof body.icon === "string" ? body.icon.trim().slice(0, 32) : undefined;
  const color = typeof body.color === "string" ? body.color.trim().slice(0, 16) : undefined;
  const keywords = typeof body.keywords === "string" ? body.keywords.trim().slice(0, 1000) : undefined;

  try {
    const updated = updateCollection(id, {
      name,
      icon,
      color,
      keywords,
    });

    broadcastEvent("collection_updated", updated);

    return {
      status: "ok",
      collection: updated,
    };
  } catch (err: any) {
    if (err.statusCode) throw err;
    throw createError({
      statusCode: 400,
      statusMessage: err.message || "Failed to update collection",
    });
  }
});
