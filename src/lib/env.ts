import { getCloudflareContext } from '@opennextjs/cloudflare';

/** The D1 binding plus settings: .dev.vars locally, Worker variables and secrets in production. */
export function getEnv() {
    return getCloudflareContext().env;
}
