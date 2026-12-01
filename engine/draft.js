/* Engine: the draft tester. Paste a file you're still writing, and chat
   with the bot using it before you commit.
   You don't need to edit this file. */

const Draft = (() => {
  const SAVE = "bot-draft:" + location.pathname;

  function open(current) {
    let saved = current;
    if (!saved) { try { saved = JSON.parse(sessionStorage.getItem(SAVE)); } catch (e) { saved = null; } }
    saved = saved || { as: "practice.txt", text: "" };

    const body = document.createElement("div");
    body.className = "draft-form";
    body.innerHTML = `
      <p>Paste a bot file here to try it out. Nothing is saved to GitHub, and nobody else sees it.</p>
      <ol>
        <li>In GitHub, open your file and click the pencil to edit it. Select everything (<kbd>Ctrl</kbd>+<kbd>A</kbd>, or <kbd>⌘</kbd>+<kbd>A</kbd> on a Mac) and copy it.</li>
        <li>Paste it below, choose which file it is, and click <strong>Chat with this draft</strong>.</li>
        <li>When it works, go back to GitHub and commit.</li>
      </ol>
      <label>This draft is:
        <select id="draft-as"></select>
      </label>
      <textarea id="draft-text" spellcheck="false" placeholder="## pizza&#10;they say: pizza | hungry&#10;bot says: I'd order a large pepperoni!"></textarea>
      <div class="draft-buttons">
        <button type="button" id="draft-go">Chat with this draft</button>
      </div>`;
    const sel = body.querySelector("#draft-as");
    const live = Chat.state.live;
    const opts = [["practice.txt", "a new topic file (an extra file, just for testing)"]]
      .concat(live.topics.map((t) => [t.name, `my changes to ${t.name} (replaces it while testing)`]))
      .concat([["about.txt", "my changes to about.txt"], ["tests.txt", "my changes to tests.txt"], ["babble.txt", "my changes to babble.txt"]]);
    for (const [v, label] of opts) {
      const o = document.createElement("option");
      o.value = v;
      o.textContent = label;
      sel.appendChild(o);
    }
    sel.value = opts.some(([v]) => v === saved.as) ? saved.as : "practice.txt";
    const text = body.querySelector("#draft-text");
    text.value = saved.text;

    const read = () => {
      const d = { as: sel.value, text: text.value };
      try { sessionStorage.setItem(SAVE, JSON.stringify(d)); } catch (e) { /* storage is off */ }
      return d;
    };
    body.querySelector("#draft-go").onclick = () => Chat.testDraft(read());
    if (current) {
      const mine = Chat.problems().filter((p) => p.file === current.as);
      const h = document.createElement("h3");
      h.textContent = mine.length ? "Problems in this draft" : "No problems in this draft";
      body.append(h, Chat.problemList(mine));
    }
    Chat.openPanel("Test a draft", body);
    text.focus();
  }

  return { open };
})();
