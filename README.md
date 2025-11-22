# Cache Strategy API - TCC

## 🎯 Objetivo

Comparar empiricamente diferentes estratégias de cache em APIs REST, coletando dados quantitativos para fornecer diretrizes práticas baseadas em evidências.

## 📊 Estratégias Testadas

1. **NONE** - Baseline (sem cache)
2. **MEMORY** - Cache em memória simples
3. **LRU** - Least Recently Used (evicção inteligente)
4. **REDIS** - Cache distribuído
5. **HTTP** - HTTP Headers (Cache-Control)

## 🚀 Quick Start

### 1. Subir Docker
```bash
npm run docker:up
```

### 2. Seed Database (200.000 produtos)
```bash
npm run seed
```

### 3. Iniciar API
```bash
npm run dev
```

### 4. Rodar Testes
```bash
# Teste individual
npm run test:pareto

# Todos os testes
npm run test:all
```

## 📁 Estrutura do Projeto
```
cache-api-tcc-v2/
├── src/
│   ├── cache/strategies/    # 5 estratégias de cache
│   ├── models/               # Product model
│   ├── routes/               # API routes
│   └── server.ts             # Express app
├── scripts/
│   ├── seed/                 # Gerador de 200k produtos
│   ├── load-tests/           # 7 cenários Artillery
│   └── analysis/             # Scripts Python de análise
└── docker-compose.yml        # PostgreSQL + Redis + Prometheus
```

## 🧪 Experimentos

### Experimento 1: Baseline
- **Objetivo**: Medir performance sem cache
- **Comando**: `npm run test:baseline`

### Experimento 2: Distribuição Uniforme
- **Objetivo**: Todos produtos igualmente acessados
- **Comando**: `npm run test:uniform`

### Experimento 3: Pareto 80/20 ⭐
- **Objetivo**: Padrão realista (20% produtos = 80% acessos)
- **Comando**: `npm run test:pareto`

### Experimento 4: Cache Cheio (Evicção)
- **Objetivo**: Testar comportamento quando cache atinge limite
- **Comando**: `npm run test:eviction`

### Experimento 5: TTL (Expiração)
- **Objetivo**: Impacto da expiração no hit rate
- **Comando**: `npm run test:ttl`

### Experimento 6: Payloads Variados
- **Objetivo**: Comparar performance com diferentes tamanhos
- **Comando**: `npm run test:payload`

### Experimento 7: Resiliência
- **Objetivo**: Comportamento quando Redis cai
- **Comando**: `npm run test:resilience`

## 📈 Métricas Coletadas

- **Latência**: Média, Mediana, P95, P99
- **Hit Rate**: % de acertos no cache
- **Throughput**: Requisições por segundo
- **Memória**: Uso de RAM (MB)


## 📝 Configuração

Edite `.env`:
```bash
TOTAL_PRODUCTS=200000      # Total de produtos
CACHE_MAX_SIZE=50          # Tamanho do cache
CACHE_TTL_SECONDS=300      # TTL padrão (5 min)
```

## 🔗 Endpoints

- `GET /health` - Status da API
- `GET /products` - Listar produtos
- `GET /products/:id` - Buscar produto
- `GET /products/category/:cat` - Por categoria
- `GET /products/top/expensive` - Top 10 caros
- `POST /cache/strategy` - Trocar estratégia
- `GET /cache/stats` - Estatísticas
- `DELETE /cache` - Limpar cache
- `GET /metrics` - Prometheus metrics

## 👤 Autor

**Kevellyn** - TCC Engenharia e Arquitetura de Software

## 📄 Licença

MIT
