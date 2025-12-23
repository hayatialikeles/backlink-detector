/**
 * Backlink detection functionality
 */
import type { DetectOptions, DetectResult, CleanResult } from '../types/index.js';
/**
 * Detect backlinks (external links) in HTML content
 * @param html - HTML content to analyze
 * @param options - Detection options with allowed domains
 * @returns Detection result with backlinks and statistics
 */
export declare function detectBacklinks(html: string, options: DetectOptions): DetectResult;
/**
 * Find unique external domains in HTML content
 * @param html - HTML content to analyze
 * @param allowedDomains - List of allowed domains
 * @returns Array of unique external domains
 */
export declare function findExternalDomains(html: string, allowedDomains: string[]): string[];
/**
 * Check if HTML contains any backlinks
 * @param html - HTML content to check
 * @param allowedDomains - List of allowed domains
 * @returns True if backlinks found
 */
export declare function hasBacklinks(html: string, allowedDomains: string[]): boolean;
/**
 * Remove backlinks from HTML content
 * @param html - HTML content to clean
 * @param options - Detection options with allowed domains
 * @returns Cleaned HTML with backlinks removed (content preserved)
 */
export declare function removeBacklinks(html: string, options: DetectOptions): CleanResult;
/**
 * Get a summary report of backlinks
 * @param html - HTML content to analyze
 * @param options - Detection options
 * @returns Formatted summary string
 */
export declare function getBacklinkReport(html: string, options: DetectOptions): string;
//# sourceMappingURL=detector.d.ts.map