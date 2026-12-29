import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
// Read the repo-root .env for local runs. Production should inject env vars via its host.
try {
    process.loadEnvFile(fileURLToPath(new URL('../../.env', import.meta.url)));
}
catch (error) {
    if (error.code !== 'ENOENT')
        throw error;
}
const app = express();
const port = Number(process.env.PORT ?? 3000);
const allowedOrigins = (process.env.APP_BASE_URL ?? 'http://localhost:5173').split(',').map((origin) => origin.trim());
const translateRequest = z.object({
    text: z.string().trim().min(1).max(1000),
    sourceLanguage: z.enum(['hi-IN', 'en-IN', 'te-IN', 'auto']),
    targetLanguage: z.enum(['hi-IN', 'en-IN', 'te-IN']),
    mode: z.enum(['formal', 'modern-colloquial', 'classic-colloquial', 'code-mixed']).default('modern-colloquial'),
    numeralsFormat: z.enum(['international', 'native']).default('international'),
    speakerGender: z.enum(['Male', 'Female']).optional(),
    confirmed: z.literal(true),
});
const speechRequest = z.object({
    text: z.string().trim().min(1).max(2500),
    language: z.enum(['hi-IN', 'en-IN', 'te-IN']),
    confirmed: z.literal(true),
});
const speakers = {
    'hi-IN': 'aparna_hi_customer',
    'en-IN': 'simran_en_customer',
    'te-IN': 'kavitha_te_conversation',
};
app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: (origin, callback) => callback(null, !origin || allowedOrigins.includes(origin)), credentials: true }));
app.use(express.json({ limit: '2mb' }));
app.get('/api/health', (_request, response) => {
    response.json({ ok: true });
});
app.post('/api/ai/translate', async (request, response) => {
    const remoteAddress = request.socket.remoteAddress;
    const isLoopback = remoteAddress === '127.0.0.1' || remoteAddress === '::1' || remoteAddress === '::ffff:127.0.0.1';
    if (process.env.NODE_ENV === 'production' || !isLoopback) {
        response.status(503).json({ error: { code: 'AUTH_REQUIRED', message: 'Translation is unavailable until sign-in is enabled.' } });
        return;
    }
    const parsed = translateRequest.safeParse(request.body);
    if (!parsed.success) {
        response.status(400).json({ error: { code: 'INVALID_REQUEST', message: 'Confirm the AI notice and provide text up to 1,000 characters and supported languages.' } });
        return;
    }
    const apiKey = process.env.SARVAM_API_KEY;
    if (!apiKey || apiKey === 'replace-me') {
        response.status(503).json({ error: { code: 'AI_NOT_CONFIGURED', message: 'Translation is not configured on this server.' } });
        return;
    }
    try {
        const upstream = await fetch(`${process.env.SARVAM_BASE_URL ?? 'https://api.sarvam.ai'}/translate`, {
            method: 'POST',
            headers: { 'api-subscription-key': apiKey, 'content-type': 'application/json' },
            body: JSON.stringify({
                input: parsed.data.text,
                source_language_code: parsed.data.sourceLanguage,
                target_language_code: parsed.data.targetLanguage,
                model: 'mayura:v1',
                mode: parsed.data.mode,
                numerals_format: parsed.data.numeralsFormat,
                ...(parsed.data.speakerGender ? { speaker_gender: parsed.data.speakerGender } : {}),
            }),
            signal: AbortSignal.timeout(30_000),
        });
        if (!upstream.ok) {
            const status = upstream.status;
            const mappedStatus = status === 402 ? 402 : status === 429 ? 429 : 502;
            const code = status === 402 ? 'AI_CREDITS_EXHAUSTED' : status === 429 ? 'AI_RATE_LIMITED' : 'AI_UPSTREAM_ERROR';
            response.status(mappedStatus).json({ error: { code, message: status === 402 ? 'AI credits are finished.' : status === 429 ? 'Sarvam AI is busy. Try again in a moment.' : 'Translation could not be completed right now.' } });
            return;
        }
        const result = await upstream.json();
        if (typeof result.translated_text !== 'string' || !result.translated_text) {
            response.status(502).json({ error: { code: 'AI_BAD_RESPONSE', message: 'Sarvam AI returned no translation.' } });
            return;
        }
        response.json({ translatedText: result.translated_text, model: 'mayura:v1' });
    }
    catch {
        // Never print request text, API credentials, or upstream response bodies.
        response.status(502).json({ error: { code: 'AI_UNAVAILABLE', message: 'Translation could not be completed right now.' } });
    }
});
app.post('/api/ai/transcribe', express.raw({ type: ['audio/webm', 'audio/wav', 'audio/mpeg', 'audio/mp4', 'audio/ogg'], limit: '10mb' }), async (request, response) => {
    const remoteAddress = request.socket.remoteAddress;
    const isLoopback = remoteAddress === '127.0.0.1' || remoteAddress === '::1' || remoteAddress === '::ffff:127.0.0.1';
    // Authentication does not exist yet. Never expose a billable proxy publicly before it does.
    if (process.env.NODE_ENV === 'production' || !isLoopback) {
        response.status(503).json({ error: { code: 'AUTH_REQUIRED', message: 'Transcription is unavailable until sign-in is enabled.' } });
        return;
    }
    if (request.header('x-ai-confirmed') !== 'true') {
        response.status(400).json({ error: { code: 'CONSENT_REQUIRED', message: 'Confirm the AI notice before sending this recording.' } });
        return;
    }
    const audio = request.body;
    const contentType = request.header('content-type') ?? '';
    const extensionByType = {
        'audio/webm': 'webm',
        'audio/wav': 'wav',
        'audio/mpeg': 'mp3',
        'audio/mp4': 'm4a',
        'audio/ogg': 'ogg',
    };
    const extension = extensionByType[contentType];
    const language = request.header('x-audio-language');
    if (!Buffer.isBuffer(audio) || audio.length === 0 || !extension || (language && !['hi-IN', 'en-IN', 'te-IN'].includes(language))) {
        response.status(400).json({ error: { code: 'INVALID_REQUEST', message: 'Provide an audio recording in a supported format and language.' } });
        return;
    }
    const apiKey = process.env.SARVAM_API_KEY;
    if (!apiKey || apiKey === 'replace-me') {
        response.status(503).json({ error: { code: 'AI_NOT_CONFIGURED', message: 'Transcription is not configured on this server.' } });
        return;
    }
    try {
        const form = new FormData();
        form.set('file', new Blob([new Uint8Array(audio)], { type: contentType }), `voice.${extension}`);
        form.set('model', 'saaras:v4');
        form.set('mode', 'transcribe');
        form.set('language_code', language ?? 'unknown');
        if (language)
            form.set('sample_rate', '16000');
        const upstream = await fetch(`${process.env.SARVAM_BASE_URL ?? 'https://api.sarvam.ai'}/speech-to-text`, {
            method: 'POST',
            headers: { 'api-subscription-key': apiKey },
            body: form,
            signal: AbortSignal.timeout(45_000),
        });
        if (!upstream.ok) {
            const status = upstream.status;
            const mappedStatus = status === 402 ? 402 : status === 429 ? 429 : 502;
            const code = status === 402 ? 'AI_CREDITS_EXHAUSTED' : status === 429 ? 'AI_RATE_LIMITED' : 'AI_UPSTREAM_ERROR';
            response.status(mappedStatus).json({ error: { code, message: status === 402 ? 'AI credits are finished.' : status === 429 ? 'Sarvam AI is busy. Try again in a moment.' : 'Transcription could not be completed right now.' } });
            return;
        }
        const result = await upstream.json();
        if (typeof result.transcript !== 'string' || !result.transcript) {
            response.status(502).json({ error: { code: 'AI_BAD_RESPONSE', message: 'Sarvam AI returned no transcript.' } });
            return;
        }
        response.json({ transcript: result.transcript, languageCode: typeof result.language_code === 'string' ? result.language_code : (language ?? 'unknown') });
    }
    catch {
        // Do not print audio, transcript, API credentials, or upstream response bodies.
        response.status(502).json({ error: { code: 'AI_UNAVAILABLE', message: 'Transcription could not be completed right now.' } });
    }
});
app.post('/api/ai/speak', async (request, response) => {
    const remoteAddress = request.socket.remoteAddress;
    const isLoopback = remoteAddress === '127.0.0.1' || remoteAddress === '::1' || remoteAddress === '::ffff:127.0.0.1';
    // Authentication does not exist yet. Never expose a billable proxy publicly before it does.
    if (process.env.NODE_ENV === 'production' || !isLoopback) {
        response.status(503).json({ error: { code: 'AUTH_REQUIRED', message: 'Speech is unavailable until sign-in is enabled.' } });
        return;
    }
    const parsed = speechRequest.safeParse(request.body);
    if (!parsed.success) {
        response.status(400).json({ error: { code: 'INVALID_REQUEST', message: 'Confirm the AI notice and provide text up to 2,500 characters with a supported language.' } });
        return;
    }
    const apiKey = process.env.SARVAM_API_KEY;
    if (!apiKey || apiKey === 'replace-me') {
        response.status(503).json({ error: { code: 'AI_NOT_CONFIGURED', message: 'Speech is not configured on this server.' } });
        return;
    }
    try {
        const upstream = await fetch(`${process.env.SARVAM_BASE_URL ?? 'https://api.sarvam.ai'}/text-to-speech`, {
            method: 'POST',
            headers: { 'api-subscription-key': apiKey, 'content-type': 'application/json' },
            body: JSON.stringify({
                text: parsed.data.text,
                language_code: parsed.data.language,
                model: 'bulbul:v4-flash',
                speaker: speakers[parsed.data.language],
            }),
            signal: AbortSignal.timeout(30_000),
        });
        if (!upstream.ok) {
            const status = upstream.status;
            const mappedStatus = status === 402 ? 402 : status === 429 ? 429 : 502;
            const code = status === 402 ? 'AI_CREDITS_EXHAUSTED' : status === 429 ? 'AI_RATE_LIMITED' : 'AI_UPSTREAM_ERROR';
            response.status(mappedStatus).json({ error: { code, message: status === 402 ? 'AI credits are finished.' : status === 429 ? 'Sarvam AI is busy. Try again in a moment.' : 'Speech could not be created right now.' } });
            return;
        }
        const result = await upstream.json();
        const audioBase64 = result.audios?.[0];
        if (typeof audioBase64 !== 'string' || !audioBase64) {
            response.status(502).json({ error: { code: 'AI_BAD_RESPONSE', message: 'Sarvam AI returned no audio.' } });
            return;
        }
        response.json({ audioBase64, mimeType: 'audio/wav' });
    }
    catch {
        // Do not print request text, API credentials, or upstream response bodies.
        response.status(502).json({ error: { code: 'AI_UNAVAILABLE', message: 'Speech could not be created right now.' } });
    }
});
app.listen(port, () => {
    console.log(`Maata Chat API listening on ${port}`);
});
