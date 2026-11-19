import { defineEventHandler, readBody, createError } from "h3";
import { createCollection } from "~/server/utils/db";
import { broadcastEvent } from "~/server/utils/sse";

export default defineEventHandler(async (event) => {
  const body = (await readBody(event).catch(() => ({}))) || {};
  const name = typeof body.name === "string" ? body.name.trim() : "";

  if (!name) {
    throw createError({
      statusCode: 400,
      statusMessage: "Collection 'name' is required.",
    });
  }

  if (name.length > 100) {
    throw createError({
      statusCode: 400,
      statusMessage: "Collection 'name' must be 100 characters or fewer.",
    });
  }

  const icon = typeof body.icon === "string" ? body.icon.trim().slice(0, 32) : undefined;
  const color = typeof body.color === "string" ? body.color.trim().slice(0, 16) : undefined;
  const keywords = typeof body.keywords === "string" ? body.keywords.trim().slice(0, 1000) : undefined;

  try {
    const created = createCollection({
      name,
      icon,
      color,
      keywords,
    });

    broadcastEvent("collection_created", created);

    return {
      status: "ok",
      collection: created,
    };
  } catch (err: any) {
    throw createError({
      statusCode: 400,
      statusMessage: err.message || "Failed to create collection",
    });
  }
});
