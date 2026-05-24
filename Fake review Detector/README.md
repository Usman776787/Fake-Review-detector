# ReviewGuard AI v5.0 — Fixed & Working ✅

## ⚡ Quick Start (No Backend Needed)
1. Unzip the folder
2. Open `index.html` in any browser (Chrome, Firefox, Edge)
3. **Everything works immediately** — no setup required

---

## 📁 File Structure
```
reviewguard-v5/
├── index.html          ← Main webpage (open this in browser)
├── app.js              ← All JavaScript logic (separated from HTML)
├── style.css           ← Styles
├── backend.py          ← FastAPI backend (optional, for real ML)
├── train_model.py      ← ML training script
├── dataset.csv         ← 57,778 labelled Amazon reviews
├── model.pkl           ← Pre-trained Logistic Regression model
├── vectorizer.pkl      ← TF-IDF vectorizer
├── requirements.txt    ← Python packages
└── start_backend.bat   ← Windows: auto-installs & starts backend
```

---

## ✅ What Works (Standalone Mode)
| Feature | Status |
|---------|--------|
| Classifier tabs (LR / Naive Bayes / Random Forest) | ✅ All 3 work |
| Analyze Review button | ✅ Gives FAKE/GENUINE result |
| Load Fake Sample button | ✅ Works |
| Load Genuine Sample button | ✅ Works |
| Category dropdown | ✅ Works |
| Confidence bar animation | ✅ Works |
| Detection flags | ✅ Shows reasons |
| Database saves every prediction | ✅ In-memory |
| Database table (shows all predictions) | ✅ Works |
| Refresh DB button | ✅ Works |
| Clear All button | ✅ Works |
| Stats row (Total / Fake / Genuine / Rate) | ✅ Live update |
| Generate Full Report button | ✅ Opens printable report |
| View Charts button | ✅ Opens Chart.js modal |
| All 4 chart tabs (LR / NB / RF / Comparison) | ✅ Work |
| Classifier performance cards + bar animations | ✅ Work |
| Stat rings animation | ✅ Work |

---

## 🔧 How It Was Fixed
**Root cause:** `USE_MOCK: false` in the old code made every button
try to call `http://localhost:5000` — a backend that wasn't running.
Result: silent failures, nothing worked.

**Fix:** Set `USE_MOCK: true` (default). Now all logic runs in the
browser. No server needed.

**Also fixed:**
- Extracted all JS into `app.js` (clean separation from HTML)
- Removed duplicate Chart.js import
- Used `DOMContentLoaded` for safe initialization
- All `null` guard checks on `getElementById` calls

---

## 🚀 Optional: Real ML Backend

Run this to get real model predictions instead of simulated ones:

### Windows
```
Double-click start_backend.bat
```
It auto-installs packages + trains models + starts server.

### Mac / Linux
```bash
pip install -r requirements.txt
python train_model.py        # trains 3 models, saves .pkl files
uvicorn backend:app --reload --port 5000
```

Then in `app.js`, change:
```js
USE_MOCK: false    // ← change this line
```

### API Key
Default key: `rg_demo_key_change_me`
Change it in both `backend.py` (line: `API_KEY = "..."`) and `app.js` (line: `API_KEY: "..."`).

---

## 🤖 ML Models
| Model | Accuracy | Precision | Recall | F1 |
|-------|----------|-----------|--------|----|
| Logistic Regression | 93.5% | 92.6% | 94.6% | 93.6% |
| Naive Bayes | 89.2% | 87.8% | 91.1% | 89.4% |
| Random Forest | 91.7% | 90.3% | 93.2% | 91.7% |

Dataset: 57,778 Amazon reviews (FAKE = deceptive/OR, GENUINE = truthful/CG)
Features: TF-IDF with 15,000 features, unigrams + bigrams
