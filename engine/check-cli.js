/* Engine: the automatic Bot check. GitHub runs this on every pull request
   and every change to main (see .github/workflows/check.yml). It runs the
   same checks as the web page, runs every test in bot/tests.txt, and also
   makes sure every file name is spelled exactly right.
   You don't need to edit this file. */

const fs = require("fs");
const path = require("path");
const Bot = require("./bot.js");

const root = path.join(__dirname, "..");
const botDir = path.join(root, "bot");
const read = (name) => {
  const p = path.join(botDir, name);
  return fs.existsSync(p) && fs.readdirSync(botDir).includes(name) ? { name, text: fs.readFileSync(p, "utf8") } : null;
};
const here = fs.existsSync(botDir) ? fs.readdirSync(botDir) : [];

const files = { about: read("about.txt"), list: read("list.txt"), tests: read("tests.txt"), babble: read("babble.txt"), topics: [] };

// Read list.txt the same way the engine does, then load each topic file.
const listed = files.list ? Bot.readList(files.list) : [];
for (const name of listed) {
  const f = read(name);
  if (f) files.topics.push(f);
  else files.topics.push({ name, missing: true, suggest: here.find((h) => h.toLowerCase() === name.toLowerCase()) || null });
}

const bot = Bot.build(files);
const problems = bot.problems.slice();

// Pictures: the web cares about capital letters, so check the exact spelling.
for (const im of bot.images) {
  if (/^https?:\/\//i.test(im.src)) continue;
  let dir = root, ok = true, real = [];
  for (const part of im.src.split("/")) {
    const list = fs.existsSync(dir) && fs.statSync(dir).isDirectory() ? fs.readdirSync(dir) : [];
    if (list.includes(part)) { real.push(part); dir = path.join(dir, part); continue; }
    const nearly = list.find((h) => h.toLowerCase() === part.toLowerCase());
    ok = false;
    if (nearly) real.push(nearly);
    else real = null;
    break;
  }
  if (!ok) {
    problems.push({ level: "error", file: im.file, line: im.line,
      message: `The picture ${im.src} can't be found.`,
      fix: real && real.length ? `Did you mean ${real.join("/")}? On the web, capital letters matter.`
        : "Check the spelling. Pictures go in the images folder: Add file → Upload files." });
  }
}

// Topic files that aren't in list.txt are never loaded.
for (const f of here) {
  if (f.endsWith(".txt") && !Bot.SPECIAL.includes(f) && !listed.some((n) => n.toLowerCase() === f.toLowerCase())) {
    problems.push({ level: "warning", file: "list.txt", line: 0,
      message: `bot/${f} isn't in list.txt, so the bot never reads it.`,
      fix: `Add a line that says ${f} to bot/list.txt.` });
  }
}

const order = ["about.txt", "list.txt", ...listed, "tests.txt", "babble.txt"];
const rank = (p) => (p.level === "error" ? 0 : 1e7) + (order.indexOf(p.file) + 1) * 1e4 + p.line;
problems.sort((a, b) => rank(a) - rank(b));
const errors = problems.filter((p) => p.level === "error");
const warnings = problems.filter((p) => p.level === "warning");
const enc = (s) => String(s).replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");

for (const p of problems) {
  const where = `bot/${p.file}` + (p.line ? `, line ${p.line}` : "");
  console.log(`${p.level === "error" ? "PROBLEM" : "Heads up"}  ${where}\n  ${p.message}\n  ${p.fix}\n`);
  // These lines make GitHub show the message right next to the line it's about.
  console.log(`::${p.level} file=bot/${p.file}${p.line ? ",line=" + p.line : ""},title=${enc(p.message).replace(/[,:]/g, " ")}::${enc(p.message + " " + p.fix)}`);
}

const passed = bot.testResults.filter((t) => t.pass).length;
const tests = bot.testResults.length ? `${passed} of ${bot.testResults.length} tests pass` : "no tests yet";
const summary = errors.length
  ? `## ✗ The bot has ${errors.length} problem${errors.length === 1 ? "" : "s"} to fix`
  : `## ✓ The bot checks out`;
const lines = [summary, "", `${bot.rules.length} rules in ${listed.length} topic files, ${tests}.`, ""];
if (bot.testResults.length) {
  lines.push("| Test | Result |", "| --- | --- |");
  for (const t of bot.testResults) lines.push(`| ${t.name.replace(/\|/g, "\\|")} | ${t.pass ? "✓ pass" : "✗ fail"} |`);
  lines.push("");
}
if (problems.length) {
  lines.push("| | Where | Problem | How to fix it |", "| --- | --- | --- | --- |");
  for (const p of problems) {
    const cell = (s) => String(s).replace(/\|/g, "\\|");
    lines.push(`| ${p.level === "error" ? "🔴" : "🟡"} | bot/${p.file}${p.line ? " line " + p.line : ""} | ${cell(p.message)} | ${cell(p.fix)} |`);
  }
}
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join("\n") + "\n");
console.log(summary.replace(/^## /, "") + ` (${bot.rules.length} rules, ${tests}, ${warnings.length} heads-up)`);
process.exit(errors.length ? 1 : 0);
