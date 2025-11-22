#!/bin/bash

echo "╔═══════════════════════════════════════════════════════╗"
echo "║  EXECUTANDO TODOS OS TESTES - TCC                     ║"
echo "║  Estratégias: Memory, LRU, Redis, HTTP                ║"
echo "╚═══════════════════════════════════════════════════════╝"
echo ""

# Criar pasta para resultados
mkdir -p results
rm -rf results/*.json results/*_stats.json

# Array de estratégias
strategies=("none" "memory" "lru" "redis" "http")

# Função para trocar estratégia
change_strategy() {
  echo "🔄 Mudando para estratégia: $1"
  curl -s -X POST http://localhost:3000/cache/strategy \
    -H "Content-Type: application/json" \
    -d "{\"strategy\": \"$1\"}" > /dev/null
  sleep 2
}

# Função para limpar cache
clear_cache() {
  echo "🧹 Limpando cache..."
  curl -s -X DELETE http://localhost:3000/cache > /dev/null
  sleep 1
}

# Função para salvar stats
save_stats() {
  local strategy=$1
  local test=$2
  echo "💾 Salvando estatísticas..."
  curl -s http://localhost:3000/cache/stats > results/${strategy}_${test}_stats.json
}

# ============================================================
# EXPERIMENTO 1: BASELINE (Sem Cache)
# ============================================================
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "📊 EXPERIMENTO 1: BASELINE (Sem Cache)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
change_strategy "none"
clear_cache
cd scripts/load-tests
npx artillery run 1-baseline.yml -o ../../results/baseline_none.json
cd ../..
save_stats "none" "baseline"

# ============================================================
# EXPERIMENTO 2: PARETO 80/20 (PRINCIPAL!)
# ============================================================
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "📊 EXPERIMENTO 2: PARETO 80/20 (MAIS IMPORTANTE!)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

for strategy in "${strategies[@]}"; do
  if [ "$strategy" != "none" ]; then
    echo ""
    echo "🔹 Testando: $strategy"
    change_strategy "$strategy"
    clear_cache
    
    cd scripts/load-tests
    npx artillery run 3-pareto.yml -o ../../results/pareto_${strategy}.json
    cd ../..
    
    save_stats "$strategy" "pareto"
  fi
done

# ============================================================
# EXPERIMENTO 3: DISTRIBUIÇÃO UNIFORME
# ============================================================
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "📊 EXPERIMENTO 3: DISTRIBUIÇÃO UNIFORME"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

for strategy in "${strategies[@]}"; do
  if [ "$strategy" != "none" ]; then
    echo ""
    echo "🔹 Testando: $strategy"
    change_strategy "$strategy"
    clear_cache
    
    cd scripts/load-tests
    npx artillery run 2-uniform.yml -o ../../results/uniform_${strategy}.json
    cd ../..
    
    save_stats "$strategy" "uniform"
  fi
done

# ============================================================
# EXPERIMENTO 4: EVICÇÃO (Cache Cheio)
# ============================================================
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "📊 EXPERIMENTO 4: EVICÇÃO (Cache Cheio)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

for strategy in "memory" "lru"; do
  echo ""
  echo "🔹 Testando: $strategy"
  change_strategy "$strategy"
  clear_cache
  
  cd scripts/load-tests
  npx artillery run 4-eviction.yml -o ../../results/eviction_${strategy}.json
  cd ../..
  
  save_stats "$strategy" "eviction"
done

# ============================================================
# RESUMO FINAL
# ============================================================
echo ""
echo "╔═══════════════════════════════════════════════════════╗"
echo "║  ✅ TODOS OS TESTES CONCLUÍDOS!                       ║"
echo "║  📁 Resultados salvos em: ./results/                  ║"
echo "╚═══════════════════════════════════════════════════════╝"
echo ""
echo "📊 Total de arquivos gerados:"
ls -1 results/*.json | wc -l
echo ""
echo "🎯 Próximos passos:"
echo "1. Analisar resultados: python3 scripts/analysis/analyze_results.py"
echo "2. Ver gráficos em: results/analysis_output/"
echo "3. Visualizar no Grafana: http://localhost:3001"
