/**
 * Constants for backlink-detector
 */
/**
 * Common domains that are typically safe to link to
 * These are informational/reference sites, not competitor backlinks
 */
export const COMMON_SAFE_DOMAINS = [
    // Search engines
    'google.com',
    'bing.com',
    'yahoo.com',
    // Social media (usually okay)
    'facebook.com',
    'twitter.com',
    'x.com',
    'instagram.com',
    'linkedin.com',
    'youtube.com',
    'tiktok.com',
    'pinterest.com',
    // Messaging
    'wa.me',
    'whatsapp.com',
    't.me',
    'telegram.org',
    // Reference sites
    'wikipedia.org',
    'wikimedia.org',
    // Dev resources
    'github.com',
    'gitlab.com',
    'stackoverflow.com',
    'npmjs.com',
];
/**
 * Default options for detection
 */
export const DEFAULT_OPTIONS = {
    includeSubdomains: true,
    caseInsensitive: true,
};
//# sourceMappingURL=index.js.map