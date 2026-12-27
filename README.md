# Pakka पक्का

**Fix the plan before you take the risk.**

Pakka is a goal planner for young earners. You say what you want to buy and when, in Hindi, English or both. It works out whether your savings will get there, fixes the plan in the safest order, and bends with you when a month goes wrong.

**[Open the prototype](https://jeetjhawar.github.io/pakka/)** (works on a phone or a laptop, no login)

![Pakka on a laptop: the plan screen beside the engine's working](docs/plan.png)

## What to try

1. Type your own goal on **Goal** and tap *Read my goal*. If something is missing, Pakka asks. It never guesses.
2. On **Plan**, pick a fix, or choose *None of these work for me* to see the risk check.
3. Read the catch, approve the plan, then drag the month slider on **Track** and test a price jump, a market fall or two months without salary.
4. On **Track**, open *Payday Check* and pick a festival month. Save less, and watch the rest of the plan rework itself so the date still holds.
5. Paste a WhatsApp money tip on **Check**.

The panel beside the phone shows what the engine is doing at every step, with a table of every month.

## How it decides

```mermaid
flowchart TD
    A[Price the goal on the day you buy] --> B{Can debt and savings reach it?}
    B -- Yes --> Z[Equity stays at 0%]
    B -- No --> C[Fix the plan: save more, buy later, or trim the goal]
    C -- One of them works --> Z
    C -- User turns down all three --> D{Do all four checks pass?}
    D -- No --> Z
    D -- Yes --> E[Equity up to 30%, then 20%, then 0% in the last year]
    Z --> F[Check every month. Hold if within 1% of the goal]
    E --> F
```

The four checks are: an emergency fund, a date that can move, spare savings that could repair a 35% fall, and better than even odds of reaching the goal.

## Why the plan bends

The biggest risk to a two-year goal isn’t a market fall. It’s giving up. If our sample user stops saving after month 9, he ends ₹52,701 short. If he had put everything in equity and the market fell 15%, he would end ₹19,889 short.

So each payday Pakka suggests what he can really save, he changes or approves it, and the engine reworks the remaining months. Two paydays at ₹1,000 instead of ₹3,450 mean ₹3,800 a month afterwards, and the bike still arrives in month 24.

## When equity is allowed

If the equity part grows enough to cover the goal safely, Pakka locks the gain. In our ₹3.6 lakh test goal, that one rule lifts the chance of getting there from 51 to 80 in 100.

## What is real and what is simplified

| Part | In this prototype | In the product |
|---|---|---|
| Plan, split, odds, events | The full engine, running in your browser | The same engine on a server, with every decision logged |
| Reading a goal or a tip | Simple rules in `js/parse.js` | A small language model, with the same output fields |
| Payday suggestion | You pick the kind of month | A model learns usual costs from past payments, with consent |
| Prices and rates | You set them, or trigger an event | Live price, rate and tax sources |
| Money movement | None | Orders only after the user approves |

## Code

| File | What it does |
|---|---|
| `js/engine.js` | All the maths. No AI and no page code |
| `js/parse.js` | Reads a goal or tip in English, Hinglish or Hindi |
| `js/payday.js` | Suggests what to save this payday |
| `js/app.js` | Screens and state |
| `js/art.js` | Icons and charts |
| `tests/` | Checks for the engine, the reader and Payday Check |

There is nothing to install or build. To run it and its tests:

```bash
npm start        # then open http://localhost:8080
npm test         # needs Node 22
```

## Assumptions

- Debt funds earn 7% a year and savings 3%, from the case. Neither is guaranteed.
- Equity averages 11% a year with 16% volatility. This is our assumption.
- Money is added at the end of each month, and the last three months sit in savings.
- Taxes, fees and exit loads are left out.

Made for PMx 2027 by Jeet Jhawar, IIM Kozhikode. This is a concept. It is not a Groww product and not investment advice.

Typefaces: [Inter Tight](https://github.com/rsms/inter) for English and numbers, [Anek](https://github.com/EkType/Anek) for Hindi, both under the SIL Open Font License.
