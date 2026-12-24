// default open-next.config.ts file created by @opennextjs/cloudflare
import { defineCloudflareConfig } from "@opennextjs/cloudflare";
// import r2IncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache";

const config = {
	...defineCloudflareConfig({
		// For best results consider enabling R2 caching
		// See https://opennext.js.org/cloudflare/caching for more details
		// incrementalCache: r2IncrementalCache
	}),
	// "npm run build" runs OpenNext (so Cloudflare gets a deployable worker), and OpenNext
	// runs Next.js with this command. Without it, the two would call each other forever.
	buildCommand: "npx next build",
};

export default config;
