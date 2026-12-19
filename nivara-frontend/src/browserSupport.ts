/** Browser capabilities are injected so permission and reconnect paths can be exercised without devices. */
export function microphoneProblem(error: unknown): string {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") {
    return "Microphone permission was denied. You can type or select your answer instead.";
  }
  if (name === "NotFoundError" || name === "OverconstrainedError") {
    return "No microphone was found on this device. You can type or select your answer instead.";
  }
  if (name === "NotReadableError") return "The microphone is in use by another app. Close it and try again.";
  return "Recording could not start. You can type or select your answer instead.";
}

export async function allowNotifications(request: () => Promise<NotificationPermission>) {
  return (await request()) === "granted";
}

export function watchConnection(target: EventTarget, reconnect: () => void, offline: () => void) {
  target.addEventListener("online", reconnect);
  target.addEventListener("offline", offline);
  return () => {
    target.removeEventListener("online", reconnect);
    target.removeEventListener("offline", offline);
  };
}

export function localVoice(voices: SpeechSynthesisVoice[], language: string) {
  const code = language.toLowerCase().split("-")[0];
  return voices.find(v => v.localService && v.lang.toLowerCase().split("-")[0] === code);
}
