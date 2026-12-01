# How it works

You don't need to read this to build your bot. It's here so the project
doesn't feel like a black box, and because the question at the end is a big
one.

```
bot/
├── index.html              the page: loads the engine
├── README.md               start here
├── CHALLENGES.md           first steps and challenges
├── bot/                    ← YOUR TEAM'S FILES
│   ├── about.txt           name, avatar, theme, greetings, when-stuck replies
│   ├── list.txt            which topic files to read
│   ├── shop.txt ...        topic files: the rules
│   ├── tests.txt           conversations the bot must get right
│   └── babble.txt          text for babble mode to learn from
├── images/                 pictures (like an avatar)
├── engine/                 ← the machinery
│   ├── bot.js              reads the rules, checks them, picks replies, runs tests
│   ├── chat.js             the chat page, Why?, the panels
│   ├── draft.js            the "Test a draft" panel
│   ├── check-cli.js        the Bot check that GitHub runs on pull requests
│   └── style.css           how the page looks, including the four themes
├── .github/                the Bot check, the pull request checklist, the bug report form
└── docs/                   you are here
```

## How the bot picks a reply

Every time you send a message, the bot does the same four steps:

1. **Clean it up.** "What time do you OPEN??" becomes the words
   `what time do you open`. Capitals and punctuation are gone.
2. **Try every rule.** For each rule, it checks each `they say:` pattern: are
   all of its words in the message, in order? Rules with `only after:` only
   get tried right after the rule they follow.
3. **Pick a winner.** Follow-ups first, then the pattern with the most
   matching words, then whichever rule comes first.
4. **Pick a reply.** It chooses one of the winner's `bot says:` lines at
   random, skipping any that use something it doesn't remember yet, and
   avoiding the line it said last time.

That's the whole brain. Click **Why?** under any reply to watch these steps.

This idea, matching patterns and answering with a prepared reply, is how
chatbots worked for about fifty years. The first famous one, ELIZA, was built
in 1966. It pretended to be a therapist, and it mostly turned what you said
into a question: "I'm sad" → "Why do you say you're sad?" People told it
their secrets anyway.

## Memory

When a pattern like `my name is {name}` matches, the bot stores the caught
words in a little table:

| name | plant |
| --- | --- |
| Sam | fern |

That table is the bot's **state**: everything it knows about this
conversation. Replies read from it (`{name}`), and `only if:` checks it.
`only after:` uses one more piece of state: the name of the last rule the bot
used. **Restart chat** throws all of it away. Nothing is saved anywhere, so
when you close the page, the bot forgets you.

## Tests

A test is a conversation written down with the answer you expect:

```text
you: I'm not sure
expect: sunny-unsure
```

The Bot check replays every test, in a brand-new chat, on every pull request.
Why bother? Because rules interfere with each other. The sample bot once
answered "I'm not sure" with "Then you want a cactus!", because "sure" is in
the **yes** rule. Adding the pattern "not sure" fixed it, and a test makes
sure nobody ever breaks it again by accident. Professional software teams
work the same way: thousands of tests run every time someone proposes a change.

## Babble mode: predicting the next word

Babble mode doesn't use rules at all. It reads `babble.txt` and makes a
table: for every pair of words, which words came next?

| after these two words | came next |
| --- | --- |
| "a plant" | "that", "with", "with" |
| "plant that" | "leans" |
| "wants a" | "brighter", "little" |

("with" shows up twice, so it's twice as likely to be picked.)

To make a sentence, it starts with a word that started a sentence somewhere
in the file, then over and over picks one of the words that came after the
last two words. It stops at a period. The result sounds a bit like the file,
because every pair of words in it really appeared there, but it can wander
off into nonsense, because it only ever looks two words back.

## Does the bot understand anything?

No, and that's worth sitting with. The bot doesn't know what a plant is. It
doesn't know what a name is, either: type "I'm hungry" and it might answer
"Great name, hungry." All it does is look for words you told it to look for.

Here's the interesting part: tools like ChatGPT and Claude are built on a
grown-up version of **babble mode**. They also produce text by predicting the
next word (or piece of a word), over and over. The differences are scale and
method:

- Babble mode looks **two** words back. Large language models look back over
  thousands of words, so they can stay on topic for pages.
- Babble mode learned from **one** short file, by counting. Large language
  models learn from a huge amount of text, and instead of a table of counts
  they adjust billions of numbers until their predictions get good.
- Babble mode has no idea what's true. Neither does a language model, by
  default: it predicts what text is *likely*, which is why these tools can
  sound confident and still be wrong.

Your rules are the opposite: you know exactly why the bot says everything it
says, and you can test it. Rules are predictable but narrow. Learned models
are flexible but harder to check. A lot of real products use both.

So, does a large language model understand? People who build them argue
about that. Your team now has a better feel for the question than most.
