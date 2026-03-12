// ============================================================
// Generic Linked List Data Structure
// Core data structure used throughout the application
// ============================================================

export class ListNode<T> {
  public data: T;
  public next: ListNode<T> | null = null;

  constructor(data: T) {
    this.data = data;
  }
}

export class LinkedList<T> {
  private head: ListNode<T> | null = null;
  private _size: number = 0;

  public get size(): number {
    return this._size;
  }

  public isEmpty(): boolean {
    return this._size === 0;
  }

  public append(data: T): void {
    const newNode = new ListNode(data);
    if (!this.head) {
      this.head = newNode;
    } else {
      let current = this.head;
      while (current.next) {
        current = current.next;
      }
      current.next = newNode;
    }
    this._size++;
  }

  public prepend(data: T): void {
    const newNode = new ListNode(data);
    newNode.next = this.head;
    this.head = newNode;
    this._size++;
  }

  public find(predicate: (data: T) => boolean): T | null {
    let current = this.head;
    while (current) {
      if (predicate(current.data)) return current.data;
      current = current.next;
    }
    return null;
  }

  public filter(predicate: (data: T) => boolean): T[] {
    const results: T[] = [];
    let current = this.head;
    while (current) {
      if (predicate(current.data)) results.push(current.data);
      current = current.next;
    }
    return results;
  }

  public update(predicate: (data: T) => boolean, updater: (data: T) => T): boolean {
    let current = this.head;
    while (current) {
      if (predicate(current.data)) {
        current.data = updater(current.data);
        return true;
      }
      current = current.next;
    }
    return false;
  }

  public remove(predicate: (data: T) => boolean): boolean {
    if (!this.head) return false;

    if (predicate(this.head.data)) {
      this.head = this.head.next;
      this._size--;
      return true;
    }

    let current = this.head;
    while (current.next) {
      if (predicate(current.next.data)) {
        current.next = current.next.next;
        this._size--;
        return true;
      }
      current = current.next;
    }
    return false;
  }

  public toArray(): T[] {
    const result: T[] = [];
    let current = this.head;
    while (current) {
      result.push(current.data);
      current = current.next;
    }
    return result;
  }

  public forEach(callback: (data: T, index: number) => void): void {
    let current = this.head;
    let index = 0;
    while (current) {
      callback(current.data, index);
      current = current.next;
      index++;
    }
  }

  public map<U>(callback: (data: T) => U): U[] {
    const results: U[] = [];
    let current = this.head;
    while (current) {
      results.push(callback(current.data));
      current = current.next;
    }
    return results;
  }

  public sort(comparator: (a: T, b: T) => number): void {
    const arr = this.toArray().sort(comparator);
    this.head = null;
    this._size = 0;
    arr.forEach((item) => this.append(item));
  }

  public clear(): void {
    this.head = null;
    this._size = 0;
  }
}
