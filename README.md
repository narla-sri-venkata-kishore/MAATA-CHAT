# Maata Chat

A mobile-first, two-person family chat for the Sarvam AI Year-End Hackathon. This is a learning demo, not a security-audited messenger.

## Local development

Requirements: Node.js 20 or newer.

```sh
npm install
npm run dev
```

The Vite client runs at `http://localhost:5173`; the API runs at `http://localhost:3000`. `GET /api/health` returns `{"ok":true}`. Copy `.env.example` to `.env` and set `SARVAM_API_KEY` there for local use. The pasted sample contains `YOUR_API_KEY`, which is only a placeholder; no usable secret was supplied. Never put a real key in source code, the client, or chat. Keep `.env` uncommitted.

The server exposes `POST /api/ai/translate` with `{ "text": "...", "sourceLanguage": "en-IN", "targetLanguage": "hi-IN", "mode": "modern-colloquial", "numeralsFormat": "international", "confirmed": true }`, using Sarvam `mayura:v1`. It supports `formal`, `modern-colloquial`, `classic-colloquial`, and `code-mixed` modes; `numeralsFormat` supports `international` or `native`, and `speakerGender` can optionally be `Male` or `Female`. The input is capped at 1,000 characters. It returns `{ "translatedText": "...", "model": "mayura:v1" }`. The server also exposes `POST /api/ai/speak` with `{ "text": "...", "language": "en-IN", "confirmed": true }`, using Sarvam `bulbul:v4-flash`. It also exposes `POST /api/ai/transcribe` as a raw audio upload (`Content-Type: audio/webm`, `audio/wav`, `audio/mpeg`, `audio/mp4`, or `audio/ogg`), with `x-ai-confirmed: true` and optional `x-audio-language: en-IN`. The request is forwarded in memory to Sarvam `saaras:v4` in transcribe mode; omitting `x-audio-language` requests automatic language detection (Sarvam `language_code: "unknown"`). The app returns the transcript as `{ "transcript": "...", "languageCode": "..." }`; the server does not save or log the recording or transcript. Audio is limited to 10 MB; keep it at or below the product’s 30-second voice-note limit. Both confirmation fields are required for their respective endpoints; they do not replace the future UI notice. Both routes are deliberately disabled in production and for non-loopback callers until authentication and the required AI-consent UI are implemented. For production, inject the real key through the hosting platform’s secret/environment configuration; do not commit it.

## Current milestone

- React + TypeScript + Vite client scaffold
- Express API scaffold with `/api/health`
- Maata Chat branded chat-list landing screen
- Local-only, server-side Sarvam text-to-speech and speech-to-text proxies

Encryption, authentication, persistence, and the client-side AI notice flow are not implemented yet. AI proxies exist for local development only and are fail-closed outside loopback.
