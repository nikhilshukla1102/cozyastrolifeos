# AstroLife AI

Open a profile in [CozyAstro LifeOS](https://cozyastrolifeos.cozyastrolifeos.workers.dev/), then choose **My Universe → AstroLife AI → Account**. The original **Life report → Ask** remains available offline. A guest who submits an AI question sees a busy message. The browser does not transmit that question.

## Reading method

The browser calculates the chart. The language model explains supplied evidence. A reading is an interpretation for reflection. Neither an accurate ephemeris nor a positive rating establishes predictive accuracy.

| Reference | Design choice |
| --- | --- |
| [Vedic AI](https://github.com/VU3RAZ/vedic-ai) | Compute the chart and timing rules separately. Send structured findings and keep the model from calculating new positions. |
| [AI Kundali Pro](https://github.com/neerajjhaji/AI_Kundali_Pro) | Use a question-specific projection, a fixed chart convention, explicit supporting factors and checks for missing birth time. |
| [PyJHora](https://github.com/jeganad/PyHora) | Treat dasha, yoga and divisional calculations as distinct algorithms whose conventions matter. |

These are design references. No external book corpus, rules database, weights or code from these projects were imported. Existing app rules and attribution are in `../astro/readingRules.ts` and `public/third-party-readings.txt`.

1. `chartContext.ts` parses the topic and requested dates. It selects D1 whole-sign placements, rulers, classical aspects, strength, active yogas, Ashtakavarga, stable divisions and local-noon transit samples. Career uses the 10th house and D10, relationships the 7th and D9, money the 2nd and D2, education the 9th and D24.
2. Vimshottari lords and their links to the topic are computed at each sampled date. Gochara is evaluated from the natal Moon. Endpoints of a range are samples. They cannot establish a continuous favorable period or the date of a future event.
3. With uncertain time the browser suppresses precise periods, strengths, degrees and yogas. When D1 is unstable only stable sign placements remain. The model should acknowledge conflicting evidence, avoid promises, and suggest a low-risk step. It can still make mistakes. Review the chart JSON under the composer to audit a reading.
4. The client supplies facts, never access rights or usage counts. A modified client can submit different facts. The service does not independently recalculate a chart or verify each generated claim.

## Data flow and operations

- `client.ts` uses a public Supabase key. A random browser-local ID links a profile to its conversations. Clearing browser storage or restoring a profile under a new ID loses that link. Delete chats before removing a local profile.
- Supabase project `luylwgsxbuwnxophsiwm` in Mumbai runs `backend/index.ts` as the `astrolife-chat` Edge Function. It verifies the bearer token with Supabase Auth before calling any database function. It rejects anonymous and unconfirmed users. Platform JWT verification is off because the handler does its own Auth check. The service key comes from Supabase. Never put it in Vite variables.
- `backend/schema.sql` is the one-time database setup already applied to this project. The private schema has RLS and no client grants. Only the server can call the dispatch function. The dashboard owner is the Auth UUID in the private settings row. The owner sees aggregate usage across accounts and their own profile's chats. The dashboard does not reveal other users' chat text.
- `backend/worker.mjs` is the separate Cloudflare `astrolife-ai` Worker. Bind Workers AI as `AI` and keep `CHAT_KEY` as a Worker secret matching the randomly generated `astro_ai.settings.worker_key`. Keep this value out of the browser, repository and logs. The Worker receives a chart, language, style, question and at most one short previous exchange. It gets no Supabase credentials, user email, profile name, original birth fields, journal or tasks. Free-text questions can contain personal information.
- Supabase stores questions, answers and ratings. History covers 30 days and at most 150 turns per profile. A subsequent reservation purges expired chats and usage rows older than 90 UTC days. No background purge runs while idle. Deleting a thread removes its text and ratings while preserving usage counts. PDF and JSON downloads are generated locally.
- For production verification links, set the Site URL in [Supabase URL Configuration](https://supabase.com/dashboard/project/luylwgsxbuwnxophsiwm/auth/url-configuration) to the live site. [Supabase's built-in email service](https://supabase.com/docs/guides/auth/auth-smtp) limits recipients and delivery volume. Check delivery to non-team users before opening public registration. No paid mail service is configured.

## Free allocation and planning

[Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/) lists 10,000 free neurons per UTC day across the account. [Gemma 4 26B A4B IT](https://developers.cloudflare.com/workers-ai/models/gemma-4-26b-a4b-it/) is the selected model. [Supabase Free](https://supabase.com/pricing) also has database, bandwidth and authentication quotas. Remain on Free and check the provider dashboards. App counters cannot observe other Workers in the same account, plan changes or provider price changes.

| Control | Current value |
| --- | --- |
| Attempts per account, across profiles | 5 per UTC day |
| Cooldown | 15 seconds, with up to 90 seconds for an outstanding attempt |
| Question and response | 600 characters and 450 generated tokens |
| App budget | 8,000 estimated neurons per UTC day, no alternate provider |
| Reservation | 145 neurons per attempt before inference, serialized in Postgres |
| Estimated neurons after metering | Round up (9,091 × input tokens + 27,273 × output tokens) / 1,000,000 |

The Worker bounds the serialized messages to 13,500 UTF-8 bytes. The reservation includes a template margin. An error or missing provider counters can retain the entire reservation. Rejected guest requests never reach the model. The dashboard measures only this application and excludes isolated direct provider checks. The shared balance is an estimate, not an invoice.

After a week, use **Usage** to compare peak unique users, attempts, failures and neurons per answered request. For a conservative daily limit, divide the budget minus one reservation by peak active accounts and a high observed cost per reply, then round down. For example, with 50 accounts and 40 neurons per reply, the result is 3 attempts. Reduce `daily_limit` or `budget` in the private settings row if needed. A zero budget pauses inference. Keep headroom for other Workers.

## Feedback and future models

The default response style learns from the signed-in user's helpful and unhelpful ratings on that profile. Recently downvoted answers are excluded from follow-up context. Manual style selection overrides the default. This changes the prompt, never the base weights or production code.

After marking a new reply helpful, expand the data section to download the current session's helpful examples as JSONL. The original chart evidence is kept in memory for that export. Examples may identify people and follow-ups may lack necessary context. Obtain permission, remove personal information, validate chart claims and separate evaluation cases before any training. No automatic sharing or training job is enabled. [Cloudflare fine-tuned inference](https://developers.cloudflare.com/workers-ai/features/fine-tunes/) requires a supported base model and a compatible adapter. Adapters are not interchangeable between unrelated models.

For a replacement, verify free availability and the response schema, update the identifier in the Worker and Edge Function, and revise the reservation and neuron rates in a new database migration. Test missing usage, truncation, uncertain birth times, date comparisons and English, Hindi and Gujarati answers. Run `bun run lint`, `node --import tsx --test src/astro/*.test.ts src/astrolife-ai/*.test.ts` and `bun run build`. Deploy the Worker with existing secrets preserved, deploy the function with its Auth check, then publish the static build. Keep a previous version available for rollback.
