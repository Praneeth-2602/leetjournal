import { Problem, JournalStorage } from "./storage";

export type ReviewGrade = "easy" | "hard" | "forgot";

export class SpacedRepetition {
  constructor(private storage: JournalStorage) {}

  getDueProblems(): Problem[] {
    const now = new Date();
    return this.storage
      .getAll()
      .filter((p) => new Date(p.nextReview) <= now);
  }

  /**
   * SM-2 algorithm
   * Grade mapping: forgot=0, hard=3, easy=5
   */
  review(problem: Problem, grade: ReviewGrade): Problem {
    const q = grade === "forgot" ? 0 : grade === "hard" ? 3 : 5;

    let { easeFactor, interval, reviewCount } = problem;

    if (q < 3) {
      // Reset — forgot
      interval = 1;
    } else {
      if (reviewCount === 0) {
        interval = 1;
      } else if (reviewCount === 1) {
        interval = 3;
      } else {
        interval = Math.round(interval * easeFactor);
      }
      easeFactor = Math.max(1.3, easeFactor + 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
    }

    const nextReview = new Date();
    nextReview.setDate(nextReview.getDate() + interval);

    return {
      ...problem,
      easeFactor,
      interval,
      reviewCount: reviewCount + 1,
      nextReview: nextReview.toISOString(),
    };
  }

  initReviewFields(): Pick<Problem, "nextReview" | "reviewCount" | "easeFactor" | "interval"> {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return {
      nextReview: tomorrow.toISOString(),
      reviewCount: 0,
      easeFactor: 2.5,
      interval: 1,
    };
  }
}
