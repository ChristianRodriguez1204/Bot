# Going further (optional)

Everything here is **optional**. The project can be finished in full without
anything on this page, and without using AI at all.

These ideas are for teams that want more. Some need nothing new. Others need
changes to the engine, which is where an AI assistant can help, as long as
**you stay in charge of checking its work**.

---

## No new skills needed

- **Two personalities.** Make a second bot! Copy `about.txt` and a topic file
  into a practice draft and see how much changes with a different voice.
- **A secret.** A rule that only works if the bot remembers two specific
  things (`only if: name, password`).
- **A loop.** A follow-up that can follow itself (`only after: guess`), like
  a "guess my number" game that keeps going.
- **A picture avatar.** Draw your bot, upload it to `images/`, and use
  `avatar: images/your-file.png`.

---

## With an AI assistant

### Rules for working with AI on code

1. Work on a **branch**, through a **pull request**, like everything else.
2. The **Bot check** must pass. If your feature adds new kinds of lines to the
   bot files, `engine/bot.js` has to learn them too, or the check will call
   them mistakes. (That's a real lesson about software: the code that checks
   things has to keep up with the code that does things.)
3. A teammate who **didn't** build it tests it on the live link before approving.
4. In the pull request, say which AI tool you used and **one thing it got
   wrong** the first time, and how you noticed.

### Ideas

**Speak the replies** · easier
The browser can talk: `speechSynthesis.speak(new SpeechSynthesisUtterance(text))`.
Add a 🔊 button that reads the bot's replies aloud.
*Check it:* it reads only the bot's messages; it can be turned off; it
doesn't talk over itself when messages come fast.

**Quick-reply buttons** · medium
A new line in rules, like `buttons: yes | no`, that shows clickable answers
under the reply.
*Check it:* clicking a button sends that text; the Bot check understands the
new line; a test still passes.

**Moods** · medium
Different avatars for different moods: `mood: happy` on a rule changes the
avatar to `images/happy.png`.
*Check it:* the mood changes and changes back; a missing picture shows a
problem in the problems panel.

**Typo tolerance** · harder
Let "helo" match "hello". The engine already has a `distance` function (it's
how the problems list suggests "Did you mean...?").
*Check it:* "helo" works, but "hell" doesn't match "hello" by accident; all
tests still pass; Why? says when a typo was forgiven.

**Learn new replies** · harder
When the bot is stuck, let the person teach it: "What should I have said?"
The new reply works for the rest of the chat (it can't save to GitHub).
*Check it:* the lesson only lasts until Restart chat; the bot explains that;
nobody can make it say something inappropriate to the next person (think
about why that matters!).
