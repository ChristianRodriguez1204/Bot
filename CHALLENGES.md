# Challenges

Your team's goal: by **Tuesday, December 1**, a bot with a job and a
personality, live on the web, that a stranger can chat with. These challenges
are ideas for getting there. You decide what your bot is.

---

## Day 1: first steps

Everyone:

1. Chat with Juniper on the [sample bot](https://emenriquez.github.io/cs1101-bot/)
   for five minutes. Try to confuse it. Click **Why?** under the weird answers.
2. Set up your team's copy (README section 1).
3. Get **one small pull request** merged: put your name after `by:` in a
   topic file (or make your own topic file). A teammate approves it.

As a team, open an issue called **Project plan** (**Issues** → **New issue**
→ **Blank issue**) that answers:

- Who is your bot, and what's its job? (A museum guide, a villain, a
  pizza-shop cashier, a study buddy, a fortune teller, a tour guide for your
  campus...)
- Who owns which files?
- What will you show on December 1?

---

## Make it yours

**Pick at least 3** (teams of 4: at least 4). The first one is where almost
everyone starts.

### 1. A bot with a job *(team)*

Replace Juniper with your own bot.

- Change `about.txt`: name, avatar, theme, greetings, and when-stuck replies
  that sound like your bot.
- Replace the sample topic files with your own (and update `list.txt`).

**Done when:** no Juniper is left, your bot has at least **15 rules** between
you, and someone who's never seen it can tell what it's for from its greeting.

### 2. A conversation that goes somewhere *(one or two people)*

Use `only after:` to build a chain of at least **3 steps** where the bot asks
something and understands the answer: a quiz, a guessing game, ordering a
pizza, a choose-your-path story, a personality test.

**Done when:** the chain has at least 3 steps, wrong or unexpected answers get
a sensible reply (hint: `they say: *`), and a test in `tests.txt` walks
through the whole thing.

### 3. It remembers *(one person)*

Make the bot remember at least **2 different things** (name, favorite food,
pet, home town...) and use them later in the chat, in a different rule than
the one that caught them.

**Done when:** a chat shows the bot using something you said several
messages earlier, and a test checks it with `remembers:`.

### 4. Test it *(whole team, a little each)*

Tests are a promise: "this conversation will always work". The Bot check
keeps that promise for you.

**Done when:** every topic file has at least one test, and at least one test
caught a real mistake before it was merged. Describe what it caught in that
pull request's description.

### 5. The stranger test *(one person leads)*

Find someone outside your team (another team, a friend, a roommate). Let them
chat with your bot for 3 minutes **without any hints**. Write down everything
they typed that got a bad answer.

**Done when:** you've posted the list in an issue called **Stranger test**,
fixed the top 3 problems, and added a test for each fix.

### 6. Babble mode *(one person)*

`{babble}` makes up a sentence by predicting the next word, one word at a
time, from `bot/babble.txt` (see docs/HOW-IT-WORKS.md). Replace Juniper's
plant notes with a few hundred words of **your own** writing in your bot's
voice, and give the bot a when-stuck reply that uses `{babble}`.

**Done when:** your bot babbles in its own voice, and your pull request
description answers: which feels smarter, your rules or the babble? Why?
What would babble mode need to get better?

### 7. Fool-proofing *(one person)*

People spell things wrong, say things in different ways, and type "I'm
hungry" when you expected a name. Find the 5 messages that trip your bot up
most and handle them with more patterns (`hi | hiya | hey | heya`), more
specific patterns, or `only if:`.

**Done when:** each of the 5 has a test, and they all pass.

### 8. Your own idea

Something else your team wants to try? Write it in your Project plan issue
with a "done when" line, and check it with your instructor. docs/IDEAS.md has
bigger ideas, some of them made with an AI assistant.

---

## Before December 1: show and tell

You'll have about two minutes. No slides needed. Have this ready:

- [ ] Your live link is open, and the **problems** button says **✓ No problems**.
- [ ] Your **Tests** button says every test passes.
- [ ] A short demo chat that shows off your bot (practice it once!).
- [ ] Each person can point to one thing they made.
- [ ] One surprise: something the bot did that you didn't expect, or the
      hardest bug you fixed.
