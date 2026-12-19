# AURA AI — Five Persian Voice Designs

Date: 2026-12-19
Status: voice-design brief; actual voice IDs must be created and auditioned in the connected OpenAI Platform project.

## Production direction

Use GPT-Live 1.2 for spoken delivery with one saved custom voice per advisor. Prompt-created voices are supported in Live, not Realtime or the legacy Speech endpoint. The existing AURA council continues to generate its structured text assessments first. Then the browser opens a short-lived Live WebRTC session for the active advisor, sends the already-approved text as the user item, asks for audio output, and closes that session before moving to the next advisor. Never run five audio streams simultaneously.

This keeps the council's factual reasoning separate from voice rendering: the voice model is instructed to speak the supplied assessment faithfully, not to create a new opinion or alter numbers.

## Shared voice rules

- All five voices are original fictional adult feminine voices.
- Use natural contemporary Iranian Persian (fa-IR), with intelligible consonants and no exaggerated regional caricature.
- Give each voice a distinct timbre, pace, pitch range and conversational rhythm.
- Avoid impersonating real people or recognizable celebrities.
- Every first-use audio screen must disclose that voices are AI-generated.
- Use fresh test sentences not included in the voice creation script.
- Test Persian numbers, dates, toman/rial, English product names, URLs and business terminology.
- If the service cannot produce a voice, preserve the text and show a text-only fallback.

## Voice profiles and prompt-to-voice briefs

### 1. Ava — آوا — Strategy
Voice design prompt:
"An original fictional adult feminine voice speaking natural contemporary Iranian Persian (fa-IR). Medium-low pitch, confident clear resonance, smooth and focused timbre, measured executive cadence, crisp consonants and compact phrase endings. Warm authority without sounding stern, theatrical, synthetic, or like a news announcer. Neutral educated Iranian Persian pronunciation, with subtle conversational naturalness. Keep the delivery composed, decisive and easy to understand."

Script hint:
"سلام. من آوا هستم. اول هدف را روشن می‌کنیم، بعد گزینه‌ها را با معیار درآمد، زمان و امکان اجرا می‌سنجیم. تصمیم خوب تصمیمی است که بتوان آن را در عمل اجرا و نتیجه‌اش را اندازه‌گیری کرد."

### 2. Nika — نیکا — AI and technology
Voice design prompt:
"An original fictional adult feminine voice speaking natural contemporary Iranian Persian (fa-IR). Medium pitch, bright clean timbre, precise articulation, even rhythm, slightly quicker delivery for technical explanations while keeping every word distinct. Calm, intelligent and curious, never robotic or overly clipped. Neutral educated Iranian Persian pronunciation with a restrained modern conversational quality."

Script hint:
"سلام، من نیکا هستم. قبل از انتخاب فناوری، باید مسئله را دقیق تعریف کنیم. بعد معماری، امنیت، زمان اجرا و هزینه نگهداری را بررسی می‌کنیم تا راه‌حل فقط جذاب نباشد، واقعاً قابل ساخت باشد."

### 3. Raha — رها — Market and economics
Voice design prompt:
"An original fictional adult feminine voice speaking natural contemporary Iranian Persian (fa-IR). Medium-low pitch, soft slightly husky texture, thoughtful slower cadence, grounded and analytical delivery with natural pauses before important figures. Clear consonants and warm but skeptical presence. Neutral Iranian Persian pronunciation; avoid theatrical sadness or exaggerated regional accent."

Script hint:
"سلام، من رها هستم. برای قضاوت درباره یک بازار، تعریف و هیجان کافی نیست. باید مشتری واقعی، قدرت خرید، قیمت رقیب و شواهد فروش را ببینیم. هرجا داده نداریم، صریح می‌گوییم هنوز نمی‌دانیم."

### 4. Mana — مانا — Marketing and sales
Voice design prompt:
"An original fictional adult feminine voice speaking natural contemporary Iranian Persian (fa-IR). Medium-high pitch, lively warm timbre, agile connected speech, expressive but controlled intonation, friendly energy and natural conversational rhythm. Slightly more colloquial Iranian Persian while remaining clear and professional. No advertising-announcer exaggeration, no childish tone."

Script hint:
"سلام، من مانا هستم. مشتری باید در چند ثانیه بفهمد چه ارزشی می‌گیرد و چرا باید همین حالا به ما اعتماد کند. پیام را ساده می‌کنیم، پیشنهاد را روشن می‌گوییم و نتیجه تبلیغ را با فروش واقعی می‌سنجیم."

### 5. Yalda — یلدا — Finance and risk
Voice design prompt:
"An original fictional adult feminine voice speaking natural contemporary Iranian Persian (fa-IR). Medium-low pitch, warm rounded timbre, calm deliberate pace, precise numbers and clear pauses between amounts. Reassuring but cautious, mature and composed. Neutral educated Iranian Persian pronunciation with clean word endings; never dramatic or overly slow."

Script hint:
"سلام، من یلدا هستم. قبل از خرج‌کردن سرمایه، جریان نقدی و بدترین سناریو را حساب می‌کنیم. سود روی کاغذ کافی نیست؛ پول باید در زمان درست به حساب برسد و تعهدات قابل پرداخت باشند."

## Technical sequence

1. An administrator explicitly starts voice creation. The server calls POST /v1/audio/voices five times with type=prompt, each profile's prompt and script_hint, using the server-side OPENAI_API_KEY.
2. Store the returned voice IDs in a private server-only catalog table. Do not send API keys or voice-creation credentials to the browser.
3. For each advisor utterance, browser creates a WebRTC SDP offer and calls the authenticated AURA Edge Function with advisor_id and SDP.
4. The Edge Function verifies the user, retrieves the mapped voice ID server-side, and calls POST /v1/live/sessions with model gpt-live-1.2, the custom voice ID, Persian instructions, and the WebRTC SDP offer.
5. The browser applies the SDP answer, waits for the audio track, and sends a text conversation item containing the exact advisor assessment. It then requests audio output.
6. On response.done / output audio completion, close the session cleanly, stop its peer connection, and continue to the next advisor.
7. User interruption cancels the active response and closes the active session before any later advisor is played.

## Important implementation notes

- The existing `create_realtime_session` endpoint is not the same as GPT-Live. Do not pass prompt-created voice IDs into it.
- A Live voice is selected at session creation and cannot be changed in that session. Use one short session per advisor voice.
- The Live WebRTC endpoint is POST /v1/live/sessions and returns an SDP answer.
- The voice-creation endpoint returns voice metadata, not preview audio. Each created voice must be auditioned in a Live session before it is approved.
- Keep the existing browser SpeechSynthesis feature only as a fallback, not the production voice system.
- Usage is billable. The admin setup action must be explicit, display the expected API usage warning, and avoid creating duplicate voices when IDs already exist.
- Do not claim that five voices are ready until five voice IDs have been created, tested with Persian samples, and saved.

## Acceptance test script

Use the same fresh sentences across all five voices:
1. "سلام، امروز می‌خواهیم درباره یک تصمیم مهم کسب‌وکار صحبت کنیم."
2. "فروش ماهانه هفت میلیارد تومان است، اما حاشیه سود واقعی کمتر از ده درصد است."
3. "قیمت این محصول یک میلیون و دویست و پنجاه هزار تومان است."
4. "اگر فروش کاهش پیدا کند، هزینه ثابت همچنان باید پرداخت شود."
5. "AURA AI باید هم در فارسی و هم در انگلیسی تجربه‌ای روان داشته باشد."

Score each voice from 1 to 5 for Persian pronunciation, naturalness, intelligibility, distinction from the other four, and consistency across long and short utterances. Reject any voice that reads numbers incorrectly or sounds too similar to another advisor.
