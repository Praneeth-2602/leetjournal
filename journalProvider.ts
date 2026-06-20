import * as vscode from "vscode";
import { JournalStorage, Problem } from "./storage";

type TreeNode = PatternNode | ProblemNode;

class PatternNode extends vscode.TreeItem {
  constructor(
    public readonly pattern: string,
    public readonly count: number
  ) {
    super(pattern, vscode.TreeItemCollapsibleState.Collapsed);
    this.description = `${count} problem${count !== 1 ? "s" : ""}`;
    this.iconPath = new vscode.ThemeIcon("tag");
    this.contextValue = "pattern";
    this.command = {
      command: "dsaJournal.filterByPattern",
      title: "Filter by pattern",
      arguments: [pattern],
    };
  }
}

class ProblemNode extends vscode.TreeItem {
  constructor(public readonly problem: Problem) {
    super(problem.title, vscode.TreeItemCollapsibleState.None);
    this.description = `${problem.difficulty} · ${problem.platform}`;
    this.tooltip = problem.intuition?.slice(0, 100) ?? "";
    this.iconPath = new vscode.ThemeIcon(
      problem.difficulty === "Easy"
        ? "circle-filled"
        : problem.difficulty === "Medium"
        ? "circle-large-filled"
        : "error"
    );
    this.contextValue = "problem";
    this.command = {
      command: "vscode.open",
      title: "Open Problem",
      arguments: [vscode.Uri.parse(problem.url || "https://leetcode.com")],
    };
  }
}

export class JournalProvider implements vscode.TreeDataProvider<TreeNode> {
  private _onDidChangeTreeData = new vscode.EventEmitter<TreeNode | undefined | void>();
  readonly onDidChangeTreeData = this._onDidChangeTreeData.event;
  private filterPattern: string | null = null;

  constructor(
    private storage: JournalStorage,
    private context: vscode.ExtensionContext
  ) {}

  refresh(): void {
    this._onDidChangeTreeData.fire();
  }

  setFilter(pattern: string | null): void {
    this.filterPattern = pattern;
    this.refresh();
  }

  getTreeItem(element: TreeNode): vscode.TreeItem {
    return element;
  }

  getChildren(element?: TreeNode): TreeNode[] {
    if (!element) {
      // Root: show patterns
      const patterns = this.storage.getAllPatterns();
      if (patterns.length === 0) {
        return [];
      }
      return patterns.map((p) => {
        const count = this.storage.getByPattern(p).length;
        return new PatternNode(p, count);
      });
    }

    if (element instanceof PatternNode) {
      return this.storage
        .getByPattern(element.pattern)
        .map((p) => new ProblemNode(p));
    }

    return [];
  }
}
