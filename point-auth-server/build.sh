#!/bin/bash

# Build script for point-auth-server Docker image
# This script builds the custom Keycloak image with providers and themes

set -e

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Get script directory
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
PROJECT_ROOT="$( cd "$SCRIPT_DIR/.." && pwd )"

echo -e "${BLUE}╔════════════════════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║                                                            ║${NC}"
echo -e "${BLUE}║         PoInT Auth Server - Build Script                  ║${NC}"
echo -e "${BLUE}║                                                            ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════════════════════════╝${NC}"
echo ""

# Read version
VERSION=$(cat "$SCRIPT_DIR/VERSION")
echo -e "${BLUE}📦 Building point-auth-server:${VERSION}${NC}"
echo ""

# Parse command line arguments
NO_CACHE=""
PUSH=false

while [[ $# -gt 0 ]]; do
    case $1 in
        --no-cache)
            NO_CACHE="--no-cache"
            shift
            ;;
        --push)
            PUSH=true
            shift
            ;;
        *)
            echo -e "${RED}Unknown option: $1${NC}"
            exit 1
            ;;
    esac
done

# Build the image
echo -e "${BLUE}🔨 Building Docker image...${NC}"
cd "$SCRIPT_DIR"

docker build $NO_CACHE \
    -t point-auth-server:latest \
    -t point-auth-server:${VERSION} \
    .

if [ $? -eq 0 ]; then
    echo ""
    echo -e "${GREEN}✅ Build successful!${NC}"
    echo ""
    echo -e "${BLUE}📦 Images created:${NC}"
    echo -e "   • point-auth-server:latest"
    echo -e "   • point-auth-server:${VERSION}"
    echo ""
else
    echo -e "${RED}❌ Build failed${NC}"
    exit 1
fi

# Push to registry if requested
if [ "$PUSH" = true ]; then
    echo -e "${BLUE}📤 Pushing to registry...${NC}"
    
    # Tag for GHCR
    docker tag point-auth-server:${VERSION} ghcr.io/integramindpt/point/point-auth-server:${VERSION}
    docker tag point-auth-server:latest ghcr.io/integramindpt/point/point-auth-server:latest
    
    # Push
    docker push ghcr.io/integramindpt/point/point-auth-server:${VERSION}
    docker push ghcr.io/integramindpt/point/point-auth-server:latest
    
    echo -e "${GREEN}✅ Pushed to registry${NC}"
fi

echo -e "${BLUE}💡 Next steps:${NC}"
echo -e "   1. Start the service:"
echo -e "      docker compose -f ../docker-compose.services.yml up -d point-auth-server"
echo ""
echo -e "   2. View logs:"
echo -e "      docker logs -f point-auth-server"
echo ""
echo -e "   3. Access admin console:"
echo -e "      https://localhost/auth/admin"
echo ""

