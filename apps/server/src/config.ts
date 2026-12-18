export const IS_PROD = process.env.NODE_ENV === 'production';

function jwtSecret(): string {
  const s = process.env.JWT_SECRET;
  if (s && s.length >= 32) return s;
  if (IS_PROD) {
    throw new Error('JWT_SECRET (at least 32 characters) must be set in production. Refusing to start.');
  }
  return 'dev-only-insecure-secret-change-me-0123456789';
}

export const config = {
  port: Number(process.env.PORT ?? 8787),
  databaseUrl: process.env.DATABASE_URL ?? 'postgres://localhost:5432/sajag',
  jwtSecret: jwtSecret(),
  webOrigin: process.env.WEB_ORIGIN ?? 'http://localhost:5173',
  rpId: process.env.RP_ID ?? 'localhost',
  rpOrigin: process.env.RP_ORIGIN ?? 'http://localhost:5173',
  rpName: 'Sajag Data Center',
  /** OAuth client id for Sign in with Google (empty = the Google button is hidden). */
  googleClientId: process.env.GOOGLE_CLIENT_ID ?? '',
  anthropicKey: process.env.ANTHROPIC_API_KEY ?? '',
  /** Token Harbor key (OpenAI-compatible gateway). When set, Saathi uses it first. */
  tokenHarborKey: process.env.TOKENHARBOR_API_KEY ?? '',
  tokenHarborModel: process.env.TOKENHARBOR_MODEL ?? 'deepseek-v4.1-flash:free',
  tokenHarborUrl: process.env.TOKENHARBOR_BASE_URL ?? 'https://tokenharbor.ai/v1',
  /** Google Gemini key (free tier works). When set, Saathi uses Gemini instead of Claude. */
  geminiKey: process.env.GEMINI_API_KEY ?? '',
  geminiModel: process.env.GEMINI_MODEL ?? 'gemini-4-hydrogen',
  aiModel: process.env.AI_MODEL ?? 'claude-opus-5-5',
  /** Number of proxies in front of the server (e.g. 2 for Vercel rewrite + Railway edge), so req.ip is the visitor's. */
  trustProxy: Math.max(0, Number(process.env.TRUST_PROXY ?? 0) || 0),
};
