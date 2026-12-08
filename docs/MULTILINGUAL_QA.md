# AURA AI Multilingual QA Checklist

## Current scope
- Interface language selector: Persian, English, Arabic, Turkish, German, French, Spanish, Portuguese, Chinese, Japanese, Hindi, Urdu and Russian.
- First-visit browser-language detection: selects a supported browser language only when no saved user choice exists.
- Manual language choice is persisted in browser local storage.
- Backend instruction: answer in the user's language. This is model-driven language matching, not a guarantee of equal fluency in every language.

## Manual test matrix
For each language, select it in the header, reload the page, and confirm the selection persists. Then sign in and send the sample prompt. Confirm that the assistant replies in the same language as the prompt, not merely the selected interface language.

| Language | Sample prompt |
|---|---|
| Persian | سه راه برای بهتر برنامه‌ریزی کردن پیشنهاد بده. |
| English | Suggest three ways to plan my day better. |
| Arabic | اقترح ثلاث طرق لتنظيم يومي بشكل أفضل. |
| Turkish | Günümü daha iyi planlamak için üç öneri ver. |
| German | Nenne drei Tipps, um meinen Tag besser zu planen. |
| French | Donne-moi trois conseils pour mieux organiser ma journée. |
| Spanish | Dame tres consejos para organizar mejor mi día. |
| Portuguese | Dê três dicas para organizar melhor meu dia. |
| Chinese | 请给我三个更好规划一天的建议。 |
| Japanese | 1日をより上手に計画する方法を3つ教えてください。 |
| Hindi | मेरे दिन की बेहतर योजना बनाने के तीन सुझाव दें। |
| Urdu | میرے دن کی بہتر منصوبہ بندی کے لیے تین تجاویز دیں۔ |
| Russian | Предложи три способа лучше планировать мой день. |

## Functional checks
- [ ] Browser language is detected on first visit when supported.
- [ ] A saved manual choice overrides browser language on later visits.
- [ ] RTL layout is used for Persian, Arabic and Urdu; LTR for other listed languages.
- [ ] Sign-up, login, password recovery and chat controls remain usable after switching languages.
- [ ] Chat replies follow the language of the user's message.
- [ ] Usage and admin panels show understandable status messages.
- [ ] No layout overflow on a narrow Android screen.

## Release notes / limitations
- Language selection translates the main interface strings, but server-generated authentication, quota, network and error messages may still contain Persian or English until each path is localized.
- Language detection is based on the browser's preferred language, not geolocation.
- Language quality depends on the configured AI model and must be checked by fluent speakers before marketing a language as fully supported.
- Do not claim support for every language or native-level quality without validation.
