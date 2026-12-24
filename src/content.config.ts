import { defineCollection, type SchemaContext } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { lilypondLoader } from "astro-lilypond/loader";

const projectInfo = (image: SchemaContext["image"]) =>
  z.object({
    timeline: z
      .object({
        start: z.string().regex(/\d{4}/, "Timeline needs a year"),
        end: z.string().optional(),
      })
      .optional(),
    roles: z.array(z.string()).optional(),
    tech: z.array(z.string()).optional(),
    collaborators: z
      .array(
        z.object({
          name: z.string(),
          img: image(),
          url: z.url(),
        }),
      )
      .optional(),
  });

export const collections = {
  posts: defineCollection({
    loader: glob({ pattern: "**/[^_]*.{md,mdx}", base: "./src/content/posts" }),
    schema: ({ image }) =>
      z.object({
        title: z.string(),
        description: z.string(),
        datePublished: z.date(),
        dateModified: z.date().optional(),
        previewImage: z
          .object({
            image: image(),
            alt: z.string(),
          })
          .optional(),
        category: z.enum([
          "Case Study",
          "Reflections",
          "Tutorial",
          "Research",
          "Development",
        ]),
        projectInfo: projectInfo(image).optional(),
      }),
  }),

  pages: defineCollection({
    loader: glob({ pattern: "**/[^_]*.{md,mdx}", base: "./src/content/pages" }),
    schema: ({ image }) =>
      z.object({
        title: z.string(),
        description: z.string(),
        datePublished: z.date(),
        dateModified: z.date().optional(),
        headerImage: z
          .object({
            image: image().array(),
            alt: z.string(),
          })
          .optional(),
        previewImage: z
          .object({
            image: image(),
            alt: z.string(),
          })
          .optional(),
      }),
  }),

  projects: defineCollection({
    loader: glob({
      pattern: "**/[^_]*.{md,mdx}",
      base: "./src/content/projects",
    }),
    schema: ({ image }) =>
      z
        .object({
          title: z.string(),
          description: z.string(),
          url: z.url().optional(),
          repo: z.string().optional(),
          category: z.string(),
          previewImage: z
            .object({
              image: image(),
              alt: z.string(),
            })
            .optional(),
          projectInfo: projectInfo(image).required({ timeline: true }),
        })
        .transform((project) => {
          // End year, or start year if ongoing
          const { start, end = "" } = project.projectInfo.timeline;
          const year = `${start} ${end}`.match(/\d{4}/g)?.at(-1);
          return { ...project, year: Number(year) };
        }),
  }),

  webrings: defineCollection({
    loader: glob({ pattern: "**/[^_]*.yml", base: "./src/content/webrings" }),
    schema: () =>
      z.object({
        title: z.string(),
        description: z.string(),
        url: z.url(),
        prev: z.url(),
        next: z.url(),
        color: z.string(), // Radix color
      }),
  }),

  badges: defineCollection({
    loader: glob({ pattern: "**/[^_]*.yml", base: "./src/content/badges" }),
    schema: ({ image }) =>
      z
        .object({
          img: image(),
          alt: z.string(),
          url: z.string().optional(),
        })
        .array(),
  }),

  now: defineCollection({
    loader: glob({ pattern: "**/[^_]*.{md,mdx}", base: "./src/content/now" }),
    schema: () =>
      z.object({
        date: z.date(),
      }),
  }),

  scores: defineCollection({
    loader: lilypondLoader({ base: "./src/content/scores" }),
  }),

  jobs: defineCollection({
    loader: glob({ pattern: "**/[^_]*.{md,mdx}", base: "./src/content/jobs" }),
    schema: () =>
      z.object({
        company: z.string(),
        url: z.url(),
        role: z.string(),
        dates: z.object({
          from: z.date(),
          to: z.date().optional(), // Omit date for "now"
        }),
      }),
  }),

  skills: defineCollection({
    loader: glob({ pattern: "**/[^_]*.yml", base: "./src/content/skills" }),
    schema: () =>
      z.object({
        title: z.string(),
        skills: z.array(z.string()),
      }),
  }),
};
