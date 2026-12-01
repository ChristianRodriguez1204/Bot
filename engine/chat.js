/* Engine: the chat page. Loads the files in bot/, shows the conversation,
   explains each reply ("Why?"), and shows the tests and problems.
   You don't need to edit this file. */

const Chat = (() => {
  const $ = (id) => document.getElementById(id);
  const S = { live: null, files: null, bot: null, chat: null, draft: null, imageProblems: [], busy: false, timer: null };

  // ---------- loading ----------

  async function fetchText(name, fresh) {
    try {
      const r = await fetch("bot/" + name + fresh);
      return r.ok ? { name, text: await r.text() } : null;
    } catch (e) {
      return null;
    }
  }

  async function load() {
    const fresh = "?v=" + Date.now();
    const [about, list, tests, babble] = await Promise.all(["about.txt", "list.txt", "tests.txt", "babble.txt"].map((n) => fetchText(n, fresh)));
    const names = list ? Bot.readList(list) : [];
    const topics = await Promise.all(names.map(async (n) => (await fetchText(n, fresh)) || { name: n, missing: true }));
    return { about, list, tests, babble, topics };
  }

  function rebuild(files) {
    S.files = files;
    S.bot = Bot.build(files);
    S.imageProblems = [];
    const bot = S.bot;
    document.body.className = "theme-" + bot.theme;
    $("title").textContent = bot.name;
    document.title = bot.name;
    $("byline").textContent = bot.by ? "by " + bot.by : "";
    $("byline").hidden = !bot.by;
    setAvatar($("avatar"), true);
    showBadge();
    showTests();
  }

  // An avatar is an emoji or a picture in the images folder.
  function setAvatar(box, check) {
    const a = S.bot.avatar || "🤖";
    box.innerHTML = "";
    if (/\.(png|jpe?g|gif|svg|webp)$/i.test(a)) {
      const img = document.createElement("img");
      img.alt = "";
      img.onerror = () => {
        box.textContent = "🤖";
        if (!check) return;
        const im = S.bot.images[0] || { file: "about.txt", line: 1 };
        S.imageProblems.push({ level: "error", file: im.file, line: im.line, message: `The picture ${a} can't be found.`,
          fix: "Check the spelling and the capital letters: on the web, Bot.png and bot.png are two different files. Pictures go in the images folder." });
        showBadge();
      };
      img.src = a;
      box.appendChild(img);
    } else {
      box.textContent = a;
    }
  }

  function problems() {
    const order = ["about.txt", "list.txt", ...S.bot.files.map((f) => f.name), "tests.txt", "babble.txt"];
    const rank = (p) => (p.level === "error" ? 0 : 1e7) + Math.max(0, order.indexOf(p.file)) * 1e4 + p.line;
    return S.bot.problems.concat(S.imageProblems).sort((a, b) => rank(a) - rank(b));
  }

  // ---------- chatting ----------

  function restart() {
    clearTimeout(S.timer);
    S.busy = false;
    S.chat = Bot.newChat();
    $("log").innerHTML = "";
    const g = Bot.greet(S.bot, S.chat);
    addBot(g.text, { greeting: g.greeting });
    showMemory();
    $("say").disabled = false;
    $("send").disabled = false;
    $("say").value = "";
    $("say").focus({ preventScroll: true });
  }

  function send(text) {
    text = text.trim();
    if (!text || S.busy) return;
    addYou(text);
    const r = Bot.respond(S.bot, S.chat, text);
    S.busy = true;
    $("send").disabled = true;
    const typing = addTyping();
    S.timer = setTimeout(() => {
      typing.remove();
      addBot(r.text, { result: r, said: text });
      showMemory();
      S.busy = false;
      $("send").disabled = false;
      $("say").focus({ preventScroll: true });
    }, Math.min(900, 400 + r.text.length * 6));
  }

  function scrollDown() {
    const log = $("log");
    log.scrollTop = log.scrollHeight;
  }

  function addYou(text) {
    const row = document.createElement("div");
    row.className = "msg you";
    const b = document.createElement("div");
    b.className = "bubble";
    b.textContent = text;
    row.appendChild(b);
    $("log").appendChild(row);
    scrollDown();
  }

  function addTyping() {
    const row = document.createElement("div");
    row.className = "msg bot typing";
    row.innerHTML = '<div class="face"></div><div class="bubble" aria-label="typing"><i></i><i></i><i></i></div>';
    setAvatar(row.firstChild, false);
    $("log").appendChild(row);
    scrollDown();
    return row;
  }

  function addBot(text, info) {
    const row = document.createElement("div");
    row.className = "msg bot";
    const face = document.createElement("div");
    face.className = "face";
    setAvatar(face, false);
    const col = document.createElement("div");
    col.className = "col";
    const b = document.createElement("div");
    b.className = "bubble";
    b.innerHTML = inline(text);
    const why = document.createElement("button");
    why.type = "button";
    why.className = "why";
    why.textContent = "Why?";
    const box = document.createElement("div");
    box.className = "explain";
    box.hidden = true;
    why.onclick = () => {
      if (!box.innerHTML) box.appendChild(explain(info));
      box.hidden = !box.hidden;
      why.textContent = box.hidden ? "Why?" : "Hide";
      if (!box.hidden && row === $("log").lastElementChild) scrollDown();
    };
    col.append(b, why, box);
    row.append(face, col);
    $("log").appendChild(row);
    scrollDown();
  }

  // The "Why?" box: which rule answered, and what it matched.
  function explain(info) {
    const d = document.createElement("div");
    const r = info.result;
    const fileBy = (name) => { const f = S.bot.files.find((x) => x.name === name); return f && f.by ? `, written by ${esc(f.by)}` : ""; };
    let html = "";
    if (!r) {
      html = info.greeting
        ? `<p>This is a <strong>greeting</strong> from <code>about.txt</code>, line ${info.greeting.line}. The bot picks one greeting at random when a chat starts.</p>`
        : `<p>about.txt has no greeting, so the bot said the standard hello.</p>`;
    } else if (r.rule) {
      html += `<p>The rule <strong>${esc(r.rule.name)}</strong> answered (<code>${esc(r.rule.file)}</code>, line ${r.rule.line}${fileBy(r.rule.file)}).</p>`;
      html += `<p>Its pattern <code>${esc(r.pattern.text)}</code> matched ${r.matched.length ? "the words <mark>" + esc(r.matched.join(" ")) + "</mark>" : "your message (* matches anything)"} in "${esc(info.said)}".</p>`;
      if (r.followUp) html += `<p>It's a follow-up: it only works right after <strong>${esc(r.after)}</strong>, and follow-ups get first pick.</p>`;
      const caps = Object.entries(r.caps);
      if (caps.length) html += `<p>The bot will remember ${caps.map(([k, v]) => `<strong>${esc(k)}</strong> = ${esc(v)}`).join(", ")}.</p>`;
      if (r.others.length) html += `<p class="muted">Other rules matched too, but lost: ${r.others.map(esc).join(", ")}. A follow-up wins first, then the pattern with the most matching words, then whichever rule comes first.</p>`;
      if (r.babble) html += babbleNote();
    } else {
      html += `<p><strong>No rule matched</strong> "${esc(info.said)}", so the bot used a <strong>when stuck</strong> reply${r.reply ? ` (<code>${esc(r.reply.file)}</code>, line ${r.reply.line})` : ""}.</p>`;
      html += `<p class="muted">A rule only answers when all the words in one of its they say: patterns are in your message. The bot doesn't understand the message: it only looks for words.</p>`;
      if (r.babble) html += babbleNote();
    }
    if (r && r.skipped.length) html += `<p class="muted">Skipped ${r.skipped.map(esc).join(", ")}: every reply there uses something the bot doesn't remember yet.</p>`;
    d.innerHTML = html;
    return d;
  }

  function babbleNote() {
    return `<p class="muted">Part of this reply was made up by <strong>babble mode</strong>: it picked each word because that word came right after the previous two words somewhere in <code>babble.txt</code>.</p>`;
  }

  function showMemory() {
    const m = Object.entries(S.chat.memory);
    $("memory").hidden = !m.length;
    $("memory").innerHTML = `${esc(S.bot.name)} remembers: ` + m.map(([k, v]) => `<strong>${esc(k)}</strong> = ${esc(v)}`).join(" &middot; ");
  }

  // ---------- small helpers ----------

  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  // **bold**, *italic*, and links to other websites.
  function inline(text) {
    return esc(text)
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[^*\w])\*(?!\s)([^*]+?)\*(?!\w)/g, "$1<em>$2</em>")
      .replace(/\b(https?:\/\/[^\s<]+[^\s<.,!?)])/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
  }

  // ---------- problems and tests ----------

  function showBadge() {
    const all = problems();
    const errors = all.filter((p) => p.level === "error").length;
    const btn = $("btn-problems");
    btn.className = errors ? "bad" : all.length ? "warn" : "good";
    btn.textContent = all.length ? `⚠ ${all.length} problem${all.length === 1 ? "" : "s"}` : "✓ No problems";
  }

  function showTests() {
    const t = S.bot.testResults;
    const passed = t.filter((x) => x.pass).length;
    const btn = $("btn-tests");
    btn.className = !t.length ? "" : passed === t.length ? "good" : "bad";
    btn.textContent = t.length ? `Tests: ${passed} of ${t.length} pass` : "Tests: none yet";
  }

  function problemList(list) {
    const wrap = document.createElement("div");
    if (!list.length) {
      wrap.innerHTML = "<p class='all-good'>✓ No problems. Every rule can answer, every follow-up points at a real rule, and every test passes.</p>";
      return wrap;
    }
    const intro = document.createElement("p");
    intro.textContent = "Red problems break part of the bot. Yellow ones are probably mistakes. Fix the first one and test again: later problems are sometimes caused by earlier ones.";
    wrap.appendChild(intro);
    for (const p of list) {
      const card = document.createElement("div");
      card.className = "problem " + p.level;
      card.innerHTML = `<div class="where">${esc(p.file)}${p.line ? ", line " + p.line : ""}</div>
        <div class="what">${esc(p.message)}</div>${p.fix ? `<div class="fix">${esc(p.fix)}</div>` : ""}`;
      wrap.appendChild(card);
    }
    return wrap;
  }

  function testPanel() {
    const wrap = document.createElement("div");
    const t = S.bot.testResults;
    if (!t.length) {
      wrap.innerHTML = "<p>There are no tests yet. Add some to <code>bot/tests.txt</code>: each test is a short conversation, and says which rule should answer each message.</p>";
      return wrap;
    }
    const intro = document.createElement("p");
    intro.innerHTML = `Each test is a conversation from <code>bot/tests.txt</code>, replayed in a brand-new chat. The <strong>Bot check</strong> runs these on every pull request, so a new rule can't quietly break an old conversation.`;
    wrap.appendChild(intro);
    for (const r of t) {
      const card = document.createElement("div");
      card.className = "test " + (r.pass ? "pass" : "fail");
      let html = `<div class="what">${r.pass ? "✓" : "✗"} ${esc(r.name)} <span class="where">tests.txt, line ${r.line}</span></div><ol>`;
      for (const s of r.steps) {
        html += `<li><span class="you-said">you: ${esc(s.you)}</span> → ${s.got === Bot.STUCK ? "when stuck" : esc(s.got)}${s.expect ? (s.ok ? " ✓" : ` <strong class="nope">(expected ${esc(s.expect)})</strong>`) : ""}</li>`;
      }
      html += "</ol>";
      if (r.failure) html += `<div class="fix">${esc(r.failure.message)}</div>`;
      card.innerHTML = html;
      wrap.appendChild(card);
    }
    return wrap;
  }

  // ---------- panels ----------

  function openPanel(title, body) {
    $("panel-title").textContent = title;
    const b = $("panel-body");
    b.innerHTML = "";
    b.appendChild(body);
    $("panel").hidden = false;
    $("panel-close").focus();
  }

  function closePanel() {
    if ($("panel").hidden) return;
    $("panel").hidden = true;
    $("say").focus({ preventScroll: true });
  }

  // ---------- testing a draft ----------

  function testDraft(draft) {
    S.draft = draft;
    const f = { ...S.live, topics: S.live.topics.slice() };
    const file = { name: draft.as, text: draft.text };
    if (draft.as === "about.txt") f.about = file;
    else if (draft.as === "tests.txt") f.tests = file;
    else if (draft.as === "babble.txt") f.babble = file;
    else {
      const i = f.topics.findIndex((t) => t.name === draft.as);
      if (i >= 0) f.topics[i] = file; else f.topics.push(file);
    }
    rebuild(f);
    closePanel();
    restart();
    draftNotice();
  }

  function draftNotice() {
    const n = $("notice");
    n.innerHTML = `<strong>Testing a draft</strong> of ${esc(S.draft.as)}. Nothing is saved, and nobody else sees it.
      <button type="button" id="notice-edit">Edit the draft</button> <button type="button" id="notice-stop">Stop testing</button>`;
    n.hidden = false;
    n.className = "draft";
    $("notice-edit").onclick = () => Draft.open(S.draft);
    $("notice-stop").onclick = stopDraft;
  }

  function stopDraft() {
    S.draft = null;
    $("notice").className = "";
    $("notice").hidden = true;
    rebuild(S.live);
    restart();
  }

  // ---------- start ----------

  function bind() {
    $("composer").onsubmit = (e) => { e.preventDefault(); const v = $("say").value; $("say").value = ""; send(v); };
    $("btn-restart").onclick = restart;
    $("btn-draft").onclick = () => Draft.open(S.draft);
    $("btn-tests").onclick = () => openPanel("Tests", testPanel());
    $("btn-problems").onclick = () => openPanel("Problems", problemList(problems()));
    $("panel-close").onclick = closePanel;
    $("panel").onclick = (e) => { if (e.target.id === "panel") closePanel(); };
    addEventListener("keydown", (e) => { if (e.key === "Escape") closePanel(); });
  }

  async function start() {
    bind();
    if (location.protocol === "file:") {
      $("title").textContent = "Open this from your live link";
      $("log").innerHTML = "<p class='offline'>This project reads the bot's files from a web server, so double-clicking <code>index.html</code> won't work. Use your live link: <code>https://YOUR-USERNAME.github.io/bot/</code></p>";
      return;
    }
    S.live = await load();
    rebuild(S.live);
    restart();
    S.ready = true;
  }

  return { start, state: S, testDraft, stopDraft, openPanel, closePanel, problemList, problems, send, restart };
})();

window.addEventListener("load", Chat.start);
