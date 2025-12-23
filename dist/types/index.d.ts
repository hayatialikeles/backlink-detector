/**
 * Type definitions for backlink-detector
 */
/** Basic link item extracted from HTML */
export interface LinkItem {
    /** The URL */
    url: string;
    /** The full HTML tag */
    fullMatch: string;
    /** Link text (anchor text) */
    anchorText: string;
}
/** Link with domain information */
export interface AnalyzedLink extends LinkItem {
    /** Extracted domain from URL */
    domain: string;
    /** Whether this link is to an allowed domain */
    isAllowed: boolean;
}
/** Result of extracting links from HTML */
export interface ExtractResult {
    /** All HTTP/HTTPS links found */
    links: LinkItem[];
    /** Total count */
    count: number;
}
/** Options for detecting backlinks */
export interface DetectOptions {
    /** List of allowed domains (your own domains) */
    allowedDomains: string[];
    /** Include subdomains of allowed domains (default: true) */
    includeSubdomains?: boolean;
    /** Case insensitive domain matching (default: true) */
    caseInsensitive?: boolean;
}
/** Statistics from detection */
export interface DetectStats {
    /** Total links found */
    totalLinks: number;
    /** Links to allowed domains */
    allowedLinks: number;
    /** Links to external domains (backlinks) */
    externalLinks: number;
    /** Unique external domains */
    uniqueExternalDomains: number;
}
/** Result of detecting backlinks */
export interface DetectResult {
    /** Links to external domains (unauthorized backlinks) */
    backlinks: AnalyzedLink[];
    /** Links to allowed domains */
    allowedLinks: AnalyzedLink[];
    /** All links analyzed */
    allLinks: AnalyzedLink[];
    /** Statistics */
    stats: DetectStats;
    /** Unique external domains found */
    externalDomains: string[];
}
/** Result of cleaning backlinks from HTML */
export interface CleanResult {
    /** Cleaned HTML with backlinks removed */
    html: string;
    /** Removed backlinks */
    removedLinks: AnalyzedLink[];
    /** Number of links removed */
    removedCount: number;
}
//# sourceMappingURL=index.d.ts.map