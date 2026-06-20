import * as vscode from "vscode";

export interface Problem {
  id: string;
  title: string;
  url: string;
  platform: "LeetCode" | "Codeforces" | "AtCoder" | "HackerRank" | "Other";
  difficulty: "Easy" | "Medium" | "Hard";
  patterns: string[];
  intuition: string;
  timeComplexity: string;
  spaceComplexity: string;
  dateAdded: string; // ISO
  nextReview: string; // ISO
  reviewCount: number;
  easeFactor: number; // SM-2
  interval: number; // days
}

const STORAGE_KEY = "dsajournal.problems";

export class JournalStorage {
  constructor(private globalState: vscode.Memento) {}

  getAll(): Problem[] {
    return this.globalState.get<Problem[]>(STORAGE_KEY) ?? [];
  }

  getById(id: string): Problem | undefined {
    return this.getAll().find((p) => p.id === id);
  }

  save(problem: Problem): void {
    const all = this.getAll().filter((p) => p.id !== problem.id);
    all.unshift(problem);
    this.globalState.update(STORAGE_KEY, all);
  }

  delete(id: string): void {
    const all = this.getAll().filter((p) => p.id !== id);
    this.globalState.update(STORAGE_KEY, all);
  }

  getByPattern(pattern: string): Problem[] {
    return this.getAll().filter((p) =>
      p.patterns.map((x) => x.toLowerCase()).includes(pattern.toLowerCase())
    );
  }

  getAllPatterns(): string[] {
    const all = this.getAll().flatMap((p) => p.patterns);
    return [...new Set(all)].sort();
  }

  generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }
}
