import * as vscode from "vscode";
import { JournalStorage, Problem } from "./storage";
import { SpacedRepetition, ReviewGrade } from "./spacedRepetition";

export class CapturePanel {
  static currentPanel: CapturePanel | undefined;
  private readonly panel: vscode.WebviewPanel;
  private disposables: vscode.Disposable[] = [];

  private constructor(
    panel: vscode.WebviewPanel,
    private context: vscode.ExtensionContext,
    private storage: JournalStorage,
    private onSave: () => void,
    private existingProblem?: Problem
  ) {
    this.panel = panel;
    this.panel.webview.html = this.getHtml(existingProblem);

    this.panel.webview.onDidReceiveMessage(
      (msg) => this.handleMessage(msg),
      null,
      this.disposables
    );

    this.panel.onDidDispose(() => this.dispose(), null, this.disposables);
  }

  static createOrShow(
    context: vscode.ExtensionContext,
    storage: JournalStorage,
    onSave: () => void
  ) {
    const column = vscode.window.activeTextEditor?.viewColumn ?? vscode.ViewColumn.One;
    if (CapturePanel.currentPanel) {
      CapturePanel.currentPanel.panel.reveal(column);
      return;
    }
    const panel = vscode.window.createWebviewPanel(
      "dsaCapture",
      "DSA Journal — Log Problem",
      column,
      { enableScripts: true, retainContextWhenHidden: true }
    );
    CapturePanel.currentPanel = new CapturePanel(panel, context, storage, onSave);
  }

  static openForReview(
    context: vscode.ExtensionContext,
    storage: JournalStorage,
    problem: Problem,
    onSave: () => void
  ) {
    const column = vscode.window.activeTextEditor?.viewColumn ?? vscode.ViewColumn.One;
    if (CapturePanel.currentPanel) {
      CapturePanel.currentPanel.dispose();
    }
    const panel = vscode.window.createWebviewPanel(
      "dsaCapture",
      `Review — ${problem.title}`,
      column,
      { enableScripts: true, retainContextWhenHidden: true }
    );
    CapturePanel.currentPanel = new CapturePanel(panel, context, storage, onSave, problem);
  }

  private handleMessage(msg: { command: string; data?: unknown }) {
    const sr = new SpacedRepetition(this.storage);

    if (msg.command === "save") {
      const d = msg.data as Omit<Problem, "id" | "dateAdded" | "nextReview" | "reviewCount" | "easeFactor" | "interval">;
      const problem: Problem = {
        id: this.existingProblem?.id ?? this.storage.generateId(),
        dateAdded: this.existingProblem?.dateAdded ?? new Date().toISOString(),
        ...sr.initReviewFields(),
        ...d,
      };
      this.storage.save(problem);
      this.onSave();
      vscode.window.showInformationMessage(`✅ "${problem.title}" logged to your DSA Journal!`);
      this.panel.dispose();
    }

    if (msg.command === "review") {
      const { grade } = msg.data as { grade: ReviewGrade };
      if (this.existingProblem) {
        const updated = sr.review(this.existingProblem, grade);
        this.storage.save(updated);
        this.onSave();
        const next = new Date(updated.nextReview).toLocaleDateString();
        vscode.window.showInformationMessage(`Review saved. Next review: ${next}`);
        this.panel.dispose();
      }
    }

    if (msg.command === "openUrl") {
      const { url } = msg.data as { url: string };
      vscode.env.openExternal(vscode.Uri.parse(url));
    }
  }

  private getHtml(problem?: Problem): string {
    const isReview = !!problem;
    const p = problem ?? {
      title: "", url: "", platform: "LeetCode", difficulty: "Medium",
      patterns: [], intuition: "", timeComplexity: "", spaceComplexity: "",
    };

    const patternsJson = JSON.stringify(p.patterns ?? []);

    return /* html */`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1.0"/>
<title>DSA Journal</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600;700&family=Syne:wght@400;600;700;800&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --bg: #0d0d0f;
    --surface: #141416;
    --surface2: #1c1c20;
    --border: #2a2a30;
    --accent: #00e5a0;
    --accent2: #ff6b6b;
    --accent3: #ffd93d;
    --text: #e8e8f0;
    --muted: #666680;
    --easy: #00e5a0;
    --medium: #ffd93d;
    --hard: #ff6b6b;
  }

  body {
    font-family: 'Syne', sans-serif;
    background: var(--bg);
    color: var(--text);
    min-height: 100vh;
    padding: 0;
    overflow-x: hidden;
  }

  .header {
    padding: 28px 36px 20px;
    border-bottom: 1px solid var(--border);
    display: flex;
    align-items: center;
    gap: 14px;
    background: var(--surface);
  }

  .header-icon {
    width: 38px; height: 38px;
    background: var(--accent);
    border-radius: 10px;
    display: flex; align-items: center; justify-content: center;
    font-size: 18px;
    flex-shrink: 0;
  }

  .header-title {
    font-size: 18px;
    font-weight: 700;
    color: var(--text);
    letter-spacing: -0.3px;
  }

  .header-sub {
    font-size: 12px;
    color: var(--muted);
    font-family: 'JetBrains Mono', monospace;
    margin-top: 2px;
  }

  .body { padding: 28px 36px; max-width: 720px; }

  .section {
    margin-bottom: 24px;
    animation: fadeUp 0.3s ease both;
  }

  .section:nth-child(1) { animation-delay: 0.05s; }
  .section:nth-child(2) { animation-delay: 0.1s; }
  .section:nth-child(3) { animation-delay: 0.15s; }
  .section:nth-child(4) { animation-delay: 0.2s; }
  .section:nth-child(5) { animation-delay: 0.25s; }

  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(10px); }
    to { opacity: 1; transform: translateY(0); }
  }

  label {
    display: block;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 1.2px;
    text-transform: uppercase;
    color: var(--muted);
    margin-bottom: 8px;
    font-family: 'JetBrains Mono', monospace;
  }

  input[type="text"], textarea, select {
    width: 100%;
    background: var(--surface2);
    border: 1px solid var(--border);
    border-radius: 8px;
    color: var(--text);
    font-family: 'Syne', sans-serif;
    font-size: 14px;
    padding: 10px 14px;
    outline: none;
    transition: border-color 0.15s, box-shadow 0.15s;
  }

  input[type="text"]:focus, textarea:focus, select:focus {
    border-color: var(--accent);
    box-shadow: 0 0 0 3px rgba(0,229,160,0.1);
  }

  textarea {
    resize: vertical;
    min-height: 90px;
    line-height: 1.6;
  }

  select option { background: var(--surface2); }

  .row { display: flex; gap: 14px; }
  .row .section { flex: 1; margin-bottom: 0; }

  /* Difficulty pills */
  .diff-group { display: flex; gap: 8px; }
  .diff-btn {
    flex: 1;
    padding: 9px 0;
    border-radius: 8px;
    border: 1.5px solid var(--border);
    background: transparent;
    color: var(--muted);
    font-family: 'JetBrains Mono', monospace;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.15s;
    letter-spacing: 0.5px;
  }
  .diff-btn:hover { border-color: var(--accent); color: var(--text); }
  .diff-btn.active-easy { background: rgba(0,229,160,0.12); border-color: var(--easy); color: var(--easy); }
  .diff-btn.active-medium { background: rgba(255,217,61,0.12); border-color: var(--medium); color: var(--medium); }
  .diff-btn.active-hard { background: rgba(255,107,107,0.12); border-color: var(--hard); color: var(--hard); }

  /* Pattern tags */
  .tag-input-row { display: flex; gap: 8px; }
  .tag-input-row input { flex: 1; }
  .add-tag-btn {
    background: var(--accent);
    color: #000;
    border: none;
    border-radius: 8px;
    padding: 10px 16px;
    font-family: 'JetBrains Mono', monospace;
    font-size: 12px;
    font-weight: 700;
    cursor: pointer;
    white-space: nowrap;
    transition: opacity 0.15s;
  }
  .add-tag-btn:hover { opacity: 0.85; }

  .tags { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
  .tag {
    background: rgba(0,229,160,0.1);
    border: 1px solid rgba(0,229,160,0.3);
    color: var(--accent);
    border-radius: 6px;
    padding: 4px 10px;
    font-family: 'JetBrains Mono', monospace;
    font-size: 12px;
    display: flex; align-items: center; gap: 6px;
    animation: popIn 0.15s ease both;
  }
  @keyframes popIn {
    from { opacity: 0; transform: scale(0.85); }
    to { opacity: 1; transform: scale(1); }
  }
  .tag-remove {
    cursor: pointer; color: var(--muted); font-size: 14px; line-height: 1;
    transition: color 0.1s;
  }
  .tag-remove:hover { color: var(--hard); }

  .suggestions { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
  .suggestion {
    background: var(--surface2);
    border: 1px solid var(--border);
    color: var(--muted);
    border-radius: 5px;
    padding: 3px 9px;
    font-family: 'JetBrains Mono', monospace;
    font-size: 11px;
    cursor: pointer;
    transition: all 0.12s;
  }
  .suggestion:hover { border-color: var(--accent); color: var(--accent); }

  /* Complexity row */
  .complexity-row { display: flex; gap: 10px; }
  .complexity-row .section { flex: 1; margin-bottom: 0; }
  .complexity-hint {
    font-size: 11px;
    color: var(--muted);
    font-family: 'JetBrains Mono', monospace;
    margin-top: 6px;
  }

  /* Submit */
  .submit-btn {
    width: 100%;
    padding: 14px;
    background: var(--accent);
    color: #000;
    border: none;
    border-radius: 10px;
    font-family: 'Syne', sans-serif;
    font-size: 15px;
    font-weight: 800;
    cursor: pointer;
    letter-spacing: 0.3px;
    transition: opacity 0.15s, transform 0.1s;
    margin-top: 8px;
  }
  .submit-btn:hover { opacity: 0.88; transform: translateY(-1px); }
  .submit-btn:active { transform: translateY(0); }

  /* Review mode */
  .review-banner {
    background: rgba(255,217,61,0.08);
    border: 1px solid rgba(255,217,61,0.25);
    border-radius: 10px;
    padding: 14px 18px;
    margin-bottom: 24px;
    display: flex; align-items: center; gap: 12px;
    animation: fadeUp 0.3s ease both;
  }
  .review-banner-icon { font-size: 20px; }
  .review-banner-text { font-size: 13px; color: var(--accent3); line-height: 1.5; }

  .review-btns { display: flex; gap: 10px; margin-top: 8px; }
  .review-btn {
    flex: 1; padding: 13px;
    border-radius: 10px; border: 1.5px solid;
    font-family: 'JetBrains Mono', monospace;
    font-size: 12px; font-weight: 700;
    cursor: pointer; transition: all 0.15s;
    letter-spacing: 0.5px;
  }
  .review-btn-forgot { border-color: var(--hard); color: var(--hard); background: rgba(255,107,107,0.08); }
  .review-btn-forgot:hover { background: rgba(255,107,107,0.18); }
  .review-btn-hard { border-color: var(--medium); color: var(--medium); background: rgba(255,217,61,0.08); }
  .review-btn-hard:hover { background: rgba(255,217,61,0.18); }
  .review-btn-easy { border-color: var(--easy); color: var(--easy); background: rgba(0,229,160,0.08); }
  .review-btn-easy:hover { background: rgba(0,229,160,0.18); }

  .divider { border: none; border-top: 1px solid var(--border); margin: 28px 0; }

  .url-row { display: flex; gap: 8px; align-items: flex-end; }
  .url-row .section { flex: 1; margin-bottom: 0; }
  .url-open-btn {
    background: var(--surface2);
    border: 1px solid var(--border);
    color: var(--muted);
    border-radius: 8px;
    padding: 10px 14px;
    font-family: 'JetBrains Mono', monospace;
    font-size: 12px;
    cursor: pointer;
    white-space: nowrap;
    transition: all 0.15s;
    height: 40px;
    display: flex; align-items: center;
  }
  .url-open-btn:hover { border-color: var(--accent); color: var(--accent); }
</style>
</head>
<body>
<div class="header">
  <div class="header-icon">⚡</div>
  <div>
    <div class="header-title">${isReview ? "Review Problem" : "Log New Problem"}</div>
    <div class="header-sub">${isReview ? `Last reviewed ${p.reviewCount} time${p.reviewCount !== 1 ? "s" : ""}` : "DSA Pattern Journal"}</div>
  </div>
</div>

<div class="body">
  ${isReview ? `
  <div class="review-banner">
    <div class="review-banner-icon">🔁</div>
    <div class="review-banner-text">
      This problem is due for review. Read your intuition below, then rate how well you remembered the pattern.
    </div>
  </div>
  ` : ""}

  <div class="section">
    <label>Problem Title</label>
    <input type="text" id="title" placeholder="e.g. Longest Substring Without Repeating Characters" value="${escHtml(p.title)}" ${isReview ? "readonly" : ""}/>
  </div>

  <div class="url-row">
    <div class="section">
      <label>Problem URL</label>
      <input type="text" id="url" placeholder="https://leetcode.com/problems/..." value="${escHtml(p.url)}"/>
    </div>
    <button class="url-open-btn" onclick="openUrl()">↗ Open</button>
  </div>

  <div class="row" style="margin-bottom:24px">
    <div class="section">
      <label>Platform</label>
      <select id="platform" ${isReview ? "disabled" : ""}>
        ${["LeetCode","Codeforces","AtCoder","HackerRank","Other"].map(pl =>
          `<option value="${pl}" ${p.platform === pl ? "selected" : ""}>${pl}</option>`
        ).join("")}
      </select>
    </div>
    <div class="section">
      <label>Difficulty</label>
      <div class="diff-group">
        <button class="diff-btn ${p.difficulty === "Easy" ? "active-easy" : ""}" onclick="setDiff('Easy')">Easy</button>
        <button class="diff-btn ${p.difficulty === "Medium" ? "active-medium" : ""}" onclick="setDiff('Medium')">Medium</button>
        <button class="diff-btn ${p.difficulty === "Hard" ? "active-hard" : ""}" onclick="setDiff('Hard')">Hard</button>
      </div>
    </div>
  </div>

  <div class="section">
    <label>Patterns</label>
    <div class="tag-input-row">
      <input type="text" id="patternInput" placeholder="e.g. sliding window" onkeydown="if(event.key==='Enter'){addTag();event.preventDefault()}"/>
      <button class="add-tag-btn" onclick="addTag()">+ Add</button>
    </div>
    <div class="suggestions">
      ${["Sliding Window","Two Pointers","Binary Search","BFS","DFS","DP","Backtracking","Greedy","Monotonic Stack","Union Find","Trie","Heap","Graph","Recursion","Divide & Conquer"].map(s =>
        `<span class="suggestion" onclick="addSuggestion('${s}')">${s}</span>`
      ).join("")}
    </div>
    <div class="tags" id="tags"></div>
  </div>

  <div class="section">
    <label>Your Intuition / Approach</label>
    <textarea id="intuition" placeholder="Explain your approach in plain English. What was the key insight? Why did this pattern fit? What tripped you up?">${escHtml(p.intuition)}</textarea>
  </div>

  <div class="complexity-row">
    <div class="section">
      <label>Time Complexity</label>
      <input type="text" id="timeComplexity" placeholder="O(n)" value="${escHtml(p.timeComplexity)}"/>
      <div class="complexity-hint">e.g. O(n log n)</div>
    </div>
    <div class="section">
      <label>Space Complexity</label>
      <input type="text" id="spaceComplexity" placeholder="O(1)" value="${escHtml(p.spaceComplexity)}"/>
      <div class="complexity-hint">e.g. O(n)</div>
    </div>
  </div>

  ${isReview ? `
  <hr class="divider"/>
  <div class="section">
    <label>How well did you remember?</label>
    <div class="review-btns">
      <button class="review-btn review-btn-forgot" onclick="submitReview('forgot')">😵 Forgot<br/><span style="font-size:10px;font-weight:400">Review tomorrow</span></button>
      <button class="review-btn review-btn-hard" onclick="submitReview('hard')">😅 Hard<br/><span style="font-size:10px;font-weight:400">Review in 3 days</span></button>
      <button class="review-btn review-btn-easy" onclick="submitReview('easy')">😎 Easy<br/><span style="font-size:10px;font-weight:400">Review later</span></button>
    </div>
  </div>
  ` : `
  <button class="submit-btn" onclick="submitForm()">⚡ Save to Journal</button>
  `}
</div>

<script>
  const vscode = acquireVsCodeApi();
  let tags = ${patternsJson};
  let difficulty = "${p.difficulty}";

  function renderTags() {
    const el = document.getElementById('tags');
    el.innerHTML = tags.map((t, i) =>
      \`<span class="tag">\${t}<span class="tag-remove" onclick="removeTag(\${i})">×</span></span>\`
    ).join('');
  }

  function addTag() {
    const inp = document.getElementById('patternInput');
    const val = inp.value.trim();
    if (val && !tags.includes(val)) { tags.push(val); renderTags(); }
    inp.value = '';
    inp.focus();
  }

  function addSuggestion(s) {
    if (!tags.includes(s)) { tags.push(s); renderTags(); }
  }

  function removeTag(i) {
    tags.splice(i, 1);
    renderTags();
  }

  function setDiff(d) {
    difficulty = d;
    document.querySelectorAll('.diff-btn').forEach(b => {
      b.className = 'diff-btn';
      if (b.textContent.trim() === d) {
        b.classList.add('active-' + d.toLowerCase());
      }
    });
  }

  function openUrl() {
    const url = document.getElementById('url').value.trim();
    if (url) vscode.postMessage({ command: 'openUrl', data: { url } });
  }

  function submitForm() {
    const title = document.getElementById('title').value.trim();
    if (!title) { alert('Please enter a problem title.'); return; }
    if (tags.length === 0) { alert('Please add at least one pattern tag.'); return; }
    vscode.postMessage({
      command: 'save',
      data: {
        title,
        url: document.getElementById('url').value.trim(),
        platform: document.getElementById('platform').value,
        difficulty,
        patterns: tags,
        intuition: document.getElementById('intuition').value.trim(),
        timeComplexity: document.getElementById('timeComplexity').value.trim(),
        spaceComplexity: document.getElementById('spaceComplexity').value.trim(),
      }
    });
  }

  function submitReview(grade) {
    vscode.postMessage({ command: 'review', data: { grade } });
  }

  renderTags();
</script>
</body>
</html>`;
  }

  dispose() {
    CapturePanel.currentPanel = undefined;
    this.panel.dispose();
    this.disposables.forEach((d) => d.dispose());
    this.disposables = [];
  }
}

function escHtml(s: string = ""): string {
  return s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
