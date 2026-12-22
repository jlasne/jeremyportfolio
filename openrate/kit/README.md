# OpenRate

Plug your AI into your email list, then talk to it.

OpenRate gives your AI the rules and the memory of your list. Your AI reads every reply, qualifies every person and writes the next email. You press send.

> **You:** Who should I care about today?
>
> **Your AI:** Daniel first: they paid and the download link is dead. Then Hana: they asked what coaching costs.

## Plug it in

**Claude Desktop:** download `openrate.mcpb` from https://openrate.email and open it.

**Claude Code**

```
claude mcp add --scope user openrate -- npx -y https://openrate.email/openrate.tgz
```

**Codex**

```
codex mcp add openrate -- npx -y https://openrate.email/openrate.tgz
```

**Cursor and other MCP apps:** command `npx`, arguments `-y` and `https://openrate.email/openrate.tgz`.

These apps need Node 20 or newer. Claude Desktop brings its own.

Then say: **"Load the demo and look at my email list."**

## Bring your list

- **MailCheap:** set `MAILCHEAP_API_KEY` in the settings of your app. OpenRate reads active contacts and the last 20 emails, and creates drafts. No account yet: https://mailcheap.ai/?via=jeremy (affiliate link).
- **Any other tool:** export a CSV. OpenRate reads email, name, status, source, dates of signup, last open and last click, tags, products, replies and notes.

## Who does what

| Part | Done by |
|---|---|
| Counts opens, clicks, purchases, days | Code |
| Decides who can get an offer | Code, from the rules |
| Reads replies: intent, need, mood, objection | Your AI |
| Writes the email | Your AI, then code checks it |
| Sends | You |

## The rules

Plain text, in [`rules/`](rules). Change them by talking: "call them cold after 120 days", "never use emojis".

## Your data

- One file per list, in `~/.openrate` on your computer. OpenRate has no server and no account.
- Your AI reads the replies you ask it to judge, under the terms of your AI provider. Email addresses stay out of that step. They show when you search for a person.
- "Undo" takes back up to 15 changes.

## Limits of version 0.1

- MailCheap gives the dates of opens and clicks. Replies come from you: paste them, or add a column to the CSV.
- It runs on a computer. ChatGPT on the web and phone apps need a hosted version.

## Work on it

```
npm test
npm run pack
```

MIT license.
