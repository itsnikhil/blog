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

[WebMCP](https://developer.chrome.com/docs/ai/webmcp/imperative-api) gives websites a way to expose tools from the browser. A site can tell an agent it knows how to create a draft, attach a file, or request a review. The tools tell the agent which actions are available and what inputs they take. They don't necessarily tell it which actions belong together for the task at hand.

What if a website could also supply the workflow for the page you're using? Say you open a project and ask an agent to prepare a preview. The tools might be the same on every project, but one project may require a screenshot and a reviewer while another only needs a build. The site already knows which project is open. It could hand the agent the right playbook rather than make it infer one from the interface.

<aside class="admonition" data-admonition-type="important">
<p class="admonition-title">The idea</p>
<div class="admonition-content">
<p><strong>WebMCP gives agents actions.</strong> A website exposes tools the agent can call from the browser.</p>
<p><strong>Skills over MCP gives agents workflows.</strong> A website can tell a compatible agent which tools to use, in what order, for the page the user has open.</p>
<p><strong>Where the skill lives in this demo:</strong> in the pizza page’s JavaScript, inside the tab’s iframe. The page reads the selected menu from <code>sessionStorage</code>, generates <code>SKILL.md</code>, and serves it from an in-memory catalog via the MCP Skills Extension running in that same iframe. WebMCP carries the requests; the optional relay doesn’t store the skill.</p>
</div>
</aside>

## How the two standards fit together

[Anthropic introduced Agent Skills](https://www.anthropic.com/research/equipping-agents-with-agent-skills) as reusable folders of instructions and supporting files, centered on a `SKILL.md`. The MCP community's [Skills over MCP extension (SEP-2640)](https://skills.extensions.modelcontextprotocol.io/specification/beta/skills) gives a compatible agent a standard way to discover those skills, obtain a manifest, and read the files. The extension is separate from WebMCP. A website that exposes WebMCP tools doesn't automatically expose any skills.

That gives us two pieces that can work together: WebMCP exposes what the browser page can do; a skill tells the agent how the site expects those actions to be used for a particular workflow. The workflow can come from the same browser document as the tools and reflect what the user has open, rather than being a single set of instructions for the whole website. The agent can read it before deciding what to do, and the site can still require approval for actions.

## Tab Skills Lab: a pizza-sized proof of concept

To test this, I asked for the house slice in two tabs running the same pizza page. Both tabs exposed tools to set the pizza style and add toppings. The Market tab offered **Bianca with three mushrooms**; the Garden tab offered **Pesto with four basil toppings**. The site exposed the same actions in both tabs and supplied a different recipe for each menu.

[Watch the walkthrough](https://itsnikhil.github.io/tab-skills-lab/#walkthrough) without setting anything up, or [try it in Chrome with WebMCP enabled](https://itsnikhil.github.io/tab-skills-lab/lab/). The [source and test traces](https://github.com/itsnikhil/tab-skills-lab) are on GitHub.

![Same pizza tools, two recipes: Market has Bianca and mushrooms; Garden has Pesto and basil](/blog/images/tab-skills-lab/same-tools-different-recipe.webp)

### What the agent reads before touching the pizza

I started with Google Chrome Labs’ [zaMaker! demo](https://github.com/GoogleChromeLabs/webmcp-tools/tree/d4ae8c418ac787dd38bdcd55d5ed6a0e12c7daf5/demos/pizza-maker). It already exposes the pizza controls through WebMCP. I added a recipe based on the current menu and ran the [official MCP Skills Extension](https://ts.sdk.modelcontextprotocol.io/v2/servers/skills.html) inside the pizza page itself.

**Discover.** The client asks the page what skills it has. Both menus list a skill called `house-slice` at `skill://house-slice/SKILL.md`. So far, the client has the label and a manifest, not the recipe.

**Read and verify.** The client fetches `SKILL.md` and checks that the bytes match the manifest. In the Garden tab, the recipe says Pesto and four basil toppings. Reading leaves the pizza untouched.

There’s no HTTP endpoint for the recipe. Switching menus reloads the pizza frame, which generates new recipe bytes at the same skill URI.

**Approve and build.** After I click **Approve & build**, the [demo runner](https://github.com/itsnikhil/tab-skills-lab/blob/main/src/host.js) rechecks the manifest and calls the existing `set_pizza_style` and `add_topping` tools. It only accepts the two test recipes; it doesn’t execute arbitrary Markdown.

<video controls playsinline preload="metadata" width="900" height="640" poster="/blog/images/tab-skills-lab/same-tools-different-recipe.webp" style="width:100%;height:auto;" aria-label="Animated walkthrough: discover, verify, approve and build">
  <source src="/blog/images/tab-skills-lab/walkthrough.mp4" type="video/mp4">
</video>

[Open the walkthrough video directly](/blog/images/tab-skills-lab/walkthrough.mp4) · [Watch on the demo site](https://itsnikhil.github.io/tab-skills-lab/#walkthrough)

I also tried it with the skill hidden. The pizza tools still showed up, but the runner was set up not to guess. It left the canvas alone.

### Where the Skills Extension actually runs

The [pizza page](https://github.com/itsnikhil/tab-skills-lab/blob/main/src/pizza-skills.js) answers the standard MCP requests inside Chrome. WebMCP carries those requests to the page through one transport tool, `mcp_exchange`. An external client can use a [small local relay](https://github.com/itsnikhil/tab-skills-lab/blob/main/relay.mjs) to reach the tab over stdio; the relay doesn’t implement any Skills methods.

![MCP Skills runs inside the pizza page](/blog/images/tab-skills-lab/mcp-skills-runs-in-chrome.webp)

In protocol terms: `skills/list` and `skills/get` return the metadata and manifest; `resources/read` returns the Markdown. The same requests work from the client in the demo and from the separate client outside Chrome.

I tested both menus in real Chrome. The [browser trace](https://github.com/itsnikhil/tab-skills-lab/blob/main/proof/browser-proof.json) shows the same skill URI with two hashes, three mushrooms in Market, and four basil toppings in Garden. The [separate client trace](https://github.com/itsnikhil/tab-skills-lab/blob/main/proof/relay-proof.json) shows the Garden recipe verified over stdio. I didn’t test Claude Code’s skill loader.

## Where this could help

A pizza site could just add a `make_house_slice` tool. Skills are more interesting when the underlying actions are reusable and the instructions depend on the task or page. Think of a project handoff checklist, a customer-support triage procedure, or a dashboard with its own instructions for interpreting metrics.

When I hid the skill and tried again, discovery came back empty and the runner left the pizza blank. The hash checks the recipe’s bytes; it doesn’t tell you whether to trust the website’s instructions.

This is a workflow test, not a model benchmark. I used a small runner so I could isolate one question: can the page tell a client what to do with tools it already has?

## What’s already out there

[MCP-B](https://github.com/MiguelsPizza/WebMCP/blob/main/MCP-B%20Protocol.md) already showed how to run an MCP server in a tab. [Cloudflare’s discovery draft](https://github.com/cloudflare/agent-skills-discovery-rfc) and [cf-webmcp](https://github.com/basgr/cf-webmcp) explore publishing skills at a site-wide URL. I wanted to see what happens when the official Skills Extension serves a recipe chosen by one open tab instead.

The next test I’d try is changing projects without reloading the page. Can an agent tell that the workflow changed, discard instructions it already reviewed, and ask for approval against the new ones? If you build browser agents, I’d love to know what you’d bind a skill to: the current document, the current project, or something else.
