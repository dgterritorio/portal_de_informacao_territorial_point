#!/bin/bash

# Build script for Autenticação.Gov Keycloak Provider
# This script builds the JAR and optionally deploys it to a running Keycloak container

set -e

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${BLUE}🔨 Building Autenticação.Gov Keycloak Provider...${NC}"
echo ""

# Get script directory
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$SCRIPT_DIR"

# Clean and build
echo -e "${BLUE}📦 Running Maven build...${NC}"
mvn clean package

if [ $? -eq 0 ]; then
    echo ""
    echo -e "${GREEN}✅ Build successful!${NC}"
    echo -e "${GREEN}   JAR location: target/autenticacao-gov-provider.jar${NC}"
else
    echo ""
    echo -e "${RED}❌ Build failed!${NC}"
    exit 1
fi

# Check if we should deploy
if [ "$1" == "--deploy" ] || [ "$1" == "-d" ]; then
    echo ""
    echo -e "${BLUE}🚀 Deploying to Keycloak container...${NC}"
    
    CONTAINER_NAME="point-keycloak"
    
    # Check if container is running
    if ! docker ps --format '{{.Names}}' | grep -q "^${CONTAINER_NAME}$"; then
        echo -e "${RED}❌ Keycloak container '${CONTAINER_NAME}' is not running!${NC}"
        echo -e "${RED}   Start it with: docker compose -f docker-compose.services.yml up -d keycloak${NC}"
        exit 1
    fi
    
    # Copy JAR to container
    echo -e "${BLUE}   Copying JAR to container...${NC}"
    docker cp target/autenticacao-gov-provider.jar ${CONTAINER_NAME}:/opt/keycloak/providers/
    
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}   ✅ JAR copied successfully${NC}"
        
        # Restart Keycloak
        echo ""
        echo -e "${BLUE}   Restarting Keycloak...${NC}"
        docker restart ${CONTAINER_NAME}
        
        echo ""
        echo -e "${GREEN}✅ Deployment complete!${NC}"
        echo -e "${GREEN}   The provider will be available after Keycloak restarts.${NC}"
        echo ""
        echo -e "${BLUE}💡 To verify:${NC}"
        echo -e "   1. Wait for Keycloak to start (check logs: docker logs -f ${CONTAINER_NAME})"
        echo -e "   2. Go to: https://localhost/auth/admin"
        echo -e "   3. Select realm → Identity Providers → Add provider"
        echo -e "   4. Look for 'Autenticação.Gov' in the dropdown"
    else
        echo -e "${RED}❌ Failed to copy JAR to container!${NC}"
        exit 1
    fi
else
    echo ""
    echo -e "${BLUE}💡 To deploy to Keycloak:${NC}"
    echo -e "   ./build.sh --deploy"
    echo ""
    echo -e "${BLUE}   Or manually:${NC}"
    echo -e "   docker cp target/autenticacao-gov-provider.jar point-keycloak:/opt/keycloak/providers/"
    echo -e "   docker restart point-keycloak"
fi

echo ""

