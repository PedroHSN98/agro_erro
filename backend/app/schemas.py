"""Modelos de entrada/saída da API (Pydantic)."""
from pydantic import BaseModel, Field


class Ponto(BaseModel):
    x: float
    y: float


class DetectResponse(BaseModel):
    """Resposta da detecção: contagem + centróides dos grãos."""

    graos: int = Field(..., description="Quantidade de grãos detectados")
    pontos: list[Ponto] = Field(default_factory=list)
    engine: str = Field(..., description="Motor usado: 'stub' ou 'model'")
    largura: int
    altura: int


class HealthResponse(BaseModel):
    status: str
    versao: str
    model_loaded: bool
