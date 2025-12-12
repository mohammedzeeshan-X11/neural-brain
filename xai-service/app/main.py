from pathlib import Path
from typing import Dict, List

import joblib
import numpy as np
import shap
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

MODEL_PATH = Path("../seizure-prediction-service/model_artifacts/xgboost_preictal_model.joblib")


class ExplainRequest(BaseModel):
  	windowId: str
  	features: Dict[str, float]


class FeatureContribution(BaseModel):
  	name: str
  	value: float
  	contribution: float


class ExplainResponse(BaseModel):
  	windowId: str
  	frequencyBands: Dict[str, float]
  	brainRegions: Dict[str, float]
  	rawContributions: List[FeatureContribution]


app = FastAPI(title="XAI Service")


class ExplainerWrapper:
  	def __init__(self) -> None:
  		if not MODEL_PATH.exists():
  			raise FileNotFoundError("Trained model not found for XAI")
  		bundle = joblib.load(MODEL_PATH)
  		self.model = bundle["model"]
  		self.feature_names: List[str] = bundle["feature_names"]
  		self.explainer = shap.TreeExplainer(self.model)

  	def explain(self, features: Dict[str, float]) -> ExplainResponse:
  		ordered_features = [features[name] for name in self.feature_names]
  		X = np.array([ordered_features], dtype=float)
  		shap_values = self.explainer.shap_values(X)[0]

  		raw: List[FeatureContribution] = []
  		for name, value, contrib in zip(self.feature_names, ordered_features, shap_values):
  			raw.append(FeatureContribution(name=name, value=float(value), contribution=float(contrib)))

  		# TODO: Map feature names to frequency bands and brain regions based on
  		# your feature engineering schema. Below we simply aggregate by name
  		# prefixes such as "delta_", "theta_", etc.
  		bands: Dict[str, float] = {}
  		regions: Dict[str, float] = {}
  		for fc in raw:
  			lower = fc.name.lower()
  			band_key = None
  			for candidate in ["delta", "theta", "alpha", "beta", "gamma"]:
  				if lower.startswith(candidate + "_"):
  					band_key = candidate
  					break
  			if band_key is None:
  				band_key = "other"
  			bands[band_key] = bands.get(band_key, 0.0) + fc.contribution

  			region_key = "global"
  			for candidate in ["frontal", "temporal", "parietal", "occipital"]:
  				if candidate in lower:
  					region_key = candidate
  					break
  			regions[region_key] = regions.get(region_key, 0.0) + fc.contribution

  		return bands, regions, raw


_explainer: ExplainerWrapper | None = None


def get_explainer() -> ExplainerWrapper:
  	global _explainer
  	if _explainer is None:
  		_explainer = ExplainerWrapper()
  	return _explainer


@app.get("/health")
async def health() -> Dict[str, str]:
  	return {"status": "ok", "service": "xai-service"}


@app.post("/explain", response_model=ExplainResponse)
async def explain(req: ExplainRequest) -> ExplainResponse:
  	try:
  		explainer = get_explainer()
  	except FileNotFoundError as exc:
  		raise HTTPException(status_code=503, detail=str(exc)) from exc

  	bands, regions, raw = explainer.explain(req.features)
  	return ExplainResponse(
  		windowId=req.windowId,
  		frequencyBands={k: float(v) for k, v in bands.items()},
  		brainRegions={k: float(v) for k, v in regions.items()},
  		rawContributions=raw,
  	)


if __name__ == "__main__":
  	import uvicorn

  	uvicorn.run("app.main:app", host="0.0.0.0", port=8003, reload=True)
