/**
 * Backlink detection functionality
 */

import type {
  DetectOptions,
  DetectResult,
  AnalyzedLink,
  CleanResult,
} from '../types/index.js';
import { DEFAULT_OPTIONS } from '../constants/index.js';
import { extractLinks, extractDomain, isDomainAllowed } from './extractor.js';

/**
 * Detect backlinks (external links) in HTML content
 * @param html - HTML content to analyze
 * @param options - Detection options with allowed domains
 * @returns Detection result with backlinks and statistics
 */
export function detectBacklinks(
  html: string,
  options: DetectOptions
): DetectResult {
  const {
    allowedDomains,
    includeSubdomains = DEFAULT_OPTIONS.includeSubdomains,
    caseInsensitive = DEFAULT_OPTIONS.caseInsensitive,
  } = options;

  // Normalize allowed domains
  const normalizedAllowed = caseInsensitive
    ? allowedDomains.map(d => d.toLowerCase())
    : allowedDomains;

  // Extract all links
  const { links } = extractLinks(html);

  // Analyze each link
  const allLinks: AnalyzedLink[] = [];
  const backlinks: AnalyzedLink[] = [];
  const allowedLinks: AnalyzedLink[] = [];
  const externalDomainsSet = new Set<string>();

  for (const link of links) {
    const domain = extractDomain(link.url);

    if (!domain) continue;

    // Check if domain is allowed
    const isAllowed = normalizedAllowed.some(allowed =>
      isDomainAllowed(
        caseInsensitive ? domain.toLowerCase() : domain,
        allowed,
        includeSubdomains
      )
    );

    const analyzedLink: AnalyzedLink = {
      ...link,
      domain,
      isAllowed,
    };

    allLinks.push(analyzedLink);

    if (isAllowed) {
      allowedLinks.push(analyzedLink);
    } else {
      backlinks.push(analyzedLink);
      externalDomainsSet.add(domain);
    }
  }

  const externalDomains = Array.from(externalDomainsSet).sort();

  return {
    backlinks,
    allowedLinks,
    allLinks,
    stats: {
      totalLinks: allLinks.length,
      allowedLinks: allowedLinks.length,
      externalLinks: backlinks.length,
      uniqueExternalDomains: externalDomains.length,
    },
    externalDomains,
  };
}

/**
 * Find unique external domains in HTML content
 * @param html - HTML content to analyze
 * @param allowedDomains - List of allowed domains
 * @returns Array of unique external domains
 */
export function findExternalDomains(
  html: string,
  allowedDomains: string[]
): string[] {
  const result = detectBacklinks(html, { allowedDomains });
  return result.externalDomains;
}

/**
 * Check if HTML contains any backlinks
 * @param html - HTML content to check
 * @param allowedDomains - List of allowed domains
 * @returns True if backlinks found
 */
export function hasBacklinks(
  html: string,
  allowedDomains: string[]
): boolean {
  const result = detectBacklinks(html, { allowedDomains });
  return result.backlinks.length > 0;
}

/**
 * Escape special regex characters
 */
function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Remove backlinks from HTML content
 * @param html - HTML content to clean
 * @param options - Detection options with allowed domains
 * @returns Cleaned HTML with backlinks removed (content preserved)
 */
export function removeBacklinks(
  html: string,
  options: DetectOptions
): CleanResult {
  const { backlinks } = detectBacklinks(html, options);

  let cleanedHtml = html;

  // Remove each backlink (keep inner content)
  for (const link of backlinks) {
    const aTagRegex = new RegExp(
      `<a[^>]*href=["']${escapeRegex(link.url)}["'][^>]*>([\\s\\S]*?)<\\/a>`,
      'gi'
    );
    cleanedHtml = cleanedHtml.replace(aTagRegex, '$1');
  }

  return {
    html: cleanedHtml,
    removedLinks: backlinks,
    removedCount: backlinks.length,
  };
}

/**
 * Get a summary report of backlinks
 * @param html - HTML content to analyze
 * @param options - Detection options
 * @returns Formatted summary string
 */
export function getBacklinkReport(
  html: string,
  options: DetectOptions
): string {
  const result = detectBacklinks(html, options);
  const { stats, backlinks, externalDomains } = result;

  const lines: string[] = [
    '='.repeat(50),
    'BACKLINK DETECTION REPORT',
    '='.repeat(50),
    '',
    `Total Links: ${stats.totalLinks}`,
    `Allowed Links: ${stats.allowedLinks}`,
    `External Links (Backlinks): ${stats.externalLinks}`,
    `Unique External Domains: ${stats.uniqueExternalDomains}`,
    '',
  ];

  if (externalDomains.length > 0) {
    lines.push('External Domains:');
    externalDomains.forEach(d => lines.push(`  - ${d}`));
    lines.push('');
  }

  if (backlinks.length > 0) {
    lines.push('Backlinks Found:');
    backlinks.forEach(link => {
      lines.push(`  [${link.domain}] ${link.url}`);
      if (link.anchorText) {
        lines.push(`    Anchor: "${link.anchorText}"`);
      }
    });
  } else {
    lines.push('No unauthorized backlinks found.');
  }

  lines.push('');
  lines.push('='.repeat(50));

  return lines.join('\n');
}
