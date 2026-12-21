import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

// Reusable schemas (all optional / tolerant of blank Decap i18n stubs)

const optionalString = z.preprocess((value) => {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed;
}, z.string().min(1).optional());

const optionalUrl = z.preprocess((value) => {
  if (typeof value !== "string") return undefined;
  const url = value.trim();
  if (!url) return undefined;
  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}, z.string().url().optional());

/**
 * Normalizes YYYY-MM-DD strings, ISO timestamps, or Date objects
 * to UTC midnight (00:00:00.000Z) so en and ko entries never drift by a day.
 */
const normalizeToUtcDate = (value: unknown) => {
  if (value === "" || value === null || value === undefined) return undefined;

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return undefined;

    const ymdMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
    if (ymdMatch) {
      const [, y, m, d] = ymdMatch;
      return new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
    }
  }

  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return new Date(
      Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()),
    );
  }

  return undefined;
};

const optionalUtcDate = z.preprocess(normalizeToUtcDate, z.date().optional());

const optionalInt = z.preprocess((value) => {
  if (value === "" || value === null || value === undefined) return undefined;
  return value;
}, z.coerce.number().int().min(1).optional());

const stringList = z.preprocess(
  (value) => {
    if (!Array.isArray(value)) return [];
    return value
      .map((item) => (typeof item === "string" ? item.trim() : item))
      .filter((item) => item !== "");
  },
  z.array(z.string().min(1)).default([]),
);

// Shared glob options for multiple_folders i18n (en/* and ko/*)
const i18nGlob = (base: string) =>
  glob({
    pattern: "**/*.{md,mdx,mdoc}",
    base,
  });

// Posts
const posts = defineCollection({
  loader: i18nGlob("./src/content/posts"),
  schema: z.object({
    title: optionalString,
    excerpt: optionalString,
    publishDate: optionalUtcDate,
    coverImage: optionalString,
  }),
});

// Games
const gameLinkSchema = z.object({
  platform: optionalString,
  url: optionalUrl,
});

const games = defineCollection({
  loader: i18nGlob("./src/content/games"),
  schema: z.object({
    title: optionalString,
    description: optionalString,
    developer: optionalString,
    developerWebsite: optionalUrl,

    status: z
      .enum(["Prototype", "In Development", "Early Access", "Released"])
      .optional(),

    genre: optionalString,
    cover: optionalString,

    platforms: stringList,

    engine: optionalString,
    teamSize: optionalInt,

    links: z.array(gameLinkSchema).default([]),

    tags: stringList,

    media: z
      .array(
        z.discriminatedUnion("type", [
          z.object({
            type: z.literal("image"),
            src: optionalString,
          }),
          z.object({
            type: z.literal("youtube"),
            id: optionalString,
          }),
        ]),
      )
      .optional(),

    publishDate: optionalUtcDate,
    draft: z.boolean().default(false),
  }),
});

// Meetups
const meetups = defineCollection({
  loader: i18nGlob("./src/content/meetups"),
  schema: z.object({
    title: optionalString,
    date: optionalUtcDate,
    startTime: optionalString,
    endTime: optionalString,
    fee: optionalString,
    location: optionalString,
    address: optionalString,

    mapEmbedUrl: optionalUrl,
    registrationUrl: optionalUrl,

    cover: optionalString,
  }),
});

// Past Meetups
const pastMeetups = defineCollection({
  loader: i18nGlob("./src/content/past-meetups"),
  schema: z.object({
    title: optionalString,
    description: optionalString,
    date: optionalUtcDate,
    images: stringList,

    // References to existing games by slug
    games: stringList,
  }),
});

// Friends
const friends = defineCollection({
  loader: i18nGlob("./src/content/friends"),
  schema: z.object({
    title: optionalString,
    description: optionalString,
    image: optionalString,
    website: optionalUrl,

    socials: z
      .array(
        z.object({
          platform: z
            .enum([
              "instagram",
              "youtube",
              "twitter",
              "facebook",
              "discord",
              "tiktok",
              "twitch",
            ])
            .optional(),
          url: optionalUrl,
        }),
      )
      .default([]),
  }),
});

export const collections = {
  posts,
  games,
  meetups,
  pastMeetups,
  friends,
};
