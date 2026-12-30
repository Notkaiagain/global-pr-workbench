# Global PR Workbench

**AI for PR professionals.**

Global PR Workbench brings media coverage, outreach and campaign results together in one open-source workspace. It’s built for startups, mid-sized businesses and PR professionals who want to spend less time chasing updates and make a limited budget go further.

[![Rotate the stakeholder globe, filter by market and review a launch](assets/walkthrough.gif)](https://global-pr-workbench-demo.sparsecarp5.chatgpt.site/#planning)

*Explore the stakeholder map across three regions, then review a launch. All examples use fictional data.*

| Morning briefing | Campaign review |
| --- | --- |
| [![Coverage, sentiment and recurring themes](assets/overview.jpg)](assets/overview.jpg) | [![Launch coverage and outstanding tasks](assets/review.jpg)](assets/review.jpg) |

## What each section helps you do

| Section | How it helps |
| --- | --- |
| **Overview** | Scan headlines, sentiment and recurring topics to decide what belongs in your morning briefing. |
| **Stakeholders & Calendar** | Map priority contacts by market and plan your next briefing, event or follow-up. |
| **Tasks** | Give every pitch a clear owner, deadline and measure of success. |
| **Media Coverage** | Find stories by headline, outlet or topic and keep the original sources alongside your assessment. |
| **Risk Watch** | Flag emerging reputational risks and decide what to monitor, address or escalate. |
| **Competitors** | Compare mentions in the coverage you’ve collected and see which stories are earning your competitors attention. |
| **Campaign Review** | Review coverage, sentiment and completed tasks for one campaign at a time. |
| **Workspace** | Set your organisation, monitoring priorities, competitors and storage preferences. |

## Get started

Unzip the project, open `docs/index.html` and choose **Start blank** to set up your organisation, add coverage and assign tasks.

Automated monitoring requires an API connection.

Released under the [MIT Licence](LICENSE). Free to use, modify and adapt for personal and commercial purposes, subject to the licence terms.

Copyright (c) 2027 Kai

[**Try the interactive demo →**](https://global-pr-workbench-demo.sparsecarp5.chatgpt.site/) · No login or API key needed. Choose AI, consumer electronics or electric vehicles. Refresh to reset your edits.

---

[Detailed setup](#try-it) · [Usage guide](USAGE.md) · [Privacy](SECURITY.md)

## Try it

Open docs/index.html in a modern browser. For consistent local storage, run the following from the repository root and visit http://127.0.0.1:8765/ in your browser.

    python -m http.server 8765 --bind 127.0.0.1 --directory docs

1. Explore the sample launch. Choose **Start blank** to clear the examples and enter an organisation, topics and competitors.
2. In **Workspace**, choose **Remember on this device** only on a trusted device. By default reloading clears edits. See [privacy guidance](SECURITY.md).
3. Choose **New task**. Set a due date, team, status, campaign and measurable deliverable. Open tasks appear on the calendar. Complete, reopen, edit or delete them in **Tasks**.
4. In **Stakeholders & calendar**, add a city with decimal coordinates, a stakeholder group and an outreach plan. Select a city to edit it.
5. Add a mention in **Media coverage**. Leave the competitor field blank for your own coverage. Apply comma-separated tags, a tone and a separate risk flag. Use notes to explain the judgement.
6. Give related tasks and mentions the same campaign name. Select that name in **Campaign review** to compare delivery and coverage.

Counts refer to entered records. Each tag counts once per mention. Competitor records appear in their own breakdown and the searchable library. The overview and campaign reports use your own mentions. This is a single-user tool. It does not send pitches, schedule background jobs or infer audience reach.

## Bring your own coverage

Select **Media coverage** then **Import JSON**. Import a UTF-8 array, at most 500 records and 1 MB. Title, source and date are required. Use only the fields below, with string values of up to 1,500 characters and up to 50 distinct tags. Invalid records cancel the entire import. Fragments are removed from links and common credential parameters are blocked. Use public HTTPS article links. Repeated links are skipped on import.

```json
[
  {
    "title": "Reviewers test a repair kit",
    "source": "Sample journal",
    "date": "2026-01-15",
    "url": "https://example.org/story",
    "subject": "",
    "campaign": "Workshop",
    "tags": "repair, testing",
    "tone": "Neutral",
    "risk": "None",
    "notes": "The article describes the test method."
  }
]
```

Tone accepts Unrated, Positive, Neutral or Negative. Risk accepts None, Watch or High. Imported items default to Unrated and None. For competitor coverage set subject to the competitor name.

## Optional collection

The dashboard does not fetch stories automatically. For a one-off search or RSS import without an API key, run `python tools/collect.py` with Python 3.10 or later. Save the result outside the repository and review it before importing.

- **rss** reads a trusted local UTF-8 RSS 2.0 file with dated items, without making a network request.
- **search** requests up to 50 recent story results from the [HN Search API](https://hn.algolia.com/api) after you type SEND. Only public queries belong here. Results are community submissions and their dates reflect submission time. Verify the original publication dates. This source covers a limited audience.
- For other providers, write a separate adapter producing the JSON above. Keep credentials outside the web app. Workspace topics are a planning brief and are never submitted automatically.

## Publish a demo

Create a fresh repository. Copy the extracted contents, including the hidden ignore file, into its root. Check your public commit name and email. Review the staged diff before pushing. For GitHub Pages choose the main branch and /docs as the publishing folder. Publish only the supplied fictional data. Keep private changes in a separate, trusted installation.

## Development

The app uses plain HTML, CSS and JavaScript. Edit docs/app.js for workflows and docs/globe.js for the map. Run `python -m unittest discover -s tests` for the offline parser tests. Run `node --test tests/privacy.cjs` with Node.js 20+ for storage, import and link tests. The optional browser test uses Python Playwright with Chromium installed. Run `python tests/smoke.py`.

Original application code is available under the [MIT licence](LICENSE). Bundled d3-array, d3-geo, topojson-client and world-atlas assets retain their upstream notices in docs/geo.js. Map geography comes from Natural Earth, public domain.
