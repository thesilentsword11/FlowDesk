from app.database import test_database_connection
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routes.auth import router as auth_router
from app.routes.quotation import router as quotation_router
app = FastAPI(
    title="FlowDesk API",
    description="Lightweight Workflow Automation System for SMEs",
    version="1.0.0"
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://studious-broccoli-gxrvgrxr4w5xcvp7-5173.app.github.dev",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(auth_router)
app.include_router(quotation_router)

@app.get("/")
def home():
    return {
        "message": "Welcome to FlowDesk API",
        "status": "running"
    }


@app.get("/health")
def health_check():
    return {"status": "healthy"}

@app.get("/db-health")
def database_health():
    try:
        result = test_database_connection()
        return {
            "database": "connected",
            "test_result": result
        }
    except Exception as error:
        return {
            "database": "disconnected",
            "error": str(error)
        }