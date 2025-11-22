#!/usr/bin/env python3
import matplotlib.pyplot as plt
import seaborn as sns
import numpy as np

sns.set_theme(style="whitegrid")

# Dados do teste Python manual (REAIS!)
strategies = ['None', 'Memory', 'LRU', 'Redis', 'HTTP']
hit_rates = [0, 41.47, 45.33, 77.23, 41.03]
latencies_mean = [3.0, 2.75, 2.32, 3.02, 2.47]
latencies_p95 = [5.0, 4.99, 3.77, 5.19, 4.13]

colors = {
    'None': '#95a5a6',
    'Memory': '#3498db',
    'LRU': '#2ecc71',
    'Redis': '#f39c12',
    'HTTP': '#9b59b6'
}

strategy_colors = [colors[s] for s in strategies]

# GRÁFICO 1: HIT RATE
fig, ax = plt.subplots(figsize=(12, 7))
bars = ax.bar(strategies, hit_rates, color=strategy_colors, alpha=0.8, 
              edgecolor='black', linewidth=2)

ax.set_ylabel('Hit Rate (%)', fontweight='bold', fontsize=14)
ax.set_xlabel('Estratégia de Cache', fontweight='bold', fontsize=14)
ax.set_title('Hit Rate por Estratégia - Teste Pareto 80/20\n(3000 requisições, cache de 50 itens)', 
             fontweight='bold', fontsize=16, pad=20)
ax.set_ylim(0, 100)
ax.grid(axis='y', alpha=0.3)

for bar in bars:
    height = bar.get_height()
    ax.text(bar.get_x() + bar.get_width()/2., height + 1,
           f'{height:.1f}%',
           ha='center', va='bottom', fontweight='bold', fontsize=12)

plt.tight_layout()
plt.savefig('results/analysis_output/final_hit_rate.png', dpi=300, bbox_inches='tight')
print("✅ Gráfico 1: final_hit_rate.png")
plt.close()

# GRÁFICO 2: LATÊNCIA
fig, ax = plt.subplots(figsize=(12, 7))

x = np.arange(len(strategies))
width = 0.35

bars1 = ax.bar(x - width/2, latencies_mean, width, label='Média', 
               color=strategy_colors, alpha=0.8, edgecolor='black', linewidth=2)
bars2 = ax.bar(x + width/2, latencies_p95, width, label='P95',
               color=strategy_colors, alpha=0.5, edgecolor='black', linewidth=2)

ax.set_ylabel('Latência (ms)', fontweight='bold', fontsize=14)
ax.set_xlabel('Estratégia de Cache', fontweight='bold', fontsize=14)
ax.set_title('Latência por Estratégia - Teste Pareto 80/20', 
             fontweight='bold', fontsize=16, pad=20)
ax.set_xticks(x)
ax.set_xticklabels(strategies)
ax.legend(fontsize=12, loc='upper left')
ax.grid(axis='y', alpha=0.3)

# Adicionar valores
for bars in [bars1, bars2]:
    for bar in bars:
        height = bar.get_height()
        ax.text(bar.get_x() + bar.get_width()/2., height,
               f'{height:.1f}',
               ha='center', va='bottom', fontsize=9)

plt.tight_layout()
plt.savefig('results/analysis_output/final_latency.png', dpi=300, bbox_inches='tight')
print("✅ Gráfico 2: final_latency.png")
plt.close()

# GRÁFICO 3: COMPARAÇÃO BASELINE VS CACHE
fig, ax = plt.subplots(figsize=(12, 7))

reduction_pct = [(3.0 - lat) / 3.0 * 100 for lat in latencies_mean[1:]]
strategies_cache = strategies[1:]
colors_cache = strategy_colors[1:]

bars = ax.barh(strategies_cache, reduction_pct, color=colors_cache, 
               alpha=0.8, edgecolor='black', linewidth=2)

ax.set_xlabel('Redução de Latência vs. Baseline (%)', fontweight='bold', fontsize=14)
ax.set_ylabel('Estratégia de Cache', fontweight='bold', fontsize=14)
ax.set_title('Ganho de Performance com Cache vs. Baseline (Sem Cache)', 
             fontweight='bold', fontsize=16, pad=20)
ax.grid(axis='x', alpha=0.3)
ax.set_xlim(0, 100)

for i, (bar, val) in enumerate(zip(bars, reduction_pct)):
    ax.text(val + 2, bar.get_y() + bar.get_height()/2,
           f'{val:.1f}%',
           ha='left', va='center', fontweight='bold', fontsize=11)

plt.tight_layout()
plt.savefig('results/analysis_output/final_performance_gain.png', dpi=300, bbox_inches='tight')
print("✅ Gráfico 3: final_performance_gain.png")
plt.close()

# GRÁFICO 4: TRADE-OFF (Hit Rate vs Latência)
fig, ax = plt.subplots(figsize=(12, 8))

# Plotar todas menos baseline
for i in range(1, len(strategies)):
    ax.scatter(hit_rates[i], latencies_mean[i], s=800, 
              c=strategy_colors[i], alpha=0.7, edgecolors='black', linewidth=3,
              label=strategies[i])
    ax.annotate(strategies[i], (hit_rates[i], latencies_mean[i]), 
                fontsize=14, fontweight='bold', ha='center', va='center')

ax.set_xlabel('Hit Rate (%)', fontweight='bold', fontsize=14)
ax.set_ylabel('Latência Média (ms)', fontweight='bold', fontsize=14)
ax.set_title('Trade-off: Hit Rate vs. Latência\n(Ideal: Alto Hit Rate + Baixa Latência)', 
             fontweight='bold', fontsize=16, pad=20)
ax.grid(alpha=0.3)
ax.set_xlim(35, 85)
ax.set_ylim(2, 3.5)

# Marcar regiões
ax.axhline(y=2.5, color='green', linestyle='--', alpha=0.3, linewidth=2)
ax.axvline(x=60, color='green', linestyle='--', alpha=0.3, linewidth=2)
ax.text(72, 2.1, 'MELHOR\nREGIÃO', fontsize=12, fontweight='bold', 
        color='green', ha='center', bbox=dict(boxstyle='round', facecolor='lightgreen', alpha=0.3))

plt.tight_layout()
plt.savefig('results/analysis_output/final_tradeoff.png', dpi=300, bbox_inches='tight')
print("✅ Gráfico 4: final_tradeoff.png")
plt.close()

# TABELA RESUMO
print("\n" + "="*80)
print("TABELA RESUMO - RESULTADOS FINAIS")
print("="*80)
print(f"{'Estratégia':<12} {'Hit Rate':<12} {'Latência Média':<18} {'Latência P95':<15} {'Observação'}")
print("-"*80)
print(f"{'Baseline':<12} {hit_rates[0]:>10.1f}% {latencies_mean[0]:>15.2f}ms {latencies_p95[0]:>12.2f}ms  Sem cache")
print(f"{'Memory':<12} {hit_rates[1]:>10.1f}% {latencies_mean[1]:>15.2f}ms {latencies_p95[1]:>12.2f}ms  Evicção aleatória")
print(f"{'LRU':<12} {hit_rates[2]:>10.1f}% {latencies_mean[2]:>15.2f}ms {latencies_p95[2]:>12.2f}ms  ⚡ Mais rápido")
print(f"{'Redis':<12} {hit_rates[3]:>10.1f}% {latencies_mean[3]:>15.2f}ms {latencies_p95[3]:>12.2f}ms  🏆 Maior hit rate")
print(f"{'HTTP':<12} {hit_rates[4]:>10.1f}% {latencies_mean[4]:>15.2f}ms {latencies_p95[4]:>12.2f}ms  Headers cache")
print("="*80)

print("\n🎓 GRÁFICOS PRONTOS PARA O TCC!")
print("📁 Arquivos salvos em: results/analysis_output/")
