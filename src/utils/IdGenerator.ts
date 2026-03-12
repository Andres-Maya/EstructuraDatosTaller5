// ============================================================
// ID Generator Utility
// ============================================================

export class IdGenerator {
  private static counters: Map<string, number> = new Map();

  public static generate(prefix: string): string {
    const current = this.counters.get(prefix) ?? 0;
    this.counters.set(prefix, current + 1);
    const timestamp = Date.now().toString(36).toUpperCase();
    const count = String(current + 1).padStart(4, "0");
    return `${prefix}-${timestamp}-${count}`;
  }

  public static reset(prefix?: string): void {
    if (prefix) {
      this.counters.delete(prefix);
    } else {
      this.counters.clear();
    }
  }
}
