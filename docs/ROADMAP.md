# Roadmap — AgroPerda Visão

Objetivo de longo prazo: reconhecer grãos **diretamente no solo** após o
plantio/colheita, somando a perda não coletada, com um modelo de IA — sem
abrir mão de funcionar offline no campo.

## Fase 1 — Detector clássico ✅ (atual)

Visão computacional em JavaScript puro, no navegador:

- Escala de cinza → limiar de **Otsu** → abertura morfológica → **componentes conexos**.
- Separação de grãos encostados por área mediana (watershed-lite).
- **Gabarito com marcadores**: detecção dos 4 cantos, correção de perspectiva
  (homografia) e recorte do interior, ignorando borda/sombra do papel.
- Correção manual por toque.

Código: `frontend/js/core/` e `frontend/js/services/detector.js`.

## Fase 2 — Dataset (auto-rotulagem)

- Botão **"Exportar rótulos"** salva imagem (PNG) + centróides + contagem +
  cultura/PMS em JSON (`frontend/js/services/exporter.js`).
- O detector clássico vira **auto-rotulador**: gera rótulos aproximados que o
  operador só revisa — barateando muito a coleta de dados.

## Fase 3 — Coleta em campo

- Aplicar as mesmas ferramentas a fotos de gabarito **sobre o solo** (caso
  difícil: palha, sombra, cor parecida com o grão).
- Montar um conjunto de treino real e variado (culturas, iluminação, solos).

## Fase 4 — Treino do modelo

- Modelo leve de detecção: **YOLO11-n / YOLOv8-n** (Ultralytics), em Python.
- Uma classe por cultura ou classe única "grão" + o PMS entra no cálculo.
- Exportar para **ONNX** / **TF.js** para inferência leve.

## Fase 5 — Integração

Dois caminhos (decisão adiada; o contrato da API já está pronto no `backend/`):

- **No navegador** (TensorFlow.js / onnxruntime-web): mantém a PWA offline,
  limita o tamanho do modelo. Ideal para campo sem internet.
- **Backend** (`backend/`, FastAPI): modelo maior/mais preciso, exige internet
  e hospedagem. Implementar `GrainDetector._detect_with_model`.

Em ambos os casos a saída (contagem/centróides) entra na **mesma** função de
cálculo de perda — PMS por cultura e fórmulas permanecem inalterados.

## Calibração e qualidade (contínuo)

- Parâmetros centralizados em `frontend/js/config/deteccao.js` (tolerâncias,
  margem de borda, separação de grãos).
- Validar contagem automática contra contagem manual em campo e ajustar.
