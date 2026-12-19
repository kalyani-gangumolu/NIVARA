import { usePatient } from "../pages/usePatient";
import type { RecorderState } from "../hooks/useRecorder";

interface Props {
  state: RecorderState;
  secondsLeft: number;
  maxSeconds: number;
  disabled: boolean;
  onStart: () => void;
  onStop: () => void;
  onCancel: () => void;
}

/**
 * The microphone control: one tap to start, one tap to stop and send for transcription, or cancel
 * to throw the recording away. Always icon + text, never colour alone.
 */
export function MicButton({ state, disabled, onStart, onStop, onCancel }: Props) {
  const {t}=usePatient();
  if (state === "recording") {
    return (
      <div className="btn-row" style={{ alignItems: "center" }}>
        <button type="button" className="btn btn-danger" onClick={onStop} aria-label={t("Stop")}>
          <span aria-hidden="true">⏹</span> {t("Stop")}
        </button>
        <button type="button" className="btn" onClick={onCancel}>
          {t("Cancel")}
        </button>
        <span className="status-pill danger" role="status" aria-live="polite">
          <span aria-hidden="true">●</span> {t("Recordings")}
        </span>
      </div>
    );
  }
  return (
    <button
      type="button"
      className="btn"
      onClick={onStart}
      disabled={disabled || state === "requesting"}
      aria-label={t("Tap to speak")}
    >
      <span aria-hidden="true">🎤</span> {t(state === "requesting" ? "Loading…" : "Tap to speak")}
    </button>
  );
}
