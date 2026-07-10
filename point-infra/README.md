# PoInT Infrastructure Configuration

Este diretório contém as configurações de infraestrutura para a plataforma PoInT, incluindo Prometheus, Grafana, e scripts de inicialização.

## 📁 Estrutura de Diretórios

```
point-infra/
├── prometheus/
│   ├── prometheus.yml          # Configuração principal do Prometheus
│   └── alerts.yml              # Regras de alerta
├── loki/
│   └── loki-config.yml         # Configuração do Loki (log aggregation)
├── promtail/
│   └── promtail-config.yml     # Configuração do Promtail (log collector)
├── grafana/
│   ├── provisioning/
│   │   ├── datasources/
│   │   │   └── prometheus.yml  # Configuração automática dos datasources (Prometheus + Loki)
│   │   └── dashboards/
│   │       └── dashboards.yml  # Configuração de provisionamento de dashboards
│   └── dashboards/
│       ├── security-monitoring.json    # Dashboard de segurança
│       ├── backoffice-overview.json    # Dashboard do backoffice
│       └── logs-monitoring.json        # Dashboard de logs
├── init-scripts/               # Scripts SQL de inicialização do PostgreSQL
└── README.md                   # Este ficheiro
```

---

## 🔧 Prometheus

### prometheus.yml

Configuração principal do Prometheus que define:
- **Scrape interval**: 15 segundos (frequência de coleta de métricas)
- **Evaluation interval**: 15 segundos (frequência de avaliação de alertas)
- **Targets**: Serviços a monitorizar
  - `point-integration-service:8081/actuator/prometheus`

### alerts.yml

Define regras de alerta para:
- **Segurança**: Logins falhados, IPs suspeitos, erros 401/403
- **Aplicação**: Erros 500, taxa de erro alta, tempos de resposta lentos
- **Tráfego**: Picos anormais, potenciais ataques DDoS
- **Base de Dados**: Uso de conexões, queries lentas
- **Recursos**: Uso de memória, CPU

---

## 📝 Loki

### loki-config.yml

Configuração do Loki para agregação de logs:
- **Porta**: 3100
- **Storage**: Filesystem (local)
- **Retenção**: 7 dias (168h)
- **Schema**: v11 com boltdb-shipper
- **Compaction**: Automática a cada 10 minutos

### Características

- Indexação eficiente por labels
- Compressão de logs
- Retenção automática
- API compatível com Grafana

---

## 🔍 Promtail

### promtail-config.yml

Configuração do Promtail para coletar logs dos containers Docker:
- **Porta**: 9080
- **Target**: Loki (http://loki:3100)
- **Source**: Docker containers via `/var/run/docker.sock`

### Labels Automáticos

- `container` - Nome do container
- `container_id` - ID do container
- `image` - Imagem Docker
- `compose_project` - Projeto Docker Compose
- `compose_service` - Serviço Docker Compose
- `application` - Aplicação (point)
- `service_type` - Tipo de serviço (frontend, backend, infrastructure)

### Pipeline Stages

1. **JSON Parsing** - Parse de logs JSON do Spring Boot
2. **Timestamp Extraction** - Extração de timestamp
3. **Label Assignment** - Atribuição de labels (level, logger)
4. **Output Formatting** - Formatação da mensagem

---

## 📊 Grafana

### Datasources

**prometheus.yml** configura automaticamente dois datasources:

1. **Prometheus** (métricas):
   - URL: `http://prometheus:9090`
   - Tipo: Prometheus
   - Default: Sim

2. **Loki** (logs):
   - URL: `http://loki:3100`
   - Tipo: Loki
   - Default: Não

### Dashboards

#### 1. security-monitoring.json
Dashboard técnico com foco em segurança:
- Total Failed Login Attempts (Gauge)
- Suspicious IPs Detected (Gauge)
- Total HTTP 500 Errors (Gauge)
- HTTP Request Rate (Time Series)

**UID**: `point-security`  
**Refresh**: 10 segundos

#### 2. backoffice-overview.json
Dashboard simplificado para administradores (em Português):
- Tentativas de Login Falhadas (Stat)
- IPs Suspeitos (Stat)
- Erros HTTP 500 (Stat)
- Tráfego HTTP (Time Series)

**UID**: `point-backoffice`
**Refresh**: 30 segundos

#### 3. logs-monitoring.json
Dashboard de logs com Loki:
- Logs em Tempo Real - Todas as Aplicações (Logs panel)
- Backend Logs (Spring Boot) (Logs panel)
- Backoffice Logs (Next.js) (Logs panel)
- Logs de Erro (ERROR) (Logs panel)
- Taxa de Logs por Nível (Time Series)

**UID**: `point-logs`
**Refresh**: 10 segundos

---

## 🚀 Como Usar

### Iniciar Serviços

```bash
# Iniciar todos os serviços
docker-compose -f docker-compose.services.yml up -d

# Verificar status
docker-compose -f docker-compose.services.yml ps
```

### Aceder às Interfaces

- **Prometheus**: http://localhost:9090
- **Grafana**: http://localhost:3002 (admin / admin123)

### Modificar Configurações

#### Alterar Scrape Interval

Editar `prometheus/prometheus.yml`:
```yaml
global:
  scrape_interval: 30s  # Alterar de 15s para 30s
```

Reiniciar Prometheus:
```bash
docker-compose -f docker-compose.services.yml restart prometheus
```

#### Adicionar Novo Alerta

Editar `prometheus/alerts.yml`:
```yaml
- alert: MyCustomAlert
  expr: my_metric > 100
  for: 5m
  labels:
    severity: warning
  annotations:
    summary: "Custom alert triggered"
    description: "Metric value is {{ $value }}"
```

Recarregar configuração (sem restart):
```bash
curl -X POST http://localhost:9090/-/reload
```

#### Criar Novo Dashboard

1. Criar dashboard no Grafana UI
2. Exportar JSON: Dashboard → Share → Export → Save to file
3. Copiar para `grafana/dashboards/my-dashboard.json`
4. Reiniciar Grafana:
```bash
docker-compose -f docker-compose.services.yml restart grafana
```

---

## 📈 Métricas Disponíveis

### Métricas de Segurança (Custom)

```
security_login_failed_total              # Total de logins falhados
security_login_failed_by_ip{ip="..."}    # Logins falhados por IP
security_ip_suspicious_total             # Total de IPs suspeitos
security_http_requests_total             # Total de requests HTTP
security_http_error_500_total            # Total de erros 500
security_http_error_401_total            # Total de erros 401
security_http_error_403_total            # Total de erros 403
```

### Métricas Standard (Spring Boot Actuator)

```
http_server_requests_seconds_*           # Tempos de resposta HTTP
jvm_memory_used_bytes                    # Uso de memória JVM
jvm_memory_max_bytes                     # Memória máxima JVM
hikaricp_connections_active              # Conexões DB ativas
hikaricp_connections_max                 # Conexões DB máximas
system_cpu_usage                         # Uso de CPU
process_uptime_seconds                   # Tempo de atividade
```

---

## 🔒 Segurança

### Credenciais Padrão

⚠️ **IMPORTANTE**: Alterar credenciais em produção!

```yaml
# docker-compose.services.yml
grafana:
  environment:
    - GF_SECURITY_ADMIN_USER=admin
    - GF_SECURITY_ADMIN_PASSWORD=admin123  # ALTERAR EM PRODUÇÃO
```

### Acesso Restrito

Em produção, configurar:
1. **Firewall**: Restringir acesso às portas 9090 (Prometheus) e 3002 (Grafana)
2. **Autenticação**: Integrar Grafana com Keycloak/OAuth
3. **HTTPS**: Usar certificados SSL/TLS
4. **Network Policies**: Isolar serviços de monitorização

---

## 🛠️ Troubleshooting

### Prometheus não está a recolher métricas

```bash
# Verificar targets
curl http://localhost:9090/api/v1/targets

# Ver logs
docker logs point-prometheus

# Verificar conectividade
docker exec point-prometheus wget -O- http://point-integration-service:8081/actuator/prometheus
```

### Grafana não carrega dashboards

```bash
# Verificar provisionamento
docker exec point-grafana ls -la /etc/grafana/provisioning/dashboards
docker exec point-grafana ls -la /var/lib/grafana/dashboards

# Ver logs
docker logs point-grafana

# Recarregar provisionamento
docker-compose -f docker-compose.services.yml restart grafana
```

### Alertas não estão a disparar

```bash
# Verificar regras carregadas
curl http://localhost:9090/api/v1/rules

# Ver estado dos alertas
curl http://localhost:9090/api/v1/alerts

# Testar expressão manualmente
# Abrir: http://localhost:9090/graph
# Query: rate(security_login_failed_total[5m]) > 0.5
```

---

## 📚 Recursos

- [Prometheus Documentation](https://prometheus.io/docs/)
- [Grafana Documentation](https://grafana.com/docs/)
- [PromQL Cheat Sheet](https://promlabs.com/promql-cheat-sheet/)
- [Grafana Dashboard Best Practices](https://grafana.com/docs/grafana/latest/best-practices/)

