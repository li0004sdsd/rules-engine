from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import engine, Base
import models
from routers import auth, rules, evaluate, logs, analytics

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Marketing Automation Rules Engine", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
app.include_router(rules.router, prefix="/api", tags=["rules"])
app.include_router(evaluate.router, prefix="/api", tags=["evaluate"])
app.include_router(logs.router, prefix="/api", tags=["logs"])
app.include_router(analytics.router, prefix="/api", tags=["analytics"])


@app.get("/")
def root():
    return {"message": "Marketing Automation Rules Engine API", "version": "1.0.0"}
