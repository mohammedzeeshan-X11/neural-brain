import express from 'express';
import morgan from 'morgan';
import cors from 'cors';
import axios from 'axios';

interface AlertEvent {
  patientId: string;
  type: 'seizure-detected' | 'high-risk-prediction';
  probability?: number;
  label?: string;
  windowId?: string;
  timestamp: string; // ISO
  location?: {
    lat: number;
    lng: number;
  };
}

const app = express();
app.use(express.json());
app.use(morgan('combined'));
app.use(cors());

const PORT = process.env.PORT || 5001;
const BACKEND_GATEWAY_URL = process.env.BACKEND_GATEWAY_URL || 'http://backend-gateway:4000';

// In-memory store for recent risk events only (no alerts stored locally)
const recentPredictionEvents: Record<string, AlertEvent[]> = {};

interface GatewayAlertPayload {
  patientId: string;
  severity: 'warning' | 'critical';
  message: string;
  createdAt: string; // ISO
}

function evaluateRisk(events: AlertEvent[]): 'none' | 'warning' | 'critical' {
  const now = Date.now();

  const withProbs = events.filter((e) => typeof e.probability === 'number');
  if (withProbs.length === 0) return 'none';

  const recentFor = (seconds: number, threshold: number) => {
    const windowMs = seconds * 1000;
    const windowEvents = withProbs.filter(
      (e) => now - new Date(e.timestamp).getTime() <= windowMs,
    );
    if (windowEvents.length === 0) return false;
    const timestamps = windowEvents.map((e) => new Date(e.timestamp).getTime());
    const duration = Math.max(...timestamps) - Math.min(...timestamps);
    return (
      duration >= windowMs &&
      windowEvents.every((e) => (e.probability as number) > threshold)
    );
  };

  if (recentFor(10, 0.8)) {
    return 'critical';
  }
  if (recentFor(5, 0.6)) {
    return 'warning';
  }
  return 'none';
}

async function persistAlertViaGateway(payload: GatewayAlertPayload): Promise<boolean> {
  const baseUrl = BACKEND_GATEWAY_URL.endsWith('/')
    ? BACKEND_GATEWAY_URL.slice(0, -1)
    : BACKEND_GATEWAY_URL;
  const url = `${baseUrl}/api/alerts`;

  const sleep = (ms: number) =>
    new Promise<void>((resolve) => {
      setTimeout(resolve, ms);
    });

  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const response = await axios.post(url, payload, { timeout: 5000 });
      const data = response.data as { id?: string; alert?: { id?: string } };
      const alertId = data.id || data.alert?.id || 'unknown-id';
      // eslint-disable-next-line no-console
      console.log(`Alert persisted via gateway: ${alertId}`);
      return true;
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error(
        `Error persisting alert via gateway (attempt ${attempt}):`,
        err,
      );
      if (attempt === 1) {
        await sleep(2000);
      } else {
        // eslint-disable-next-line no-console
        console.error('ALERT DROPPED – GATEWAY UNAVAILABLE');
      }
    }
  }

  return false;
}

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'emergency-routing-service' });
});

app.post('/alerts/event', async (req, res) => {
  const body = req.body as Partial<AlertEvent> & { eventType?: string };

  const type = (body.type || body.eventType) as AlertEvent['type'] | undefined;

  if (!body.patientId || !type || !body.timestamp) {
    return res.status(400).json({ error: 'patientId, type/eventType, timestamp are required' });
  }

  const event: AlertEvent = {
    patientId: body.patientId,
    type,
    probability: body.probability,
    label: body.label,
    windowId: body.windowId,
    timestamp: body.timestamp,
    location: body.location,
  };

  if (event.type === 'high-risk-prediction') {
    if (!recentPredictionEvents[event.patientId]) {
      recentPredictionEvents[event.patientId] = [];
    }

    recentPredictionEvents[event.patientId].push(event);

    const severity = evaluateRisk(recentPredictionEvents[event.patientId]);
    if (severity !== 'none') {
      const createdAt = new Date().toISOString();
      const message =
        severity === 'critical'
          ? 'Sustained very high seizure risk detected (> 0.8 for 10s).'
          : 'Elevated seizure risk detected (> 0.6 for 5s).';

      await persistAlertViaGateway({
        patientId: event.patientId,
        severity,
        message,
        createdAt,
      });

      // TODO: integrate AI caller, SMS, hospital/ambulance routing, and GPS sharing.

      return res.status(202).json({
        status: 'alert-created',
        alertCreated: true,
      });
    }
  }

  if (event.type === 'seizure-detected') {
    // TODO: immediately dispatch high-priority emergency notifications.
    const createdAt = new Date().toISOString();
    await persistAlertViaGateway({
      patientId: event.patientId,
      severity: 'critical',
      message: 'Seizure detected by EEG pipeline.',
      createdAt,
    });
    return res.status(202).json({
      status: 'seizure-alert-accepted',
      alertCreated: true,
    });
  }

  return res.status(202).json({ status: 'event-accepted', alertCreated: false });
});

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`emergency-routing-service listening on port ${PORT}`);
});
