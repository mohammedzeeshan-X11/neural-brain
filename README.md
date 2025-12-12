# Brain Twin System – Phase 2

AI-powered neurohealth monitoring platform with real-time EEG streaming, seizure prediction, emergency auto-routing, explainable AI, and patient-facing mobile app.

## Services

- `backend-gateway`: Node.js/TypeScript API gateway and auth layer.
- `eeg-stream-service`: FastAPI + WebSockets service for real-time EEG ingestion and preprocessing.
- `seizure-prediction-service`: FastAPI ML service for pre-ictal seizure prediction.
- `emergency-routing-service`: Node.js/TypeScript emergency routing microservice (SMS/voice/GPS/alerts).
- `xai-service`: FastAPI SHAP/feature-importance explanations for predictions.
- `doctor-dashboard`: React/TypeScript web dashboard for clinicians.
- `patient-app`: React Native/TypeScript mobile app for patients.
- `shared`: Shared TypeScript types and API contracts.
- `infra`: Docker, docker-compose, and reverse-proxy configuration.

## Getting Started (high level)

- Install Node.js (>= 18) and Python (>= 3.10).
- Use npm workspaces for JS/TS services and virtualenvs for Python services.

### 1. Install JavaScript dependencies

```powershell
cd .
npm install
```

### 2. Set up Python services

Create virtual environments and install requirements for each Python service:

```powershell
cd eeg-stream-service
python -m venv .venv; .\.venv\Scripts\activate; pip install -r requirements.txt

cd ..\seizure-prediction-service
python -m venv .venv; .\.venv\Scripts\activate; pip install -r requirements.txt
# Train model (requires .npz dataset with features)
python train_model.py --dataset path\to\dataset.npz

cd ..\xai-service
python -m venv .venv; .\.venv\Scripts\activate; pip install -r requirements.txt

cd ..\eeg-test-client
python -m venv .venv; .\.venv\Scripts\activate; pip install -r requirements.txt
```

### 3. Run core services (dev)

Run each of these in its own terminal:

```powershell
# EEG stream service
cd eeg-stream-service
.\.venv\Scripts\activate
uvicorn app.main:app --host 0.0.0.0 --port 8001 --reload

# Seizure prediction service
cd ..\seizure-prediction-service
.\.venv\Scripts\activate
uvicorn app.main:app --host 0.0.0.0 --port 8002 --reload

# XAI service
cd ..\xai-service
.\.venv\Scripts\activate
uvicorn app.main:app --host 0.0.0.0 --port 8003 --reload

# Emergency routing service
cd ..\emergency-routing-service
npm run dev

# Backend gateway (HTTP + WebSocket entry point)
cd ..\backend-gateway
npm run dev

# Doctor dashboard
cd ..\doctor-dashboard
npm install
npm run dev
```

### 4. Simulate EEG input

Run the EEG test client to feed synthetic EEG packets into the EEG stream service:

```powershell
cd eeg-test-client
.\.venv\Scripts\activate
python simulate_eeg.py
```

This connects directly to `ws://localhost:8001/ws/eeg` and sends packets every 250 ms. The
eeg-stream-service forwards processed windows to the prediction and XAI services and broadcasts
results via WebSocket.

### 5. Use the doctor dashboard via backend-gateway

Open the Vite dev server for `doctor-dashboard` (default http://localhost:5173) in a browser.

1. Log in with the demo doctor account:
	 - Email: `doctor@braintwin.local`
	 - Password: `braintwin123`
2. After login, the dashboard:
	 - Opens a WebSocket to the backend-gateway at `ws://localhost:4000/ws/eeg?token=...`.
	 - Receives real-time `eeg_sample` and `prediction_update` messages tunneled from the
		 eeg-stream-service.
	 - Fetches alerts from `GET http://localhost:4000/api/alerts` with the JWT attached.

You should see:

- Streaming EEG packet JSON in the **Real-time EEG Stream** panel.
- A moving probability and risk level in the **Seizure Risk Meter**.
- SHAP-based **Frequency Bands** and **Brain Regions** values in the XAI section when the
	model reports probability ≥ 0.5.
- Warning/critical entries in the **Emergency Alerts** list as sustained high-risk periods are
	detected by the emergency-routing-service.
