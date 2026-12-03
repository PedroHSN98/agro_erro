# AgroPerda — Backend (API)

Serviço FastAPI de apoio ao app. **Estado atual: stub.** A detecção de
grãos roda hoje no frontend (visão computacional clássica, offline). Este
backend existe para receber o modelo de IA treinado nas Fases 4/5 do
[roadmap](../docs/ROADMAP.md) sem precisar reescrever o contrato da API.

## Rodar localmente

```bash
cd backend
python -m venv .venv
# Windows:  .venv\Scripts\activate
# Linux/Mac: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 18080
```

- Healthcheck: http://localhost:18080/health
- Docs (Swagger): http://localhost:18080/docs

## Endpoints

| Método | Rota             | Descrição                                            |
| ------ | ---------------- | ---------------------------------------------------- |
| GET    | `/health`        | Status e se há modelo carregado                      |
| POST   | `/api/v1/detect` | Recebe uma imagem e devolve contagem/centróides (stub) |

## Estrutura

```
backend/
├── app/
│   ├── main.py            # criação do app + CORS + /health
│   ├── config.py          # settings via .env (pydantic-settings)
│   ├── schemas.py         # modelos de entrada/saída
│   ├── routers/
│   │   └── detection.py   # POST /api/v1/detect
│   └── services/
│       └── detector.py    # GrainDetector (stub; ponto de entrada do modelo)
├── requirements.txt
└── .env.example
```

## Próximo passo (Fase 5)

Implementar `GrainDetector._detect_with_model` carregando um modelo
YOLO/ONNX a partir de `MODEL_PATH`, e devolver os grãos detectados no
mesmo formato de `DetectResponse`.
