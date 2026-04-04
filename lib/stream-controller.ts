let activeController: AbortController | null = null;

export function setActiveStreamController(ac: AbortController | null): void {
  activeController = ac;
}

export function stopActiveChatStream(): void {
  activeController?.abort();
}

export function getActiveStreamController(): AbortController | null {
  return activeController;
}
