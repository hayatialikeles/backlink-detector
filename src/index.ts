/**
 * backlink-detector
 * Detect unauthorized external links (backlinks) in HTML content
 */

// Re-export types
export type {
  LinkItem,
  AnalyzedLink,
  ExtractResult,
  DetectOptions,
  DetectStats,
  DetectResult,
  CleanResult,
} from './types/index.js';

// Re-export constants
export {
  COMMON_SAFE_DOMAINS,
  DEFAULT_OPTIONS,
} from './constants/index.js';

// Re-export core functions
export {
  // Extractor
  extractLinks,
  extractDomain,
  isDomainAllowed,

  // Detector
  detectBacklinks,
  findExternalDomains,
  hasBacklinks,
  removeBacklinks,
  getBacklinkReport,
} from './core/index.js';

// Default export
import {
  extractLinks,
  extractDomain,
  isDomainAllowed,
  detectBacklinks,
  findExternalDomains,
  hasBacklinks,
  removeBacklinks,
  getBacklinkReport,
} from './core/index.js';

import {
  COMMON_SAFE_DOMAINS,
  DEFAULT_OPTIONS,
} from './constants/index.js';

export default {
  // Main functions
  detectBacklinks,
  findExternalDomains,
  hasBacklinks,
  removeBacklinks,
  getBacklinkReport,

  // Utility functions
  extractLinks,
  extractDomain,
  isDomainAllowed,

  // Constants
  COMMON_SAFE_DOMAINS,
  DEFAULT_OPTIONS,
};
