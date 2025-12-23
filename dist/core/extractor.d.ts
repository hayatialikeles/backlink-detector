/**
 * Link extraction from HTML content
 */
import type { ExtractResult } from '../types/index.js';
/**
 * Extract all HTTP/HTTPS links from HTML content
 * @param html - HTML content to parse
 * @returns Object containing links and count
 */
export declare function extractLinks(html: string): ExtractResult;
/**
 * Extract domain from a URL
 * @param url - URL to extract domain from
 * @returns Domain or null if invalid
 */
export declare function extractDomain(url: string): string | null;
/**
 * Check if a domain matches an allowed domain
 * @param domain - Domain to check
 * @param allowedDomain - Allowed domain pattern
 * @param includeSubdomains - Whether to include subdomains
 */
export declare function isDomainAllowed(domain: string, allowedDomain: string, includeSubdomains?: boolean): boolean;
//# sourceMappingURL=extractor.d.ts.map