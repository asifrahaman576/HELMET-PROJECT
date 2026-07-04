type Listener = (...args: any[]) => void;

export class SimpleEventEmitter {
    private listeners: { [key: string]: Listener[] } = {};

    on(event: string, listener: Listener): void {
        if (!this.listeners[event]) {
            this.listeners[event] = [];
        }
        this.listeners[event].push(listener);
    }

    off(event: string, listener: Listener): void {
        if (!this.listeners[event]) return;
        this.listeners[event] = this.listeners[event].filter(l => l !== listener);
    }

    emit(event: string, ...args: any[]): void {
        if (this.listeners[event]) {
            this.listeners[event].forEach(listener => listener(...args));
        }
    }

    removeAllListeners(): void {
        this.listeners = {};
    }
}
