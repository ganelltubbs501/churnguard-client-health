## Data Flow
User (browser) -> Firebase Hosting (React UI)
React UI -> Cloud Run API (/api/score, /health)
API -> scoring logic + (optional) LLM provider
API -> returns score + explanation -> UI updates
