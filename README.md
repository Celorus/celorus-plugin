# Celorus plugin

Milan is the agentic workspace custom-built for sales professionals, working to the same
monthly target as you. Powered by Celorus's proprietary data and lead generation models,
she finds the people who best fit your ideal client at the right time, runs your outreach
and follow-ups, and gives you a daily game plan. Wherever your funnel leaks, from
prospecting to the meeting, she learns why and fixes it with you. You approve every
message and run every meeting. Milan takes care of the rest.

For sales teams on wealth management, institutional sales, investment banking, cloud service
provider and GTM tech desks.

See [celorus.com](https://celorus.com/?utm_source=github&utm_medium=plugin-readme&utm_campaign=plugin-page).

## What to ask

- "Open my day": what moved overnight, and who to call first and why.
- "Research this lead": who they are and why now, each line with its source.
- "Log the call": what was said, what you owe and by when, and a note for your CRM.
- "What do I owe": every follow-up you promised, with its date.
- "Brief me for my meeting": two to three pages on the client before you walk in.
- "What can Celorus do?": when you are not sure where to start.

Every fact carries its source. Where the source is silent, Milan says "not available" and
never guesses. Nothing goes out without you.

Our data covers India today, and more countries are being added.

<!-- entitled-accounts:begin -->
### Entitled accounts

A firm with entitled access also gets leads and, on a person's profile, the roles and holdings the record shows. Celorus switches it on one firm at a time, after the firm signs the entitlement terms. For data we hold about a person, write to grievance@celorus.com.
<!-- entitled-accounts:end -->

## Install

Sign in everywhere with the same account you use on Celorus, through Google or email. There is no
API key.

### Claude

1. Open claude.ai/customize/connectors. Choose **Add**, then **Add custom connector**. Name:
   Celorus. URL: `https://app.celorus.com/mcp`. Choose **Continue**, then
   **Confirm and add**.
2. Choose **Connect**, and sign in.
3. Start a new chat and say: Milan, open my day.

On a Team or Enterprise plan an Owner adds it first. Then each person chooses **Connect**.

### ChatGPT

1. Open chatgpt.com/plugins. Choose **Add**, then **Add custom MCP server**. Name: Celorus. URL:
   `https://app.celorus.com/mcp`. Choose **OAuth**. Tick **I understand and want to continue**,
   then **Create as a plugin**.
2. Choose **Continue to Celorus**, and sign in.
3. On the Plugins page open Celorus, choose **Try in chat**, and say: Milan, open my day.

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

The plugin carries no tracker. With your Celorus account connected, our server keeps a
line for each call: your account and app, which action, when, how it ended and whose data
it read, never what your desk holds. It also keeps a name you look up that we have
nothing on.

What reaches Celorus and your AI tool is at [celorus.com/trust](https://celorus.com/trust)
and [celorus.com/privacy](https://celorus.com/privacy).

## Help

tech@celorus.com. For data we hold about a person: grievance@celorus.com.

---

> This repository is **generated**. It mirrors the published plugin from Celorus, so a pull
> request here cannot be merged; write to **tech@celorus.com** instead and the fix lands in
> the next sync.
