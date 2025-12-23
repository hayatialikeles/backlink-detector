#!/usr/bin/env node
/**
 * backlink-detector CLI
 * Detect unauthorized backlinks in HTML files or live pages
 */
import fs from 'fs';
import path from 'path';
import { detectBacklinks, removeBacklinks, getBacklinkReport, extractLinks, } from './index.js';
const VERSION = '1.0.0';
function printHelp() {
    console.log(`
backlink-detector v${VERSION}

Detect unauthorized external links (backlinks) in HTML content.

Usage:
  backlink-detector [options] -d <domains> <file|url>

Options:
  -f, --file <path>       HTML file to analyze
  -u, --url <url>         URL to fetch and analyze
  -d, --domains <list>    Comma-separated list of allowed domains (required)
  -o, --output <path>     Output results to file
  -c, --clean             Output cleaned HTML (backlinks removed)
  -r, --report            Output detailed report
  -l, --list              List all links without filtering
  --json                  Output as JSON
  -q, --quiet             Minimal output
  -h, --help              Show this help
  -v, --version           Show version

Examples:
  # Check HTML file for backlinks (only allow example.com)
  backlink-detector -f page.html -d example.com

  # Check file with multiple allowed domains
  backlink-detector -f page.html -d "example.com,mysite.org,blog.example.com"

  # Fetch URL and check for backlinks
  backlink-detector -u https://example.com/page -d example.com

  # Get cleaned HTML with backlinks removed
  backlink-detector -f page.html -d example.com -c > cleaned.html

  # Get detailed report
  backlink-detector -f page.html -d example.com -r

  # Output as JSON
  backlink-detector -f page.html -d example.com --json

  # List all links in file (no domain filtering)
  backlink-detector -f page.html -l
`);
}
function parseArgs(args) {
    const options = {
        file: null,
        url: null,
        domains: [],
        output: null,
        clean: false,
        report: false,
        json: false,
        quiet: false,
        listOnly: false,
    };
    for (let i = 0; i < args.length; i++) {
        const arg = args[i];
        const next = args[i + 1];
        switch (arg) {
            case '-f':
            case '--file':
                options.file = next;
                i++;
                break;
            case '-u':
            case '--url':
                options.url = next;
                i++;
                break;
            case '-d':
            case '--domains':
                options.domains = next.split(',').map(d => d.trim()).filter(d => d.length > 0);
                i++;
                break;
            case '-o':
            case '--output':
                options.output = next;
                i++;
                break;
            case '-c':
            case '--clean':
                options.clean = true;
                break;
            case '-r':
            case '--report':
                options.report = true;
                break;
            case '--json':
                options.json = true;
                break;
            case '-q':
            case '--quiet':
                options.quiet = true;
                break;
            case '-l':
            case '--list':
                options.listOnly = true;
                break;
            case '-h':
            case '--help':
                printHelp();
                process.exit(0);
                break;
            case '-v':
            case '--version':
                console.log(VERSION);
                process.exit(0);
                break;
            default:
                // Positional argument
                if (!arg.startsWith('-')) {
                    if (arg.startsWith('http')) {
                        options.url = arg;
                    }
                    else {
                        options.file = arg;
                    }
                }
        }
    }
    return options;
}
async function fetchUrl(url) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000);
    try {
        const resp = await fetch(url, {
            method: 'GET',
            redirect: 'follow',
            signal: controller.signal,
            headers: {
                'User-Agent': 'Mozilla/5.0 (compatible; BacklinkDetector/1.0)',
                'Accept': 'text/html,application/xhtml+xml',
            },
        });
        clearTimeout(timeoutId);
        if (!resp.ok) {
            throw new Error(`HTTP ${resp.status}: ${resp.statusText}`);
        }
        return await resp.text();
    }
    catch (err) {
        clearTimeout(timeoutId);
        throw new Error(`Failed to fetch URL: ${err.message}`);
    }
}
async function main() {
    const args = process.argv.slice(2);
    if (args.length === 0) {
        printHelp();
        process.exit(0);
    }
    const options = parseArgs(args);
    // Get HTML content
    let html;
    let source;
    if (options.file) {
        const absolutePath = path.resolve(options.file);
        if (!fs.existsSync(absolutePath)) {
            console.error(`Error: File not found: ${absolutePath}`);
            process.exit(1);
        }
        html = fs.readFileSync(absolutePath, 'utf-8');
        source = absolutePath;
    }
    else if (options.url) {
        if (!options.quiet) {
            console.log(`Fetching: ${options.url}`);
        }
        html = await fetchUrl(options.url);
        source = options.url;
    }
    else {
        console.error('Error: Please provide a file (-f) or URL (-u) to analyze');
        process.exit(1);
    }
    // List only mode - just show all links
    if (options.listOnly) {
        const { links, count } = extractLinks(html);
        if (options.json) {
            console.log(JSON.stringify({ source, links, count }, null, 2));
        }
        else {
            console.log(`\nFound ${count} links in ${source}:\n`);
            links.forEach(link => {
                console.log(`  ${link.url}`);
                if (link.anchorText) {
                    console.log(`    Anchor: "${link.anchorText}"`);
                }
            });
        }
        process.exit(0);
    }
    // Need domains for detection
    if (options.domains.length === 0) {
        console.error('Error: Please provide allowed domains with -d option');
        console.error('Example: -d "example.com,mysite.org"');
        process.exit(1);
    }
    if (!options.quiet) {
        console.log(`Analyzing: ${source}`);
        console.log(`Allowed domains: ${options.domains.join(', ')}`);
        console.log('');
    }
    const detectOptions = { allowedDomains: options.domains };
    // Clean mode - output cleaned HTML
    if (options.clean) {
        const { html: cleanedHtml, removedCount } = removeBacklinks(html, detectOptions);
        if (options.output) {
            fs.writeFileSync(options.output, cleanedHtml);
            if (!options.quiet) {
                console.log(`Removed ${removedCount} backlinks`);
                console.log(`Cleaned HTML saved to: ${options.output}`);
            }
        }
        else {
            console.log(cleanedHtml);
        }
        process.exit(0);
    }
    // Report mode - detailed report
    if (options.report) {
        const report = getBacklinkReport(html, detectOptions);
        console.log(report);
        if (options.output) {
            fs.writeFileSync(options.output, report);
        }
        process.exit(0);
    }
    // Default mode - detection
    const result = detectBacklinks(html, detectOptions);
    const { stats, backlinks, externalDomains } = result;
    if (options.json) {
        const output = {
            source,
            allowedDomains: options.domains,
            stats,
            externalDomains,
            backlinks: backlinks.map(l => ({
                url: l.url,
                domain: l.domain,
                anchorText: l.anchorText,
            })),
        };
        console.log(JSON.stringify(output, null, 2));
    }
    else {
        console.log(`Total links: ${stats.totalLinks}`);
        console.log(`Allowed: ${stats.allowedLinks}`);
        console.log(`External (backlinks): ${stats.externalLinks}`);
        console.log(`Unique external domains: ${stats.uniqueExternalDomains}`);
        console.log('');
        if (backlinks.length > 0) {
            console.log('Backlinks found:');
            backlinks.forEach(link => {
                console.log(`  [${link.domain}] ${link.url}`);
                if (link.anchorText) {
                    console.log(`    Anchor: "${link.anchorText}"`);
                }
            });
            console.log('');
            console.log('External domains:');
            externalDomains.forEach(d => console.log(`  - ${d}`));
        }
        else {
            console.log('✅ No unauthorized backlinks found!');
        }
    }
    // Save to file if requested
    if (options.output && !options.json) {
        const output = {
            source,
            allowedDomains: options.domains,
            stats,
            externalDomains,
            backlinks: backlinks.map(l => ({
                url: l.url,
                domain: l.domain,
                anchorText: l.anchorText,
            })),
        };
        fs.writeFileSync(options.output, JSON.stringify(output, null, 2));
        console.log(`\nResults saved to: ${options.output}`);
    }
    // Exit with error code if backlinks found
    process.exit(backlinks.length > 0 ? 1 : 0);
}
main().catch(err => {
    console.error('Error:', err.message);
    process.exit(1);
});
//# sourceMappingURL=cli.js.map