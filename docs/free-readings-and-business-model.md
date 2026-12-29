# How CozyAstro can keep Kundali readings free

**Recommendation** — Let people use charts, Ask my Kundali, custom dates, year comparisons, the journal, planner and PDFs without an account or payment. If the product needs revenue, test an optional human review service separately. No payment, merchant tracking or consultation booking has been enabled.

## What GrahaDisha publishes

I used CodeReveal’s GrahaDisha as the reference. These are advertised offers. They do not establish sales, profitability or forecast accuracy.

| Public offer | Decision for CozyAstro |
| --- | --- |
| [Free Kundli, daily guidance and chart tools](https://grahadisha.com/) introduce the service. [Google Play](https://play.google.com/store/apps/details?id=in.codereveal.grahadisha) also lists saved profiles and premium reports. | Open a specific question directly from Today. Reuse the selected profile. Let people change the date, see the reason and save one action. |
| [Individual reports](https://grahadisha.codereveal.in/premium-kundli) address specific topics and are offered as one-time purchases. | Offer named topics and date-specific printouts for free. Explain the assumptions, calculation settings and limits on each reading. |
| [Consultation options](https://grahadisha.codereveal.in/consultancy) list a written report at ₹249, chat at ₹399 and a call at ₹599. | Test interest in an optional written review by a named human before operating live chat. Quote the reviewer, scope, turnaround, privacy terms, price and cancellation conditions before collecting payment. |
| [Merchant programme](https://grahadisha.com/earn-with-grahadisha) advertises commissions of up to 50% on confirmed report sales. | Defer referral incentives. Start with a free invitation link without birth data. Consider a transparent partner programme only after verified demand, reviewer capacity and actual delivery costs are known. |

## A small first experiment

1. Invite people to try a free reading for a real question, compare two dates and schedule one next step. Ask which step was unclear, which fact mattered and whether they would return.
2. Separately offer an opt-in interview about human review. Do not transmit a profile automatically. Let a person choose exactly what to share. Private journals, saved charts and wellness records should remain excluded by default.
3. Measure completed questions, follow-up rate, saved actions, irrelevant answers, repeat use and requested human reviews in a consented pilot. Use aggregate counts. Avoid retaining questions or birth details as analytics.
4. Before launching a paid service, calculate contribution per completed order as receipts less reviewer compensation, transaction fees, refunds, support and any referral payment. Use measured costs and demand. An advertised competitor price is not a viable price estimate.
5. Keep the whole automated experience free even if the experiment ends. Avoid fear-based warnings, paid remedies tied to negative forecasts and claims that payment makes predictions more accurate.

## Engineering and quality checks

- Forecasts run on the user’s device. No new service, account or metered model is required. Hosting, developer time and device resources still have costs.
- The [Rashisvara outlook engine](https://github.com/ujjwl-rizzn/Rashisvara/blob/84fb88c71cfffdc5150a82e58421167caa344500/js/outlook.js) informs Moon-relative gochara and planet priority. The [Jyotish timeline](https://github.com/prisriorg/jyotish/blob/b5055885f627c0bcac0d81fc6f9d7be8f2aeef31/src/predictions/dasha_timeline.ts) informs topic links, house ownership and competing indications. See [redistribution notices](../public/third-party-readings.txt).
- The annual solar return uses the selected sidereal Sun, return location and projected Muntha. It is a focused Varshaphal reading. It does not include every Tajaka technique. The ordinary year view uses January through December.
- Check the engine with the built-in profiles and synthetic boundary cases. Independently test utility and real-world predictive claims. Pre-register any concrete claim with a deadline, record failures and unknown outcomes and compare results with a baseline on new cases.
