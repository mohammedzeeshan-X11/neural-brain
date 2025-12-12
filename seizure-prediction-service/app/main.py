from pathlib import Path
from typing import Dict

import joblib
import numpy as np
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel


MODEL_PATH = Path("model_artifacts/xgboost_preictal_model.joblib")


class PredictionRequest(BaseModel):
    windowId: str
    features: Dict[str, float]


class PredictionResponse(BaseModel):
    windowId: str
    probability: float
    label: str


app = FastAPI(title="Seizure Prediction Service")


def load_model():
    if not MODEL_PATH.exists():
        raise FileNotFoundError("Model not trained yet")
    return joblib.load(MODEL_PATH)


@app.get("/health")
async def health() -> dict:
    return {"status": "ok", "service": "seizure-prediction-service"}


@app.post("/predict", response_model=PredictionResponse)
async def predict(req: PredictionRequest) -> PredictionResponse:
    try:
        model = load_model()
    except FileNotFoundError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc

    feature_names = sorted(req.features.keys())
    x = np.array([[req.features[name] for name in feature_names]], dtype=float)
    prob = float(model.predict_proba(x)[0, 1])
    label = "Pre-Seizure" if prob >= 0.5 else "Normal"
    return PredictionResponse(windowId=req.windowId, probability=prob, label=label)


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("app.main:app", host="0.0.0.0", port=8002, reload=True)
