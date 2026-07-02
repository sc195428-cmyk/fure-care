# Future Care AI Voice OS — Product Requirements

**Tagline:** "The AI Workforce for Real Estate"

Ultra-premium enterprise SaaS mobile app (Expo React Native) with dark obsidian glassmorphism aesthetic — inspired by Apple, Tesla, Stripe & Linear. Custom JWT auth. Emergent LLM key for AI (Claude Sonnet 4.6 / GPT-5.2 / Gemini 3 Pro). ElevenLabs voice, Twilio calls, WhatsApp & Email dispatch — **MOCKED with clearly labelled placeholders** until user provides keys.

## Modules delivered

1. **Onboarding + Auth** — animated waveform hero, JWT email/password auth (bcrypt). Demo account auto-seeded.
2. **Dashboard (Ops)** — live AI status, today's revenue, KPIs (calls today, running calls, qualified leads, meetings scheduled, conversion, target), daily target progress, weekly growth chart, monthly report, AI employees performance, live activity feed.
3. **Calling Center** — auto queue / manual dial, live active call card with encrypted waveform, controls (mute · transfer · conference · record · callback · end), real-time emotion detection bars, AI whisper suggestions, live transcript, queue with retry/busy/wrong-number detection.
4. **CRM (Lead Management)** — extended lead schema (name · phone · email · country · language · budget · property type · area · source · notes · tags), auto-scoring 0–99, filter chips (sticky horizontal), search, long-press multi-select bulk actions (delete · qualify · tag VIP), CSV/Excel/HubSpot/Salesforce paste-import with duplicate-by-phone detection.
5. **Lead Detail + CRM Memory** — Overview / Timeline / Memory tabs. Memory shows preferences (budget · tier · type · area · language · country · tags), call summaries, meetings, follow-up schedule, and conversation history with the AI. Timeline auto-appends stage changes.
6. **Property Management** — full property schema (photos · videos · floor plans · developer · amenities · payment plan · ROI · nearby metro/schools/hospitals · status) with automatic AI lead matching scored 0–99 based on budget compatibility + stage + interest.
7. **AI Team** — 4 pre-trained executives (Aria · Julian · Mira · Dax) with direct brief chat runnable against Claude / GPT / Gemini.
8. **Personality Studio** — Maya (Senior Property Consultant): 9 behavior traits with strength bars, 7 languages with same identity, signature phrases, core system directive.
9. **Call Flow** — 11-step blueprint (Greeting → Identity → Availability → Requirements → Recommendation → Objection → Qualification → Booking → Transfer → CRM update → Follow-up) with example quotes.
10. **Voice Studio** — Library / Clone / Test tabs. Sliders for speed · pitch · warmth · confidence · pause. Emotion & speaking-style chips. 8 languages with identity preservation. Version history. **MOCKED — needs ElevenLabs key.**
11. **Analytics** — Cumulative funnel visualisation, conversion & answer rate, revenue pipeline by stage, top AI agent ranking, lead source distribution.
12. **Automation** — WhatsApp (Brochure · Payment Plan · Floor Plan · Meeting Reminder · Follow-up) and Email (Proposal · Quotation · Brochure · Meeting Confirm · Thank-you) templates with placeholder substitution, mocked dispatch, and delivery log. **MOCKED — wire Twilio/Meta WABA + SendGrid.**
13. **Settings** — Company profile · Business hours per weekday · Calling rules (retries, intervals, concurrency, weekend block, auto-transfer) · Languages · Voice defaults · Security (2FA · SSO · IP allowlist · session timeout · audit retention) · API keys · 8-integration grid (ElevenLabs · Twilio · WhatsApp · SendGrid · HubSpot · Salesforce · Slack · Google Calendar) · Backup (auto · frequency · retention) · Role-based access (5 role tiers).

## Tech stack

- **Frontend:** Expo Router, React Native, expo-blur, expo-linear-gradient, react-native-reanimated, react-native-keyboard-controller, @expo/vector-icons.
- **Backend:** FastAPI, Motor (Mongo), bcrypt + JWT auth, emergentintegrations (Claude / GPT / Gemini).
- **DB:** MongoDB collections — users · ai_employees · leads · lead_events · properties · calls · ai_messages · meetings · followups · voice_profiles · automation_templates · automation_logs · settings.

## Preview

- Public URL: `EXPO_PUBLIC_BACKEND_URL` (root serves Expo web bundle; `/api/*` routes to FastAPI on `:8001`).
- Demo login: **demo@futurecare.ai / Demo@2026** (workspace auto-seeded on login).

## Mocked flows (needs user keys to go live)

1. **ElevenLabs TTS / voice cloning** — UI only, no audio synthesis.
2. **Call recording, playback & emotion detection** — visual only (waveform + sample bars).
3. **WhatsApp Business API dispatch** — templates substitute placeholders and log to `automation_logs`, but no message is transmitted.
4. **SendGrid / Resend email dispatch** — same as above.
5. **Twilio outbound dialing** — call queue statuses are simulated from lead data.
