import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import {
  episodes,
  getDb,
  publications,
  toEpisodeDTO,
  toPublicationDTO,
} from "@/db";
import type { PublicationStatus } from "@/lib/types";

interface PatchPublicationBody {
  title?: string;
  caption?: string;
  status?: PublicationStatus;
  scheduledAt?: string | null;
  publishedAt?: string | null;
  permalink?: string | null;
  thumbnailUrl?: string | null;
  errorMessage?: string | null;
  notes?: string;
}

function parsePatchDate(
  value: string | null | undefined,
  fieldName: string
): Date | null | undefined {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`Invalid ISO timestamp for '${fieldName}'`);
  }
  return parsed;
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const requiredPin = process.env.DASHBOARD_PIN;
  if (requiredPin) {
    const providedPin = request.headers.get("x-dashboard-pin");
    if (providedPin !== requiredPin) {
      return NextResponse.json(
        { error: "Invalid or missing dashboard PIN" },
        { status: 401 }
      );
    }
  }

  const { id } = await context.params;
  const pubId = Number.parseInt(id, 10);
  if (!Number.isInteger(pubId) || pubId <= 0) {
    return NextResponse.json(
      { error: "Invalid publication id" },
      { status: 400 }
    );
  }

  let body: PatchPublicationBody;
  try {
    body = (await request.json()) as PatchPublicationBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  let scheduledAt: Date | null | undefined;
  let publishedAt: Date | null | undefined;
  try {
    scheduledAt = parsePatchDate(body.scheduledAt, "scheduledAt");
    publishedAt = parsePatchDate(body.publishedAt, "publishedAt");
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid timestamp" },
      { status: 400 }
    );
  }

  try {
    const db = getDb();
    const now = new Date();

    const [existing] = await db
      .select()
      .from(publications)
      .where(eq(publications.id, pubId))
      .limit(1);

    if (!existing) {
      return NextResponse.json(
        { error: "Publication not found" },
        { status: 404 }
      );
    }

    const updateSet: Partial<typeof publications.$inferInsert> = {
      updatedAt: now,
    };

    if (body.title !== undefined) updateSet.title = body.title;
    if (body.caption !== undefined) updateSet.caption = body.caption;
    if (body.status !== undefined) updateSet.status = body.status;
    if (scheduledAt !== undefined) updateSet.scheduledAt = scheduledAt;
    if (publishedAt !== undefined) {
      updateSet.publishedAt = publishedAt;
    } else if (body.status === "PUBLISHED" && !existing.publishedAt) {
      updateSet.publishedAt = now;
    }
    if (body.permalink !== undefined) updateSet.permalink = body.permalink;
    if (body.thumbnailUrl !== undefined) {
      updateSet.thumbnailUrl = body.thumbnailUrl;
    }
    if (body.errorMessage !== undefined) {
      updateSet.errorMessage = body.errorMessage;
    }

    const [updated] = await db
      .update(publications)
      .set(updateSet)
      .where(eq(publications.id, pubId))
      .returning();

    if (body.notes !== undefined) {
      await db
        .update(episodes)
        .set({ notes: body.notes, updatedAt: now })
        .where(eq(episodes.episodeSlug, updated.episodeSlug));
    }

    const [episodeRow] = await db
      .select()
      .from(episodes)
      .where(eq(episodes.episodeSlug, updated.episodeSlug))
      .limit(1);

    const episodeDto = episodeRow ? toEpisodeDTO(episodeRow) : null;
    return NextResponse.json({
      publication: toPublicationDTO(updated, episodeDto, now),
    });
  } catch (err) {
    console.error(
      "PATCH /api/publications/[id] failed:",
      err instanceof Error ? err.message : String(err)
    );
    return NextResponse.json(
      { error: "Failed to update publication" },
      { status: 500 }
    );
  }
}
