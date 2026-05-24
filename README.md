# ◈ ReviewGuard AI — Fake Review Detection System

<p align="center">
  <img src="https://img.shields.io/badge/Version-5.0%20MySQL-purple?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Python-3.10+-blue?style=for-the-badge&logo=python" />
  <img src="https://img.shields.io/badge/FastAPI-0.111+-green?style=for-the-badge&logo=fastapi" />
  <img src="https://img.shields.io/badge/scikit--learn-1.4+-orange?style=for-the-badge&logo=scikitlearn" />
  <img src="https://img.shields.io/badge/MySQL-8.0+-blue?style=for-the-badge&logo=mysql" />
</p>

> **ReviewGuard AI v5** is a machine learning–powered fake review detection system. It classifies product or service reviews as **FAKE** or **GENUINE** in real-time using three trained ML classifiers, stores all predictions in MySQL, and provides a full analytics dashboard with PDF report export.

---

## ✨ Features

| Feature | Description |
|---|---|
| 🔍 **Real-Time Detection** | Classify any review instantly as FAKE or GENUINE |
| 🤖 **3 ML Classifiers** | Logistic Regression, Naive Bayes, Random Forest |
| 📊 **Analytics Dashboard** | Charts comparing classifier performance |
| 🗄️ **MySQL Storage** | All predictions saved persistently |
| 📄 **PDF Report Export** | Full analysis reports with tables & stats |
| 🏷️ **Category Tagging** | Tag reviews by product/service category |
| 🎭 **Mock Mode** | Demo mode — works without a backend |
| 🔐 **API Key Auth** | Bearer token authentication on write endpoints |

---

## 📁 Project Structure

```
reviewguard-v5-mysql/
├── index.html                  ← Main frontend (open in browser)
├── style.css                   ← All UI styles
├── app.js                      ← Frontend logic & API integration
├── backend.py                  ← FastAPI backend (Python + MySQL)
├── train_model.py              ← ML model trainer (3 classifiers)
├── migrate_sqlite_to_mysql.py  ← Migration script from SQLite to MySQL
├── requirements.txt            ← Python dependencies
├── start_backend.bat           ← Windows one-click launcher
└── favicon.ico                 ← App icon
```

> **Note:** Pre-trained `.pkl` model files (`model_lr.pkl`, `model_nb.pkl`, `model_rf.pkl`, `vectorizer.pkl`) are generated after running `train_model.py`.

---

## 🚀 Quick Start

### Prerequisites

- Python 3.10+
- MySQL 8.0+
- A modern web browser

---

### Step 1 — MySQL Setup

Open MySQL and run the following:

```sql
CREATE DATABASE reviewguard;
CREATE USER 'rg_user'@'localhost' IDENTIFIED BY 'your_password';
GRANT ALL ON reviewguard.* TO 'rg_user'@'localhost';
FLUSH PRIVILEGES;
```

---

### Step 2 — Update Credentials

Edit `backend.py` and `train_model.py` — update `DB_CONFIG`:

```python
DB_CONFIG = {
    "host":     "localhost",
    "port":     3306,
    "user":     "rg_user",
    "password": "your_actual_password",   # ← change this
    "database": "reviewguard",
    "charset":  "utf8mb4",
}
```

Also update `API_KEY` in `backend.py` and `app.js` before going to production:

```python
# backend.py
API_KEY = "your_secure_key_here"
```

```javascript
// app.js
const API_KEY = "your_secure_key_here";
```

---

### Step 3 — Install Dependencies

```bash
pip install -r requirements.txt
```

**Dependencies:**
```
fastapi>=0.111.0
uvicorn[standard]>=0.29.0
scikit-learn>=1.4.0
pandas>=2.2.0
numpy>=1.26.0
joblib>=1.4.0
reportlab>=4.1.0
PyMySQL>=1.1.0
```

---

### Step 4 — Train the Models *(Required for real ML)*

Prepare your dataset as `dataset.csv` with these columns:

| Column | Description |
|---|---|
| `text_` | The review text |
| `label` | `1` = Fake, `0` = Genuine (or `or`/`cg`, `fake`/`genuine`) |

Then run:

```bash
python train_model.py
```

This trains all 3 classifiers, saves `.pkl` files, and writes metrics to MySQL.

> **No dataset?** The system runs in **Mock Mode** automatically — no `.pkl` files needed for demos.

---

### Step 5 — Start the Backend

**Windows (one-click):**
Double-click `start_backend.bat`

**Any OS:**
```bash
uvicorn backend:app --reload --port 5000
```

API will be live at → `http://localhost:5000`

---

### Step 6 — Open the Frontend

Open `index.html` directly in your browser.

To switch from demo mode to real ML predictions, edit `app.js`:

```javascript
const USE_MOCK = false;  // ← change from true to false
```

---

## 🔌 API Reference

**Base URL:** `http://localhost:5000`

**Authentication:** Write endpoints require the header:
```
Authorization: Bearer rg_demo_key_change_me
```

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/` | ❌ | API info & loaded models |
| `GET` | `/api/health` | ❌ | Backend + DB status |
| `POST` | `/api/detect` | ✅ | Analyze a review |
| `GET` | `/api/predictions` | ❌ | Fetch all predictions |
| `GET` | `/api/stats` | ❌ | Aggregate statistics |
| `GET` | `/api/classifiers` | ❌ | Classifier performance metrics |
| `GET` | `/api/report/pdf` | ✅ | Download full PDF report |
| `DELETE` | `/api/predictions/{id}` | ✅ | Delete one prediction |
| `DELETE` | `/api/predictions` | ✅ | Clear all predictions |

### Example — Analyze a Review

```bash
curl -X POST http://localhost:5000/api/detect \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer rg_demo_key_change_me" \
  -d '{
    "review": "AMAZING!!! Best product EVER I love it so much amazing!!!",
    "classifier": "Logistic Regression",
    "category": "Electronics"
  }'
```

**Response:**
```json
{
  "label": "FAKE",
  "confidence": 0.91,
  "flags": ["Excessive punctuation", "Generic superlatives", "Very short review"],
  "latency_ms": 8,
  "classifier": "Logistic Regression",
  "saved_id": 42
}
```

---

## 📊 Classifier Performance

| Classifier | Accuracy | Precision | Recall | F1 Score |
|---|---|---|---|---|
| ⭐ Logistic Regression | 93.5% | 92.6% | 94.6% | 93.6% |
| Random Forest | 91.7% | 90.3% | 93.2% | 91.7% |
| Naive Bayes | 89.2% | 87.8% | 91.1% | 89.4% |

> Results vary depending on your training dataset.

---

## 🗄️ Database Schema

Two tables are auto-created on first backend start:

**`predictions`**
| Column | Type | Description |
|---|---|---|
| `id` | INT (PK) | Auto-increment ID |
| `review_text` | TEXT | The analyzed review |
| `label` | VARCHAR(10) | `FAKE` or `GENUINE` |
| `confidence` | FLOAT | Prediction confidence (0–1) |
| `flags` | TEXT | JSON list of detected signals |
| `classifier` | VARCHAR(60) | Classifier used |
| `latency_ms` | INT | Response time in ms |
| `category` | VARCHAR(60) | Product/service category |
| `created_at` | VARCHAR(30) | ISO timestamp |

**`classifier_metrics`**
| Column | Type | Description |
|---|---|---|
| `id` | INT (PK) | Auto-increment ID |
| `name` | VARCHAR(60) | Classifier name (unique) |
| `accuracy` | FLOAT | Accuracy % |
| `precision_score` | FLOAT | Precision % |
| `recall` | FLOAT | Recall % |
| `f1_score` | FLOAT | F1 score % |
| `trained_at` | VARCHAR(30) | Training timestamp |

---

## 🎭 Mock Mode — How It Works

When no `.pkl` models are found, the system uses a rule-based mock detector:

| Signal | Score Added |
|---|---|
| Excessive `!` (more than 5) | +0.25 |
| More than 20% uppercase characters | +0.20 |
| Repetitive phrasing (`word word word`) | +0.25 |
| More than 3 generic superlatives | +0.20 |
| Review shorter than 20 words | +0.15 |
| Very simple vocabulary | +0.10 |

A total score above **0.30** → classified as **FAKE**.

---

## ⚙️ Configuration Reference

| File | Key Settings |
|---|---|
| `backend.py` | `DB_CONFIG`, `API_KEY` |
| `app.js` | `API_BASE`, `API_KEY`, `USE_MOCK` |
| `train_model.py` | `DATASET_FILE`, `TEXT_COL`, `LABEL_COL`, `LABEL_MAP`, `DB_CONFIG` |

---

## 🔄 Migrating from SQLite

If you have an older SQLite version of ReviewGuard, migrate your data with:

```bash
python migrate_sqlite_to_mysql.py
```

Make sure `DB_CONFIG` in the migration script matches your MySQL credentials.

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | HTML5, CSS3, Vanilla JavaScript, Chart.js |
| **Backend** | Python, FastAPI, Uvicorn |
| **ML** | scikit-learn — TF-IDF + Logistic Regression / Naive Bayes / Random Forest |
| **Database** | MySQL 8.0+ via PyMySQL |
| **Reports** | ReportLab (PDF generation) |

---

## 📥 Recommended Datasets

| Source | Link |
|---|---|
| Fake Reviews Dataset (Kaggle) | https://www.kaggle.com/datasets/mexwell/fake-reviews-dataset |
| Amazon Reviews (HuggingFace) | https://huggingface.co/datasets/McAuley-Lab/Amazon-Reviews-2023 |
| Yelp Review Dataset | https://www.yelp.com/dataset |

After downloading, set the correct column names in `train_model.py`:

```python
DATASET_FILE = "your_dataset.csv"
TEXT_COL     = "text_"    # column with review text
LABEL_COL    = "label"    # column with 0/1 or fake/genuine labels
```

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Commit your changes: `git commit -m "Add your feature"`
4. Push to your branch and open a Pull Request

---

## 📄 License

This project is licensed under the **MIT License**.

---

<p align="center"><i>ReviewGuard AI — Protecting consumers with machine learning. ◈</i></p>
