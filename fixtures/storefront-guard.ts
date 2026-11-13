import { type BrowserContext, type Request, type Route } from '@playwright/test';

/**
 * Keeps the suite polite to the live store (test plan 7.1, 7.3, 9):
 * - aborts analytics and payment-button telemetry so test traffic never shows
 *   up in anyone's reports;
 * - aborts every third-party host not on an allowlist, so a tracking pixel the
 *   store adds later cannot receive test traffic, and fails the test naming it
 *   (WebSockets too, through routeWebSocket);
 * - fails the test when a redirect reaches a blocked host or path: route
 *   handlers never see redirect targets, so those can be detected, not aborted;
 * - aborts form submissions and checkout, records them, and fails the test
 *   unless the test said it expected them;
 * - fails the test with a clear message when the store rate-limits us.
 */

export type ForbiddenKind = 'contact-form' | 'checkout';

export interface BlockedAttempt {
  kind: ForbiddenKind;
  method: string;
  url: string;
}

/** Third-party analytics hosts, observed on the live store 2026-11-13. */
const ANALYTICS_HOSTS = [
  /(^|\.)google-analytics\.com$/,
  /(^|\.)analytics\.google\.com$/,
  /(^|\.)googletagmanager\.com$/,
  /^monorail-edge\.shopifysvc\.com$/,
  /^otlp-http-production\.shopifysvc\.com$/,
  /^error-analytics-sessions-production\.shopifysvc\.com$/,
  // Google's Content-Security-Policy violation reports, sent by the payment
  // buttons when the guard aborts the checkout navigation.
  /^csp\.withgoogle\.com$/,
];

/**
 * Third-party hosts the storefront needs to render and work, observed
 * 2026-11-13. Anything else is aborted and listed in `unknownHosts`.
 */
const ALLOWED_THIRD_PARTY_HOSTS = [
  /^cdn\.shopify\.com$/,
  /(^|\.)shopifycdn\.com$/,
  /^shop\.app$/,
  /^pay\.google\.com$/,
  /^www\.gstatic\.com$/,
  /^www\.paypal\.com$/,
  /^www\.paypalobjects\.com$/,
];

export class StorefrontGuard {
  readonly attempts: BlockedAttempt[] = [];
  readonly rateLimited: string[] = [];
  /** Third-party hosts that were neither analytics nor allowlisted; their requests were aborted. */
  readonly unknownHosts = new Set<string>();
  /**
   * Redirect targets that would have been blocked. Route handlers only see the
   * first URL of a redirect chain, so these requests were SENT; they can only be
   * detected, and fail the test.
   */
  readonly redirectLeaks: string[] = [];
  analyticsBlocked = 0;

  private readonly storeHost: string;
  private readonly expected = new Set<ForbiddenKind>();

  constructor(baseURL: string) {
    this.storeHost = new URL(baseURL).host;
  }

  /** Declare that this test deliberately triggers a blocked request of this kind. */
  expect(kind: ForbiddenKind): void {
    this.expected.add(kind);
  }

  attemptsOf(kind: ForbiddenKind): BlockedAttempt[] {
    return this.attempts.filter((a) => a.kind === kind);
  }

  async install(context: BrowserContext): Promise<void> {
    await context.route('**/*', (route) => this.handle(route));
    // WebSockets bypass context.route(). None were seen on the store; any that
    // appear are never connected to the server and fail the test like an unknown host.
    await context.routeWebSocket(/.*/, (ws) => {
      this.unknownHosts.add(`${new URL(ws.url()).host} (WebSocket)`);
      ws.close();
    });
    // The browser follows redirects without calling the route handler again.
    context.on('request', (request) => {
      if (!request.redirectedFrom()) return;
      const url = new URL(request.url());
      const kind = this.forbiddenKind(request, url);
      if (this.isAnalytics(url) || this.isUnknownHost(url) || kind) {
        this.redirectLeaks.push(`${request.redirectedFrom()!.url()} -> ${request.method()} ${request.url()}`);
      }
    });
    context.on('response', async (response) => {
      const status = response.status();
      if (status === 429) {
        this.rateLimited.push(`${status} ${response.url()}`);
        return;
      }
      if (status >= 400 && new URL(response.url()).host === this.storeHost) {
        const body = await response.text().catch(() => '');
        if (body.includes('local_rate_limited')) this.rateLimited.push(`${status} ${response.url()}`);
      }
    });
  }

  /**
   * Throws if the test was rate-limited, hit a third-party host not on the
   * allowlist, or made a forbidden request it did not expect.
   */
  verify(): void {
    if (this.redirectLeaks.length > 0) {
      throw new Error(
        `A redirect reached a host or path the guard blocks; the request was sent because route handlers ` +
          `cannot see redirect targets. Investigate before the next run:\n  ${this.redirectLeaks.join('\n  ')}`,
      );
    }
    if (this.rateLimited.length > 0) {
      throw new Error(
        `Rate limited (429 / local_rate_limited); this is throttling, not a site defect. Responses:\n  ${this.rateLimited.join('\n  ')}`,
      );
    }
    if (this.unknownHosts.size > 0) {
      throw new Error(
        `Aborted requests to third-party hosts not on the guard allowlist: ${[...this.unknownHosts].join(', ')}. ` +
          'Nothing was sent to them. Classify each in fixtures/storefront-guard.ts: ANALYTICS_HOSTS if it tracks, ' +
          'ALLOWED_THIRD_PARTY_HOSTS if the page needs it.',
      );
    }
    const unexpected = this.attempts.filter((a) => !this.expected.has(a.kind));
    if (unexpected.length > 0) {
      throw new Error(
        `Storefront guard blocked requests this test did not expect:\n  ${unexpected
          .map((a) => `${a.kind}: ${a.method} ${a.url}`)
          .join('\n  ')}`,
      );
    }
  }

  private async handle(route: Route): Promise<void> {
    const request = route.request();
    const url = new URL(request.url());

    if (this.isAnalytics(url)) {
      this.analyticsBlocked++;
      return route.abort('blockedbyclient');
    }

    if (this.isUnknownHost(url)) {
      this.unknownHosts.add(url.host);
      return route.abort('blockedbyclient');
    }

    const kind = this.forbiddenKind(request, url);
    if (kind) {
      this.attempts.push({ kind, method: request.method(), url: request.url() });
      return route.abort('blockedbyclient');
    }

    return route.fallback();
  }

  /**
   * Neither the store nor an allowlisted third party. Assumes the store serves
   * everything from the exact BASE_URL host (true on 2026-11-13); a www. or
   * checkout. subdomain would count as unknown and fail loudly in verify().
   */
  private isUnknownHost(url: URL): boolean {
    return url.host !== this.storeHost && !ALLOWED_THIRD_PARTY_HOSTS.some((h) => h.test(url.host));
  }

  private isAnalytics(url: URL): boolean {
    if (ANALYTICS_HOSTS.some((h) => h.test(url.host))) return true;
    if (url.host === 'www.google.com' && url.pathname.startsWith('/g/collect')) return true;
    // Express-checkout button telemetry (Google Pay, PayPal). The buttons' functional
    // calls stay allowed so the page renders normally; tests never click them.
    if (url.host === 'play.google.com' && url.pathname.startsWith('/log')) return true;
    if (url.host === 'www.paypal.com' && url.pathname.startsWith('/xoplatform/logger')) return true;
    if (url.host === this.storeHost) {
      return url.pathname.startsWith('/.well-known/shopify/monorail') || url.pathname === '/api/collect';
    }
    return false;
  }

  private forbiddenKind(request: Request, url: URL): ForbiddenKind | null {
    if (url.host !== this.storeHost) return null;

    // A checkout page load or a write to it. Every page fetches the static script
    // /checkouts/internal/preloads.js (GET, resource type "script"); that one is harmless.
    const path = url.pathname.replace(/\/+$/, '');
    const isCheckoutPath = path === '/checkout' || path.startsWith('/checkouts/');
    if (isCheckoutPath && (request.resourceType() === 'document' || request.method() !== 'GET')) {
      return 'checkout';
    }

    if (request.method() !== 'POST') return null;
    if (path === '/contact') return 'contact-form';
    // The Check out button submits the cart form: POST /cart with `checkout=` in the body.
    // Shopify creates the checkout session while handling this POST, so it must be stopped here.
    if (path === '/cart') {
      // A body that cannot be read (null, or not URL-encoded) is treated as
      // checkout too: tests never submit the cart form for any other reason.
      const body = request.postData();
      if (body === null || !body.includes('=') || /(^|&)checkout(=|&|$)/.test(body)) return 'checkout';
    }

    return null;
  }
}
