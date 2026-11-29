import { defineCloudflareConfig } from '@opennextjs/cloudflare';
import staticAssetsIncrementalCache from '@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache';

// Prerendered pages are served from the Worker's static assets. The site doesn't use revalidation.
export default defineCloudflareConfig({ incrementalCache: staticAssetsIncrementalCache });
