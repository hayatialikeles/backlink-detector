/**
 * backlink-detector
 * Detect unauthorized external links (backlinks) in HTML content
 */
export type { LinkItem, AnalyzedLink, ExtractResult, DetectOptions, DetectStats, DetectResult, CleanResult, } from './types/index.js';
export { COMMON_SAFE_DOMAINS, DEFAULT_OPTIONS, } from './constants/index.js';
export { extractLinks, extractDomain, isDomainAllowed, detectBacklinks, findExternalDomains, hasBacklinks, removeBacklinks, getBacklinkReport, } from './core/index.js';
import { extractLinks, extractDomain, isDomainAllowed, detectBacklinks, findExternalDomains, hasBacklinks, removeBacklinks, getBacklinkReport } from './core/index.js';
declare const _default: {
    detectBacklinks: typeof detectBacklinks;
    findExternalDomains: typeof findExternalDomains;
    hasBacklinks: typeof hasBacklinks;
    removeBacklinks: typeof removeBacklinks;
    getBacklinkReport: typeof getBacklinkReport;
    extractLinks: typeof extractLinks;
    extractDomain: typeof extractDomain;
    isDomainAllowed: typeof isDomainAllowed;
    COMMON_SAFE_DOMAINS: readonly string[];
    DEFAULT_OPTIONS: {
        readonly includeSubdomains: true;
        readonly caseInsensitive: true;
    };
};
export default _default;
//# sourceMappingURL=index.d.ts.map