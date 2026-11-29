export function config(env = process.env) {
  const c = { mode: env.MODE || 'demo', port: Number(env.PORT || 3000), verifyToken: env.VERIFY_TOKEN, secret: env.META_APP_SECRET, accessToken: env.META_ACCESS_TOKEN, version: env.META_API_VERSION || 'v24.0', graphHost: env.META_GRAPH_HOST || 'https://graph.facebook.com', provider: env.AI_PROVIDER || 'mock', aiKey: env.AI_API_KEY, aiBase: env.AI_BASE_URL || 'https://api.openai.com/v1', aiModel: env.AI_MODEL, adminToken: env.ADMIN_TOKEN, db: env.DB_PATH || 'agent.sqlite' };
  if (!['demo','live'].includes(c.mode) || !['mock','openai-compatible'].includes(c.provider)) throw Error('Invalid MODE or AI_PROVIDER');
  if (c.mode === 'live' && (!c.verifyToken || !c.secret || !c.accessToken || !c.adminToken)) throw Error('Live mode requires Meta credentials and ADMIN_TOKEN');
  if (c.provider === 'openai-compatible' && (!c.aiKey || !c.aiModel)) throw Error('AI_API_KEY and AI_MODEL required');
  return c;
}
