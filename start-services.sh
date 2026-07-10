#!/bin/bash

# Start script for point-web and point-integration-service with PostgreSQL
# This script uses Docker Compose to run all required services

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Script directory
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"

echo -e "${BLUE}╔════════════════════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║                                                            ║${NC}"
echo -e "${BLUE}║              PoInT Services Startup Script                 ║${NC}"
echo -e "${BLUE}║                                                            ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════════════════════════╝${NC}"
echo ""

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo -e "${RED}❌ Docker is not installed. Please install Docker first.${NC}"
    exit 1
fi

# Check if Docker Compose is installed
if ! docker compose version &> /dev/null; then
    echo -e "${RED}❌ Docker Compose is not installed. Please install Docker Compose first.${NC}"
    exit 1
fi

echo -e "${GREEN}✓ Docker is installed${NC}"
echo -e "${GREEN}✓ Docker Compose is installed${NC}"
echo ""

# Check if Docker daemon is running
if ! docker info &> /dev/null; then
    echo -e "${RED}❌ Docker daemon is not running. Please start Docker first.${NC}"
    exit 1
fi

echo -e "${GREEN}✓ Docker daemon is running${NC}"
echo ""

# Certificate directory
CERTS_DIR="$SCRIPT_DIR/point-infra/nginx/certs"
CERT_FILE="$CERTS_DIR/localhost.pem"
KEY_FILE="$CERTS_DIR/localhost-key.pem"

# Function to generate SSL certificates
generate_certificates() {
    echo -e "${BLUE}🔐 Checking SSL certificates...${NC}"

    # Create certs directory if it doesn't exist
    mkdir -p "$CERTS_DIR"

    # Check if certificates already exist
    if [ -f "$CERT_FILE" ] && [ -f "$KEY_FILE" ]; then
        echo -e "${GREEN}✓ SSL certificates already exist${NC}"
        return 0
    fi

    echo -e "${YELLOW}⚠ SSL certificates not found. Generating...${NC}"

    # Check if mkcert is installed
    if command -v mkcert &> /dev/null; then
        echo -e "${BLUE}  Using mkcert to generate trusted certificates...${NC}"

        # Install local CA if not already done
        mkcert -install 2>/dev/null || true

        # Generate certificates
        cd "$CERTS_DIR"
        mkcert -cert-file localhost.pem -key-file localhost-key.pem localhost 127.0.0.1 ::1
        cd "$SCRIPT_DIR"

        echo -e "${GREEN}✓ Trusted SSL certificates generated with mkcert${NC}"
    else
        echo -e "${YELLOW}  mkcert not found. Generating self-signed certificates with OpenSSL...${NC}"
        echo -e "${YELLOW}  (For trusted certificates, install mkcert: https://github.com/FiloSottile/mkcert)${NC}"

        # Generate self-signed certificate with OpenSSL
        openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
            -keyout "$KEY_FILE" \
            -out "$CERT_FILE" \
            -subj "/C=PT/ST=Lisboa/L=Lisboa/O=PoInT/OU=Development/CN=localhost" \
            -addext "subjectAltName=DNS:localhost,IP:127.0.0.1,IP:::1" \
            2>/dev/null

        echo -e "${GREEN}✓ Self-signed SSL certificates generated${NC}"
        echo -e "${YELLOW}  Note: Your browser will show a security warning. This is expected for self-signed certificates.${NC}"
    fi

    echo ""
}

# Function to display Drupal installation info
display_drupal_info() {
    echo -e "${BLUE}📦 Drupal CMS Information:${NC}"
    echo -e "  ${GREEN}•${NC} Drupal is configured for automatic installation"
    echo -e "  ${GREEN}•${NC} Default admin credentials: admin / admin123"
    echo -e "  ${GREEN}•${NC} Access URL: https://localhost/drupal"
    echo -e "  ${GREEN}•${NC} First startup may take 60-90 seconds for installation"
    echo ""
}

# Function to handle cleanup on exit
cleanup() {
    echo ""
    echo -e "${YELLOW}Stopping services...${NC}"
    docker compose -f docker-compose.services.yml down
    exit 0
}

# Trap SIGINT and SIGTERM
trap cleanup SIGINT SIGTERM

# Parse command line arguments
COMMAND=${1:-up}

case $COMMAND in
    up|start)
        echo -e "${BLUE}🚀 Starting services...${NC}"
        echo ""

        # Generate SSL certificates if needed
        generate_certificates

        # Display Drupal installation info
        display_drupal_info

        echo -e "${YELLOW}Services to be started:${NC}"
        echo -e "  ${GREEN}•${NC} Nginx Reverse Proxy (ports 80, 443)"
        echo -e "  ${GREEN}•${NC} PostgreSQL Database (port 5432)"
        echo -e "  ${GREEN}•${NC} Redis Cache (port 6379)"
        echo -e "  ${GREEN}•${NC} point-auth-server (Custom Keycloak)"
        echo -e "  ${GREEN}•${NC} point-integration-service (API)"
        echo -e "  ${GREEN}•${NC} point-web Frontend"
        echo -e "  ${GREEN}•${NC} point-backoffice Admin Portal"
        echo -e "  ${GREEN}•${NC} Drupal CMS"
        echo -e "  ${GREEN}•${NC} Grafana Monitoring"
        echo -e "  ${GREEN}•${NC} Prometheus Metrics"
        echo -e "  ${GREEN}•${NC} Loki Logs"
        echo -e "  ${GREEN}•${NC} Promtail Log Collector"
        echo -e "  ${GREEN}•${NC} Umami Analytics"
        echo ""

        # Build and start services
        echo -e "${BLUE}📦 Building Docker images...${NC}"
        docker compose -f docker-compose.services.yml build
        
        echo ""
        echo -e "${BLUE}🎯 Starting containers...${NC}"
        docker compose -f docker-compose.services.yml up -d
        
        echo ""
        echo -e "${GREEN}✓ Services started successfully!${NC}"
        echo ""
        echo -e "${BLUE}╔════════════════════════════════════════════════════════════════════════════╗${NC}"
        echo -e "${BLUE}║                           Service URLs                                     ║${NC}"
        echo -e "${BLUE}║                    (All via Nginx Reverse Proxy)                           ║${NC}"
        echo -e "${BLUE}╠════════════════════════════════════════════════════════════════════════════╣${NC}"
        echo -e "${BLUE}║${NC} ${GREEN}🌐 Frontend Applications:${NC}                                "
        echo -e "${BLUE}║${NC}   • point-web (Public Portal):                                        "
        echo -e "${BLUE}║${NC}     https://localhost/                                                "
        echo -e "${BLUE}║${NC}     Realm: point-frontend | Client: point-web                         "
        echo -e "${BLUE}║${NC}     Login: user / user123 (Role: USER)                                "
        echo -e "${BLUE}║${NC}                                                                       "
        echo -e "${BLUE}║${NC}   • point-backoffice (Admin Portal):                                  "
        echo -e "${BLUE}║${NC}     https://localhost/backoffice                                      "
        echo -e "${BLUE}║${NC}     Realm: point-backoffice | Client: point-backoffice                "
        echo -e "${BLUE}║${NC}     Login: admin / admin123 (Role: ADMIN)                             "
        echo -e "${BLUE}║${NC}     Login: manager / manager123 (Role: EDITOR)                        "
        echo -e "${BLUE}║${NC}                                                                       "
        echo -e "${BLUE}║${NC} ${GREEN}🔧 Backend Services:${NC}                                     "
        echo -e "${BLUE}║${NC}   • point-integration-service (API):                                  "
        echo -e "${BLUE}║${NC}     https://localhost/api                                             "
        echo -e "${BLUE}║${NC}     Health: https://localhost/api/actuator/health                     "
        echo -e "${BLUE}║${NC}                                                                       "
        echo -e "${BLUE}║${NC}   • Drupal CMS (Headless):                                            "
        echo -e "${BLUE}║${NC}     https://localhost/drupal                                          "
        echo -e "${BLUE}║${NC}     Admin Login: admin / admin123                                     "
        echo -e "${BLUE}║${NC}     JSON:API: https://localhost/drupal/jsonapi                        "
        echo -e "${BLUE}║${NC}                                                                       "
        echo -e "${BLUE}║${NC} ${GREEN}🔐 Authentication:${NC}                                       "
        echo -e "${BLUE}║${NC}   • PoInT Auth Server (Custom Keycloak):                              "
        echo -e "${BLUE}║${NC}     https://localhost/auth                                            "
        echo -e "${BLUE}║${NC}     Admin Console: https://localhost/auth/admin                       "
        echo -e "${BLUE}║${NC}     Admin Login: admin / admin                                        "
        echo -e "${BLUE}║${NC}     Realms: point-frontend, point-backoffice                          "
        echo -e "${BLUE}║${NC}                                                                       "
        echo -e "${BLUE}║${NC} ${GREEN}💾 Databases & Cache:${NC}                                    "
        echo -e "${BLUE}║${NC}   • PostgreSQL:                                                       "
        echo -e "${BLUE}║${NC}     Host: localhost | Port: 5432                                      "
        echo -e "${BLUE}║${NC}     Database: point | User: postgres | Password: changeme             "
        echo -e "${BLUE}║${NC}                                                                       "
        echo -e "${BLUE}║${NC}   • Redis:                                                            "
        echo -e "${BLUE}║${NC}     Host: localhost | Port: 6379                                      "
        echo -e "${BLUE}║${NC}                                                                       "
        echo -e "${BLUE}║${NC} ${GREEN}📊 Monitoring & Observability:${NC}                           "
        echo -e "${BLUE}║${NC}   • Grafana (Dashboards):                                             "
        echo -e "${BLUE}║${NC}     https://localhost/grafana                                         "
        echo -e "${BLUE}║${NC}     Login: admin / admin123                                           "
        echo -e "${BLUE}║${NC}                                                                       "
        echo -e "${BLUE}║${NC}   • Prometheus (Metrics):                                             "
        echo -e "${BLUE}║${NC}     https://localhost/prometheus                                      "
        echo -e "${BLUE}║${NC}                                                                       "
        echo -e "${BLUE}║${NC}   • Loki (Logs - direct access):                                      "
        echo -e "${BLUE}║${NC}     http://localhost:3100                                             "
        echo -e "${BLUE}║${NC}                                                                       "
        echo -e "${BLUE}║${NC} ${GREEN}📈 Analytics:${NC}                                            "
        echo -e "${BLUE}║${NC}   • Umami (Product Analytics):                                        "
        echo -e "${BLUE}║${NC}     https://localhost/umami                                            "
        echo -e "${BLUE}║${NC}     Login: admin / umami (change after first login)                   "
        echo -e "${BLUE}╚════════════════════════════════════════════════════════════════════════════╝${NC}"
        echo ""
        echo -e "${YELLOW}📊 View logs:${NC}"
        echo -e "  docker compose -f docker-compose.services.yml logs -f"
        echo ""
        echo -e "${YELLOW}🛑 Stop services:${NC}"
        echo -e "  ./start-services.sh stop"
        echo -e "  or"
        echo -e "  docker compose -f docker-compose.services.yml down"
        echo ""
        ;;
        
    down|stop)
        echo -e "${YELLOW}🛑 Stopping services...${NC}"
        docker compose -f docker-compose.services.yml down
        echo -e "${GREEN}✓ Services stopped${NC}"
        ;;
        
    restart)
        echo -e "${YELLOW}🔄 Restarting services...${NC}"
        docker compose -f docker-compose.services.yml restart
        echo -e "${GREEN}✓ Services restarted${NC}"
        ;;
        
    logs)
        echo -e "${BLUE}📋 Showing logs (Ctrl+C to exit)...${NC}"
        docker compose -f docker-compose.services.yml logs -f
        ;;
        
    status)
        echo -e "${BLUE}📊 Service Status:${NC}"
        echo ""
        docker compose -f docker-compose.services.yml ps
        ;;
        
    clean)
        echo -e "${YELLOW}🧹 Cleaning up (removing containers and volumes)...${NC}"
        read -p "Are you sure? This will delete all data! (y/N) " -n 1 -r
        echo
        if [[ $REPLY =~ ^[Yy]$ ]]; then
            docker compose -f docker-compose.services.yml down -v
            echo -e "${GREEN}✓ Cleanup complete${NC}"
        else
            echo -e "${YELLOW}Cleanup cancelled${NC}"
        fi
        ;;
        
    rebuild)
        echo -e "${YELLOW}🔨 Rebuilding services...${NC}"
        docker compose -f docker-compose.services.yml build --no-cache
        docker compose -f docker-compose.services.yml up -d
        echo -e "${GREEN}✓ Services rebuilt and started${NC}"
        ;;
        
    help|--help|-h)
        echo -e "${BLUE}Usage:${NC} ./start-services.sh [COMMAND]"
        echo ""
        echo -e "${BLUE}Commands:${NC}"
        echo -e "  ${GREEN}up, start${NC}     Start all services (default)"
        echo -e "  ${GREEN}down, stop${NC}    Stop all services"
        echo -e "  ${GREEN}restart${NC}       Restart all services"
        echo -e "  ${GREEN}logs${NC}          Show service logs"
        echo -e "  ${GREEN}status${NC}        Show service status"
        echo -e "  ${GREEN}clean${NC}         Stop and remove all containers and volumes"
        echo -e "  ${GREEN}rebuild${NC}       Rebuild and restart all services"
        echo -e "  ${GREEN}help${NC}          Show this help message"
        echo ""
        echo -e "${BLUE}Examples:${NC}"
        echo -e "  ./start-services.sh              # Start services"
        echo -e "  ./start-services.sh stop         # Stop services"
        echo -e "  ./start-services.sh logs         # View logs"
        echo ""
        ;;
        
    *)
        echo -e "${RED}❌ Unknown command: $COMMAND${NC}"
        echo -e "Run './start-services.sh help' for usage information"
        exit 1
        ;;
esac

