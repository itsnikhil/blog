---
title: "What if a browser tab could give an agent a skill?"
date: 2026-12-10
description: "Two tabs, the same WebMCP tools, and different pizza recipes. A proof of concept running the MCP Skills Extension inside Chrome."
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

Say I ask a browser agent to **make the house slice**. The pizza site gives it two buttons it can press: **set the style** and **add toppings**. But neither button tells it what the house slice is.

That’s the difference I wanted to test: **a tool is an action; a skill is the recipe for using those actions.** Instead of making the agent guess, could the tab hand it the recipe for the menu it’s showing right now?

I ran the same request on two tabs of the same page. The Market tab handed over a recipe for **Bianca with three mushrooms**. The Garden tab handed over **Pesto with four basil toppings**. Neither needed a different pizza tool. Only the recipe changed.

[Watch the walkthrough](https://itsnikhil.github.io/tab-skills-lab/#walkthrough) without setting anything up, or [try it in Chrome with WebMCP enabled](https://itsnikhil.github.io/tab-skills-lab/lab/). The [source and test traces](https://github.com/itsnikhil/tab-skills-lab) are on GitHub.

![Same pizza tools, two recipes: Market has Bianca and mushrooms; Garden has Pesto and basil](/blog/images/tab-skills-lab/same-tools-different-recipe.webp)

## Watch the recipe go from the tab to the agent

I started with Google Chrome Labs’ [zaMaker! demo](https://github.com/GoogleChromeLabs/webmcp-tools/tree/d4ae8c418ac787dd38bdcd55d5ed6a0e12c7daf5/demos/pizza-maker). It already exposes the pizza controls through WebMCP. I added a recipe based on the current menu and ran the [official MCP Skills Extension](https://ts.sdk.modelcontextprotocol.io/v2/servers/skills.html) inside the pizza page itself.

**Discover.** The client asks the page what skills it has. Both menus list a skill called `house-slice` at `skill://house-slice/SKILL.md`. So far, the client has the label and a manifest, not the recipe.

**Read and verify.** The client fetches `SKILL.md` and checks that the bytes match the manifest. In the Garden tab, the recipe says Pesto and four basil toppings. Reading leaves the pizza untouched.

The recipe comes from the menu stored in that tab, not from a file fetched over HTTP. The extension serves a different recipe at the same skill URI when the menu changes.

**Approve and build.** After I click **Approve & build**, the [demo runner](https://github.com/itsnikhil/tab-skills-lab/blob/main/src/host.js) rechecks the manifest and calls the existing `set_pizza_style` and `add_topping` tools. It only accepts the two test recipes; it doesn’t execute arbitrary Markdown.

<video controls playsinline preload="none" style="width:100%;height:auto;" aria-label="Animated walkthrough: discover, verify, approve and build">
  <source src="https://itsnikhil.github.io/tab-skills-lab/media/watch-the-skill-flow.mp4" type="video/mp4">
  <a href="https://itsnikhil.github.io/tab-skills-lab/#walkthrough">Watch the walkthrough on Tab Skills Lab</a>
</video>

I also tried it with the skill hidden. The pizza tools still showed up, but the runner was set up not to guess. It left the canvas alone.

## Where the Skills Extension actually runs

The [pizza page](https://github.com/itsnikhil/tab-skills-lab/blob/main/src/pizza-skills.js) answers the standard MCP requests inside Chrome. WebMCP carries those requests to the page through one transport tool, `mcp_exchange`. An external client can use a [small local relay](https://github.com/itsnikhil/tab-skills-lab/blob/main/relay.mjs) to reach the tab over stdio; the relay doesn’t implement any Skills methods.

![MCP Skills runs inside the pizza page](/blog/images/tab-skills-lab/mcp-skills-runs-in-chrome.webp)

In protocol terms: `skills/list` and `skills/get` return the metadata and manifest; `resources/read` returns the Markdown. The same requests work from the client in the demo and from the separate client outside Chrome.

I tested both menus in real Chrome. The [browser trace](https://github.com/itsnikhil/tab-skills-lab/blob/main/proof/browser-proof.json) shows the same skill URI with two hashes, three mushrooms in Market, and four basil toppings in Garden. The [separate client trace](https://github.com/itsnikhil/tab-skills-lab/blob/main/proof/relay-proof.json) shows the Garden recipe verified over stdio. I didn’t test Claude Code’s skill loader.

## What I’d use this for

A pizza site could just add a `make_house_slice` tool. I kept the simple tools because I wanted to test whether the **same actions could serve a workflow that changes with the tab**, without the agent having to know every recipe in advance.

When I hid the skill and tried again, discovery came back empty and the runner left the pizza blank. The hash checks the recipe’s bytes; it doesn’t tell you whether to trust the website’s instructions.

This is a workflow test, not a model benchmark. I used a small runner so I could isolate one question: can the page tell a client what to do with tools it already has?

## What’s already out there

[MCP-B](https://github.com/MiguelsPizza/WebMCP/blob/main/MCP-B%20Protocol.md) already showed how to run an MCP server in a tab. [Cloudflare’s discovery draft](https://github.com/cloudflare/agent-skills-discovery-rfc) and [cf-webmcp](https://github.com/basgr/cf-webmcp) explore publishing skills at a site-wide URL. I wanted to see what happens when the official Skills Extension serves a recipe chosen by one open tab instead.

The next test I’d try: open two projects in the same developer tool and ask the agent to “prepare a preview” in each. Then switch projects without reloading and ask again. Does it get the new instructions or keep following the old recipe? If you build browser agents, I’d love to know what you’d bind a skill to: the current document, the current project, or something else.
