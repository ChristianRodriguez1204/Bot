# Build a Bot

A chatbot that lives on a web page, built by your team out of **rules**
written in plain text. Someone types "what time do you open?", the bot spots
the words "what time", and answers with the reply you wrote for that rule. It
can remember things people tell it, ask follow-up questions, run a quiz, and
make up sentences of its own.

That's how chatbots worked for about fifty years, before today's AI. Building
one shows you exactly what a computer is doing when it seems to understand
you, and what it isn't doing. **No programming needed.**

**See it working first:** [chat with the sample bot](https://emenriquez.github.io/cs1101-bot/).
Its name is Juniper, and it works at a plant shop. Click **Why?** under any
reply to see which rule answered.

> **Start here.** Read this page top to bottom once. It takes five minutes.

---

## 1. Set up your team's copy (Day 1)

### One person: the owner

Pick one teammate to own the repository. Everyone else will work in it too.

1. Near the top of this page, click **Use this template** → **Create a new repository**.
2. Name it `bot`, set it to **Public**, and click **Create repository**.
3. **Turn on the live link.** In the new repository: **Settings** → **Pages** →
   under **Branch** choose `main` and `/ (root)` → **Save**. About a minute
   later, the bot is live at `https://OWNER-USERNAME.github.io/bot/`.
4. **Invite your teammates.** **Settings** → **Collaborators** →
   **Add people** → type a teammate's GitHub username → **Add**. Repeat for
   each teammate. (GitHub may ask for your password first.)

### Everyone else

1. Open `https://github.com/OWNER-USERNAME/bot/invitations` (use the owner's
   username) and click **Accept invitation**. The same invitation is also in
   your email.
2. Bookmark the team's repository and the live link.

---

## 2. Ways to split the work

The bot lives in the `bot` folder:

| File | What's in it | Who |
| --- | --- | --- |
| `bot/about.txt` | the bot's name, avatar, theme, greetings, and what it says when it's stuck | the owner |
| `bot/list.txt` | which topic files the bot reads | anyone who adds a topic file |
| `bot/shop.txt`, `bot/plants.txt`, ... | **topic files**: the rules, grouped by topic | one person each |
| `bot/tests.txt` | conversations the bot has to get right | everyone (it's shared) |
| `bot/babble.txt` | any text you like, for babble mode | anyone |

**Each person owns their own topic files.** Because nobody edits anyone else's
topic file, those changes never collide. The two shared files, `list.txt` and
`tests.txt`, are where your team will eventually see a **conflict** (section 6
shows how to fix one). That's normal: real teams deal with it every day.

These are suggestions, not rules. Pick what fits your team:

- **Two people:** one is the **personality writer** (about.txt, greetings,
  jokes, small talk) and one is the **conversation designer** (a follow-up
  chain like a quiz or an order). Both write tests for their own rules.
- **Three people:** add a **tester** who owns the stranger test (see
  CHALLENGES.md), writes tests for what goes wrong, and also owns a topic file.
- **Four people:** split the topics four ways, or have two people build a
  long conversation together, one rule file each.

**Your first change (everyone):** open a topic file, put your name after `by:`
at the top, and get it merged with a pull request (next section). New topic
file? Create it (**Add file** → **Create new file**, name it `bot/yourtopic.txt`)
and add its name to `bot/list.txt` in the same pull request.

---

## 3. How to change things: a pull request

On a team, nobody changes `main` directly. `main` is what the live link
shows, so it's the version everyone shares. Instead you **propose** a change,
a teammate **reviews** it, and then it's **merged** into `main`. That's a
**pull request**, and almost every software team in the world works this way.

### Making a pull request

1. Open your file (for example `bot/plants.txt`) and click the **pencil**
   icon (*Edit this file*).
2. Make your change.
3. **Test it first** (recommended): select everything in the editor
   (<kbd>Ctrl</kbd>+<kbd>A</kbd>, or <kbd>⌘</kbd>+<kbd>A</kbd> on a Mac), copy
   it, then open your team's live link and click **Test a draft**. See section 5.
4. Back in GitHub, click **Commit changes...**. Write a message that says
   what you changed, like `Add rules for ordering a pizza`.
5. Choose **Create a new branch for this commit and start a pull request**,
   then click **Propose changes**.
6. On the next page, fill in the description and click **Create pull request**.
7. Wait about 30 seconds for the **Bot check** at the bottom of the page.
   - ✓ green: no mistakes, and every test passes. Ask a teammate to review.
   - ✗ red: click **Details** to see what to fix. To fix it, go to the
     **Files changed** tab, click the **⋯** menu on your file → **Edit file**,
     and commit again. Your fix goes into the same pull request.

### Reviewing a teammate's pull request

1. Open the **Pull requests** tab and click their pull request.
2. Click **Files changed** and read every line. Green lines were added; red
   lines were removed.
3. **Chat with it.** On the file's **⋯** menu, click **View file**, then the
   **Copy raw file** button. Paste it into **Test a draft** on the live link.
4. Click **Review changes** (or **Submit review**). Choose:
   - **Approve** if it's ready, or
   - **Request changes** if something is wrong, with a comment that says
     exactly what you typed and what went wrong.
5. Once it's approved, open the **Conversation** tab and click
   **Merge pull request** → **Confirm merge**. The live link updates about a
   minute later.

Don't merge your own pull request until a teammate has approved it.

---

## 4. Writing rules: the cheat sheet

```text
## rule-name                     starts a rule (lowercase letters, numbers
                                 and dashes, no spaces)
they say: hi | hello | hey       words that trigger the rule. | means "or".
they say: good morning           more they say: lines = more ways to trigger it
bot says: Hello there!           a reply. Write several bot says: lines and
bot says: Hi! Nice to see you.   the bot picks one at random.
```

**Patterns.** A rule answers when all the words of one pattern appear, in
that order, anywhere in the message. Capital letters and punctuation don't
matter, and apostrophes vanish: write *I'm* as `im` and *don't* as `dont`.

| Pattern | Matches | Doesn't match |
| --- | --- | --- |
| `they say: what time` | "So **what time** do you close?" | "time for lunch" |
| `they say: buy * plant` | "**buy a** big **plant**" | "buy pizza" |
| `they say: my name is {name}` | "hi, **my name is Ana**" | "my name's Ana" |

- `*` means "any words, or none".
- `{name}` catches one or more words, and the bot **remembers** them for the
  rest of the chat. At the end of a pattern it catches up to 3 words. Use any
  name you like: `{color}`, `{pet}`, `{favorite-food}`.

**Memory.** Use a remembered word in any reply: `bot says: Nice to meet you, {name}!`
If the bot doesn't know `{name}` yet, it skips that reply and picks another
one from the same rule. So give rules that use memory a backup reply without it.
`{bot}` is always the bot's own name.

**Which rule wins?** When several rules match:

1. A **follow-up** (a rule with `only after:`) wins first.
2. Then the pattern with the **most matching words**. "not sure" (2 words)
   beats "sure" (1 word).
3. If it's still a tie, the rule that comes **first** wins (list.txt order,
   then top to bottom).

If no rule matches, the bot uses a **when stuck** reply from about.txt.

**Follow-ups.** `only after: rule-name` means "only right after the bot used
rule-name". That's how a bot asks a question and understands the answer:

```text
## sunny-window
they say: what plant | recommend
bot says: Do you have a sunny window?

## sunny-yes
only after: sunny-window
they say: yes | yeah | yep
bot says: Then get a cactus!

## sunny-other
only after: sunny-window
they say: *
bot says: Just yes or no, please: is your window sunny?
```

`only after: a, b` works after either rule. `only if: name` means "only
once the bot remembers {name}".

**about.txt** sets `name:`, `avatar:` (an emoji, or a picture like
`images/robot.svg`), `by:`, `theme:` (garden, night, candy or sky) and one or
more `greeting:` lines. Its `## when stuck` section holds the replies for
when nothing matches.

**Tests** (`bot/tests.txt`) are conversations the bot has to get right:

```text
## remembers your name
you: hello!
expect: greetings
you: My name is Sam
expect: name
remembers: name = Sam
```

Each test starts a fresh chat. `expect:` is the rule that should answer (or
`when stuck`). The **Bot check** replays every test on every pull request.

- Lines between `<!--` and `-->` are notes for writers. The bot never sees them.
- Pictures go in the `images` folder: **Add file** → **Upload files**. Spell the
  file name exactly, including capital letters.

---

## 5. Tools on the live site

| Button | Does |
| --- | --- |
| **Why?** (under every reply) | which rule answered, which words matched, and what the bot will remember |
| **Restart chat** | a fresh chat: the bot forgets everything |
| **Test a draft** | paste a file you're still writing and chat with it, without committing anything |
| **Tests: 5 of 5 pass** | every test in tests.txt, step by step, with what went wrong |
| **✓ No problems** / **⚠ problems** | every mistake the engine found, with the file, the line, and how to fix it |

The strip above the message box shows everything the bot remembers right now.

---

## 6. When something goes wrong

- The **problems** button turns red when a file has a mistake. It tells you
  the file, the line, and the usual fix. Fix the first one, then test again.
- The **Bot check** on every pull request runs the same checks, plus every
  test, so mistakes get caught before they reach `main`.
- The bot gave a weird answer? Click **Why?** under it. Then add a test for
  the conversation, so it can never come back.
- A merged pull request broke something? Open it and click **Revert**. That
  makes a new pull request that undoes it.

### "This branch has conflicts that must be resolved"

Two pull requests changed the same lines (usually in `list.txt` or
`tests.txt`), and GitHub can't tell which one you want. Click **Resolve
conflicts**. GitHub shows both versions between markers:

```text
<<<<<<< pizza-branch
pizza.txt
=======
games.txt
>>>>>>> main
```

Edit the text so it says what you actually want (here: keep both lines!),
delete the three marker lines, then click **Mark as resolved** → **Commit
merge**. The Bot check runs again, and the pull request can be merged.

---

## More

- [CHALLENGES.md](CHALLENGES.md): first steps, and the "make it yours" challenges.
- [docs/HOW-IT-WORKS.md](docs/HOW-IT-WORKS.md): how the bot picks a reply, how babble mode works, and whether the bot understands anything.
- [docs/IDEAS.md](docs/IDEAS.md): **optional** bigger features, if your team wants to go further.
- Found something that doesn't work right? **Issues** → **New issue** → **Bug report**.
