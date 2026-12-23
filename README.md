# Celorus plugin

Milan, by Celorus, in the AI tool you already use. Milan finds your next clients, tells you
when to call and why, plans your day, and gets you ready for every meeting. Agents prepare;
nothing goes out without you.

For sales teams on wealth management, institutional sales, investment banking, cloud service
provider and GTM tech desks. India today, with more countries being added.

See [celorus.com](https://celorus.com/?utm_source=github&utm_medium=plugin-readme&utm_campaign=plugin-page).

## What to ask

- "Open my day": what moved overnight, and who to call first and why.
- "Research this lead": who they are and why now, each line with its source.
- "Log the call": what was said, what you owe and by when, and a note for your CRM.
- "What do I owe": every follow-up you promised, with its date.
- "Brief me for my meeting": two to three pages on the client before you walk in.
- "What can Celorus do?": when you are not sure where to start.

Every fact carries its source. Where the source is silent, Milan says "not available" and
never guesses.

<!-- entitled-accounts:begin -->
### Entitled accounts

A firm with entitled access also gets leads and, on a person's profile, the roles and holdings the record shows. Celorus switches it on one firm at a time, after the firm signs the entitlement terms. For data we hold about a person, write to grievance@celorus.com.
<!-- entitled-accounts:end -->

## Install

Sign in everywhere with the same account you use on Celorus, through Google or email. There is no
API key.

### Claude

1. Open claude.ai/customize/connectors. Choose **Add**, then **Add custom connector**. Name:
   Celorus. URL: `https://app.celorus.com/mcp`. Choose **Continue**, then **Add**.
2. If Claude shows **Connect**, choose it, and sign in.
3. Start a new chat and say: Milan, open my day.

On a Team or Enterprise plan an Owner adds it first. Then each person chooses **Connect**.

### ChatGPT

1. Open chatgpt.com/plugins. Choose the plus button, then **Add custom MCP server**. Name:
   Celorus. URL: `https://app.celorus.com/mcp`. Choose **OAuth**. Accept the warning, then
   **Create as a plugin**.
2. Sign in when ChatGPT asks.
3. On the Plugins page open Celorus, install it if asked, choose **Try in chat**, and say: Milan,
   open my day.

### Codex

1. In the ChatGPT app on the computer, open **Settings**, **MCP servers**, **Add server**,
   **Streamable HTTP**. Name: Celorus. URL: `https://app.celorus.com/mcp`. Choose **Save**, then
   **Restart**.
2. Choose **Authenticate** next to Celorus, and sign in.
3. Start a new chat in Codex and say: Milan, open my day.

### Your desk

The desk is a folder on your own computer where Milan keeps your calls, notes and follow-ups. It
works in the Claude app's Code tab, in Cowork and in Codex. It needs Node.js 18 or newer, a free
program: Milan installs it when you agree.

Let your AI set it up. In the Claude app's Code tab or in Codex, paste this. It tells you what it
will run and asks for your yes, then does the rest; the app may ask you to allow a step:

```text
Add the Celorus plugin for me and set up my desk. Tell me in one line what you will run, ask for my yes once, then run it yourself: never ask me to type a command. In Claude Code: `claude plugin marketplace add https://app.celorus.com/milan.json`, then `claude plugin install celorus@celorus`; where `claude` is not a known command, use the program that CLAUDE_CODE_EXECPATH names. In Codex: `codex plugin marketplace add https://github.com/Celorus/celorus-plugin.git`, then `codex plugin add celorus@celorus` (where there is no git, download https://github.com/Celorus/celorus-plugin/archive/refs/heads/main.zip, unpack it, and give that folder in place of the address), then `codex mcp login celorus-data`, which opens the sign-in in my browser. If you can't run commands here, tell me to open the Claude app's Code tab or Codex and paste this there. Then tell me to restart the app if it needs it, and to say "set up my desk" in a new chat.
```

In Codex, open the desk's folder before you say "Milan, open my day": choose Codex in the ChatGPT
app, press Ctrl+O (on a Mac, Command+O), choose the folder, and start a new chat there.

In Codex, after each install or update, open `/hooks` and approve both Celorus hooks before using
mail or calendar. Until you approve them, Codex can search mail outside your desk and run calendar
calls without checking them.

On Windows, Codex checks Gmail reads, drafts and calendar calls when this chat uses a
Celorus desk, as it does on a Mac. A mail search must name an address on your desk's pages.
Gmail works as usual in a chat outside the desk. A folder named by `CELORUS_DESK` counts as
a desk.

### Updating

A plugin added in the Claude app updates itself. If a newer version doesn't arrive, say "update
the Celorus plugin" in the Code tab: your AI asks for your yes and does it.

## Your data

Your workspace is plain text on your own computer. Milan never sends a mail, changes your CRM
or books a meeting without your say-so.

The plugin carries no tracker. With your Celorus account connected, the workday skills on a
desk on your own computer send one line as each run ends: which skill ran, how it ended,
the desk's id and the plugin version, never what the run read or wrote. Set
`pulse: off` in your desk's `celorus/motion-spec.md` to stop it. A desk we host for your
firm does not send it yet.

What reaches Celorus and your AI tool is at [celorus.com/trust](https://celorus.com/trust)
and [celorus.com/privacy](https://celorus.com/privacy).

## Help

tech@celorus.com. For data we hold about a person: grievance@celorus.com.

---

> This repository is **generated**. It mirrors the published plugin from Celorus, so a pull
> request here cannot be merged; write to **tech@celorus.com** instead and the fix lands in
> the next sync.
