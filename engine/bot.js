/* Engine: the bot's brain. Reads the files in bot/, checks them for problems,
   picks a reply for every message, and runs the tests in bot/tests.txt.
   The web page uses this file, and so does the automatic Bot check that runs
   on GitHub whenever someone opens a pull request.
   You don't need to edit this file. */

const Bot = (() => {
  const THEMES = ["garden", "night", "candy", "sky"];
  const SETTINGS = ["name", "avatar", "by", "theme", "greeting"];
  const KEYS = ["they say", "bot says", "only after", "only if"];
  const SPECIAL = ["about.txt", "list.txt", "tests.txt", "babble.txt"];
  const STUCK = "when stuck";
  const NAME = /^[a-z0-9][a-z0-9-]*$/;
  const BUILT_IN = ["bot", "babble"];

  // Comments (<!-- like this -->) are notes for writers. Blank them out but
  // keep their line breaks, so line numbers in messages still match the file.
  function stripComments(text) {
    return String(text).replace(/<!--[\s\S]*?-->/g, (m) => m.replace(/[^\n]/g, ""));
  }

  function distance(a, b) {
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++)
      for (let j = 1; j <= b.length; j++)
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  }

  function closest(name, names) {
    let best = null, bestD = Infinity;
    for (const n of names) {
      const dd = distance(name, n);
      if (dd < bestD) { best = n; bestD = dd; }
    }
    return bestD <= (name.length <= 4 ? 1 : Math.max(2, Math.floor(name.length / 4))) ? best : null;
  }

  // Split text into words, ignoring punctuation. "I'm Sam!" → ["Im", "Sam"]
  function words(text) {
    return String(text).replace(/['’`]/g, "").split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  }

  // One they-say pattern, like "my name is {name}", becomes a list of tokens.
  function tokenize(alt) {
    const tokens = [];
    for (const piece of alt.replace(/\{[^{}]*\}/g, " $& ").replace(/\*/g, " * ").split(/\s+/).filter(Boolean)) {
      const slot = piece.match(/^\{([^{}]*)\}$/);
      if (slot) tokens.push({ type: "slot", name: slot[1].trim().toLowerCase() });
      else if (piece === "*") tokens.push({ type: "any" });
      else for (const w of words(piece)) tokens.push({ type: "word", w: w.toLowerCase() });
    }
    return tokens;
  }

  // Look for the tokens anywhere in the message. Words must match exactly
  // (ignoring capitals and punctuation); * matches any words; a {slot}
  // catches one or more words (up to 3 when it's the last thing in the pattern).
  function matchTokens(tokens, msg) {
    for (let start = 0; start <= msg.length; start++) {
      const caps = {};
      const end = step(0, start, caps);
      if (end !== -1) return { start, end, caps };
    }
    return null;

    function step(t, m, caps) {
      if (t === tokens.length) return m;
      const tok = tokens[t];
      if (tok.type === "word") return m < msg.length && msg[m].low === tok.w ? step(t + 1, m + 1, caps) : -1;
      const left = msg.length - m;
      if (tok.type === "slot" && t === tokens.length - 1) {
        const n = Math.min(3, left);
        if (n < 1) return -1;
        caps[tok.name] = msg.slice(m, m + n).map((x) => x.word).join(" ");
        return m + n;
      }
      for (let n = tok.type === "slot" ? 1 : 0; n <= left; n++) {
        const r = step(t + 1, m + n, caps);
        if (r !== -1) {
          if (tok.type === "slot") caps[tok.name] = msg.slice(m, m + n).map((x) => x.word).join(" ");
          return r;
        }
      }
      return -1;
    }
  }

  function slotsIn(text) {
    return [...String(text).matchAll(/\{([^{}]*)\}/g)].map((m) => m[1].trim().toLowerCase());
  }

  // Checks { and } in a line. Returns a problem message, or "".
  function braceTrouble(text) {
    let open = false;
    for (const ch of text) {
      if (ch === "{") { if (open) return "There's a { inside another {."; open = true; }
      if (ch === "}") { if (!open) return "There's a } without a { before it."; open = false; }
    }
    if (open) return "There's a { that never closes with a }.";
    for (const s of slotsIn(text)) {
      if (!s) return "There's an empty {} with no name inside.";
      if (!NAME.test(s)) return `{${s}} isn't a good memory name. Use lowercase letters, numbers and dashes, like {name} or {favorite-color}.`;
    }
    return "";
  }

  // ---------- babble mode: a tiny next-word predictor ----------

  // Learns which words follow which, from any text. To make a sentence, it
  // starts from a word that started a sentence somewhere, then keeps picking
  // a word that followed the last two words somewhere in the text.
  function trainBabble(text) {
    const toks = stripComments(text).split(/\s+/).filter(Boolean);
    if (toks.length < 3) return null;
    const key = (w) => w.toLowerCase();
    const next2 = new Map(), next1 = new Map(), starts = [];
    const add = (map, k, w) => { if (!map.has(k)) map.set(k, []); map.get(k).push(w); };
    for (let i = 0; i < toks.length; i++) {
      if (i === 0 || /[.!?]["')]*$/.test(toks[i - 1])) starts.push(i);
      if (i >= 1) add(next1, key(toks[i - 1]), toks[i]);
      if (i >= 2) add(next2, key(toks[i - 2]) + " " + key(toks[i - 1]), toks[i]);
    }
    return { toks, next1, next2, starts, words: toks.length };
  }

  function babble(model, rng) {
    if (!model) return "";
    const pick = (a) => a[Math.floor(rng() * a.length)];
    const i = pick(model.starts.length ? model.starts : [0]);
    const out = [model.toks[i]];
    if (model.toks[i + 1]) out.push(model.toks[i + 1]);
    while (out.length < 30 && !/[.!?]["')]*$/.test(out[out.length - 1])) {
      const k2 = out.slice(-2).map((w) => w.toLowerCase()).join(" ");
      const options = model.next2.get(k2) || model.next1.get(out[out.length - 1].toLowerCase());
      if (!options) break;
      out.push(pick(options));
    }
    let s = out.join(" ");
    if (!/[.!?]["')]*$/.test(s)) s += "...";
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  // A repeatable random number generator, so tests run the same every time.
  function seeded(seed) {
    let x = seed >>> 0 || 1;
    return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
  }

  // ---------- reading the files ----------

  // files: { about, list, topics: [{ name, text } or { name, missing: true }], tests, babble }
  // (each one { name, text }, or null if the file doesn't exist)
  function build(files) {
    const bot = {
      name: "", avatar: "", by: "", theme: "garden", greetings: [], stuck: [],
      rules: [], byName: {}, files: [], problems: [], images: [], tests: [], testResults: [],
      babble: null, listed: [], captured: new Set(),
    };
    const problem = (level, file, line, message, fix) =>
      bot.problems.push({ level, file, line, message, fix: fix || "" });

    if (!files.about) problem("error", "about.txt", 0, "There's no bot/about.txt, so the bot has no name or personality.", "Create bot/about.txt with at least a name: line and a greeting: line.");
    else parseFile(files.about, "about", bot, problem);

    if (!files.list) problem("error", "list.txt", 0, "There's no bot/list.txt, so the bot doesn't know which topic files to read.", "Create bot/list.txt and put one topic file name on each line, like shop.txt");
    else parseList(files.list, bot, problem);

    for (const f of files.topics || []) {
      if (f.missing) {
        const entry = bot.listed.find((x) => x.name === f.name) || { line: 0 };
        problem("error", "list.txt", entry.line, `list.txt says to load ${f.name}, but there's no file called bot/${f.name}.`,
          f.suggest ? `Did you mean ${f.suggest}? On the web, capital letters matter.` : "Check the spelling and the capital letters, or create the file: Add file → Create new file, and name it bot/" + f.name);
        continue;
      }
      parseFile(f, "topic", bot, problem);
    }

    if (files.babble) {
      bot.babble = trainBabble(files.babble.text);
      if (!bot.babble || bot.babble.words < 40)
        problem("warning", "babble.txt", 1, `babble.txt only has ${bot.babble ? bot.babble.words : 0} words, so babble mode can only repeat bits of it.`, "Babble mode learns from whatever text you give it. Paste in a few hundred words of your own writing.");
    }

    finish(bot, problem);
    if (files.tests) { parseTests(files.tests, bot, problem); runAllTests(bot, problem); }
    return bot;
  }

  function parseList(f, bot, problem) {
    const seen = new Set();
    stripComments(f.text).split(/\r?\n/).forEach((raw, i) => {
      let name = raw.trim();
      if (!name) return;
      name = name.replace(/^[-*]\s+/, "").replace(/^\.?\/?bot\//, "");
      const line = i + 1;
      if (!/\.txt$/i.test(name)) {
        problem("error", "list.txt", line, `"${name}" doesn't look like a topic file name.`, "Each line of list.txt is one file name that ends in .txt, like plants.txt");
        return;
      }
      if (SPECIAL.includes(name.toLowerCase())) {
        problem("warning", "list.txt", line, `${name} doesn't belong in list.txt.`, "about.txt, tests.txt and babble.txt load by themselves. list.txt is only for topic files.");
        return;
      }
      if (seen.has(name)) { problem("warning", "list.txt", line, `${name} is in list.txt twice.`, "Delete one of the two lines."); return; }
      seen.add(name);
      bot.listed.push({ name, line });
    });
  }

  function parseFile(f, kind, bot, problem) {
    const file = { name: f.name, by: "", rules: [] };
    bot.files.push(file);
    let rule = null;
    const lines = stripComments(f.text).split(/\r?\n/);

    lines.forEach((raw, i) => {
      const t = raw.trim();
      const line = i + 1;
      if (!t) return;

      if (/^#/.test(t)) {
        if (!/^##(?!#)/.test(t)) {
          problem("error", f.name, line, "Rules start with exactly two # marks.", `Write it as ## ${t.replace(/^#+\s*/, "") || "rule-name"}`);
        }
        rule = startRule(t.replace(/^#+\s*/, ""), f.name, line, bot, file, problem);
        return;
      }

      const m = t.match(/^([A-Za-z][A-Za-z ]*?)\s*:\s*(.*)$/);
      if (!m) {
        problem("error", f.name, line, `This line doesn't start with a word and a colon, so the bot doesn't know what to do with it: "${short(t)}"`,
          rule ? "Every line in a rule starts with they say:, bot says:, only after: or only if:. If this is more of the reply above, put it on the same line as its bot says:."
               : kind === "about" ? "The top of about.txt only has lines like name:, avatar:, by:, theme: and greeting:."
               : "Start a rule first, with a line like ## greetings, then they say: and bot says: lines under it.");
        return;
      }
      const key = m[1].toLowerCase().replace(/\s+/g, " ").trim();
      const value = m[2].trim();

      if (!rule) {
        if (kind === "about" && SETTINGS.includes(key)) return setting(key, value, f.name, line, bot, problem);
        if (key === "by") { file.by = value; return; }
        if (SETTINGS.includes(key)) {
          problem("error", f.name, line, `${key}: only works at the top of about.txt.`, `Move this line to bot/about.txt, above its first ##.`);
          return;
        }
        if (KEYS.includes(key)) {
          problem("error", f.name, line, `This ${key}: line isn't inside a rule.`, "Start a rule above it with a line like ## greetings (two # marks and a name).");
          return;
        }
        const near = closest(key, kind === "about" ? SETTINGS : ["by"]);
        problem("error", f.name, line, `The bot doesn't know what "${m[1]}:" means.`,
          near ? `Did you mean ${near}:?` : kind === "about" ? "The top of about.txt can have name:, avatar:, by:, theme: and greeting: lines." : "Above the first rule, a topic file can only have a by: line.");
        return;
      }

      if (rule.stuck) {
        if (key === "bot says") return reply(rule, value, f.name, line, problem);
        problem("error", f.name, line, `The "when stuck" section only has bot says: lines.`, "When nothing matches, the bot picks one of these replies at random. It doesn't need they say:.");
        return;
      }
      if (key === "they say") return pattern(rule, value, f.name, line, problem);
      if (key === "bot says") return reply(rule, value, f.name, line, problem);
      if (key === "only after") {
        for (const n of value.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean)) rule.after.push({ name: n, line });
        if (!value) problem("error", f.name, line, "only after: needs the name of a rule.", "For example: only after: sunny-window");
        return;
      }
      if (key === "only if") {
        for (const n of value.split(",").map((s) => s.trim().toLowerCase().replace(/^\{|\}$/g, "")).filter(Boolean)) rule.onlyIf.push({ name: n, line });
        if (!value) problem("error", f.name, line, "only if: needs the name of something the bot remembers.", "For example: only if: name");
        return;
      }
      if (SETTINGS.includes(key)) {
        problem("error", f.name, line, `${key}: only works at the top of about.txt, above the first ##.`, "Move this line up, above the first rule.");
        return;
      }
      const near = closest(key, KEYS);
      problem("error", f.name, line, `The bot doesn't know what "${m[1]}:" means.`,
        near ? `Did you mean ${near}:?` : "Every line in a rule starts with they say:, bot says:, only after: or only if:. If this is more of the reply above, put it on the same line as its bot says:.");
    });
  }

  function short(s) { return s.length > 60 ? s.slice(0, 57) + "..." : s; }

  function setting(key, value, file, line, bot, problem) {
    if (key === "greeting") {
      if (!value) return problem("error", file, line, "This greeting: line is empty.", "Write what the bot says first, like greeting: Hi! I'm Juniper.");
      const trouble = braceTrouble(value);
      if (trouble) return problem("error", file, line, trouble, "Memory names go between { and }, like {name}.");
      bot.greetings.push({ text: value, file, line });
      return;
    }
    if (key === "theme") {
      const th = value.toLowerCase();
      if (!THEMES.includes(th)) {
        problem("warning", file, line, `There's no theme called "${value}".`, `Pick one of: ${THEMES.join(", ")}.`);
        return;
      }
      bot.theme = th;
      return;
    }
    if (key === "avatar" && /\.(png|jpe?g|gif|svg|webp)$/i.test(value)) bot.images.push({ src: value.replace(/^\.?\//, ""), file, line });
    bot[key] = value;
  }

  function startRule(title, file, line, bot, fileInfo, problem) {
    const raw = title.trim();
    const low = raw.toLowerCase();
    if (low.replace(/[-\s]+/g, " ") === STUCK) {
      return { stuck: true, name: STUCK, file, line, stuckList: bot.stuck };
    }
    let name = low;
    if (!raw) {
      problem("error", file, line, "This rule has no name.", "Put a name after the ##, like ## greetings");
      name = "rule-on-line-" + line;
    } else if (!NAME.test(low)) {
      const fixed = low.replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
      problem("error", file, line, /\s/.test(low) ? `Rule names can't have spaces: "${raw}".` : `Rule names can only use lowercase letters, numbers and dashes: "${raw}".`,
        `Use ## ${fixed || "rule-name"} instead.`);
      name = fixed || "rule-on-line-" + line;
    }
    const rule = { name, file, line, say: [], replies: [], after: [], onlyIf: [], order: bot.rules.length, by: fileInfo.by };
    if (bot.byName[name]) {
      const other = bot.byName[name];
      problem("error", file, line, `There are two rules called ${name}.`, `The other one is in ${other.file}, line ${other.line}. Rename one of them: every rule needs its own name.`);
      return rule;
    }
    bot.byName[name] = rule;
    bot.rules.push(rule);
    fileInfo.rules.push(rule);
    return rule;
  }

  function pattern(rule, value, file, line, problem) {
    if (!value) return problem("error", file, line, "This they say: line is empty.", "Write the words that should trigger this rule, like they say: hi | hello");
    for (const part of value.split("|")) {
      const alt = part.trim();
      if (!alt) { problem("error", file, line, "There's an empty choice between two | marks (or at the start or end).", "Delete the extra |. Each | separates two things they might say."); continue; }
      const trouble = braceTrouble(alt);
      if (trouble) { problem("error", file, line, trouble, "Memory names go between { and }, like {name}."); continue; }
      const tokens = tokenize(alt);
      const slots = tokens.filter((tk) => tk.type === "slot").map((tk) => tk.name);
      const builtIn = slots.find((s) => BUILT_IN.includes(s));
      if (builtIn) { problem("error", file, line, `{${builtIn}} only works in what the bot says, not in they say:.`, "Pick another memory name, like {name} or {color}."); continue; }
      if (new Set(slots).size !== slots.length) { problem("error", file, line, `"${alt}" uses the same memory name twice.`, "Give each {…} its own name."); continue; }
      if (!tokens.length) { problem("error", file, line, `"${alt}" has no words in it.`, "Patterns are made of words. Punctuation like ? and ! is ignored."); continue; }
      rule.say.push({ text: alt, tokens, line, score: tokens.filter((tk) => tk.type === "word").length });
    }
  }

  function reply(rule, value, file, line, problem) {
    const list = rule.stuck ? null : rule.replies;
    if (!value) return problem("error", file, line, "This bot says: line is empty.", "Write what the bot should say after the colon.");
    const trouble = braceTrouble(value);
    if (trouble) return problem("error", file, line, trouble, "Memory names go between { and }, like {name}.");
    const r = { text: value, file, line, slots: slotsIn(value) };
    (list || rule.stuckList).push(r);
  }

  // ---------- checking the whole bot ----------

  function finish(bot, problem) {
    // when-stuck replies are collected by every "## when stuck" section
    for (const r of bot.rules) for (const a of r.say) for (const tk of a.tokens) if (tk.type === "slot") bot.captured.add(tk.name);
    const known = (s) => bot.captured.has(s) || BUILT_IN.includes(s);

    if (!bot.name) problem("warning", "about.txt", 1, "The bot doesn't have a name.", "Add a line like name: Juniper at the top of about.txt.");
    bot.name = bot.name || "Bot";
    if (!bot.greetings.length) problem("warning", "about.txt", 1, "The bot has no greeting, so it will just say \"Hi! I'm " + bot.name + ".\"", "Add a line like greeting: Hi! I'm " + bot.name + ". Ask me anything!");
    else if (bot.greetings.every((g) => slotsIn(g.text).some((s) => !BUILT_IN.includes(s))))
      problem("warning", "about.txt", bot.greetings[0].line, "Every greeting uses something the bot can't remember yet, so none of them can be used.", "At the start of a chat the bot only knows {bot}. Add a greeting without other {…} names.");
    if (!bot.stuck.length) problem("warning", "about.txt", 1, "There are no \"when stuck\" replies.", "Add a ## when stuck section to about.txt with a few bot says: lines. The bot uses them when nothing else matches.");

    const names = Object.keys(bot.byName);
    const seenPatterns = new Map();
    for (const r of bot.rules) {
      if (!r.say.length) problem("error", r.file, r.line, `The rule ${r.name} has no they say: line, so nothing can ever trigger it.`,
        r.after.length ? "Add a they say: line. To accept any answer, use they say: *" : "Add a line like they say: hello | hi");
      if (!r.replies.length) problem("error", r.file, r.line, `The rule ${r.name} has no bot says: line, so the bot has nothing to say.`, "Add a line like bot says: Hello there!");
      for (const a of r.after) {
        if (a.name === STUCK || bot.byName[a.name]) continue;
        const near = closest(a.name, names);
        problem("error", r.file, a.line, `only after: ${a.name}, but there's no rule called ${a.name}.`,
          near ? `Did you mean ${near}? (That rule is in ${bot.byName[near].file}, line ${bot.byName[near].line}.)` : "Check the spelling of the rule name.");
      }
      for (const s of r.onlyIf) if (!known(s.name))
        problem("warning", r.file, s.line, `only if: ${s.name}, but no rule ever makes the bot remember {${s.name}}.`, `So this rule can never be used. Add a pattern like they say: my ${s.name} is {${s.name}} somewhere.`);
      for (const rep of r.replies) warnSlots(rep, r, known, bot, problem);
      for (const a of r.say) {
        const key = r.after.map((x) => x.name).sort().join(",") + "|" + r.onlyIf.map((x) => x.name).sort().join(",") + "|" +
          a.tokens.map((tk) => tk.type === "word" ? tk.w : tk.type === "any" ? "*" : "{}").join(" ");
        const first = seenPatterns.get(key);
        if (first && first.rule !== r) {
          problem("warning", r.file, a.line, `"${a.text}" is also a they say: pattern in the rule ${first.rule.name}, which comes first. So ${r.name} can never win with it.`,
            `${first.rule.name} is in ${first.rule.file}, line ${first.line}. Change one of the two patterns.`);
        } else if (!first) seenPatterns.set(key, { rule: r, line: a.line });
      }
    }
    for (const rep of bot.stuck) warnSlots(rep, null, known, bot, problem);
    for (const g of bot.greetings) warnSlots(g, null, known, bot, problem);
  }

  function warnSlots(rep, rule, known, bot, problem) {
    for (const s of slotsIn(rep.text)) {
      if (s === "babble" && !bot.babble) {
        problem("warning", rep.file, rep.line, "{babble} needs a file called bot/babble.txt to learn from.", "Create bot/babble.txt and paste in some text, or delete {babble} from this reply.");
      } else if (!known(s)) {
        const near = closest(s, [...bot.captured, ...BUILT_IN]);
        problem("warning", rep.file, rep.line, `This reply uses {${s}}, but no rule ever makes the bot remember ${s}.`,
          near ? `Did you mean {${near}}?` : `So this reply can never be used. Add a pattern like they say: my ${s} is {${s}} to some rule.`);
      }
    }
  }

  // ---------- talking ----------

  function newChat() { return { memory: {}, last: null, lastText: null }; }

  function fill(text, bot, memory, rng) {
    return text.replace(/\{([^{}]*)\}/g, (m, s) => {
      s = s.trim().toLowerCase();
      if (s === "bot") return bot.name;
      if (s === "babble") return babble(bot.babble, rng);
      return memory[s];
    });
  }

  function usable(list, bot, memory) {
    return list.filter((r) => r.slots.every((s) => s === "bot" || (s === "babble" ? !!bot.babble : s in memory)));
  }

  function choose(list, chat, rng) {
    const fresh = list.length > 1 ? list.filter((r) => r.text !== chat.lastText) : list;
    return fresh[Math.floor(rng() * fresh.length)];
  }

  function greet(bot, chat, rng = Math.random) {
    const ok = usable(bot.greetings.map((g) => ({ ...g, slots: slotsIn(g.text) })), bot, chat.memory);
    const g = ok.length ? choose(ok, chat, rng) : null;
    chat.lastText = g ? g.text : null;
    return g ? { text: fill(g.text, bot, chat.memory, rng), greeting: g } : { text: `Hi! I'm ${bot.name}.`, greeting: null };
  }

  // Picks the rule that answers a message, and a reply from it.
  function respond(bot, chat, message, rng = Math.random) {
    const msg = words(message).map((w) => ({ word: w, low: w.toLowerCase() }));
    const found = [];
    for (const r of bot.rules) {
      if (r.after.length && !r.after.some((a) => a.name === chat.last)) continue;
      if (r.onlyIf.some((s) => !(s.name in chat.memory))) continue;
      let best = null;
      for (const a of r.say) {
        const m = matchTokens(a.tokens, msg);
        if (m && (!best || a.score > best.alt.score)) best = { ...m, alt: a };
      }
      if (best) found.push({ rule: r, match: best, followUp: r.after.length > 0 });
    }
    found.sort((a, b) => (b.followUp - a.followUp) || (b.match.alt.score - a.match.alt.score) || (a.rule.order - b.rule.order));

    const skipped = [];
    for (const f of found) {
      const memory = { ...chat.memory, ...f.match.caps };
      const ok = usable(f.rule.replies, bot, memory);
      if (!ok.length) { skipped.push(f.rule.name); continue; }
      const rep = choose(ok, chat, rng);
      Object.assign(chat.memory, f.match.caps);
      const text = fill(rep.text, bot, chat.memory, rng);
      const prevLast = chat.last;
      chat.last = f.rule.name;
      chat.lastText = rep.text;
      return {
        text, rule: f.rule, reply: rep, followUp: f.followUp, after: prevLast,
        matched: msg.slice(f.match.start, f.match.end).map((x) => x.word), pattern: f.match.alt,
        caps: f.match.caps, others: found.filter((x) => x !== f).map((x) => x.rule.name), skipped, babble: /\{\s*babble\s*\}/i.test(rep.text),
      };
    }

    const ok = usable(bot.stuck, bot, chat.memory);
    const rep = ok.length ? choose(ok, chat, rng) : null;
    chat.last = STUCK;
    chat.lastText = rep ? rep.text : null;
    return {
      text: rep ? fill(rep.text, bot, chat.memory, rng) : "...", rule: null, stuck: true, reply: rep,
      skipped, matched: [], caps: {}, others: [], babble: !!rep && /\{\s*babble\s*\}/i.test(rep.text),
    };
  }

  // ---------- tests ----------

  function parseTests(f, bot, problem) {
    let test = null;
    stripComments(f.text).split(/\r?\n/).forEach((raw, i) => {
      const t = raw.trim();
      const line = i + 1;
      if (!t) return;
      if (/^#/.test(t)) {
        test = { name: t.replace(/^#+\s*/, "") || "test on line " + line, line, steps: [] };
        bot.tests.push(test);
        return;
      }
      const m = t.match(/^([A-Za-z][A-Za-z ]*?)\s*:\s*(.*)$/);
      const key = m ? m[1].toLowerCase().replace(/\s+/g, " ") : "";
      const value = m ? m[2].trim() : "";
      if (!test) {
        problem("error", "tests.txt", line, "This line isn't inside a test.", "Start each test with a line like ## remembers your name, then you: and expect: lines under it.");
        return;
      }
      const last = test.steps[test.steps.length - 1];
      if (key === "you") {
        if (!value) return problem("error", "tests.txt", line, "This you: line is empty.", "Write what a person types, like you: hello");
        test.steps.push({ you: value, line, expect: null, remembers: [] });
      } else if (key === "expect") {
        if (!last) return problem("error", "tests.txt", line, "expect: needs a you: line above it.", "First write what the person types (you: hello), then which rule should answer (expect: greetings).");
        if (last.expect) return problem("error", "tests.txt", line, "There are two expect: lines in a row.", "Each you: line gets one expect: line. Add another you: line between them.");
        if (!value) return problem("error", "tests.txt", line, "expect: needs the name of a rule.", "For example: expect: greetings (or expect: when stuck).");
        let name = value.toLowerCase().replace(/^##\s*/, "").trim();
        if (name.replace(/[-\s]+/g, " ") === STUCK) name = STUCK;
        last.expect = { name, line };
      } else if (key === "remembers") {
        const mm = value.match(/^\{?\s*([^{}=\s]+)\s*\}?\s*=\s*(.+)$/);
        if (!last) return problem("error", "tests.txt", line, "remembers: needs a you: line above it.", "For example: you: my name is Sam, then remembers: name = Sam");
        if (!mm) return problem("error", "tests.txt", line, "remembers: should look like remembers: name = Sam", "Write the memory name, an = sign, and what the bot should remember.");
        last.remembers.push({ slot: mm[1].toLowerCase(), value: mm[2].trim(), line });
      } else {
        const near = m ? closest(key, ["you", "expect", "remembers"]) : null;
        problem("error", "tests.txt", line, m ? `Tests don't have "${m[1]}:" lines.` : `This line doesn't start with you:, expect: or remembers: "${short(t)}"`,
          near ? `Did you mean ${near}:?` : "A test has you: lines (what a person types) and expect: lines (which rule should answer).");
      }
    });
    for (const t of bot.tests) if (!t.steps.length)
      problem("warning", "tests.txt", t.line, `The test "${t.name}" is empty.`, "Add you: and expect: lines under it.");
  }

  function runAllTests(bot, problem) {
    const names = Object.keys(bot.byName);
    for (const t of bot.tests) {
      const result = { name: t.name, line: t.line, pass: true, steps: [], failure: null, unknown: false };
      bot.testResults.push(result);
      for (const s of t.steps) if (s.expect && s.expect.name !== STUCK && !bot.byName[s.expect.name]) {
        const near = closest(s.expect.name, names);
        problem("error", "tests.txt", s.expect.line, `The test "${t.name}" expects a rule called ${s.expect.name}, but there's no rule with that name.`,
          near ? `Did you mean ${near}?` : "Check the spelling. Use the name after the ## of the rule (or when stuck).");
        result.pass = false;
        result.unknown = true;
        break;
      }
      if (result.unknown) { result.failure = { message: "expects a rule that doesn't exist" }; continue; }

      const chat = newChat();
      const rng = seeded(t.line * 7919);
      for (const s of t.steps) {
        const r = respond(bot, chat, s.you, rng);
        const got = r.rule ? r.rule.name : STUCK;
        const step = { you: s.you, got, expect: s.expect && s.expect.name, text: r.text, ok: true };
        result.steps.push(step);
        if (s.expect && got !== s.expect.name) {
          step.ok = false;
          const where = r.rule ? ` (${r.rule.file}, line ${r.rule.line})` : "";
          const message = `In the test "${t.name}", after "${s.you}" the bot used ${r.rule ? "the rule " + got : "a when stuck reply"}${where}, but the test expects ${s.expect.name === STUCK ? "a when stuck reply" : s.expect.name}.`;
          result.failure = { message, line: s.expect.line };
          problem("error", "tests.txt", s.expect.line, message, s.expect.name === STUCK
            ? `So a rule is catching a message it shouldn't. Look at ${got}'s they say: lines, or fix the test if the bot was right.`
            : r.rule ? `A pattern with more matching words wins, and follow-ups win first. Change the rules so ${s.expect.name} wins here, or fix the test if the bot was right.`
            : `None of ${s.expect.name}'s they say: patterns matched "${s.you}"${bot.byName[s.expect.name].after.length ? `, or it wasn't right after ${bot.byName[s.expect.name].after.map((a) => a.name).join(" or ")}` : ""}.`);
          break;
        }
        for (const rm of s.remembers) {
          const has = chat.memory[rm.slot];
          if (has === undefined || has.toLowerCase() !== rm.value.toLowerCase()) {
            step.ok = false;
            const message = `In the test "${t.name}", after "${s.you}" the bot should remember ${rm.slot} = ${rm.value}, but it ${has === undefined ? `doesn't remember any ${rm.slot}` : `remembers ${rm.slot} = ${has}`}.`;
            result.failure = { message, line: rm.line };
            problem("error", "tests.txt", rm.line, message, `Check the {${rm.slot}} part of the pattern that answered (${got}).`);
            break;
          }
        }
        if (!step.ok) break;
      }
      result.pass = !result.failure;
    }
  }

  // The topic file names in list.txt, in order.
  function readList(f) {
    const b = { listed: [] };
    parseList(f, b, () => {});
    return b.listed.map((x) => x.name);
  }

  const api = { THEMES, SPECIAL, STUCK, build, readList, newChat, respond, greet, words, closest, babble, seeded };
  return api;
})();

if (typeof module !== "undefined") module.exports = Bot;
