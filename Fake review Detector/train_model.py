"""
ReviewGuard AI — Enhanced Model Trainer v3.0
=============================================
Trains 3 classifiers: Logistic Regression, Naive Bayes, Random Forest
Saves metrics to SQLite database.
Run:  python train_model.py
"""
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.naive_bayes import MultinomialNB
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, classification_report
import joblib, os, sys, sqlite3
from datetime import datetime

DATASET_FILE = "dataset.csv"
TEXT_COL = "text_"
LABEL_COL = "label"
DB_PATH = "reviewguard.db"
LABEL_MAP = {"or":1,"cg":0,"fake":1,"genuine":0,"1":1,"0":0}

def save_metrics(name, acc, prec, rec, f1):
    conn = sqlite3.connect(DB_PATH)
    conn.execute("""CREATE TABLE IF NOT EXISTS classifier_metrics (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        accuracy REAL, precision_score REAL, recall REAL, f1_score REAL, trained_at TEXT)""")
    conn.execute("""INSERT INTO classifier_metrics(name,accuracy,precision_score,recall,f1_score,trained_at)
        VALUES(?,?,?,?,?,?) ON CONFLICT(name) DO UPDATE SET accuracy=excluded.accuracy,
        precision_score=excluded.precision_score,recall=excluded.recall,
        f1_score=excluded.f1_score,trained_at=excluded.trained_at""",
        (name,round(acc*100,2),round(prec*100,2),round(rec*100,2),round(f1*100,2),datetime.now().isoformat()))
    conn.commit(); conn.close()

def show(name, y_test, y_pred):
    acc=accuracy_score(y_test,y_pred); prec=precision_score(y_test,y_pred,zero_division=0)
    rec=recall_score(y_test,y_pred,zero_division=0); f1=f1_score(y_test,y_pred,zero_division=0)
    print(f"\n{'─'*50}\n  {name}\n{'─'*50}")
    print(f"  Accuracy:{acc*100:.2f}%  Precision:{prec*100:.2f}%  Recall:{rec*100:.2f}%  F1:{f1*100:.2f}%")
    print(classification_report(y_test,y_pred,target_names=["GENUINE","FAKE"]))
    save_metrics(name,acc,prec,rec,f1)
    return acc,prec,rec,f1

def main():
    if not os.path.exists(DATASET_FILE): print(f"❌ {DATASET_FILE} not found"); sys.exit(1)
    print(f"📂 Loading {DATASET_FILE}...")
    df = pd.read_csv(DATASET_FILE)
    df = df[[TEXT_COL,LABEL_COL]].dropna()
    df["lm"] = df[LABEL_COL].astype(str).str.strip().str.lower().map(LABEL_MAP)
    df = df.dropna(subset=["lm"]); df["lm"] = df["lm"].astype(int)
    print(f"   Rows:{len(df):,}  FAKE:{df['lm'].sum():,}  GENUINE:{(df['lm']==0).sum():,}")
    X_train,X_test,y_train,y_test = train_test_split(df[TEXT_COL],df["lm"],test_size=0.2,random_state=42,stratify=df["lm"])
    print(f"   Train:{len(X_train):,}  Test:{len(X_test):,}")
    print("🔢 Vectorising...")
    vec = TfidfVectorizer(max_features=15000,ngram_range=(1,2),sublinear_tf=True,min_df=2)
    Xtr=vec.fit_transform(X_train); Xte=vec.transform(X_test)
    results = {}
    for name,clf in [("Logistic Regression",LogisticRegression(max_iter=1000,C=1.0,solver="lbfgs")),
                     ("Naive Bayes",MultinomialNB(alpha=0.1)),
                     ("Random Forest",RandomForestClassifier(n_estimators=100,random_state=42,n_jobs=-1,max_depth=20))]:
        print(f"🤖 Training {name}...")
        clf.fit(Xtr,y_train)
        r=show(name,y_test,clf.predict(Xte)); results[name]=r
        fname=f"model_{'lr' if 'Logistic' in name else 'nb' if 'Bayes' in name else 'rf'}.pkl"
        joblib.dump(clf,fname); print(f"  ✅ Saved {fname}")
    joblib.dump(vec,"vectorizer.pkl"); print("  ✅ Saved vectorizer.pkl")
    print(f"\n{'═'*50}\n  COMPARISON\n{'═'*50}")
    best=max(results,key=lambda k:results[k][0])
    for n,(acc,prec,rec,f1) in results.items():
        print(f"  {'⭐' if n==best else '  '} {n:<22} Acc:{acc*100:.1f}% F1:{f1*100:.1f}%")
    print(f"\n✅ Best: {best}")
    print("▶ uvicorn backend:app --reload --port 5000\n")

if __name__=="__main__": main()
