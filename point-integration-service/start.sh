#!/bin/bash

echo "🚀 Starting PoInT REST API..."
echo ""

# Check if Java is installed
if ! command -v java &> /dev/null; then
    echo "❌ Java is not installed. Please install Java 21 or higher."
    exit 1
fi

# Check Java version
JAVA_VERSION=$(java -version 2>&1 | awk -F '"' '/version/ {print $2}' | cut -d'.' -f1)
if [ "$JAVA_VERSION" -lt 21 ]; then
    echo "❌ Java 21 or higher is required. Current version: $JAVA_VERSION"
    exit 1
fi

echo "✓ Java version: $(java -version 2>&1 | head -n 1)"
echo ""

# Build the project
echo "📦 Building the project..."
mvn clean package -DskipTests

if [ $? -ne 0 ]; then
    echo "❌ Build failed"
    exit 1
fi

echo ""
echo "✓ Build successful"
echo ""

# Run the application
echo "🎯 Starting the application on port 8081..."
echo "   API will be available at: http://localhost:8081"
echo "   Health check: http://localhost:8081/actuator/health"
echo ""
echo "Press Ctrl+C to stop the server"
echo ""

java -jar target/point-rest-1.0-SNAPSHOT.jar

