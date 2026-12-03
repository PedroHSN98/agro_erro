"""Rotas de detecção de grãos."""
from fastapi import APIRouter, File, HTTPException, UploadFile

from app.schemas import DetectResponse
from app.services.detector import get_detector

router = APIRouter(prefix="/api/v1", tags=["detection"])


@router.post("/detect", response_model=DetectResponse)
async def detect(file: UploadFile = File(...)) -> DetectResponse:
    """
    Recebe uma imagem (gabarito/folha) e devolve a contagem de grãos.

    STUB: hoje retorna engine='stub'. A detecção real roda no frontend
    (visão computacional clássica). Quando o modelo for treinado (Fase 5),
    esta rota passa a servir a inferência.
    """
    if file.content_type and not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="O arquivo precisa ser uma imagem.")
    try:
        conteudo = await file.read()
        return get_detector().detect(conteudo)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
