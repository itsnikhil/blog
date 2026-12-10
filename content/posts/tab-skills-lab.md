---
title: "What if your website could teach AI agents how to use it?"
date: 2026-12-10
description: "WebMCP exposes what websites can do. Skills over MCP can tell agents how to use those actions together. Tab Skills Lab is a browser-side proof of concept."
tags:
    - MCP
    - WebMCP
    - AI Agents
categories:
    - Development Tools
keywords:
    - MCP Skills Extension
    - Browser Agents
    - WebMCP
---

Imagine an agent opens your project dashboard and you ask it to prepare a preview. It can call tools to build the project, take a screenshot, and request a review. But Atlas needs all three steps. Nimbus just needs a build. How does the agent know the difference?

Your website already knows which project is open. It could give the agent the right instructions instead of making it guess from the interface.

<aside class="admonition" data-admonition-type="important">
<p class="admonition-title">The idea</p>
<div class="admonition-content">
<p><strong>WebMCP exposes actions.</strong> Skills over MCP lets a website tell an agent how to use them together for the page that’s open.</p>
</div>
</aside>

[WebMCP](https://developer.chrome.com/docs/ai/webmcp/imperative-api) makes a page’s tools callable from the browser. [Anthropic’s Agent Skills format](https://www.anthropic.com/research/equipping-agents-with-agent-skills) packages instructions in a `SKILL.md` file with optional supporting files. The [MCP Skills Extension (SEP-2640)](https://skills.extensions.modelcontextprotocol.io/specification/beta/skills) gives clients a standard way to discover and read that package. WebMCP doesn’t expose skills by itself; this experiment puts the two together.

## The pizza test

I adapted Google Chrome Labs’ [zaMaker! demo](https://github.com/GoogleChromeLabs/webmcp-tools/tree/d4ae8c418ac787dd38bdcd55d5ed6a0e12c7daf5/demos/pizza-maker) and asked for the house slice in two tabs at the same URL. The tools stayed the same: set the style and add toppings. Market’s recipe was **Bianca with three mushrooms**. Garden’s was **Pesto with four basil toppings**.

![Same pizza tools, two recipes: Market has Bianca and mushrooms; Garden has Pesto and basil](/blog/images/tab-skills-lab/same-tools-different-recipe.webp)

The client previews and verifies the recipe before it can build the pizza. I still have to click **Approve & build**. With the skill hidden, the pizza tools remain available, but the runner leaves the canvas blank.

<video controls playsinline preload="metadata" width="900" height="640" poster="/blog/images/tab-skills-lab/same-tools-different-recipe.webp" style="width:100%;height:auto;" aria-label="Animated walkthrough: discover, verify, approve and build">
  <source src="/blog/images/tab-skills-lab/walkthrough.mp4" type="video/mp4">
</video>

[Open the walkthrough video directly](/blog/images/tab-skills-lab/walkthrough.mp4) · [Watch on the demo site](https://itsnikhil.github.io/tab-skills-lab/#walkthrough) · [Try it in Chrome with WebMCP enabled](https://itsnikhil.github.io/tab-skills-lab/lab/)

## Where the skill lives

The [pizza page’s JavaScript](https://github.com/itsnikhil/tab-skills-lab/blob/main/src/pizza-skills.js) reads the menu from the tab’s `sessionStorage`, generates `SKILL.md`, and serves it from an in-memory catalog. **The official Skills Extension runs inside the pizza iframe in Chrome.** There’s no HTTP endpoint for the recipe. Switching menus reloads the iframe and generates a new recipe at the same skill URI.

![MCP Skills runs inside the pizza page](/blog/images/tab-skills-lab/mcp-skills-runs-in-chrome.webp)

The client uses `skills/list` to discover the skill, `skills/get` to check its manifest, and `resources/read` to fetch and verify the Markdown. WebMCP carries those requests through `mcp_exchange`. The optional [stdio relay](https://github.com/itsnikhil/tab-skills-lab/blob/main/relay.mjs) just forwards them; it doesn’t store the skill or implement the extension.

The [browser trace](https://github.com/itsnikhil/tab-skills-lab/blob/main/proof/browser-proof.json) records the same skill URI with two different hashes and verifies both pizza outcomes. The [separate client trace](https://github.com/itsnikhil/tab-skills-lab/blob/main/proof/relay-proof.json) verifies the Garden recipe over stdio. A matching hash confirms the bytes, not that you should trust the instructions. I tested the protocol with the official SDK client, not Claude Code’s skill loader or a model’s ability to follow arbitrary instructions.

## One page, one toolset, still a useful skill

The dashboard experiment takes the tab switch out of the picture. One page exposes six tools, including filters, sorting, a preview, and a CSV export. The `weekly-report` skill tells the runner to select last week, stop if a day is missing, and ask for approval after showing the preview.

I tried three cases without reloading the page or changing the tool list:

- **Skill off:** the runner saw the tools but didn’t choose a workflow.
- **Complete week:** it showed a seven-row preview. The dashboard rejected an early export and produced a mock CSV only after a click.
- **Wednesday missing:** it stopped before preview or export.

This shows what the workflow adds to a fixed toolset. The runner is deterministic, so the first case doesn’t tell us whether an LLM could figure out the same steps unaided.

<video controls playsinline preload="metadata" width="720" height="900" poster="/blog/demos/weekly-report/walkthrough-poster.webp" style="width:min(100%,480px);height:auto" aria-label="Weekly report walkthrough, no WebMCP required">
  <source src="/blog/demos/weekly-report/walkthrough.mp4" type="video/mp4">
</video>

[Open the dashboard video directly](/blog/demos/weekly-report/walkthrough.mp4) · [Read the walkthrough](/blog/demos/weekly-report/#walkthrough)

[Try the dashboard in Chrome with WebMCP enabled](/blog/demos/weekly-report/) · [Read the test trace](/blog/demos/weekly-report/proof.json) · [Download the source](/blog/demos/weekly-report/source.zip)

## What I’d try next

[MCP-B](https://github.com/MiguelsPizza/WebMCP/blob/main/MCP-B%20Protocol.md) already showed how to run an MCP server in a tab, and [Cloudflare’s discovery draft](https://github.com/cloudflare/agent-skills-discovery-rfc) explores publishing skills at a site-wide URL. The question I wanted to test was narrower: can the document that holds the current state also supply the workflow?

I’d go back to the project dashboard next. Switch projects without reloading, then ask for a preview again. Can the agent tell the workflow changed before it follows instructions it already reviewed?

[Source and test instructions](https://github.com/itsnikhil/tab-skills-lab)
