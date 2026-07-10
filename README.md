# PoInT - Portal de Informação Territorial

[![Build Status](https://github.com/integramindpt/point/workflows/Build%20and%20Test/badge.svg)](https://github.com/integramindpt/point/actions)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

> **Portal de Informação Territorial da Direção-Geral do Território (DGT)**  
> Plataforma web para visualização e análise de dados territoriais e estatísticos de Portugal

![PoInT Logo](point-web/public/images/logos/Logo_PoInt.png)

---

## 📋 Índice

- [Sobre o Projeto](#-sobre-o-projeto)
- [Arquitetura](#-arquitetura)
- [Funcionalidades](#-funcionalidades)
- [Tecnologias](#-tecnologias)
- [Início Rápido](#-início-rápido)
- [Desenvolvimento](#-desenvolvimento)
- [Documentação](#-documentação)
- [Contribuir](#-contribuir)
- [Licença](#-licença)

---

## 🎯 Sobre o Projeto

O **PoInT (Portal de Informação Territorial)** é uma plataforma desenvolvida para a Direção-Geral do Território (DGT) que disponibiliza informação territorial e estatística de Portugal de forma integrada, acessível e interativa.

### Objetivos Estratégicos

- 🌍 **Democratização do Acesso**: Dados geográficos e estatísticos abertos a cidadãos, empresas e investigadores
- 🔗 **Interoperabilidade**: Integração com múltiplas fontes (DGTerritório/SNIG, Observatório do Território, INE, Pordata)
- 📊 **Visualização Avançada**: Ferramentas cartográficas e estatísticas intuitivas
- ✅ **Conformidade**: Normas de acessibilidade (WCAG 2.1), segurança e interoperabilidade da AP Portuguesa
- 📈 **Escalabilidade**: Arquitetura preparada para crescimento

### Sistema Ágora

O projeto integra-se no **Sistema Ágora**, o sistema de design oficial da Administração Pública Portuguesa, garantindo consistência visual e conformidade com as normas governamentais.

---

## 🏗️ Arquitetura

O PoInT é composto por três aplicações principais e serviços de suporte:

```
┌─────────────────────────────────────────────────────────────┐
│                        PoInT Platform                        │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │  point-web   │  │point-backoff.│  │point-integr. │      │
│  │  (Frontend)  │  │   (Admin)    │  │  (Backend)   │      │
│  │  Next.js     │  │  Next.js     │  │ Spring Boot  │      │
│  │  Port: 3000  │  │  Port: 3001  │  │  Port: 8081  │      │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘      │
│         │                  │                  │               │
│         └──────────────────┴──────────────────┘               │
│                            │                                  │
│         ┌──────────────────┴──────────────────┐              │
│         │                                      │              │
│  ┌──────▼──────┐  ┌──────────┐  ┌──────────┐ │              │
│  │  Keycloak   │  │PostgreSQL│  │  Redis   │ │              │
│  │   (Auth)    │  │   (DB)   │  │ (Cache)  │ │              │
│  │  Port: 8180 │  │Port: 5432│  │Port: 6379│ │              │
│  └─────────────┘  └──────────┘  └──────────┘ │              │
│                                                │              │
└────────────────────────────────────────────────┘              │
```

### Componentes

#### 🌐 **point-web** - Frontend Público
- **Tecnologia**: Next.js 14, TypeScript, Ágora Design System
- **Porta**: 3000
- **Função**: Interface pública para visualização de dados territoriais
- **Funcionalidades**: Mapa interativo, pesquisa geográfica, visualizações de dados

#### 🔐 **point-backoffice** - Portal Administrativo
- **Tecnologia**: Next.js 14, TypeScript, Keycloak
- **Porta**: 3001
- **Função**: Gestão e administração do sistema
- **Funcionalidades**: Analytics, gestão de utilizadores (via Keycloak)

#### ⚙️ **point-integration-service** - Backend API
- **Tecnologia**: Spring Boot 3.5, Java 21
- **Porta**: 8081
- **Função**: API REST para integração de dados
- **Funcionalidades**: Endpoints REST, integração com fontes externas, cache

#### 🔑 **Keycloak** - Autenticação e Autorização
- **Porta**: 8180
- **Função**: Gestão de identidade e acesso (IAM)
- **Funcionalidades**: OAuth2/OIDC, SSO, gestão de utilizadores

#### 🗄️ **PostgreSQL** - Base de Dados
- **Porta**: 5432
- **Função**: Armazenamento persistente

#### ⚡ **Redis** - Cache
- **Porta**: 6379
- **Função**: Cache de dados e sessões

---

## ✨ Funcionalidades

### Frontend Público (point-web)

- 🗺️ **Mapa Interativo**: Visualização de camadas geográficas do SNIG
- 🔍 **Pesquisa Geográfica**: Busca de entidades territoriais em tempo real
- 📊 **Indicadores**: Apresentação de indicadores do Observatório do Território
- 📈 **Visualizações**: Gráficos, tabelas e dashboards interativos
- 📱 **Responsivo**: Design adaptável a todos os dispositivos
- ♿ **Acessível**: Conformidade WCAG 2.1

### Backoffice (point-backoffice)

- 📊 **Analytics Dashboard**: Métricas de utilização e performance
- 👥 **Gestão de Utilizadores**: Administração via Keycloak
- 🔐 **Autenticação**: OAuth2/OIDC com Keycloak
- 📈 **Monitorização**: Estatísticas de pesquisas e API

### Backend API (point-integration-service)

- 🔌 **API REST**: Endpoints para consumo de dados
- 🔗 **Integrações**: DGTerritório, Observatório, INE, Pordata
- ⚡ **Cache**: Redis para otimização de performance
- 🔒 **Segurança**: OAuth2 Resource Server
- 📝 **Auditoria**: Logs de acesso e operações

---

## 🛠️ Tecnologias

### Frontend
- **Framework**: Next.js 14 (App Router)
- **Linguagem**: TypeScript
- **Design System**: Ágora Design System
- **Estilização**: Tailwind CSS
- **Gráficos**: Recharts, D3.js
- **Mapas**: Leaflet, React Leaflet
- **Data Fetching**: SWR
- **Autenticação**: Keycloak JS

### Backend
- **Framework**: Spring Boot 3.5
- **Linguagem**: Java 21
- **Base de Dados**: PostgreSQL 16
- **Cache**: Redis 7
- **Autenticação**: Spring Security OAuth2
- **Migrações**: Flyway
- **Build**: Maven

### DevOps
- **Containerização**: Docker, Docker Compose
- **CI/CD**: GitHub Actions
- **Autenticação**: Keycloak 23

---

## 🚀 Início Rápido

### Pré-requisitos

- **Docker** 24+ e **Docker Compose** 2+
- **Git**

### Instalação Rápida

1. **Clone o repositório:**
   ```bash
   git clone https://github.com/integramindpt/point.git
   cd point
   ```

2. **Inicie todos os serviços:**
   ```bash
   docker compose -f docker-compose.services.yml up -d
   ```

3. **Aguarde os serviços iniciarem** (~2 minutos)

4. **Aceda às aplicações** (via Nginx reverse proxy):
   - 🌐 **Frontend**: https://localhost/
   - 🔐 **Backoffice**: https://localhost/backoffice
   - ⚙️ **API**: https://localhost/api
   - 🔑 **Keycloak**: https://localhost/auth
   - 📊 **Grafana**: https://localhost/grafana
   - 📈 **Prometheus**: https://localhost/prometheus

### Credenciais Padrão

**Keycloak Admin:**
- URL: https://localhost/auth/admin
- Username: `admin`
- Password: `admin`

**Backoffice (Keycloak):**
- URL: https://localhost/backoffice
- Username: `admin@point.pt`
- Password: `admin123`

---

## 💻 Desenvolvimento

### Desenvolvimento Local (sem Docker)

#### Backend (Spring Boot)

```bash
cd point-integration-service

# Build
mvn clean package

# Run
mvn spring-boot:run
```

**Requisitos:** Java 21, Maven 3.9+

#### Frontend Público

```bash
cd point-web

# Install
npm ci

# Dev server
npm run dev
```

**Requisitos:** Node.js 20+

#### Backoffice

```bash
cd point-backoffice

# Install
npm ci

# Dev server
npm run dev
```

**Requisitos:** Node.js 20+

### Estrutura do Projeto

```
point/
├── .github/                      # GitHub Actions workflows e configurações
│   ├── workflows/               # CI/CD workflows
│   │   ├── build.yml           # Build principal
│   │   └── feature-validation.yml  # Validação de PRs
│   └── CONTRIBUTING.md          # Guia de contribuição
├── docs/                        # Documentação do projeto
│   ├── ARQUITETURA_POINT.md    # Arquitetura detalhada
│   ├── KEYCLOAK-SETUP.md       # Configuração Keycloak
│   └── diagrams/               # Diagramas Mermaid
├── point-web/                   # Frontend público (Next.js)
│   ├── src/                    # Código fonte
│   ├── public/                 # Assets estáticos
│   ├── Dockerfile              # Container Docker
│   └── package.json            # Dependências npm
├── point-backoffice/            # Portal administrativo (Next.js)
│   ├── app/                    # App Router Next.js
│   ├── contexts/               # React Contexts
│   ├── lib/                    # Utilitários
│   ├── Dockerfile              # Container Docker
│   └── package.json            # Dependências npm
├── point-integration-service/   # Backend API (Spring Boot)
│   ├── src/                    # Código fonte Java
│   │   ├── main/
│   │   │   ├── java/          # Classes Java
│   │   │   └── resources/     # Configurações e migrações
│   │   └── test/              # Testes
│   ├── Dockerfile              # Container Docker
│   └── pom.xml                 # Dependências Maven
├── point-infra/                 # Infraestrutura e configurações
│   ├── keycloak/               # Configuração Keycloak
│   │   ├── themes/            # Tema customizado
│   │   └── point-realm-template.json
│   └── init-scripts/           # Scripts de inicialização DB
├── scripts/                     # Scripts utilitários
│   ├── setup-keycloak.sh       # Setup Keycloak
│   └── test-*.sh               # Scripts de teste
├── docker-compose.services.yml  # Orquestração Docker
└── README.md                    # Este arquivo
```

### Comandos Úteis

```bash
# Ver logs de todos os serviços
docker compose -f docker-compose.services.yml logs -f

# Ver logs de um serviço específico
docker compose -f docker-compose.services.yml logs -f point-web

# Parar todos os serviços
docker compose -f docker-compose.services.yml down

# Rebuild e restart
docker compose -f docker-compose.services.yml up -d --build

# Limpar volumes (⚠️ apaga dados)
docker compose -f docker-compose.services.yml down -v

# Executar testes do backend
cd point-integration-service && mvn test

# Executar linting do frontend
cd point-web && npm run lint

# Type checking do TypeScript
cd point-web && npm run type-check
```

### Variáveis de Ambiente

#### Backend (point-integration-service)

```properties
# Database
SPRING_DATASOURCE_URL=jdbc:postgresql://postgres:5432/point
SPRING_DATASOURCE_USERNAME=postgres
SPRING_DATASOURCE_PASSWORD=changeme

# Redis
SPRING_DATA_REDIS_HOST=redis
SPRING_DATA_REDIS_PORT=6379

# Keycloak OAuth2 (via nginx reverse proxy)
SPRING_SECURITY_OAUTH2_RESOURCESERVER_JWT_ISSUER_URI=https://localhost/auth/realms/point-backoffice
SPRING_SECURITY_OAUTH2_RESOURCESERVER_JWT_JWK_SET_URI=http://keycloak:8080/auth/realms/point-backoffice/protocol/openid-connect/certs
```

#### Frontend (point-web)

```env
# Via nginx reverse proxy
NEXT_PUBLIC_API_BASE_URL=https://localhost/api
```

#### Backoffice (point-backoffice)

```env
# Via nginx reverse proxy
NEXT_PUBLIC_API_BASE_URL=https://localhost/api
NEXT_PUBLIC_KEYCLOAK_URL=https://localhost/auth
NEXT_PUBLIC_KEYCLOAK_REALM=point-backoffice
NEXT_PUBLIC_KEYCLOAK_CLIENT_ID=point-backoffice
NEXT_PUBLIC_BASE_PATH=/backoffice
```

---

## 📚 Documentação

### Documentação Geral
- [Arquitetura do Sistema](docs/ARQUITETURA_POINT.md) - Arquitetura completa e requisitos
- [Guia de Contribuição](.github/CONTRIBUTING.md) - Como contribuir para o projeto
- [Setup com Docker](docs/DOCKER-SETUP.md) - Configuração detalhada com Docker

### Documentação por Componente
- [Backend API](point-integration-service/README.md) - Spring Boot REST API
- [Frontend Web](point-web/README.md) - Portal público Next.js
- [Backoffice](point-backoffice/README.md) - Portal administrativo

### Guias de Configuração
- [Keycloak Setup](docs/KEYCLOAK-SETUP.md) - Configuração completa do Keycloak (autenticação)
- [Integração Ágora](docs/AGORA-INTEGRATION.md) - Sistema de Design Ágora
- [Feature de Pesquisa](docs/SEARCH-FEATURE.md) - Implementação da pesquisa

### CI/CD
- [GitHub Actions Workflows](.github/workflows/README.md) - Documentação dos workflows

### Diagramas
- [Arquitetura](docs/diagrams/arquitectura.mermaid) - Diagrama de arquitetura
- [Autenticação](docs/diagrams/autenticacao.mermaid) - Fluxo de autenticação
- [Pesquisa](docs/diagrams/fluxo-pesquisa.mermaid) - Fluxo de pesquisa

---

## 🔧 Troubleshooting

### Problemas Comuns

#### Serviços não iniciam

**Problema:** Docker Compose falha ao iniciar serviços

**Solução:**
```bash
# Verificar logs
docker compose -f docker-compose.services.yml logs

# Limpar e reiniciar
docker compose -f docker-compose.services.yml down -v
docker compose -f docker-compose.services.yml up -d
```

#### Erro 401 no Backoffice

**Problema:** Erro de autenticação ao aceder ao backoffice

**Solução:**
1. Verificar se Keycloak está a correr: https://localhost/auth
2. Verificar configuração do realm `point-backoffice`
3. Verificar credenciais: `admin@point.pt` / `admin123`
4. Limpar cache do browser (Ctrl+Shift+R)

#### Backend não conecta à base de dados

**Problema:** Erro de conexão PostgreSQL

**Solução:**
```bash
# Verificar se PostgreSQL está a correr
docker compose -f docker-compose.services.yml ps postgres

# Verificar logs do PostgreSQL
docker compose -f docker-compose.services.yml logs postgres

# Reiniciar PostgreSQL
docker compose -f docker-compose.services.yml restart postgres
```

#### Frontend não carrega dados

**Problema:** Página em branco ou sem dados

**Solução:**
1. Verificar se backend está a correr: https://localhost/api/actuator/health
2. Verificar variável `NEXT_PUBLIC_API_BASE_URL`
3. Verificar logs do frontend:
   ```bash
   docker compose -f docker-compose.services.yml logs point-web
   ```

#### Erro de CORS

**Problema:** Erro CORS ao fazer requests

**Solução:**
- Verificar configuração CORS no backend (`SecurityConfig.java`)
- Verificar se está a usar URLs corretos (localhost vs 127.0.0.1)

#### Keycloak não importa realm

**Problema:** Realm `point` não existe

**Solução:**
```bash
# Importar realm manualmente
bash scripts/import-keycloak-realm.sh

# Ou reiniciar Keycloak
docker compose -f docker-compose.services.yml restart keycloak
```

#### Porta já em uso

**Problema:** Erro "port already in use"

**Solução:**
```bash
# Verificar processos usando a porta
lsof -i :3000  # ou 3001, 8081, etc.

# Matar processo
kill -9 <PID>

# Ou mudar porta no docker-compose.services.yml
```

### Logs e Debugging

```bash
# Ver logs em tempo real
docker compose -f docker-compose.services.yml logs -f

# Ver logs de um serviço específico
docker compose -f docker-compose.services.yml logs -f point-integration-service

# Ver últimas 100 linhas
docker compose -f docker-compose.services.yml logs --tail=100

# Entrar num container
docker exec -it point-integration-service bash

# Verificar health checks
docker compose -f docker-compose.services.yml ps
```

### Performance

#### Cache não funciona

**Problema:** Redis não está a cachear

**Solução:**
```bash
# Verificar Redis
docker exec -it point-redis redis-cli ping

# Limpar cache
docker exec -it point-redis redis-cli FLUSHALL

# Verificar configuração no backend
```

#### Build lento

**Problema:** Docker build demora muito tempo

**Solução:**
```bash
# Usar cache do Docker
docker compose -f docker-compose.services.yml build --parallel

# Limpar builds antigos
docker builder prune
```

---

## 🧪 Testes

### Backend (Spring Boot)

```bash
cd point-integration-service

# Executar todos os testes
mvn test

# Executar testes com coverage
mvn test jacoco:report

# Executar apenas testes unitários
mvn test -Dtest=*Test

# Executar apenas testes de integração
mvn test -Dtest=*IT
```

### Frontend

```bash
cd point-web

# Lint
npm run lint

# Type check
npm run type-check

# Build (valida compilação)
npm run build
```

### Testes de Integração

```bash
# Testar API (via nginx reverse proxy)
curl -k https://localhost/api/actuator/health

# Testar autenticação
bash scripts/test-keycloak-auth.sh

# Testar pesquisa
curl -k "https://localhost/api/search?query=Lisboa"
```

---

## 📡 API Endpoints

### Públicos (sem autenticação)

```
GET  /actuator/health              # Health check
GET  /api/search                   # Pesquisa geográfica
GET  /api/indicators               # Indicadores territoriais
GET  /api/regions/{id}             # Detalhes de região
GET  /api/statistics               # Estatísticas
```

### Protegidos (requer autenticação)

```
GET  /api/admin/analytics          # Analytics do sistema
GET  /api/admin/cache/stats        # Estatísticas de cache
POST /api/admin/cache/clear        # Limpar cache
```

### Exemplos

**Pesquisa:**
```bash
curl -k "https://localhost/api/search?query=Lisboa&limit=10"
```

**Health Check:**
```bash
curl -k https://localhost/api/actuator/health
```

**Analytics (com token):**
```bash
curl -k -H "Authorization: Bearer $TOKEN" \
     https://localhost/api/admin/analytics
```

Para mais detalhes, consulte a [documentação da API](point-integration-service/README.md).

---

## ❓ FAQ

### Questões Gerais

**Q: O que é o PoInT?**
A: O PoInT (Portal de Informação Territorial) é uma plataforma web para visualização e análise de dados territoriais e estatísticos de Portugal, desenvolvida pela DGT.

**Q: É open source?**
A: Sim, o projeto está disponível sob licença MIT.

**Q: Posso usar em produção?**
A: O projeto está em desenvolvimento ativo. Para uso em produção, recomenda-se configuração adicional de segurança e performance.

### Questões Técnicas

**Q: Quais são os requisitos mínimos?**
A: Docker 24+ e Docker Compose 2+. Para desenvolvimento local: Java 21, Node.js 20+, Maven 3.9+.

**Q: Como faço deploy em produção?**
A: Consulte [DOCKER-SETUP.md](docs/DOCKER-SETUP.md) para configuração de produção. Recomenda-se usar Kubernetes ou Docker Swarm.

**Q: Posso usar outro sistema de autenticação?**
A: Sim, mas requer modificações no código. O sistema está preparado para OAuth2/OIDC.

**Q: Como adiciono novos indicadores?**
A: Consulte [Backend API](point-integration-service/README.md) para adicionar novos endpoints e integrações.

**Q: Suporta outros idiomas além de Português?**
A: Atualmente apenas Português. Internacionalização (i18n) está no roadmap.

### Questões de Desenvolvimento

**Q: Como contribuo para o projeto?**
A: Leia o [Guia de Contribuição](.github/CONTRIBUTING.md) e siga o processo de Pull Request.

**Q: Onde reporto bugs?**
A: Use [GitHub Issues](https://github.com/integramindpt/point/issues) com o template apropriado.

**Q: Como executo testes localmente?**
A: Veja a secção [Testes](#-testes) neste README.

**Q: Posso usar em projetos comerciais?**
A: Sim, a licença MIT permite uso comercial.

---

## 📊 Status do Projeto

![GitHub last commit](https://img.shields.io/github/last-commit/integramindpt/point)
![GitHub issues](https://img.shields.io/github/issues/integramindpt/point)
![GitHub pull requests](https://img.shields.io/github/issues-pr/integramindpt/point)
![GitHub stars](https://img.shields.io/github/stars/integramindpt/point)

**Status:** 🟢 Em Desenvolvimento Ativo
**Versão:** 1.0.0
**Última Atualização:** Novembro 2025

---

## 📄 Licença

Este projeto está licenciado sob a licença MIT - veja o arquivo [LICENSE](LICENSE) para detalhes.

