# 💌 Invite

**[▶ Try it live](https://jarridxjackson.github.io/stoit-invite/)** · works on its own · plugs into STOIT

![CI](https://github.com/jarridxjackson/stoit-invite/actions/workflows/ci.yml/badge.svg)

<!-- Add a screenshot or a short GIF here: it's the first thing people look at. -->

<!-- PITCH:START (generated from stoit.json by `npm run readme`; edit stoit.json instead) -->
## The problem: 📭 The Boring Invite

You send "dinner fri?" and get "maybe" three hours later. Your mom gets the same calendar invite as your boss. Birthdays slip by until it's 11:48pm.

## Five whys

1. **Why should I use this?** Each person gets a flyer made for who they are to you: playful for your partner, warm for your mom, professional for your boss, hype for your friends.
2. **Why does that matter?** People say yes to invites that feel like they were made for them, and they answer faster.
3. **Why is it still a problem?** Event apps send everyone the same form, and a text message has no personality or clear answer.
4. **Why can't I just wing it?** Winging it means vague answers, forgotten birthdays, and plans that never get locked in.
5. **Why now?** Make one in 30 seconds and send it by text. You'll know their answer tonight.

## What it saves

About **5 hours** a month. About 10 minutes of back-and-forth saved per plan, over roughly 30 plans and birthdays a year.

## How to use it best

1. Say who it's for and who they are to you
2. Pick what, when and where (or a birthday card)
3. Send the link by text, email or any chat

**Best for:** Anyone who makes plans with people they care about

<!-- PITCH:END -->

## Use it with STOIT

This is a [STOIT tool](https://github.com/jarridxjackson/stoit-sdk). Use it on its own, or let STOIT open it for the right task. When a task on your STOIT Track matches (see `helpsWith` in [`stoit.json`](stoit.json)), STOIT suggests it and opens it with the task, its steps and the calendar event it leads up to. When you're done, the result goes back to STOIT and the task is completed.

## Privacy

Everything stays in your browser (local storage). Nothing is uploaded. When STOIT opens this tool, the task arrives in the URL's `#fragment`, which browsers never send to servers.

## Develop

No build step and no dependencies: plain HTML, CSS and JavaScript.

```sh
npm run serve   # http://localhost:8080
npm test        # unit tests + the publish check (Node 18+)
```

## License

MIT
