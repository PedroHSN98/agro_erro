# 🌱 AgroPerda Visão

PWA para **estimar a perda de grãos na colheita** a partir de uma foto.
O usuário fotografa um gabarito (quadro de área conhecida) com os grãos
perdidos, o app **detecta e conta os grãos** automaticamente (visão
computacional no próprio navegador) e calcula a perda em **kg/ha, sacas e %**
usando o **PMS (peso de mil sementes)** de cada cultura.

Funciona **offline** e é instalável no celular (PWA). A detecção não depende
de internet nem de servidor — roda 100% no cliente.

## Instalação (passo a passo)

Pré-requisitos: **Git** e **Python 3** instalados (`python --version` deve
mostrar 3.x). Nada mais — o frontend não tem build, não usa `npm`.

1. **Clone o repositório:**
   ```bash
   git clone https://github.com/PedroHSN98/agro_erro.git
   cd agro_erro
   ```
2. **Rode o frontend** (é só isso que é necessário no dia a dia):
   ```bash
   cd frontend
   python -m http.server 8080
   ```
3. Abra **http://localhost:8080/index.html** no navegador.

Pronto — é o suficiente para usar o app. O **backend** (seção abaixo) é
opcional e só importa quando houver um modelo de IA treinado (Fase 5 do
roadmap); hoje ele é um stub e o app funciona sem ele.

> ⚠️ **Atualizou o código e o navegador não aplicou a mudança?** Alguns
> navegadores guardam os arquivos `.js` em cache de forma agressiva. Dê um
> hard refresh (`Ctrl+Shift+R`) ou, se persistir, feche a aba, pare o
> servidor (`Ctrl+C` no terminal) e suba de novo numa porta diferente
> (`python -m http.server 8081`, por exemplo) — isso força o navegador a
> buscar tudo de novo.

## Estrutura do projeto

```
agroperda-app/
├── frontend/              # PWA (HTML + CSS + JS ES Modules, sem build)
│   ├── index.html
│   ├── manifest.json
│   ├── sw.js              # service worker (cache offline)
│   ├── css/styles.css
│   └── js/
│       ├── main.js        # entrypoint
│       ├── config/        # catálogo de culturas + parâmetros do pipeline
│       ├── core/          # visão computacional pura (imagem, blobs, marcadores, perspectiva)
│       ├── services/      # detector, cálculos agronômicos, exportação
│       ├── ui/            # DOM, canvas, controles, estado
│       └── utils/         # formatação pt-BR
├── backend/               # API FastAPI (stub p/ IA futura — ver backend/README.md)
├── docs/
│   └── ROADMAP.md         # evolução até o reconhecimento em solo (IA)
└── README.md
```

A arquitetura separa **visão computacional pura** (`core/`, sem DOM, testável),
**regras de negócio** (`services/`) e **interface** (`ui/`). Trocar o detector
clássico por um modelo de IA no futuro não exige mexer na UI.

## Como rodar (frontend)

Resumo rápido — veja a seção **Instalação** acima para o passo a passo
completo. Precisa ser servido por HTTP (o service worker e os ES Modules
não funcionam via `file://`):

```bash
cd frontend
python -m http.server 8080
```

Abra **http://localhost:8080/index.html**.

> Na primeira carga é preciso internet (Tailwind e o ícone vêm de CDN).
> Depois o app funciona offline.

### Testar no celular (mesma rede Wi-Fi)

1. Descubra o IP do PC (`ipconfig` no Windows).
2. No celular acesse `http://SEU_IP:8080/index.html` e use
   "Adicionar à tela inicial" para instalar como app.

## Como usar

1. Escolha a **cultura** (preenche PMS e produtividade) e o **tamanho do gabarito**.
2. **Tire/Envie uma foto** do interior do gabarito (ou use a **Foto de Exemplo**).
3. (Opcional) Ligue **"Gabarito com marcadores"** e coloque 4 marcadores
   coloridos nos cantos — o app recorta e corrige a perspectiva automaticamente.
4. Ajuste o **Modo de fundo** (folha branca × solo) e a **Sensibilidade**.
5. Clique **"✨ Detectar Grãos"**. Corrija tocando na imagem se precisar.
6. Veja a perda calculada e use **"+ Somar ao Talhão"** para a média de vários pontos.

## Backend (opcional, futuro)

API FastAPI em `backend/` — hoje é um **stub**. Ela entra em cena na Fase 5
do roadmap, quando houver um modelo de IA treinado para reconhecer grãos no
solo. Instruções em [`backend/README.md`](backend/README.md).

## Roadmap

Veja [`docs/ROADMAP.md`](docs/ROADMAP.md) — do detector clássico atual até o
treino de um modelo (YOLO/ONNX) para reconhecer grãos diretamente no solo.
