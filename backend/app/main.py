from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .database import Base, engine
from .models import User, Rule, ExecutionLog
from .routers import auth_router, rules_router, evaluate_router, logs_router, analytics_router

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Marketing Automation Rules Engine", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3039", "http://127.0.0.1:3039"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(rules_router)
app.include_router(evaluate_router)
app.include_router(logs_router)
app.include_router(analytics_router)


@app.get("/api/health")
def health():
    return {"status": "ok"}
