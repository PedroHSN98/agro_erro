"""
Serviço de detecção de grãos (backend).

STUB — Fase 5 do roadmap. Hoje apenas valida a imagem e devolve uma
resposta vazia, deixando o contrato da API pronto. Quando o modelo
treinado (YOLO/ONNX) existir, basta implementar `_detect_with_model`
e carregar os pesos em `MODEL_PATH`.
"""
from __future__ import annotations

from app.config import get_settings
from app.schemas import DetectResponse


class GrainDetector:
    def __init__(self) -> None:
        self._settings = get_settings()
        self._model = None
        # TODO (Fase 5): carregar o modelo se MODEL_PATH estiver definido.
        # if self._settings.model_path:
        #     self._model = carregar_modelo(self._settings.model_path)

    @property
    def model_loaded(self) -> bool:
        return self._model is not None

    def detect(self, image_bytes: bytes) -> DetectResponse:
        if not image_bytes:
            raise ValueError("Imagem vazia.")
        if self._model is not None:
            return self._detect_with_model(image_bytes)
        return self._detect_stub(image_bytes)

    def _detect_stub(self, image_bytes: bytes) -> DetectResponse:
        # Placeholder: o frontend continua fazendo a detecção clássica.
        return DetectResponse(graos=0, pontos=[], engine="stub", largura=0, altura=0)

    def _detect_with_model(self, image_bytes: bytes) -> DetectResponse:  # pragma: no cover
        raise NotImplementedError("Inferência do modelo será implementada na Fase 5.")


_detector: GrainDetector | None = None


def get_detector() -> GrainDetector:
    global _detector
    if _detector is None:
        _detector = GrainDetector()
    return _detector
