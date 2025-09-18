# -*- coding: utf-8 -*-
# backend/machine learning/predict.py
import os
import sys
import json
import joblib
import numpy as np

# Default feature order (used if the saved model doesn't expose feature_names_)
DEFAULT_FEATURES = ["N", "P", "K", "temperature", "humidity"]

MODEL_PATH = os.path.join(os.path.dirname(__file__), "cropPredictionModel.joblib")

def load_model():
    if not os.path.exists(MODEL_PATH):
        return None, {"error": f"Model not found at: {MODEL_PATH}"}
    try:
        model = joblib.load(MODEL_PATH)
        return model, None
    except Exception as e:
        return None, {"error": f"Failed to load model: {e}"}

def get_feature_names(model):
    # If you saved pipe.feature_names_ during training, use it; otherwise fall back
    feats = getattr(model, "feature_names_", None)
    if isinstance(feats, (list, tuple)) and len(feats) > 0:
        return list(feats)
    return DEFAULT_FEATURES

def vector_from_payload(d, feature_names):
    missing = [k for k in feature_names if k not in d or d[k] is None]
    if missing:
        return None, {"error": f"Missing required features: {missing}"}
    try:
        row = [float(d[k]) for k in feature_names]
        return np.array(row, dtype=float).reshape(1, -1), None
    except Exception as e:
        return None, {"error": f"Invalid feature values: {e}"}

def main():
    if len(sys.argv) < 2:
        print(json.dumps({"error": "Expected one JSON argument"}))
        return

    try:
        payload = json.loads(sys.argv[1])
    except Exception as e:
        print(json.dumps({"error": f"Bad JSON argument: {e}"}))
        return

    model, err = load_model()
    if err:
        print(json.dumps(err))
        return

    feature_names = get_feature_names(model)
    X, err = vector_from_payload(payload, feature_names)
    if err:
        print(json.dumps(err))
        return

    try:
        pred = model.predict(X)[0]
        out = {
            "crop": str(pred),
            "using": feature_names,  # expose which features were used
        }

        # Include top-N probabilities if supported
        if hasattr(model, "predict_proba"):
            proba = model.predict_proba(X)[0]
            classes = getattr(model, "classes_", None)
            if classes is not None:
                # sort by probability desc and take top 5
                pairs = sorted(
                    zip(classes, proba),
                    key=lambda x: float(x[1]),
                    reverse=True
                )[:5]
                # return objects the frontend expects
                out["top"] = [
                    {"label": str(c), "prob": float(p)} for c, p in pairs
                ]

        print(json.dumps(out))
    except Exception as e:
        print(json.dumps({"error": f"Prediction failed: {e}"}))

if __name__ == "__main__":
    main()
