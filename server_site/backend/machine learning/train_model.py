import os
import json
import argparse
import pathlib
import numpy as np
import pandas as pd
from joblib import dump
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.impute import SimpleImputer
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report, accuracy_score

# ---- paths ----
HERE = pathlib.Path(__file__).resolve().parent
DEFAULT_CSV = HERE / "Crop_recommendation.csv"
MODEL_PATH = HERE / "cropPredictionModel.joblib"

# columns we will consider if present in CSV
CANDIDATE_FEATURES = ["N", "P", "K", "temperature", "humidity", "ph", "rainfall"]

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--csv", type=str, default=str(DEFAULT_CSV), help="Path to dataset CSV")
    args = parser.parse_args()

    csv_path = pathlib.Path(args.csv)
    if not csv_path.exists():
        print(f"[ERR] CSV not found at: {csv_path}")
        raise SystemExit(1)

    df = pd.read_csv(csv_path)

    # detect label column
    label_col = None
    for cand in ["label", "crop", "Crop", "Label"]:
        if cand in df.columns:
            label_col = cand
            break
    if label_col is None:
        print("[ERR] Could not find a label column (expected one of: label/crop).")
        raise SystemExit(1)

    # choose only columns that are actually present (NO warnings)
    feature_cols = [c for c in CANDIDATE_FEATURES if c in df.columns]

    if len(feature_cols) == 0:
        print("[ERR] No usable feature columns found in CSV.")
        raise SystemExit(1)

    # keep only selected columns + label
    df = df[feature_cols + [label_col]].copy()

    # ensure numeric features
    for c in feature_cols:
        df[c] = pd.to_numeric(df[c], errors="coerce")

    # drop rows with missing label
    df = df.dropna(subset=[label_col])

    X = df[feature_cols].values
    y = df[label_col].astype(str).values

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    # RF + imputer (handles any missing values gracefully)
    pipe = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="median")),
            ("rf", RandomForestClassifier(
                n_estimators=400,
                random_state=42,
                n_jobs=-1
            ))
        ]
    )

    pipe.fit(X_train, y_train)

    # eval
    y_pred = pipe.predict(X_test)
    acc = accuracy_score(y_test, y_pred)
    print(f"[OK] Holdout accuracy: {acc:.4f}")
    print(classification_report(y_test, y_pred, digits=4))

    # stash feature order inside the pipeline for inference
    pipe.feature_names_ = feature_cols

    # save
    dump(pipe, MODEL_PATH)
    print(f"[OK] Model saved to: {MODEL_PATH}")

if __name__ == "__main__":
    main()
