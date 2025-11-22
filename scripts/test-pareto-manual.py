#!/usr/bin/env python3
import requests
import random
import time
from collections import Counter

API_URL = "http://localhost:3000"

# 100 produtos populares (fixos)
HOT_PRODUCTS = [
    1, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50,
    100, 150, 200, 250, 300, 350, 400, 450, 500,
    1000, 1500, 2000, 2500, 3000, 3500, 4000, 4500, 5000,
    6000, 7000, 8000, 9000, 10000, 11000, 12000, 13000, 14000, 15000,
    16000, 17000, 18000, 19000, 20000, 21000, 22000, 23000, 24000, 25000,
    26000, 27000, 28000, 29000, 30000, 31000, 32000, 33000, 34000, 35000,
    36000, 37000, 38000, 39000, 40000
]

def test_strategy(strategy_name):
    print(f"\n{'='*60}")
    print(f"🧪 TESTANDO: {strategy_name.upper()}")
    print(f"{'='*60}")
    
    # Trocar estratégia
    resp = requests.post(f"{API_URL}/cache/strategy", json={"strategy": strategy_name})
    print(f"✅ Estratégia alterada: {resp.json()}")
    
    # Limpar cache
    requests.delete(f"{API_URL}/cache")
    print(f"🧹 Cache limpo")
    
    # Fazer 3000 requisições (Pareto 80/20)
    latencies = []
    products_accessed = []
    
    print(f"🚀 Fazendo 3000 requisições...")
    
    for i in range(3000):
        # 80% hot, 20% cold
        if random.random() < 0.8:
            product_id = random.choice(HOT_PRODUCTS)
        else:
            product_id = random.randint(40001, 200000)
        
        products_accessed.append(product_id)
        
        start = time.time()
        resp = requests.get(f"{API_URL}/products/{product_id}")
        latency = (time.time() - start) * 1000
        latencies.append(latency)
        
        if (i + 1) % 500 == 0:
            print(f"  ✅ {i + 1}/3000 requisições...")
    
    # Coletar stats
    stats = requests.get(f"{API_URL}/cache/stats").json()
    strategy_stats = stats.get(strategy_name, {})
    
    # Análise
    print(f"\n📊 RESULTADOS:")
    print(f"  Hit Rate: {strategy_stats.get('hitRate', 0)}%")
    print(f"  Hits: {strategy_stats.get('hits', 0)}")
    print(f"  Misses: {strategy_stats.get('misses', 0)}")
    print(f"  Latência Média: {sum(latencies)/len(latencies):.2f}ms")
    print(f"  Latência P95: {sorted(latencies)[int(len(latencies)*0.95)]:.2f}ms")
    print(f"  Produtos únicos acessados: {len(set(products_accessed))}")
    
    # Produtos mais acessados
    most_common = Counter(products_accessed).most_common(10)
    print(f"\n🔥 Top 10 produtos mais acessados:")
    for prod, count in most_common:
        print(f"     Produto {prod}: {count} vezes")

def main():
    print("╔════════════════════════════════════════════╗")
    print("║  TESTE MANUAL PARETO 80/20                ║")
    print("║  Sem Artillery - Controle total           ║")
    print("╚════════════════════════════════════════════╝")
    
    strategies = ['lru', 'memory', 'redis', 'http']
    
    for strategy in strategies:
        test_strategy(strategy)
        time.sleep(2)
    
    print("\n" + "="*60)
    print("✅ TODOS OS TESTES CONCLUÍDOS!")
    print("="*60)

if __name__ == '__main__':
    main()
