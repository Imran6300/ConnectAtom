// Whether the industry page shows the "rules and standards differ" notice.
//
// This is the exact condition the page used before Phase 3 closeout: `industry.sourcesNeeded.length > 0`.
// `sourcesNeeded` is internal editorial planning data (claims that still need a citation), so the public API will not send it.
// The API sends this derived boolean instead (`showSourcesNotice`), computed by the same rule (backend: serializers/catalog.js).
// A record read from the static catalogue carries `sourcesNeeded`; a record read from the public API carries `showSourcesNotice`.
// scripts/tests/industry-notice.test.ts pins the rule, and the backend parity test compares the two implementations on every real industry.
export type IndustryNoticeSource = { sourcesNeeded?: readonly string[]; showSourcesNotice?: boolean };

export function showSourcesNotice(industry: IndustryNoticeSource): boolean {
  if (typeof industry.showSourcesNotice === "boolean") return industry.showSourcesNotice;
  return (industry.sourcesNeeded?.length ?? 0) > 0;
}
