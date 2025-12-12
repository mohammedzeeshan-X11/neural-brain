import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import jwt from 'jsonwebtoken';
import axios, { AxiosError } from 'axios';
import http from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import url from 'url';
import { JwtUser } from '@shared/index';

const app = express();
app.use(express.json());
app.use(cors());
app.use(helmet());
app.use(morgan('combined'));

const PORT = Number(process.env.PORT) || 4000;
const JWT_SECRET = process.env.JWT_SECRET || 'CHANGE_ME_IN_PRODUCTION';

const EEG_STREAM_SERVICE_URL = process.env.EEG_STREAM_SERVICE_URL || 'http://localhost:8001';
const EMERGENCY_ROUTING_URL = process.env.EMERGENCY_ROUTING_URL || 'http://localhost:5001';
const SEIZURE_PREDICTION_URL = process.env.SEIZURE_PREDICTION_URL || 'http://localhost:8002';
const XAI_SERVICE_URL = process.env.XAI_SERVICE_URL || 'http://localhost:8003';

type GatewayUser = JwtUser & { email?: string };

interface AuthedRequest extends express.Request {
  user?: GatewayUser;
}

// ============================================================
// IN-MEMORY STORAGE (works without Postgres/Docker)
// ============================================================
interface Alert {
  id: string;
  patientId: string;
  severity: string;
  message: string;
  resolved: boolean;
  createdAt: Date;
}

interface EEGStudy {
  id: string;
  patientId: string;
  startTime: Date;
  endTime: Date | null;
  maxRisk: number;
  alertCount: number;
  createdAt: Date;
}

interface Patient {
  id: string;
  name: string;
  age: number;
  gender: string;
  language: string;
  createdAt: Date;
}

interface EmergencyContact {
  id: string;
  patientId: string;
  name: string;
  phone: string;
  priority: number;
  createdAt: Date;
}

// In-memory stores
const memAlerts: Alert[] = [];
const memStudies: EEGStudy[] = [];
const memPatients: Patient[] = [];
const memContacts: EmergencyContact[] = [];

let idCounter = 1;
const genId = () => `mem-${Date.now()}-${idCounter++}`;

// Seed demo data
memPatients.push({
  id: 'demo-patient-1',
  name: 'John Doe (Demo)',
  age: 35,
  gender: 'male',
  language: 'en',
  createdAt: new Date(),
});

// Demo alerts
memAlerts.push(
  {
    id: 'alert-1',
    patientId: 'demo-patient-1',
    severity: 'critical',
    message: 'High seizure probability detected (87%) - Immediate attention required',
    resolved: false,
    createdAt: new Date(Date.now() - 5 * 60 * 1000), // 5 min ago
  },
  {
    id: 'alert-2',
    patientId: 'demo-patient-1',
    severity: 'warning',
    message: 'Elevated neural activity in temporal lobe - monitoring recommended',
    resolved: false,
    createdAt: new Date(Date.now() - 15 * 60 * 1000), // 15 min ago
  },
  {
    id: 'alert-3',
    patientId: 'demo-patient-1',
    severity: 'warning',
    message: 'Abnormal delta wave patterns detected during sleep cycle',
    resolved: true,
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
  },
);

// Demo EEG studies
memStudies.push(
  {
    id: 'study-1',
    patientId: 'demo-patient-1',
    startTime: new Date(Date.now() - 30 * 60 * 1000), // 30 min ago
    endTime: null, // ongoing
    maxRisk: 0.87,
    alertCount: 2,
    createdAt: new Date(Date.now() - 30 * 60 * 1000),
  },
  {
    id: 'study-2',
    patientId: 'demo-patient-1',
    startTime: new Date(Date.now() - 24 * 60 * 60 * 1000), // yesterday
    endTime: new Date(Date.now() - 22 * 60 * 60 * 1000),
    maxRisk: 0.45,
    alertCount: 1,
    createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
  },
  {
    id: 'study-3',
    patientId: 'demo-patient-1',
    startTime: new Date(Date.now() - 48 * 60 * 60 * 1000), // 2 days ago
    endTime: new Date(Date.now() - 46 * 60 * 60 * 1000),
    maxRisk: 0.22,
    alertCount: 0,
    createdAt: new Date(Date.now() - 48 * 60 * 60 * 1000),
  },
);

// Demo emergency contacts
memContacts.push(
  {
    id: 'contact-1',
    patientId: 'demo-patient-1',
    name: 'Jane Doe (Wife)',
    phone: '+1-555-0101',
    priority: 1,
    createdAt: new Date(),
  },
  {
    id: 'contact-2',
    patientId: 'demo-patient-1',
    name: 'Dr. Smith (Neurologist)',
    phone: '+1-555-0202',
    priority: 2,
    createdAt: new Date(),
  },
);

// ============================================================
// AUTH & MIDDLEWARE
// ============================================================
function authenticateToken(req: AuthedRequest, res: express.Response, next: express.NextFunction) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.sendStatus(401);

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err || !user) return res.sendStatus(403);
    req.user = user as GatewayUser;
    next();
  });
}

function mapAxiosError(err: AxiosError, service: string) {
  if (err.response) {
    return { status: err.response.status, body: err.response.data };
  }
  return { status: 503, body: { error: 'Service unavailable', service } };
}

// ============================================================
// PUBLIC ROUTES
// ============================================================
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'backend-gateway', mode: 'in-memory' });
});

app.post('/auth/login', (req, res) => {
  const { email, password } = req.body as { email?: string; password?: string };
  if (email !== 'doctor@braintwin.local' || password !== 'braintwin123') {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  const user: GatewayUser = { id: 'doctor-1', role: 'doctor', email };
  const token = jwt.sign(user, JWT_SECRET, { expiresIn: '24h' });
  return res.json({ token, user: { email, role: user.role } });
});

// ============================================================
// AUTHENTICATED API ROUTES
// ============================================================
const apiRouter = express.Router();
apiRouter.use(authenticateToken);

// --- Service health proxies ---
apiRouter.get('/eeg/health', async (_req, res) => {
  try {
    const response = await axios.get(`${EEG_STREAM_SERVICE_URL}/health`, { timeout: 2000 });
    res.status(response.status).json(response.data);
  } catch (err) {
    const mapped = mapAxiosError(err as AxiosError, 'eeg-stream-service');
    res.status(mapped.status).json(mapped.body);
  }
});

apiRouter.post('/prediction/debug', async (req, res) => {
  try {
    const response = await axios.post(`${SEIZURE_PREDICTION_URL}/predict`, req.body, { timeout: 4000 });
    res.status(response.status).json(response.data);
  } catch (err) {
    const mapped = mapAxiosError(err as AxiosError, 'seizure-prediction-service');
    res.status(mapped.status).json(mapped.body);
  }
});

apiRouter.post('/xai/debug', async (req, res) => {
  try {
    const response = await axios.post(`${XAI_SERVICE_URL}/explain`, req.body, { timeout: 4000 });
    res.status(response.status).json(response.data);
  } catch (err) {
    const mapped = mapAxiosError(err as AxiosError, 'xai-service');
    res.status(mapped.status).json(mapped.body);
  }
});

// --- ALERTS (in-memory) ---
apiRouter.get('/alerts', (req: AuthedRequest, res) => {
  const { patientId } = req.query as { patientId?: string };
  let results = [...memAlerts];
  if (patientId) results = results.filter((a) => a.patientId === patientId);
  results.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  res.json({ alerts: results });
});

apiRouter.post('/alerts', (req: AuthedRequest, res) => {
  const { patientId, severity, message } = req.body as {
    patientId?: string;
    severity?: string;
    message?: string;
  };
  if (!patientId || !severity || !message) {
    return res.status(400).json({ error: 'patientId, severity and message are required' });
  }
  const alert: Alert = {
    id: genId(),
    patientId,
    severity,
    message,
    resolved: false,
    createdAt: new Date(),
  };
  memAlerts.push(alert);
  // eslint-disable-next-line no-console
  console.log(`Alert created: ${alert.id} [${severity}] ${message}`);
  res.status(201).json({ alert, id: alert.id });
});

apiRouter.patch('/alerts/:id/resolve', (req: AuthedRequest, res) => {
  const { id } = req.params;
  const alert = memAlerts.find((a) => a.id === id);
  if (!alert) return res.status(404).json({ error: 'Alert not found' });
  alert.resolved = true;
  res.json({ alert });
});

// --- PATIENTS (in-memory) ---
apiRouter.get('/patients', (_req: AuthedRequest, res) => {
  res.json({ patients: memPatients });
});

apiRouter.post('/patients', (req: AuthedRequest, res) => {
  const { name, age, gender, language } = req.body as {
    name?: string;
    age?: number;
    gender?: string;
    language?: string;
  };
  if (!name || typeof age !== 'number' || !gender || !language) {
    return res.status(400).json({ error: 'name, age, gender and language are required' });
  }
  const patient: Patient = { id: genId(), name, age, gender, language, createdAt: new Date() };
  memPatients.push(patient);
  res.status(201).json({ patient });
});

apiRouter.get('/patients/:id', (req: AuthedRequest, res) => {
  const { id } = req.params;
  const patient = memPatients.find((p) => p.id === id);
  if (!patient) return res.status(404).json({ error: 'Patient not found' });
  const contacts = memContacts.filter((c) => c.patientId === id);
  const studies = memStudies.filter((s) => s.patientId === id);
  res.json({ patient, contacts, studies });
});

// --- EMERGENCY CONTACTS (in-memory) ---
apiRouter.post('/patients/:id/contacts', (req: AuthedRequest, res) => {
  const { id } = req.params;
  const { name, phone, priority } = req.body as { name?: string; phone?: string; priority?: number };
  if (!name || !phone || typeof priority !== 'number') {
    return res.status(400).json({ error: 'name, phone and priority are required' });
  }
  const contact: EmergencyContact = { id: genId(), patientId: id, name, phone, priority, createdAt: new Date() };
  memContacts.push(contact);
  res.status(201).json({ contact });
});

apiRouter.get('/patients/:id/contacts', (req: AuthedRequest, res) => {
  const { id } = req.params;
  const contacts = memContacts.filter((c) => c.patientId === id).sort((a, b) => a.priority - b.priority);
  res.json({ contacts });
});

// --- EEG STUDIES (in-memory) ---
apiRouter.post('/patients/:patientId/eeg-studies', (req: AuthedRequest, res) => {
  const { patientId } = req.params;
  const study: EEGStudy = {
    id: genId(),
    patientId,
    startTime: new Date(),
    endTime: null,
    maxRisk: 0,
    alertCount: 0,
    createdAt: new Date(),
  };
  memStudies.push(study);
  // eslint-disable-next-line no-console
  console.log(`EEG Study created: ${study.id} for patient ${patientId}`);
  res.status(201).json({ study });
});

apiRouter.get('/patients/:id/eeg-studies', (req: AuthedRequest, res) => {
  const { id } = req.params;
  const studies = memStudies.filter((s) => s.patientId === id).sort((a, b) => b.startTime.getTime() - a.startTime.getTime());
  res.json({ studies });
});

apiRouter.patch('/eeg-studies/:studyId', (req: AuthedRequest, res) => {
  const { studyId } = req.params;
  const { endTime, maxRisk, alertCount } = req.body as {
    endTime?: string;
    maxRisk?: number;
    alertCount?: number;
  };
  const study = memStudies.find((s) => s.id === studyId);
  if (!study) return res.status(404).json({ error: 'Study not found' });
  if (endTime) study.endTime = new Date(endTime);
  if (typeof maxRisk === 'number') study.maxRisk = maxRisk;
  if (typeof alertCount === 'number') study.alertCount = alertCount;
  // eslint-disable-next-line no-console
  console.log(`EEG Study updated: ${studyId} maxRisk=${study.maxRisk} alertCount=${study.alertCount}`);
  res.json({ study });
});

app.use('/api', apiRouter);

// ============================================================
// WEBSOCKET TUNNEL TO EEG STREAM SERVICE
// ============================================================
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws/eeg' });

// Connected dashboard clients
const dashboardClients = new Set<WebSocket>();

wss.on('connection', (clientWs, req) => {
  const query = url.parse(req.url || '', true).query;
  const token = query.token as string | undefined;

  if (!token) {
    clientWs.close(4001, 'Missing token');
    return;
  }

  try {
    jwt.verify(token, JWT_SECRET);
  } catch {
    clientWs.close(4003, 'Invalid token');
    return;
  }

  dashboardClients.add(clientWs);
  // eslint-disable-next-line no-console
  console.log(`Dashboard client connected. Total: ${dashboardClients.size}`);

  // Try to connect to the EEG stream service backend
  const backendWsUrl = EEG_STREAM_SERVICE_URL.replace(/^http/, 'ws') + '/ws/eeg';
  let backendWs: WebSocket | null = null;

  try {
    backendWs = new WebSocket(backendWsUrl);

    backendWs.on('open', () => {
      // eslint-disable-next-line no-console
      console.log('Connected to EEG stream backend');
    });

    backendWs.on('message', (data) => {
      // Forward backend messages to this dashboard client
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(data.toString());
      }
    });

    backendWs.on('error', (err) => {
      // eslint-disable-next-line no-console
      console.error('Backend EEG websocket error:', err.message);
      // Send a friendly message to the dashboard
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify({
          type: 'info',
          message: 'EEG stream service not available. Start the Python service on port 8001 or use the EEG simulator.',
        }));
      }
    });

    backendWs.on('close', () => {
      // eslint-disable-next-line no-console
      console.log('Backend EEG websocket closed');
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Failed to connect to EEG backend:', err);
  }

  // Forward client messages to the backend
  clientWs.on('message', (data) => {
    if (backendWs && backendWs.readyState === WebSocket.OPEN) {
      backendWs.send(data.toString());
    }
  });

  clientWs.on('close', () => {
    dashboardClients.delete(clientWs);
    // eslint-disable-next-line no-console
    console.log(`Dashboard client disconnected. Total: ${dashboardClients.size}`);
    if (backendWs) backendWs.close();
  });

  clientWs.on('error', (err) => {
    // eslint-disable-next-line no-console
    console.error('Dashboard client error:', err.message);
    dashboardClients.delete(clientWs);
    if (backendWs) backendWs.close();
  });
});

// ============================================================
// BROADCAST HELPER (for internal use by services)
// ============================================================
export function broadcastToClients(message: object) {
  const data = JSON.stringify(message);
  dashboardClients.forEach((ws) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(data);
    }
  });
}

// ============================================================
// START SERVER
// ============================================================
server.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`backend-gateway listening on port ${PORT} (in-memory mode - no Postgres required)`);
});
