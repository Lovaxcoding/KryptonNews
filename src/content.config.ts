
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const commonSchema = z.object({
  title: z.string(),
  description: z.string(),
  pubDate: z.coerce.date(),
  updatedDate: z.coerce.date().optional(),

  category: z.string(),
  tags: z.array(z.string()).default([]),

  author: z.string().default('Kryptonite'),
  draft: z.boolean().default(false),

  cover: z.string().optional(),
});

const articles = defineCollection({
  loader: glob({
    base: './src/content/articles',
    pattern: '**/*.{md,mdx}',
  }),
  schema: commonSchema,
});

const writeups = defineCollection({
  loader: glob({
    base: './src/content/writeups',
    pattern: '**/*.{md,mdx}',
  }),
  schema: commonSchema.extend({
    ctfName: z.string(),
    ctfYear: z.number().int(),
    challengeName: z.string(),
    difficulty: z.enum([
      'Easy',
      'Medium',
      'Hard',
      'Insane',
    ]).optional(),
    points: z.number().optional(),
  }),
});

const research = defineCollection({
  loader: glob({
    base: './src/content/research',
    pattern: '**/*.{md,mdx}',
  }),
  schema: commonSchema.extend({
    researchArea: z.string(),
    technologies: z.array(z.string()).default([]),
    references: z.array(z.string().url()).default([]),
    status: z.enum([
      'ongoing',
      'completed',
      'archived',
    ]).default('completed'),
  }),
});

const achievements = defineCollection({
  loader: glob({
    base: './src/content/achievements',
    pattern: '**/*.{md,mdx}',
  }),
  schema: commonSchema.extend({
    platform: z.string(),
    achievementType: z.enum([
      'learning-path',
      'badge',
      'ctf',
      'competition',
      'milestone',
      'other',
    ]),
    completionDate: z.coerce.date(),
    skills: z.array(z.string()).default([]),
    credentialUrl: z.string().url().optional(),
    image: z.string().optional(),
    status: z.enum([
      'completed',
      'in-progress',
    ]).default('completed'),
  }),
});

export const collections = {
  articles,
  writeups,
  research,
  achievements,
};
