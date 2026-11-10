/**
 * Central configuration. Override any value with an environment variable,
 * e.g. BASE_URL=https://staging.example.com npm test
 */
export const config = {
  baseURL: process.env.BASE_URL ?? 'https://galacticbrewing.com',
  expectTimeout: Number(process.env.EXPECT_TIMEOUT ?? 10_000),
};
