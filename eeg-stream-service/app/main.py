from collections import deque
from typing import Deque, Dict, List

from datetime import datetime, timezone
import logging
import os
import uuid

import numpy as np
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from pydantic import BaseModel
from scipy.signal import butter, lfilter, iirnotch, welch
import requests


class EegPacket(BaseModel):
    timestamp: str
    samplingRateHz: float
    channels: List[str]
    samples: List[List[float]]  # [channel][sample]


LOGGER = logging.getLogger("eeg-stream-service")
logging.basicConfig(level=logging.INFO)


PREDICTION_URL = os.getenv("SEIZURE_PREDICTION_URL", "http://localhost:8002/predict")
XAI_URL = os.getenv("XAI_SERVICE_URL", "http://localhost:8003/explain")
EMERGENCY_ALERT_URL = os.getenv(
    "EMERGENCY_ALERT_URL", "http://localhost:5001/alerts/event"
)
PATIENT_ID = os.getenv("EEG_PATIENT_ID", "demo-patient-1")
BACKEND_GATEWAY_URL = os.getenv("BACKEND_GATEWAY_URL", "http://backend-gateway:4000")


app = FastAPI(title="EEG Stream Service")


class ConnectionManager:
    def __init__(self) -> None:
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket) -> None:
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket) -> None:
        self.active_connections.remove(websocket)

    async def broadcast(self, message: dict) -> None:
        for connection in list(self.active_connections):
            try:
                await connection.send_json(message)
            except Exception:
                self.disconnect(connection)


manager = ConnectionManager()

# Sliding window buffer of last N seconds
WINDOW_SECONDS = 5.0


class StreamBuffer:
    def __init__(self) -> None:
        self.buffer: Deque[np.ndarray] = deque()
        self.current_sr: float | None = None

    def add_packet(self, packet: EegPacket) -> None:
        data = np.array(packet.samples, dtype=np.float32)  # (channels, samples)
        self.buffer.append(data)
        self.current_sr = packet.samplingRateHz
        self._trim()

    def _trim(self) -> None:
        if self.current_sr is None:
            return
        max_samples = int(WINDOW_SECONDS * self.current_sr)
        total = 0
        for arr in reversed(self.buffer):
            total += arr.shape[1]
        while total > max_samples and len(self.buffer) > 0:
            left = self.buffer.popleft()
            total -= left.shape[1]

    def get_window(self) -> np.ndarray | None:
        if not self.buffer:
            return None
        return np.concatenate(list(self.buffer), axis=1)


stream_buffer = StreamBuffer()


ACTIVE_STUDY_ID: str | None = None
GLOBAL_MAX_RISK: float = 0.0
ALERT_COUNTER: int = 0


def _gateway_base() -> str:
  return BACKEND_GATEWAY_URL.rstrip("/")


def ensure_active_study(start_timestamp: str | None) -> None:
    """Create an EEG study via backend-gateway if none is active.

    This is called when the first EEG packet of a session arrives.
    """

    global ACTIVE_STUDY_ID

    if ACTIVE_STUDY_ID is not None:
        return

    payload: Dict[str, str] = {}
    if start_timestamp:
        payload["startTime"] = start_timestamp

    url = f"{_gateway_base()}/api/patients/{PATIENT_ID}/eeg-studies"
    try:
        resp = requests.post(url, json=payload or None, timeout=3.0)
        resp.raise_for_status()
        body = resp.json() or {}
        study = body.get("study") or {}
        study_id = study.get("id")
        if isinstance(study_id, str) and study_id:
            ACTIVE_STUDY_ID = study_id
            LOGGER.info("Created EEG study %s for patient %s", study_id, PATIENT_ID)
        else:
            LOGGER.error("Gateway EEG study response missing id: %s", body)
    except requests.RequestException as exc:
        LOGGER.error("Failed to create EEG study via gateway: %s", exc)


def finalize_active_study() -> None:
    """Finalize current EEG study via backend-gateway and reset session state."""

    global ACTIVE_STUDY_ID, GLOBAL_MAX_RISK, ALERT_COUNTER

    if ACTIVE_STUDY_ID is None:
        return

    url = f"{_gateway_base()}/api/eeg-studies/{ACTIVE_STUDY_ID}"
    end_time = datetime.now(timezone.utc).isoformat()
    payload = {
        "endTime": end_time,
        "maxRisk": GLOBAL_MAX_RISK,
        "alertCount": ALERT_COUNTER,
    }

    try:
        resp = requests.patch(url, json=payload, timeout=3.0)
        resp.raise_for_status()
        LOGGER.info(
            "Finalized EEG study %s (maxRisk=%.3f, alertCount=%d)",
            ACTIVE_STUDY_ID,
            GLOBAL_MAX_RISK,
            ALERT_COUNTER,
        )
    except requests.RequestException as exc:
        LOGGER.error("Failed to finalize EEG study via gateway: %s", exc)
    finally:
        ACTIVE_STUDY_ID = None
        GLOBAL_MAX_RISK = 0.0
        ALERT_COUNTER = 0


def bandpass_filter(data: np.ndarray, fs: float, low: float = 0.5, high: float = 40.0) -> np.ndarray:
    nyq = 0.5 * fs
    low_norm = low / nyq
    high_norm = high / nyq
    b, a = butter(4, [low_norm, high_norm], btype="band")
    return lfilter(b, a, data, axis=1)


def notch_filter(data: np.ndarray, fs: float, freq: float = 50.0, q: float = 30.0) -> np.ndarray:
    # Notch filter for power-line noise removal (50/60 Hz)
    b, a = iirnotch(w0=freq / (0.5 * fs), Q=q)
    return lfilter(b, a, data, axis=1)


def normalize(data: np.ndarray) -> np.ndarray:
    mean = data.mean(axis=1, keepdims=True)
    std = data.std(axis=1, keepdims=True) + 1e-6
    return (data - mean) / std


async def process_window_and_forward(window: np.ndarray, packet: EegPacket) -> None:
    """Preprocess window, extract features, call prediction/XAI, and fan-out events.

    This function:
    - Applies bandpass + notch filtering and normalization.
    - Extracts per-channel summary statistics and band powers.
    - Calls the seizure-prediction-service /predict endpoint.
    - Optionally calls the xai-service /explain endpoint when risk >= 0.5.
    - Notifies the emergency-routing-service about every prediction.
    - Broadcasts a prediction_update message to all WebSocket clients.
    """

    global GLOBAL_MAX_RISK, ALERT_COUNTER

    fs = packet.samplingRateHz
    if fs <= 0:
        LOGGER.warning("Invalid sampling rate: %s", fs)
        return

    # Preprocessing: bandpass + notch + normalization
    filtered = bandpass_filter(window, fs)
    filtered = notch_filter(filtered, fs, freq=50.0)
    normalized = normalize(filtered)

    # Feature extraction
    features: Dict[str, float] = {}

    # Expect up to 8 channels, but handle arbitrary channel counts safely.
    num_channels = normalized.shape[0]
    channel_labels = packet.channels or [f"ch{i+1}" for i in range(num_channels)]

    def band_power(signal: np.ndarray, low: float, high: float) -> float:
        freqs, psd = welch(signal, fs=fs, nperseg=min(256, signal.shape[-1]))
        idx = (freqs >= low) & (freqs < high)
        if not np.any(idx):
            return 0.0
        return float(np.trapz(psd[idx], freqs[idx]))

    for idx_ch in range(num_channels):
        ch_name = channel_labels[idx_ch] if idx_ch < len(channel_labels) else f"ch{idx_ch+1}"
        ch_data = normalized[idx_ch, :]

        mean_val = float(np.mean(ch_data))
        std_val = float(np.std(ch_data))

        # Classical EEG bands (delta/theta/alpha/beta)
        delta_power = band_power(ch_data, 0.5, 4.0)
        theta_power = band_power(ch_data, 4.0, 8.0)
        alpha_power = band_power(ch_data, 8.0, 13.0)
        beta_power = band_power(ch_data, 13.0, 30.0)

        features[f"{ch_name}_mean"] = mean_val
        features[f"{ch_name}_std"] = std_val
        features[f"{ch_name}_delta"] = delta_power
        features[f"{ch_name}_theta"] = theta_power
        features[f"{ch_name}_alpha"] = alpha_power
        features[f"{ch_name}_beta"] = beta_power

    # Deterministic window identifier
    window_id = uuid.uuid4().hex

    # --- Call seizure-prediction-service ---
    try:
        prediction_resp = requests.post(
            PREDICTION_URL,
            json={"windowId": window_id, "features": features},
            timeout=3.0,
        )
        prediction_resp.raise_for_status()
        prediction_json = prediction_resp.json()
    except requests.RequestException as exc:
        LOGGER.error("Prediction service call failed: %s", exc)
        return

    probability = float(prediction_json.get("probability", 0.0))
    label = str(prediction_json.get("label", "Unknown"))

    if probability > GLOBAL_MAX_RISK:
        GLOBAL_MAX_RISK = probability

    severity = "none"
    if probability > 0.8:
        severity = "critical"
    elif probability > 0.6:
        severity = "warning"

    if severity in ("warning", "critical"):
        ALERT_COUNTER += 1

    # --- Optionally call XAI service for explanations ---
    xai_band_powers: Dict[str, float] | None = None
    xai_regions: Dict[str, float] | None = None

    if probability >= 0.5:
        try:
            xai_resp = requests.post(
                XAI_URL,
                json={"windowId": window_id, "features": features},
                timeout=4.0,
            )
            xai_resp.raise_for_status()
            xai_json = xai_resp.json()
            xai_band_powers = {
                k: float(v) for k, v in (xai_json.get("frequencyBands") or {}).items()
            }
            xai_regions = {
                k: float(v) for k, v in (xai_json.get("brainRegions") or {}).items()
            }
        except requests.RequestException as exc:
            LOGGER.error("XAI service call failed: %s", exc)

    # --- Notify emergency-routing-service of prediction ---
    alert_payload = {
        "patientId": PATIENT_ID,
        "eventType": "high-risk-prediction",
        "probability": probability,
        "label": label,
        "windowId": window_id,
        "timestamp": packet.timestamp,
    }
    try:
        requests.post(EMERGENCY_ALERT_URL, json=alert_payload, timeout=2.0)
    except requests.RequestException as exc:
        LOGGER.error("Emergency routing service call failed: %s", exc)

    # --- Broadcast prediction + XAI to WebSocket clients ---
    xai_payload = {
        "bandPowers": xai_band_powers or {},
        "regionContributions": xai_regions or {},
    }

    await manager.broadcast(
        {
            "type": "prediction_update",
            "patientId": PATIENT_ID,
            "windowId": window_id,
            "probability": probability,
            "label": label,
            "features": features,
            "xai": xai_payload,
        }
    )


@app.get("/health")
async def health() -> dict:
    return {"status": "ok", "service": "eeg-stream-service"}


@app.websocket("/ws/eeg")
async def eeg_stream(websocket: WebSocket) -> None:
    await manager.connect(websocket)
    try:
        while True:
            data = await websocket.receive_json()
            packet = EegPacket(**data)

            # Lazily create EEG study on first packet of the session.
            ensure_active_study(packet.timestamp)

            stream_buffer.add_packet(packet)

            # Broadcast raw packet to subscribers (e.g., doctor dashboard)
            await manager.broadcast({"type": "eeg_sample", "payload": data})

            window = stream_buffer.get_window()
            if window is not None:
                await process_window_and_forward(window, packet)

            # TODO: anomaly detection on raw/processed window.
            # If anomaly detected: notify and optionally close connection.
    except WebSocketDisconnect:
        manager.disconnect(websocket)
        # Streaming session ended; finalize any active EEG study.
        finalize_active_study()


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("app.main:app", host="0.0.0.0", port=8001, reload=True)
