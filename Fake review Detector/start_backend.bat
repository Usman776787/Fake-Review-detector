@echo off
title ReviewGuard AI — Backend
color 0A
echo ================================================
echo   ReviewGuard AI v5.0 — Backend Starter
echo ================================================
echo.

REM Check Python
python --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python not found. Install from https://python.org
    pause
    exit /b 1
)

REM Install dependencies
echo [1/3] Installing dependencies...
pip install fastapi "uvicorn[standard]" scikit-learn pandas joblib reportlab pydantic -q
echo.

REM Train models if .pkl files missing
if not exist model_lr.pkl (
    echo [2/3] Training ML models (first time only, takes 1-2 min)...
    python train_model.py
) else (
    echo [2/3] Models already trained. Skipping.
)
echo.

REM Start backend
echo [3/3] Starting backend on http://localhost:5000
echo.
echo  Open index.html in your browser.
echo  Then set USE_MOCK = false in app.js to use real ML.
echo.
echo  Press Ctrl+C to stop the server.
echo ================================================
echo.
uvicorn backend:app --reload --port 5000
pause
