// Read-only facts shown in the dashboard. The model list must equal api/ai.js (a test checks this).
export const ASSISTANT_MODELS = ['gemini-3.6-flash', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-2.5-flash-lite']
export const ASSISTANT_MODEL_NOTES = {
  checkedAt: '2026-11-21',
  pricing: 'https://ai.google.dev/gemini-api/docs/pricing',
  deprecations: 'https://aistudio.google.com/docs/deprecations',
  retires: { 'gemini-3.1-flash-lite': '2027-05-07' }
}
