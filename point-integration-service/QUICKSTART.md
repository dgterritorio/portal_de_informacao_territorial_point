# PoInT REST API - Quick Start Guide

## ✅ Module Created Successfully!

The `point-rest` Spring Boot module has been created and is ready to serve data to the `point-data-viz` frontend.

## 📁 Project Structure

```
point-rest/
├── src/
│   ├── main/
│   │   ├── java/pt/gov/dgt/point/rest/
│   │   │   ├── PointRestApplication.java          # Main Spring Boot application
│   │   │   ├── config/
│   │   │   │   └── WebConfig.java                 # CORS configuration
│   │   │   ├── controller/
│   │   │   │   ├── PopulationController.java      # Population data endpoint
│   │   │   │   ├── EconomicController.java        # Economic data endpoint
│   │   │   │   ├── DemographicsController.java    # Demographics endpoint
│   │   │   │   └── SummaryController.java         # Summary statistics endpoint
│   │   │   └── dto/
│   │   │       ├── PopulationData.java            # Population DTO
│   │   │       ├── EconomicData.java              # Economic DTO
│   │   │       ├── DemographicData.java           # Demographic DTO
│   │   │       └── SummaryData.java               # Summary DTO
│   │   └── resources/
│   │       └── application.properties             # Application configuration
│   └── test/
│       └── java/pt/gov/dgt/point/rest/
│           └── PointRestApplicationTests.java     # Basic test
├── Dockerfile                                      # Docker configuration
├── docker-compose.yml                              # Docker Compose with PostgreSQL
├── pom.xml                                         # Maven configuration
├── start.sh                                        # Quick start script
├── README.md                                       # Full documentation
└── QUICKSTART.md                                   # This file
```

## 🚀 Running the Application

### Option 1: Using Maven (Recommended for Development)

```bash
cd point-rest
mvn spring-boot:run
```

The API will be available at: **http://localhost:8081**

### Option 2: Using the Start Script

```bash
cd point-rest
./start.sh
```

### Option 3: Using Docker Compose (with PostgreSQL)

```bash
cd point-rest
docker-compose up
```

This will start both the REST API and a PostgreSQL database.

## 🔌 Available Endpoints

### 1. Population Data
```bash
GET http://localhost:8081/api/population
```

**Response:**
```json
[
  {
    "year": 2023,
    "population": 10639726
  }
]
```

### 2. Economic Data
```bash
GET http://localhost:8081/api/economic
```

**Response:**
```json
[
  {
    "year": 2023,
    "gdp": 267892.0,
    "unemployment": 6.5,
    "inflation": 4.3
  }
]
```

### 3. Demographics Data
```bash
GET http://localhost:8081/api/demographics
```

**Response:**
```json
[
  {
    "ageGroup": "0-14",
    "population": 1383000,
    "percentage": 13.0
  }
]
```

### 4. Summary Statistics
```bash
GET http://localhost:8081/api/summary
```

**Response:**
```json
{
  "summary": {
    "totalPopulation": 10639726,
    "medianAge": 46.2,
    "gdpPerCapita": 25180.0,
    "unemploymentRate": 6.5
  }
}
```

### 5. Health Check
```bash
GET http://localhost:8081/actuator/health
```

## 🧪 Testing the Endpoints

```bash
# Test population endpoint
curl http://localhost:8081/api/population

# Test economic endpoint
curl http://localhost:8081/api/economic

# Test demographics endpoint
curl http://localhost:8081/api/demographics

# Test summary endpoint
curl http://localhost:8081/api/summary

# Test health check
curl http://localhost:8081/actuator/health
```

## 🔗 Connecting to point-data-viz

The `point-rest` API is configured with CORS to allow requests from:
- `http://localhost:3000` (point-data-viz development server)
- `http://localhost:8080`
- `https://point.dgterritorio.gov.pt` (production)

To connect the frontend to this backend, update the API calls in `point-data-viz` to use:
```
http://localhost:8081/api/*
```

## 📊 Current Status

✅ **Application compiles successfully**  
✅ **All REST endpoints working**  
✅ **CORS configured for frontend**  
✅ **Mock data serving correctly**  
✅ **Health check endpoint active**  
✅ **Docker support included**  

⚠️ **Note:** Currently using mock data. PostgreSQL connection is configured but optional for development.

## 🔧 Configuration

### Port Configuration
The application runs on port **8081** by default. To change:

Edit `src/main/resources/application.properties`:
```properties
server.port=8081
```

### Database Configuration
PostgreSQL is configured but not required for mock data:

```properties
spring.datasource.url=jdbc:postgresql://localhost:5432/point
spring.datasource.username=point
spring.datasource.password=point
```

## 📝 Next Steps

1. **Replace mock data with real database queries**
   - Create entity classes
   - Create repository interfaces
   - Create service layer
   - Update controllers to use services

2. **Add more endpoints as needed**
   - Regional data (NUTS II)
   - Education statistics
   - Industry employment data

3. **Add authentication/authorization**
   - Spring Security
   - JWT tokens
   - Role-based access control

4. **Add API documentation**
   - Swagger/OpenAPI
   - API versioning

5. **Add caching**
   - Redis
   - Spring Cache

## 🎉 Success!

The `point-rest` module is now running and ready to serve data to the `point-data-viz` frontend!

**API Base URL:** http://localhost:8081  
**Health Check:** http://localhost:8081/actuator/health  
**Frontend:** http://localhost:3000 (point-data-viz)

