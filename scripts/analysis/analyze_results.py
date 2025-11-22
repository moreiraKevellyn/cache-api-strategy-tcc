#!/usr/bin/env python3
import json
import os
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
from pathlib import Path

# Configurar estilo
sns.set_theme(style="whitegrid")
plt.rcParams['figure.figsize'] = (14, 8)
plt.rcParams['font.size'] = 11

# Cores por estratégia
COLORS = {
    'none': '#95a5a6',
    'memory': '#3498db',
    'lru': '#2ecc71',
    'redis': '#f39c12',
    'http': '#9b59b6'
}

def load_artillery_results(results_dir='results'):
    """Carrega todos os resultados dos testes Artillery"""
    data = []
    
    for file in Path(results_dir).glob('*.json'):
        if '_stats' in file.name:
            continue
            
        try:
            with open(file) as f:
                result = json.load(f)
                
                # Extrair informações do nome do arquivo
                parts = file.stem.split('_')
                test_type = parts[0]  # baseline, uniform, pareto, eviction
                strategy = parts[1] if len(parts) > 1 else 'none'
                
                # Extrair métricas do Artillery (estrutura correta)
                aggregate = result.get('aggregate', {})
                summaries = aggregate.get('summaries', {})
                http_response = summaries.get('http.response_time', {})
                counters = aggregate.get('counters', {})
                rates = aggregate.get('rates', {})
                
                data.append({
                    'test': test_type,
                    'strategy': strategy,
                    'mean_latency': http_response.get('mean', 0),
                    'median_latency': http_response.get('median', 0),
                    'p50_latency': http_response.get('p50', 0),
                    'p95_latency': http_response.get('p95', 0),
                    'p99_latency': http_response.get('p99', 0),
                    'min_latency': http_response.get('min', 0),
                    'max_latency': http_response.get('max', 0),
                    'rps': rates.get('http.request_rate', 0),
                    'requests_completed': counters.get('vusers.completed', 0),
                    'codes_200': counters.get('http.codes.200', 0),
                    'total_requests': counters.get('http.requests', 0)
                })
                
                print(f"✅ Carregado: {file.name} ({strategy}/{test_type})")
        except Exception as e:
            print(f"⚠️  Erro ao ler {file.name}: {e}")
    
    return pd.DataFrame(data)

def load_cache_stats(results_dir='results'):
    """Carrega estatísticas de cache"""
    stats_data = []
    
    for file in Path(results_dir).glob('*_stats.json'):
        try:
            with open(file) as f:
                stats = json.load(f)
                
                parts = file.stem.replace('_stats', '').split('_')
                strategy = parts[0]
                test_type = parts[1] if len(parts) > 1 else 'unknown'
                
                if strategy in stats:
                    strategy_stats = stats[strategy]
                    stats_data.append({
                        'test': test_type,
                        'strategy': strategy,
                        'hits': strategy_stats.get('hits', 0),
                        'misses': strategy_stats.get('misses', 0),
                        'hit_rate': float(strategy_stats.get('hitRate', 0)),
                        'total_requests': strategy_stats.get('total', 0),
                        'keys': strategy_stats.get('keys', 0)
                    })
        except Exception as e:
            print(f"⚠️  Erro ao ler {file.name}: {e}")
    
    return pd.DataFrame(stats_data)

def create_comparison_charts(df_artillery, df_cache, output_dir='results/analysis_output'):
    """Cria todos os gráficos comparativos"""
    
    os.makedirs(output_dir, exist_ok=True)
    
    if df_artillery.empty:
        print("⚠️  Sem dados Artillery para gerar gráficos")
        return
    
    # 1. LATÊNCIA MÉDIA - COMPARAÇÃO POR TESTE
    fig, axes = plt.subplots(2, 2, figsize=(16, 12))
    fig.suptitle('Comparação de Latência por Teste e Estratégia', fontsize=16, fontweight='bold')
    
    tests = ['baseline', 'uniform', 'pareto', 'eviction']
    
    for idx, test in enumerate(tests):
        ax = axes[idx // 2, idx % 2]
        test_data = df_artillery[df_artillery['test'] == test].copy()
        
        if not test_data.empty:
            test_data = test_data.sort_values('mean_latency')
            strategies = test_data['strategy'].values
            means = test_data['mean_latency'].values
            p95s = test_data['p95_latency'].values
            p99s = test_data['p99_latency'].values
            
            x = range(len(strategies))
            width = 0.25
            
            ax.bar([i - width for i in x], means, width, label='Média', 
                   color=[COLORS.get(s, '#000') for s in strategies], alpha=0.8)
            ax.bar(x, p95s, width, label='P95', 
                   color=[COLORS.get(s, '#000') for s in strategies], alpha=0.6)
            ax.bar([i + width for i in x], p99s, width, label='P99', 
                   color=[COLORS.get(s, '#000') for s in strategies], alpha=0.4)
            
            ax.set_ylabel('Latência (ms)', fontweight='bold')
            ax.set_title(f'Teste: {test.upper()}', fontweight='bold')
            ax.set_xticks(x)
            ax.set_xticklabels(strategies, rotation=45)
            ax.legend()
            ax.grid(axis='y', alpha=0.3)
            
            # Adicionar valores
            for i, (m, p95, p99) in enumerate(zip(means, p95s, p99s)):
                ax.text(i - width, m, f'{m:.1f}', ha='center', va='bottom', fontsize=8)
    
    plt.tight_layout()
    plt.savefig(f'{output_dir}/1_latency_comparison.png', dpi=300, bbox_inches='tight')
    print(f"✅ Gráfico salvo: 1_latency_comparison.png")
    plt.close()
    
    # 2. HIT RATE - COMPARAÇÃO
    if not df_cache.empty and df_cache['hit_rate'].sum() > 0:
        fig, ax = plt.subplots(figsize=(12, 6))
        
        pivot = df_cache.pivot(index='test', columns='strategy', values='hit_rate')
        pivot.plot(kind='bar', ax=ax, color=[COLORS.get(s, '#000') for s in pivot.columns])
        
        ax.set_ylabel('Hit Rate (%)', fontweight='bold')
        ax.set_xlabel('Tipo de Teste', fontweight='bold')
        ax.set_title('Hit Rate por Estratégia e Teste', fontsize=14, fontweight='bold')
        ax.set_xticklabels(ax.get_xticklabels(), rotation=45)
        ax.legend(title='Estratégia', bbox_to_anchor=(1.05, 1))
        ax.grid(axis='y', alpha=0.3)
        
        for container in ax.containers:
            ax.bar_label(container, fmt='%.1f%%', padding=3)
        
        plt.tight_layout()
        plt.savefig(f'{output_dir}/2_hit_rate_comparison.png', dpi=300, bbox_inches='tight')
        print(f"✅ Gráfico salvo: 2_hit_rate_comparison.png")
        plt.close()
    
    # 3. BASELINE vs CACHE (Pareto)
    baseline = df_artillery[df_artillery['test'] == 'baseline']
    pareto = df_artillery[df_artillery['test'] == 'pareto']
    
    if not baseline.empty and not pareto.empty:
        fig, ax = plt.subplots(figsize=(12, 7))
        
        baseline_latency = baseline['mean_latency'].iloc[0]
        
        strategies_all = ['baseline'] + list(pareto['strategy'].values)
        latencies_all = [baseline_latency] + list(pareto['mean_latency'].values)
        colors_all = [COLORS['none']] + [COLORS.get(s, '#000') for s in pareto['strategy'].values]
        
        bars = ax.bar(strategies_all, latencies_all, color=colors_all, alpha=0.8, edgecolor='black', linewidth=2)
        
        ax.set_ylabel('Latência Média (ms)', fontweight='bold', fontsize=12)
        ax.set_xlabel('Estratégia', fontweight='bold', fontsize=12)
        ax.set_title('Comparação: Baseline vs. Estratégias de Cache (Teste Pareto)', fontsize=14, fontweight='bold')
        ax.grid(axis='y', alpha=0.3)
        
        for bar in bars:
            height = bar.get_height()
            ax.text(bar.get_x() + bar.get_width()/2., height,
                   f'{height:.1f}ms',
                   ha='center', va='bottom', fontweight='bold', fontsize=10)
        
        plt.tight_layout()
        plt.savefig(f'{output_dir}/3_baseline_vs_cache.png', dpi=300, bbox_inches='tight')
        print(f"✅ Gráfico salvo: 3_baseline_vs_cache.png")
        plt.close()
        
        # 4. REDUÇÃO PERCENTUAL
        fig, ax = plt.subplots(figsize=(10, 6))
        
        pareto_sorted = pareto.sort_values('mean_latency', ascending=False)
        reductions = [(baseline_latency - lat) / baseline_latency * 100 
                      for lat in pareto_sorted['mean_latency'].values]
        strategies = pareto_sorted['strategy'].values
        
        bars = ax.barh(strategies, reductions, color=[COLORS.get(s, '#000') for s in strategies], 
                       alpha=0.8, edgecolor='black', linewidth=2)
        
        ax.set_xlabel('Redução de Latência (%)', fontweight='bold', fontsize=12)
        ax.set_ylabel('Estratégia', fontweight='bold', fontsize=12)
        ax.set_title('Ganho de Performance vs. Baseline (Sem Cache)', fontsize=14, fontweight='bold')
        ax.grid(axis='x', alpha=0.3)
        ax.set_xlim(0, 100)
        
        for i, (bar, val) in enumerate(zip(bars, reductions)):
            ax.text(val + 1, bar.get_y() + bar.get_height()/2,
                   f'{val:.1f}%',
                   ha='left', va='center', fontweight='bold', fontsize=10)
        
        plt.tight_layout()
        plt.savefig(f'{output_dir}/4_performance_gain.png', dpi=300, bbox_inches='tight')
        print(f"✅ Gráfico salvo: 4_performance_gain.png")
        plt.close()

def create_summary_tables(df_artillery, df_cache, output_dir='results/analysis_output'):
    """Cria tabelas resumo"""
    
    with open(f'{output_dir}/summary_tables.txt', 'w', encoding='utf-8') as f:
        f.write("="*100 + "\n")
        f.write("RESUMO DOS RESULTADOS - TCC CACHE STRATEGIES\n")
        f.write("Kevellyn - Engenharia de Software\n")
        f.write("="*100 + "\n\n")
        
        if not df_artillery.empty:
            f.write("TABELA 1: LATÊNCIA POR ESTRATÉGIA E TESTE\n")
            f.write("-"*100 + "\n\n")
            
            for test in sorted(df_artillery['test'].unique()):
                f.write(f"\n{test.upper()}:\n")
                test_data = df_artillery[df_artillery['test'] == test][
                    ['strategy', 'mean_latency', 'median_latency', 'p95_latency', 'p99_latency', 
                     'rps', 'requests_completed']
                ].sort_values('mean_latency')
                f.write(test_data.to_string(index=False))
                f.write("\n")
        
        if not df_cache.empty:
            f.write("\n" + "="*100 + "\n")
            f.write("TABELA 2: HIT RATE E ESTATÍSTICAS DE CACHE\n")
            f.write("-"*100 + "\n\n")
            
            for test in sorted(df_cache['test'].unique()):
                f.write(f"\n{test.upper()}:\n")
                test_stats = df_cache[df_cache['test'] == test][
                    ['strategy', 'hit_rate', 'hits', 'misses', 'total_requests']
                ].sort_values('hit_rate', ascending=False)
                f.write(test_stats.to_string(index=False))
                f.write("\n")
        
        f.write("\n")
    
    print(f"✅ Tabelas salvas: summary_tables.txt")

def main():
    print("\n" + "="*100)
    print("ANÁLISE DE RESULTADOS - TCC")
    print("="*100 + "\n")
    
    print("📂 Carregando resultados...\n")
    df_artillery = load_artillery_results()
    df_cache = load_cache_stats()
    
    print(f"\n✅ {len(df_artillery)} resultados Artillery carregados")
    print(f"✅ {len(df_cache)} estatísticas de cache carregadas\n")
    
    if df_artillery.empty:
        print("❌ Nenhum resultado Artillery encontrado!")
        return
    
    print("📊 Gerando gráficos comparativos...\n")
    create_comparison_charts(df_artillery, df_cache)
    
    print("\n📋 Gerando tabelas resumo...\n")
    create_summary_tables(df_artillery, df_cache)
    
    print("\n" + "="*100)
    print("✅ ANÁLISE CONCLUÍDA!")
    print("="*100)
    print(f"\n📁 Arquivos gerados em: ./results/analysis_output/\n")
    print("   📊 1_latency_comparison.png - Comparação de latência")
    print("   📊 2_hit_rate_comparison.png - Hit rate por estratégia")
    print("   📊 3_baseline_vs_cache.png - Impacto do cache")
    print("   📊 4_performance_gain.png - Ganho percentual")
    print("   📋 summary_tables.txt - Tabelas resumo\n")
    print("🎓 Use esses gráficos no seu TCC!\n")

if __name__ == '__main__':
    main()
