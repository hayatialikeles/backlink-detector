/**
 * Link extraction from HTML content
 */
/**
 * Extract all HTTP/HTTPS links from HTML content
 * @param html - HTML content to parse
 * @returns Object containing links and count
 */
export function extractLinks(html) {
    const links = [];
    // Extract <a href="...">...</a> links with content
    const linkRegex = /<a[^>]+href=["']([^"']+)["'][^>]*>([^<]*)<\/a>/gi;
    let match;
    while ((match = linkRegex.exec(html)) !== null) {
        const url = match[1].trim();
        const urlLower = url.toLowerCase();
        // Only include HTTP/HTTPS links
        if (urlLower.startsWith('http://') || urlLower.startsWith('https://')) {
            links.push({
                url,
                fullMatch: match[0],
                anchorText: match[2].trim(),
            });
        }
    }
    // Also extract links without closing content (self-contained or complex content)
    const linkRegex2 = /<a[^>]+href=["']([^"']+)["'][^>]*>/gi;
    const foundUrls = new Set(links.map(l => l.url));
    while ((match = linkRegex2.exec(html)) !== null) {
        const url = match[1].trim();
        const urlLower = url.toLowerCase();
        // Skip if already found or not HTTP/HTTPS
        if (foundUrls.has(url))
            continue;
        if (!urlLower.startsWith('http://') && !urlLower.startsWith('https://'))
            continue;
        // Try to extract anchor text from the full tag context
        const fullTagMatch = html.slice(match.index).match(/<a[^>]+href=["'][^"']+["'][^>]*>([\s\S]*?)<\/a>/i);
        const anchorText = fullTagMatch ? fullTagMatch[1].replace(/<[^>]*>/g, '').trim() : '';
        links.push({
            url,
            fullMatch: fullTagMatch ? fullTagMatch[0] : match[0],
            anchorText,
        });
        foundUrls.add(url);
    }
    return {
        links,
        count: links.length,
    };
}
/**
 * Extract domain from a URL
 * @param url - URL to extract domain from
 * @returns Domain or null if invalid
 */
export function extractDomain(url) {
    try {
        const urlObj = new URL(url);
        return urlObj.hostname.toLowerCase();
    }
    catch {
        return null;
    }
}
/**
 * Check if a domain matches an allowed domain
 * @param domain - Domain to check
 * @param allowedDomain - Allowed domain pattern
 * @param includeSubdomains - Whether to include subdomains
 */
export function isDomainAllowed(domain, allowedDomain, includeSubdomains = true) {
    const domainLower = domain.toLowerCase();
    const allowedLower = allowedDomain.toLowerCase();
    // Exact match
    if (domainLower === allowedLower) {
        return true;
    }
    // Subdomain match (e.g., www.example.com matches example.com)
    if (includeSubdomains) {
        if (domainLower.endsWith('.' + allowedLower)) {
            return true;
        }
    }
    return false;
}
//# sourceMappingURL=extractor.js.map