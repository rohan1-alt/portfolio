import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'

const projects = defineCollection({
  loader: glob({ base: './src/content/projects', pattern: '*.mdx' }),
  schema: ({ image }) => z.object({
    order: z.number(),
    title: z.string(),
    lead: z.string(),
    blurb: z.string(),
    cover: image(),
    alt: z.string(),
    base: z.string(),
    glow: z.string(),
    repo: z.url(),
    app: z.url().optional(),
    credit: z.string().optional(),
    facts: z.record(z.string(), z.string())
  })
})

export const collections = { projects }
