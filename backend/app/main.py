"""Aplicação FastAPI do AgroPerda."""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app import __version__
from app.config import get_settings
from app.routers import detection
from app.schemas import HealthResponse
from app.services.detector import get_detector

settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    version=__version__,
    description="API de apoio ao AgroPerda Visão (detecção de grãos — Fase 5 do roadmap).",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(detection.router)


@app.get("/health", response_model=HealthResponse, tags=["infra"])
def health() -> HealthResponse:
    return HealthResponse(
        status="ok",
        versao=__version__,
        model_loaded=get_detector().model_loaded,
    )
