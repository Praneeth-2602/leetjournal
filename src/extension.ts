import * as vscode from "vscode";
import { JournalProvider } from "../journalProvider";
import { JournalStorage } from "../storage";
import { SpacedRepetition } from "../spacedRepetition";
import { CapturePanel } from "../capturePanel";

export function activate(context: vscode.ExtensionContext) {
  const storage = new JournalStorage(context.globalState);
  const sr = new SpacedRepetition(storage);
  const journalProvider = new JournalProvider(storage, context);

  // Sidebar tree view
  const treeView = vscode.window.createTreeView("dsaJournal.sidebar", {
    treeDataProvider: journalProvider,
    showCollapseAll: true,
  });
  context.subscriptions.push(treeView);

  // Status bar — due count
  const statusBar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 99);
  statusBar.command = "dsaJournal.showDue";
  context.subscriptions.push(statusBar);

  function refreshStatusBar() {
    const due = sr.getDueProblems();
    if (due.length > 0) {
      statusBar.text = `$(clock) ${due.length} review${due.length > 1 ? "s" : ""} due`;
      statusBar.backgroundColor = new vscode.ThemeColor("statusBarItem.warningBackground");
      statusBar.tooltip = "DSA Journal — click to see due reviews";
    } else {
      statusBar.text = `$(book) DSA Journal`;
      statusBar.backgroundColor = undefined;
      statusBar.tooltip = "DSA Pattern Journal";
    }
    statusBar.show();
  }

  refreshStatusBar();

  // Commands
  context.subscriptions.push(
    vscode.commands.registerCommand("dsaJournal.capture", () => {
      CapturePanel.createOrShow(context, storage, () => {
        journalProvider.refresh();
        refreshStatusBar();
      });
    }),

    vscode.commands.registerCommand("dsaJournal.showDue", () => {
      const due = sr.getDueProblems();
      if (due.length === 0) {
        vscode.window.showInformationMessage("🎉 No reviews due! You're all caught up.");
        return;
      }
      const items = due.map((p) => ({
        label: `$(circle-outline) ${p.title}`,
        description: p.patterns.join(", "),
        detail: `${p.platform} · ${p.difficulty} · Due for review`,
        id: p.id,
      }));
      vscode.window.showQuickPick(items, { placeHolder: "Problems due for review — select to open" })
        .then((selected) => {
          if (selected) {
            const problem = storage.getById(selected.id);
            if (problem) {
              CapturePanel.openForReview(context, storage, problem, () => {
                journalProvider.refresh();
                refreshStatusBar();
              });
            }
          }
        });
    }),

    vscode.commands.registerCommand("dsaJournal.refresh", () => {
      journalProvider.refresh();
      refreshStatusBar();
    }),

    vscode.commands.registerCommand("dsaJournal.filterByPattern", (pattern: string) => {
      journalProvider.setFilter(pattern);
    }),

    vscode.commands.registerCommand("dsaJournal.clearFilter", () => {
      journalProvider.setFilter(null);
    }),

    vscode.commands.registerCommand("dsaJournal.deleteProblem", (id: string) => {
      vscode.window.showWarningMessage(
        "Delete this problem from your journal?",
        { modal: true },
        "Delete"
      ).then((confirm) => {
        if (confirm === "Delete") {
          storage.delete(id);
          journalProvider.refresh();
          refreshStatusBar();
        }
      });
    })
  );
}

export function deactivate() {}
