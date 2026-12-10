import { getDb, channels } from "./index";
import type { Platform } from "../lib/types";

const INITIAL_CHANNELS: Array<{
  slug: string;
  name: string;
  studioCode: string;
  colorHex: string;
  platforms: Platform[];
}> = [
  {
    slug: "cronica_profunda",
    name: "Crónica Profunda",
    studioCode: "08_Documentary_2D_Cronicas",
    colorHex: "#38BDF8",
    platforms: ["youtube", "facebook", "instagram", "tiktok"],
  },
  {
    slug: "humanos_de_palo",
    name: "Humanos de Palo",
    studioCode: "01_Stickman_HumanosDePalo",
    colorHex: "#F59E0B",
    platforms: ["youtube", "facebook", "tiktok"],
  },
];

async function seed() {
  const db = getDb();

  for (const ch of INITIAL_CHANNELS) {
    await db
      .insert(channels)
      .values(ch)
      .onConflictDoUpdate({
        target: channels.slug,
        set: {
          name: ch.name,
          studioCode: ch.studioCode,
          colorHex: ch.colorHex,
          platforms: ch.platforms,
        },
      });
  }

  console.log(`Seeded ${INITIAL_CHANNELS.length} channels successfully.`);
}

seed().catch((err) => {
  console.error("Failed to seed database:", err instanceof Error ? err.message : String(err));
  process.exit(1);
});
