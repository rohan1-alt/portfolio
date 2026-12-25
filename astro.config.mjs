import mdx from '@astrojs/mdx'
import { defineConfig } from 'astro/config'

const { SITE_URL, VERCEL_PROJECT_PRODUCTION_URL, URL: NETLIFY_URL } = process.env

export default defineConfig({
  site: SITE_URL ?? (VERCEL_PROJECT_PRODUCTION_URL ? `https://${VERCEL_PROJECT_PRODUCTION_URL}` : NETLIFY_URL),
  integrations: [mdx()],
  devToolbar: { enabled: false }
})
