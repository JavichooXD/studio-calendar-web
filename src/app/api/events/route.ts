import { NextRequest, NextResponse } from "next/server";
import {
  channels,
  ensureChannelExists,
  ensureEpisodeExists,
  episodes,
  getDb,
  publications,
  quotaSnapshots,
} from "@/db";
import type { WebhookEventBody } from "@/lib/types";

function parseNullableDate(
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

export async function POST(request: NextRequest) {
  const expectedSecret = process.env.STUDIO_WEBHOOK_SECRET;
  const providedSecret = request.headers.get("x-studio-secret");
  if (!expectedSecret || providedSecret !== expectedSecret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: WebhookEventBody;
  try {
    body = (await request.json()) as WebhookEventBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body || typeof body !== "object" || !("type" in body) || !("payload" in body)) {
    return NextResponse.json(
      { error: "Missing 'type' or 'payload'" },
      { status: 400 }
    );
  }

  try {
    const db = getDb();
    const now = new Date();

    switch (body.type) {
      case "channel_upsert": {
        const p = body.payload;
        if (!p?.slug || !p?.name || !p?.studioCode) {
          return NextResponse.json(
            { error: "channel_upsert requires slug, name, studioCode" },
            { status: 400 }
          );
        }

        const updateSet: {
          name: string;
          studioCode: string;
          colorHex?: string;
          platforms?: typeof channels.$inferInsert.platforms;
        } = {
          name: p.name,
          studioCode: p.studioCode,
        };
        if (p.colorHex !== undefined) updateSet.colorHex = p.colorHex;
        if (p.platforms !== undefined) updateSet.platforms = p.platforms;

        const [row] = await db
          .insert(channels)
          .values({
            slug: p.slug,
            name: p.name,
            studioCode: p.studioCode,
            colorHex: p.colorHex ?? "#38BDF8",
            platforms: p.platforms ?? [
              "youtube",
              "facebook",
              "instagram",
              "tiktok",
            ],
          })
          .onConflictDoUpdate({
            target: channels.slug,
            set: updateSet,
          })
          .returning({ id: channels.id, slug: channels.slug });

        return NextResponse.json({ ok: true, type: body.type, record: row });
      }

      case "episode_upsert": {
        const p = body.payload;
        if (!p?.channelSlug || !p?.episodeSlug || !p?.title || !p?.format) {
          return NextResponse.json(
            {
              error:
                "episode_upsert requires channelSlug, episodeSlug, title, format",
            },
            { status: 400 }
          );
        }

        await ensureChannelExists(db, p.channelSlug);

        const updateSet: Partial<typeof episodes.$inferInsert> = {
          channelSlug: p.channelSlug,
          title: p.title,
          format: p.format,
          updatedAt: now,
        };
        if (p.voiceEngine !== undefined) updateSet.voiceEngine = p.voiceEngine;
        if (p.localPath !== undefined) updateSet.localPath = p.localPath;
        if (p.stage !== undefined) updateSet.stage = p.stage;
        if (p.notes !== undefined) updateSet.notes = p.notes;

        const [row] = await db
          .insert(episodes)
          .values({
            channelSlug: p.channelSlug,
            episodeSlug: p.episodeSlug,
            title: p.title,
            format: p.format,
            voiceEngine: p.voiceEngine ?? "",
            localPath: p.localPath ?? "",
            stage: p.stage ?? "PLANNED",
            notes: p.notes ?? "",
            updatedAt: now,
          })
          .onConflictDoUpdate({
            target: episodes.episodeSlug,
            set: updateSet,
          })
          .returning({
            id: episodes.id,
            episodeSlug: episodes.episodeSlug,
          });

        return NextResponse.json({ ok: true, type: body.type, record: row });
      }

      case "publication_upsert": {
        const p = body.payload;
        if (
          !p?.episodeSlug ||
          !p?.channelSlug ||
          !p?.platform ||
          !p?.title ||
          !p?.status
        ) {
          return NextResponse.json(
            {
              error:
                "publication_upsert requires episodeSlug, channelSlug, platform, title, status",
            },
            { status: 400 }
          );
        }

        let scheduledAt: Date | null | undefined;
        let publishedAt: Date | null | undefined;
        let verifiedAt: Date | null | undefined;
        try {
          scheduledAt = parseNullableDate(p.scheduledAt, "scheduledAt");
          publishedAt = parseNullableDate(p.publishedAt, "publishedAt");
          verifiedAt = parseNullableDate(p.verifiedAt, "verifiedAt");
        } catch (err) {
          return NextResponse.json(
            { error: err instanceof Error ? err.message : "Invalid timestamp" },
            { status: 400 }
          );
        }

        await ensureChannelExists(db, p.channelSlug);
        await ensureEpisodeExists(db, {
          channelSlug: p.channelSlug,
          episodeSlug: p.episodeSlug,
          title: p.title,
          format: p.format ?? "9:16",
        });

        const updateSet: Partial<typeof publications.$inferInsert> = {
          channelSlug: p.channelSlug,
          title: p.title,
          status: p.status,
          updatedAt: now,
        };
        if (p.format !== undefined) updateSet.format = p.format;
        if (p.caption !== undefined) updateSet.caption = p.caption;
        if (scheduledAt !== undefined) updateSet.scheduledAt = scheduledAt;
        if (publishedAt !== undefined) updateSet.publishedAt = publishedAt;
        if (verifiedAt !== undefined) updateSet.verifiedAt = verifiedAt;
        if (p.externalId !== undefined) {
          updateSet.externalId = p.externalId || null;
        }
        if (p.permalink !== undefined) updateSet.permalink = p.permalink;
        if (p.thumbnailUrl !== undefined) updateSet.thumbnailUrl = p.thumbnailUrl;
        if (p.errorMessage !== undefined) updateSet.errorMessage = p.errorMessage;

        const [row] = await db
          .insert(publications)
          .values({
            episodeSlug: p.episodeSlug,
            channelSlug: p.channelSlug,
            platform: p.platform,
            format: p.format ?? "9:16",
            title: p.title,
            caption: p.caption ?? "",
            status: p.status,
            scheduledAt: scheduledAt ?? null,
            publishedAt: publishedAt ?? null,
            verifiedAt: verifiedAt ?? null,
            externalId: p.externalId || null,
            permalink: p.permalink ?? null,
            thumbnailUrl: p.thumbnailUrl ?? null,
            errorMessage: p.errorMessage ?? null,
            updatedAt: now,
          })
          .onConflictDoUpdate({
            target: [publications.episodeSlug, publications.platform],
            set: updateSet,
          })
          .returning({
            id: publications.id,
            episodeSlug: publications.episodeSlug,
            platform: publications.platform,
          });

        return NextResponse.json({ ok: true, type: body.type, record: row });
      }

      case "quota_update": {
        const p = body.payload;
        if (!p?.dateKey) {
          return NextResponse.json(
            { error: "quota_update requires dateKey" },
            { status: 400 }
          );
        }

        const updateSet: Partial<typeof quotaSnapshots.$inferInsert> = {
          updatedAt: now,
        };
        if (p.youtubeUsedUnits !== undefined) {
          updateSet.youtubeUsedUnits = p.youtubeUsedUnits;
        }
        if (p.youtubeDailyLimit !== undefined) {
          updateSet.youtubeDailyLimit = p.youtubeDailyLimit;
        }
        if (p.geminiTtsCalls !== undefined) {
          updateSet.geminiTtsCalls = p.geminiTtsCalls;
        }
        if (p.geminiTtsChars !== undefined) {
          updateSet.geminiTtsChars = p.geminiTtsChars;
        }

        const [row] = await db
          .insert(quotaSnapshots)
          .values({
            dateKey: p.dateKey,
            youtubeUsedUnits: p.youtubeUsedUnits ?? 0,
            youtubeDailyLimit: p.youtubeDailyLimit ?? 10000,
            geminiTtsCalls: p.geminiTtsCalls ?? 0,
            geminiTtsChars: p.geminiTtsChars ?? 0,
            updatedAt: now,
          })
          .onConflictDoUpdate({
            target: quotaSnapshots.dateKey,
            set: updateSet,
          })
          .returning({
            id: quotaSnapshots.id,
            dateKey: quotaSnapshots.dateKey,
          });

        return NextResponse.json({ ok: true, type: body.type, record: row });
      }

      default:
        return NextResponse.json(
          { error: "Unsupported event type" },
          { status: 400 }
        );
    }
  } catch (err) {
    console.error(
      "POST /api/events failed:",
      err instanceof Error ? err.message : String(err)
    );
    return NextResponse.json(
      { error: "Failed to process webhook event" },
      { status: 500 }
    );
  }
}
