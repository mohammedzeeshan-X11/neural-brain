import asyncio
import json
import math
import time
from typing import List

import numpy as np
import websockets

WS_URL = 'ws://localhost:8001/ws/eeg'
SAMPLING_RATE_HZ = 256.0
PACKET_INTERVAL_SEC = 0.25  # 250 ms
NUM_CHANNELS = 8


async def generate_packet(t0: float, packet_index: int) -> dict:
    """Generate a semi-realistic EEG-like packet.

    The packet conforms to the EegPacket schema expected by the eeg-stream-service:
    {
      "timestamp": str,
      "samplingRateHz": float,
      "channels": ["ch1", ..., "ch8"],
      "samples": [[...], ...]  # [channel][sample]
    }
    """

    duration = PACKET_INTERVAL_SEC
    num_samples = int(SAMPLING_RATE_HZ * duration)
    t = np.linspace(0.0, duration, num_samples, endpoint=False)

    channels: List[str] = [f"ch{i+1}" for i in range(NUM_CHANNELS)]
    samples: List[List[float]] = []

    # Base frequencies per channel (in Hz)
    base_freqs = [3.0, 5.0, 8.0, 10.0, 12.0, 18.0, 25.0, 30.0]

    # Every ~40 packets (~10 seconds), inject a spike/anomaly
    inject_spike = (packet_index % 40) == 0 and packet_index > 0

    for ch_idx in range(NUM_CHANNELS):
        freq = base_freqs[ch_idx % len(base_freqs)]
        phase = 2.0 * math.pi * freq * (packet_index * duration)
        signal = 50e-6 * np.sin(2.0 * math.pi * freq * t + phase)  # 50 µV range
        noise = 10e-6 * np.random.randn(num_samples)
        channel_data = signal + noise

        if inject_spike and ch_idx in {0, 1, 2}:
            # Add transient high-amplitude burst on some channels
            spike = np.zeros_like(channel_data)
            spike_start = num_samples // 4
            spike_end = spike_start + num_samples // 8
            spike[spike_start:spike_end] += 300e-6 * np.sin(2.0 * math.pi * 20.0 * t[: spike_end - spike_start])
            channel_data += spike

        samples.append(channel_data.astype(float).tolist())

    timestamp_ms = int((t0 + packet_index * PACKET_INTERVAL_SEC) * 1000)

    return {
        "timestamp": time.strftime('%Y-%m-%dT%H:%M:%S.', time.gmtime(timestamp_ms / 1000))
        + f"{timestamp_ms % 1000:03d}Z",
        "samplingRateHz": SAMPLING_RATE_HZ,
        "channels": channels,
        "samples": samples,
    }


async def main() -> None:
    print(f'Connecting to EEG stream service at {WS_URL} ...')
    async with websockets.connect(WS_URL) as websocket:
        print('Connected. Streaming synthetic EEG packets (Ctrl+C to stop)...')
        t0 = time.time()
        packet_index = 0
        try:
            while True:
                packet = await generate_packet(t0, packet_index)
                await websocket.send(json.dumps(packet))
                print(f'Sent packet #{packet_index} at {packet["timestamp"]}')

                # Non-blocking receive of any server messages (e.g., prediction_update broadcasts)
                try:
                    message = await asyncio.wait_for(websocket.recv(), timeout=0.01)
                    try:
                        parsed = json.loads(message)
                    except json.JSONDecodeError:
                        parsed = message
                    if isinstance(parsed, dict) and parsed.get('type') == 'prediction_update':
                        print(
                            'Received prediction_update:',
                            f"p={parsed.get('probability'):.3f}",
                            parsed.get('label'),
                        )
                except asyncio.TimeoutError:
                    # No message available this interval
                    pass

                await asyncio.sleep(PACKET_INTERVAL_SEC)
                packet_index += 1
        except KeyboardInterrupt:
            print('Stopping EEG simulation.')
+
+
+if __name__ == '__main__':
+    asyncio.run(main())
