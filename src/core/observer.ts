export interface Observer<T> {
  update(state: T): void;
}

export abstract class Observable<T> {
  private readonly observers = new Set<Observer<T>>();

  subscribe(observer: Observer<T>): () => void {
    this.observers.add(observer);
    return () => {
      this.observers.delete(observer);
    };
  }

  unsubscribe(observer: Observer<T>): void {
    this.observers.delete(observer);
  }

  protected notify(state: T): void {
    for (const observer of this.observers) {
      observer.update(state);
    }
  }
}
