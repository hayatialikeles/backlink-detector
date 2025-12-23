import { test, describe } from 'node:test';
import assert from 'node:assert';
import {
  extractLinks,
  extractDomain,
  isDomainAllowed,
  detectBacklinks,
  findExternalDomains,
  hasBacklinks,
  removeBacklinks,
  COMMON_SAFE_DOMAINS,
} from '../dist/index.js';

describe('extractLinks', () => {
  test('extracts HTTP links', () => {
    const html = '<a href="https://example.com/page">Link</a>';
    const { links, count } = extractLinks(html);

    assert.strictEqual(count, 1);
    assert.strictEqual(links[0].url, 'https://example.com/page');
    assert.strictEqual(links[0].anchorText, 'Link');
  });

  test('extracts multiple links', () => {
    const html = `
      <a href="https://example.com">Example</a>
      <a href="https://other.com">Other</a>
      <a href="https://third.org/page">Third</a>
    `;
    const { links, count } = extractLinks(html);

    assert.strictEqual(count, 3);
  });

  test('ignores non-HTTP links', () => {
    const html = `
      <a href="mailto:test@example.com">Email</a>
      <a href="tel:+1234567890">Phone</a>
      <a href="/relative/path">Relative</a>
      <a href="#anchor">Anchor</a>
      <a href="https://valid.com">Valid</a>
    `;
    const { links, count } = extractLinks(html);

    assert.strictEqual(count, 1);
    assert.strictEqual(links[0].url, 'https://valid.com');
  });

  test('handles empty HTML', () => {
    const { links, count } = extractLinks('');
    assert.strictEqual(count, 0);
    assert.strictEqual(links.length, 0);
  });

  test('extracts anchor text', () => {
    const html = '<a href="https://example.com">Click Here for More</a>';
    const { links } = extractLinks(html);

    assert.strictEqual(links[0].anchorText, 'Click Here for More');
  });
});

describe('extractDomain', () => {
  test('extracts domain from URL', () => {
    assert.strictEqual(extractDomain('https://example.com/page'), 'example.com');
    assert.strictEqual(extractDomain('https://www.example.com'), 'www.example.com');
    assert.strictEqual(extractDomain('http://sub.domain.org/path'), 'sub.domain.org');
  });

  test('returns null for invalid URLs', () => {
    assert.strictEqual(extractDomain('not a url'), null);
    assert.strictEqual(extractDomain(''), null);
  });

  test('handles URLs with ports', () => {
    assert.strictEqual(extractDomain('https://example.com:8080/page'), 'example.com');
  });
});

describe('isDomainAllowed', () => {
  test('exact match', () => {
    assert.strictEqual(isDomainAllowed('example.com', 'example.com'), true);
    assert.strictEqual(isDomainAllowed('other.com', 'example.com'), false);
  });

  test('subdomain match', () => {
    assert.strictEqual(isDomainAllowed('www.example.com', 'example.com', true), true);
    assert.strictEqual(isDomainAllowed('sub.example.com', 'example.com', true), true);
    assert.strictEqual(isDomainAllowed('deep.sub.example.com', 'example.com', true), true);
  });

  test('subdomain match disabled', () => {
    assert.strictEqual(isDomainAllowed('www.example.com', 'example.com', false), false);
    assert.strictEqual(isDomainAllowed('example.com', 'example.com', false), true);
  });

  test('case insensitive', () => {
    assert.strictEqual(isDomainAllowed('EXAMPLE.COM', 'example.com'), true);
    assert.strictEqual(isDomainAllowed('Example.Com', 'example.com'), true);
  });

  test('does not match partial domain names', () => {
    assert.strictEqual(isDomainAllowed('notexample.com', 'example.com'), false);
    assert.strictEqual(isDomainAllowed('example.com.evil.com', 'example.com'), false);
  });
});

describe('detectBacklinks', () => {
  test('detects external links', () => {
    const html = `
      <a href="https://mysite.com/page">My Site</a>
      <a href="https://external.com/backlink">External</a>
      <a href="https://another-external.org">Another</a>
    `;

    const result = detectBacklinks(html, { allowedDomains: ['mysite.com'] });

    assert.strictEqual(result.stats.totalLinks, 3);
    assert.strictEqual(result.stats.allowedLinks, 1);
    assert.strictEqual(result.stats.externalLinks, 2);
    assert.strictEqual(result.backlinks.length, 2);
    assert.strictEqual(result.allowedLinks.length, 1);
  });

  test('includes subdomains by default', () => {
    const html = `
      <a href="https://www.mysite.com">WWW</a>
      <a href="https://blog.mysite.com">Blog</a>
      <a href="https://mysite.com">Root</a>
      <a href="https://external.com">External</a>
    `;

    const result = detectBacklinks(html, { allowedDomains: ['mysite.com'] });

    assert.strictEqual(result.stats.allowedLinks, 3);
    assert.strictEqual(result.stats.externalLinks, 1);
  });

  test('returns unique external domains', () => {
    const html = `
      <a href="https://external.com/page1">Link 1</a>
      <a href="https://external.com/page2">Link 2</a>
      <a href="https://other.org/page">Other</a>
    `;

    const result = detectBacklinks(html, { allowedDomains: ['mysite.com'] });

    assert.strictEqual(result.stats.uniqueExternalDomains, 2);
    assert.ok(result.externalDomains.includes('external.com'));
    assert.ok(result.externalDomains.includes('other.org'));
  });

  test('handles multiple allowed domains', () => {
    const html = `
      <a href="https://site1.com">Site 1</a>
      <a href="https://site2.org">Site 2</a>
      <a href="https://external.net">External</a>
    `;

    const result = detectBacklinks(html, {
      allowedDomains: ['site1.com', 'site2.org'],
    });

    assert.strictEqual(result.stats.allowedLinks, 2);
    assert.strictEqual(result.stats.externalLinks, 1);
  });

  test('handles empty HTML', () => {
    const result = detectBacklinks('', { allowedDomains: ['example.com'] });

    assert.strictEqual(result.stats.totalLinks, 0);
    assert.strictEqual(result.backlinks.length, 0);
  });

  test('handles no external links', () => {
    const html = `
      <a href="https://mysite.com/page1">Page 1</a>
      <a href="https://www.mysite.com/page2">Page 2</a>
    `;

    const result = detectBacklinks(html, { allowedDomains: ['mysite.com'] });

    assert.strictEqual(result.stats.externalLinks, 0);
    assert.strictEqual(result.backlinks.length, 0);
  });
});

describe('findExternalDomains', () => {
  test('returns unique external domains', () => {
    const html = `
      <a href="https://external1.com/a">Link</a>
      <a href="https://external1.com/b">Link</a>
      <a href="https://external2.org">Link</a>
      <a href="https://allowed.com">Allowed</a>
    `;

    const domains = findExternalDomains(html, ['allowed.com']);

    assert.strictEqual(domains.length, 2);
    assert.ok(domains.includes('external1.com'));
    assert.ok(domains.includes('external2.org'));
  });
});

describe('hasBacklinks', () => {
  test('returns true when backlinks exist', () => {
    const html = '<a href="https://external.com">Link</a>';
    assert.strictEqual(hasBacklinks(html, ['mysite.com']), true);
  });

  test('returns false when no backlinks', () => {
    const html = '<a href="https://mysite.com">Link</a>';
    assert.strictEqual(hasBacklinks(html, ['mysite.com']), false);
  });

  test('returns false for empty HTML', () => {
    assert.strictEqual(hasBacklinks('', ['mysite.com']), false);
  });
});

describe('removeBacklinks', () => {
  test('removes backlinks but keeps content', () => {
    const html = '<p>Before <a href="https://external.com">Link Text</a> After</p>';
    const { html: cleaned, removedCount } = removeBacklinks(html, {
      allowedDomains: ['mysite.com'],
    });

    assert.strictEqual(cleaned, '<p>Before Link Text After</p>');
    assert.strictEqual(removedCount, 1);
  });

  test('keeps allowed links', () => {
    const html = `
      <a href="https://mysite.com">Allowed</a>
      <a href="https://external.com">External</a>
    `;

    const { html: cleaned } = removeBacklinks(html, {
      allowedDomains: ['mysite.com'],
    });

    assert.ok(cleaned.includes('href="https://mysite.com"'));
    assert.ok(!cleaned.includes('href="https://external.com"'));
  });

  test('handles multiple backlinks', () => {
    const html = `
      <a href="https://ext1.com">Ext1</a>
      <a href="https://ext2.com">Ext2</a>
    `;

    const { removedCount } = removeBacklinks(html, {
      allowedDomains: ['mysite.com'],
    });

    assert.strictEqual(removedCount, 2);
  });

  test('handles nested elements in links', () => {
    const html = '<a href="https://external.com"><span>Nested</span></a>';
    const { html: cleaned } = removeBacklinks(html, {
      allowedDomains: ['mysite.com'],
    });

    assert.strictEqual(cleaned, '<span>Nested</span>');
  });
});

describe('constants', () => {
  test('COMMON_SAFE_DOMAINS includes expected domains', () => {
    assert.ok(COMMON_SAFE_DOMAINS.includes('google.com'));
    assert.ok(COMMON_SAFE_DOMAINS.includes('facebook.com'));
    assert.ok(COMMON_SAFE_DOMAINS.includes('youtube.com'));
    assert.ok(COMMON_SAFE_DOMAINS.includes('wikipedia.org'));
  });
});

// Edge Cases
describe('Edge Cases', () => {
  test('handles URLs with query strings', () => {
    const html = '<a href="https://external.com/page?id=1&name=test">Link</a>';
    const result = detectBacklinks(html, { allowedDomains: ['mysite.com'] });

    assert.strictEqual(result.backlinks.length, 1);
    assert.strictEqual(result.backlinks[0].url, 'https://external.com/page?id=1&name=test');
  });

  test('handles URLs with fragments', () => {
    const html = '<a href="https://external.com/page#section">Link</a>';
    const result = detectBacklinks(html, { allowedDomains: ['mysite.com'] });

    assert.strictEqual(result.backlinks.length, 1);
  });

  test('handles international domain names', () => {
    const html = '<a href="https://münchen.de">Munich</a>';
    const result = detectBacklinks(html, { allowedDomains: ['mysite.com'] });

    assert.strictEqual(result.backlinks.length, 1);
  });

  test('handles links with special characters in anchor text', () => {
    const html = '<a href="https://external.com">Special <>&" chars</a>';
    const { links } = extractLinks(html);

    assert.strictEqual(links.length, 1);
  });

  test('case insensitive domain detection', () => {
    const html = `
      <a href="https://MYSITE.COM/page">Upper</a>
      <a href="https://MySite.Com/page">Mixed</a>
    `;

    const result = detectBacklinks(html, { allowedDomains: ['mysite.com'] });

    assert.strictEqual(result.stats.allowedLinks, 2);
    assert.strictEqual(result.stats.externalLinks, 0);
  });

  test('handles duplicate links', () => {
    const html = `
      <a href="https://external.com">Link 1</a>
      <a href="https://external.com">Link 2</a>
    `;

    const result = detectBacklinks(html, { allowedDomains: ['mysite.com'] });

    // Both links should be detected (even if same URL)
    assert.strictEqual(result.backlinks.length, 2);
    // But unique domains should be 1
    assert.strictEqual(result.stats.uniqueExternalDomains, 1);
  });
});

// Advanced Edge Cases - URL Formats
describe('Advanced Edge Cases - URL Formats', () => {
  test('ignores javascript: URLs', () => {
    const html = `
      <a href="javascript:void(0)">JS Link</a>
      <a href="javascript:alert('xss')">XSS</a>
      <a href="https://external.com">Valid</a>
    `;
    const { links } = extractLinks(html);
    assert.strictEqual(links.length, 1);
    assert.strictEqual(links[0].url, 'https://external.com');
  });

  test('ignores data: URLs', () => {
    const html = `
      <a href="data:text/html,<h1>Hello</h1>">Data Link</a>
      <a href="https://external.com">Valid</a>
    `;
    const { links } = extractLinks(html);
    assert.strictEqual(links.length, 1);
  });

  test('ignores ftp: URLs', () => {
    const html = `
      <a href="ftp://files.example.com/file.zip">FTP</a>
      <a href="https://external.com">Valid</a>
    `;
    const { links } = extractLinks(html);
    assert.strictEqual(links.length, 1);
  });

  test('handles http and https separately', () => {
    const html = `
      <a href="http://insecure.com">HTTP</a>
      <a href="https://secure.com">HTTPS</a>
    `;
    const { links } = extractLinks(html);
    assert.strictEqual(links.length, 2);
  });

  test('handles URLs with authentication', () => {
    const html = '<a href="https://user:pass@external.com/page">Auth Link</a>';
    const result = detectBacklinks(html, { allowedDomains: ['mysite.com'] });
    assert.strictEqual(result.backlinks.length, 1);
  });

  test('handles IP address URLs', () => {
    const html = `
      <a href="http://192.168.1.1/admin">Local IP</a>
      <a href="https://8.8.8.8">Google DNS</a>
    `;
    const result = detectBacklinks(html, { allowedDomains: ['mysite.com'] });
    assert.strictEqual(result.backlinks.length, 2);
  });

  test('handles localhost URLs', () => {
    const html = `
      <a href="http://localhost:3000">Localhost</a>
      <a href="http://127.0.0.1:8080">Loopback</a>
    `;
    const result = detectBacklinks(html, { allowedDomains: ['mysite.com'] });
    assert.strictEqual(result.backlinks.length, 2);
  });

  test('handles URLs with unicode in path', () => {
    const html = '<a href="https://example.com/путь/文件">Unicode Path</a>';
    const { links } = extractLinks(html);
    assert.strictEqual(links.length, 1);
  });

  test('handles very long URLs', () => {
    const longPath = 'a'.repeat(500);
    const html = `<a href="https://external.com/${longPath}">Long URL</a>`;
    const result = detectBacklinks(html, { allowedDomains: ['mysite.com'] });
    assert.strictEqual(result.backlinks.length, 1);
  });

  test('handles URLs with encoded characters', () => {
    const html = '<a href="https://external.com/page%20name?q=hello%20world">Encoded</a>';
    const { links } = extractLinks(html);
    assert.strictEqual(links.length, 1);
    assert.ok(links[0].url.includes('%20'));
  });
});

// Advanced Edge Cases - HTML Formats
describe('Advanced Edge Cases - HTML Formats', () => {
  test('handles single quotes in href', () => {
    const html = "<a href='https://external.com'>Single Quotes</a>";
    const { links } = extractLinks(html);
    assert.strictEqual(links.length, 1);
  });

  test('handles mixed quote styles', () => {
    const html = `
      <a href="https://double.com">Double</a>
      <a href='https://single.com'>Single</a>
    `;
    const { links } = extractLinks(html);
    assert.strictEqual(links.length, 2);
  });

  test('handles extra whitespace in href', () => {
    const html = '<a href="  https://external.com  ">Whitespace</a>';
    const { links } = extractLinks(html);
    assert.strictEqual(links.length, 1);
    assert.strictEqual(links[0].url, 'https://external.com');
  });

  test('handles links with multiple attributes', () => {
    const html = '<a class="btn" href="https://external.com" target="_blank" rel="noopener">Link</a>';
    const { links } = extractLinks(html);
    assert.strictEqual(links.length, 1);
  });

  test('handles links with newlines in tag', () => {
    const html = `<a
      href="https://external.com"
      class="link"
    >Multiline Tag</a>`;
    const { links } = extractLinks(html);
    assert.strictEqual(links.length, 1);
  });

  test('handles empty anchor text', () => {
    const html = '<a href="https://external.com"></a>';
    const { links } = extractLinks(html);
    assert.strictEqual(links.length, 1);
    assert.strictEqual(links[0].anchorText, '');
  });

  test('handles whitespace-only anchor text', () => {
    const html = '<a href="https://external.com">   </a>';
    const { links } = extractLinks(html);
    assert.strictEqual(links.length, 1);
    assert.strictEqual(links[0].anchorText, '');
  });

  test('handles links inside table cells', () => {
    const html = `
      <table>
        <tr>
          <td><a href="https://external1.com">Cell 1</a></td>
          <td><a href="https://external2.com">Cell 2</a></td>
        </tr>
      </table>
    `;
    const result = detectBacklinks(html, { allowedDomains: ['mysite.com'] });
    assert.strictEqual(result.backlinks.length, 2);
  });

  test('handles links inside list items', () => {
    const html = `
      <ul>
        <li><a href="https://external1.com">Item 1</a></li>
        <li><a href="https://external2.com">Item 2</a></li>
      </ul>
    `;
    const result = detectBacklinks(html, { allowedDomains: ['mysite.com'] });
    assert.strictEqual(result.backlinks.length, 2);
  });

  test('handles links with nested elements', () => {
    const html = '<a href="https://external.com"><strong>Bold</strong> and <em>italic</em></a>';
    const { links } = extractLinks(html);
    assert.strictEqual(links.length, 1);
  });

  test('handles links with images inside', () => {
    const html = '<a href="https://external.com"><img src="banner.jpg" alt="Banner"></a>';
    const { links } = extractLinks(html);
    assert.strictEqual(links.length, 1);
  });

  test('handles multiple links on same line', () => {
    const html = '<a href="https://a.com">A</a><a href="https://b.com">B</a><a href="https://c.com">C</a>';
    const result = detectBacklinks(html, { allowedDomains: ['mysite.com'] });
    assert.strictEqual(result.backlinks.length, 3);
  });
});

// Advanced Edge Cases - Domain Matching
describe('Advanced Edge Cases - Domain Matching', () => {
  test('does not match domain suffix attacks', () => {
    // example.com should NOT match evilexample.com
    const html = '<a href="https://evilexample.com">Evil</a>';
    const result = detectBacklinks(html, { allowedDomains: ['example.com'] });
    assert.strictEqual(result.backlinks.length, 1);
  });

  test('does not match domain prefix attacks', () => {
    // example.com should NOT match example.com.evil.com
    const html = '<a href="https://example.com.evil.com">Evil</a>';
    const result = detectBacklinks(html, { allowedDomains: ['example.com'] });
    assert.strictEqual(result.backlinks.length, 1);
  });

  test('handles deeply nested subdomains', () => {
    const html = '<a href="https://a.b.c.d.mysite.com/page">Deep Subdomain</a>';
    const result = detectBacklinks(html, { allowedDomains: ['mysite.com'] });
    assert.strictEqual(result.stats.allowedLinks, 1);
  });

  test('handles country TLDs correctly', () => {
    const html = `
      <a href="https://example.co.uk">UK</a>
      <a href="https://example.com.br">Brazil</a>
    `;
    const result = detectBacklinks(html, { allowedDomains: ['example.co.uk', 'example.com.br'] });
    assert.strictEqual(result.stats.allowedLinks, 2);
    assert.strictEqual(result.stats.externalLinks, 0);
  });

  test('handles new TLDs', () => {
    const html = `
      <a href="https://example.tech">Tech</a>
      <a href="https://example.io">IO</a>
      <a href="https://example.app">App</a>
    `;
    const result = detectBacklinks(html, { allowedDomains: ['example.tech'] });
    assert.strictEqual(result.stats.allowedLinks, 1);
    assert.strictEqual(result.stats.externalLinks, 2);
  });

  test('handles punycode domains', () => {
    // xn--nxasmq5b is punycode for a Greek domain
    const html = '<a href="https://xn--nxasmq5b.com">Punycode</a>';
    const result = detectBacklinks(html, { allowedDomains: ['mysite.com'] });
    assert.strictEqual(result.backlinks.length, 1);
  });

  test('handles allowed domain with www prefix', () => {
    const html = '<a href="https://www.external.com">WWW</a>';
    const result = detectBacklinks(html, { allowedDomains: ['external.com'] });
    assert.strictEqual(result.stats.allowedLinks, 1);
  });

  test('handles empty allowed domains list', () => {
    const html = '<a href="https://any.com">Link</a>';
    const result = detectBacklinks(html, { allowedDomains: [] });
    assert.strictEqual(result.backlinks.length, 1);
  });
});

// Advanced Edge Cases - Real World Scenarios
describe('Advanced Edge Cases - Real World Scenarios', () => {
  test('detects sponsored links', () => {
    const html = `
      <a href="https://sponsor.com" rel="sponsored">Sponsor</a>
      <a href="https://affiliate.com" rel="nofollow">Affiliate</a>
      <a href="https://mysite.com">My Site</a>
    `;
    const result = detectBacklinks(html, { allowedDomains: ['mysite.com'] });
    assert.strictEqual(result.backlinks.length, 2);
  });

  test('handles WordPress-style links', () => {
    const html = `
      <a href="https://external.com" class="wp-block-button__link">Button</a>
      <a href="https://external2.com" data-type="URL" data-id="https://external2.com">Data Link</a>
    `;
    const result = detectBacklinks(html, { allowedDomains: ['mysite.com'] });
    assert.strictEqual(result.backlinks.length, 2);
  });

  test('handles social media links', () => {
    const html = `
      <a href="https://facebook.com/page">Facebook</a>
      <a href="https://twitter.com/user">Twitter</a>
      <a href="https://instagram.com/profile">Instagram</a>
      <a href="https://linkedin.com/company">LinkedIn</a>
    `;
    const result = detectBacklinks(html, { allowedDomains: ['mysite.com'] });
    assert.strictEqual(result.backlinks.length, 4);
  });

  test('handles link farms detection', () => {
    // Simulating a link farm pattern
    const links = Array.from({ length: 50 }, (_, i) =>
      `<a href="https://spam${i}.com">Link ${i}</a>`
    ).join('\n');
    const html = `<div>${links}</div>`;

    const result = detectBacklinks(html, { allowedDomains: ['mysite.com'] });
    assert.strictEqual(result.backlinks.length, 50);
    assert.strictEqual(result.stats.uniqueExternalDomains, 50);
  });

  test('handles competitor backlinks', () => {
    const html = `
      <p>Check out our partners:</p>
      <a href="https://competitor1.com">Competitor 1</a>
      <a href="https://competitor2.com">Competitor 2</a>
      <a href="https://mysite.com/about">About Us</a>
    `;
    const result = detectBacklinks(html, { allowedDomains: ['mysite.com'] });

    assert.strictEqual(result.backlinks.length, 2);
    assert.ok(result.externalDomains.includes('competitor1.com'));
    assert.ok(result.externalDomains.includes('competitor2.com'));
  });

  test('handles anchor text variations', () => {
    const html = `
      <a href="https://external1.com">Click Here</a>
      <a href="https://external2.com">Read More</a>
      <a href="https://external3.com">https://external3.com</a>
      <a href="https://external4.com">Best SEO Services 2024</a>
    `;
    const result = detectBacklinks(html, { allowedDomains: ['mysite.com'] });

    assert.strictEqual(result.backlinks.length, 4);
    assert.strictEqual(result.backlinks[0].anchorText, 'Click Here');
    assert.strictEqual(result.backlinks[3].anchorText, 'Best SEO Services 2024');
  });
});

// Remove Backlinks Edge Cases
describe('Remove Backlinks Edge Cases', () => {
  test('preserves HTML structure after removal', () => {
    const html = `<div class="content">
  <p>Text with <a href="https://external.com">link</a> inside.</p>
</div>`;
    const { html: cleaned } = removeBacklinks(html, { allowedDomains: ['mysite.com'] });

    assert.ok(cleaned.includes('<div class="content">'));
    assert.ok(cleaned.includes('<p>Text with link inside.</p>'));
  });

  test('handles adjacent backlinks', () => {
    const html = '<a href="https://a.com">A</a><a href="https://b.com">B</a>';
    const { html: cleaned, removedCount } = removeBacklinks(html, { allowedDomains: ['mysite.com'] });

    assert.strictEqual(removedCount, 2);
    assert.strictEqual(cleaned, 'AB');
  });

  test('handles links with special regex characters in URL', () => {
    const html = '<a href="https://external.com/path?a=1&b=2">Link</a>';
    const { html: cleaned, removedCount } = removeBacklinks(html, { allowedDomains: ['mysite.com'] });

    assert.strictEqual(removedCount, 1);
    assert.ok(!cleaned.includes('href'));
  });

  test('handles mixed allowed and external links', () => {
    const html = `
      <a href="https://mysite.com">Home</a>
      <a href="https://external.com">External</a>
      <a href="https://www.mysite.com/blog">Blog</a>
      <a href="https://spam.com">Spam</a>
    `;
    const { html: cleaned, removedCount } = removeBacklinks(html, { allowedDomains: ['mysite.com'] });

    assert.strictEqual(removedCount, 2);
    assert.ok(cleaned.includes('href="https://mysite.com"'));
    assert.ok(cleaned.includes('href="https://www.mysite.com/blog"'));
    assert.ok(!cleaned.includes('external.com'));
    assert.ok(!cleaned.includes('spam.com'));
  });
});

// Security Edge Cases
describe('Security Edge Cases', () => {
  test('handles XSS attempts in URLs', () => {
    const html = `
      <a href="https://external.com/"><script>alert('xss')</script>">XSS</a>
      <a href="https://valid.com">Valid</a>
    `;
    const { links } = extractLinks(html);
    // Should still extract the valid link
    assert.ok(links.some(l => l.url === 'https://valid.com'));
  });

  test('handles malformed URLs gracefully', () => {
    const html = `
      <a href="https://">Empty host</a>
      <a href="https://valid.com">Valid</a>
    `;
    const result = detectBacklinks(html, { allowedDomains: ['mysite.com'] });
    // Should handle gracefully without crashing
    assert.ok(result.stats.totalLinks >= 1);
  });

  test('handles URLs with null bytes', () => {
    const html = '<a href="https://external.com/path%00">Null byte</a>';
    const { links } = extractLinks(html);
    assert.strictEqual(links.length, 1);
  });
});
