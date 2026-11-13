import AxeBuilder from '@axe-core/playwright';
import { type Page, type TestInfo } from '@playwright/test';

type AxeResults = Awaited<ReturnType<AxeBuilder['analyze']>>;
type Violation = AxeResults['violations'][number];

const BLOCKING_IMPACTS = new Set(['critical', 'serious']);

/**
 * Known findings about the store's theme, documented in the README and test
 * plan 4.6. Each is narrow on purpose: everything else must pass.
 */
const DISABLED_RULES = [
  // Contrast comes from theme color settings the suite cannot change; every page fails it.
  'color-contrast',
];

/** The theme's product-form quantity input has no programmatic label. Exempt from `label` only. */
function isKnownFinding(rule: string, nodeHtml: string): boolean {
  return rule === 'label' && /<input\b[^>]*\bname="quantity"/.test(nodeHtml);
}

/**
 * Runs axe with the WCAG 2.1 A/AA rules and returns the critical and serious
 * violations that are not known findings. Full results are attached to the test.
 */
export async function blockingViolations(page: Page, testInfo: TestInfo): Promise<Violation[]> {
  await page.waitForLoadState('load');
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .disableRules(DISABLED_RULES)
    .analyze();

  await testInfo.attach('axe-results', { body: JSON.stringify(results, null, 2), contentType: 'application/json' });

  return results.violations
    .filter((v) => BLOCKING_IMPACTS.has(v.impact ?? ''))
    .map((v) => ({ ...v, nodes: v.nodes.filter((n) => !isKnownFinding(v.id, n.html)) }))
    .filter((v) => v.nodes.length > 0);
}

/** One line per violation, with up to three offending elements, for the failure message. */
export function describeViolations(violations: Violation[]): string {
  return violations
    .map((v) => {
      const targets = v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(', ');
      const more = v.nodes.length > 3 ? ` (+${v.nodes.length - 3} more)` : '';
      return `${v.impact} ${v.id}: ${v.help} — ${targets}${more}`;
    })
    .join('\n');
}
