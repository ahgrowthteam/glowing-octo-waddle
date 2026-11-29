import { headers } from 'next/headers';
import { getAuth } from '@/lib/auth';

export async function getSession() {
    // Read headers first: it marks the page as dynamic before any Cloudflare binding is used.
    const requestHeaders = await headers();
    return getAuth().api.getSession({ headers: requestHeaders });
}
