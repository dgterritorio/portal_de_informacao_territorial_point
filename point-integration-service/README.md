# PoInT REST API

REST API module for the Portugal data visualization platform (point-data-viz).

## Overview

This Spring Boot application provides REST endpoints for serving Portugal statistical data including:
- Population data
- Economic indicators
- Demographic information
- Summary statistics

## Technology Stack

- **Java**: 21
- **Spring Boot**: 3.5.5
- **Database**: PostgreSQL
- **Build Tool**: Maven

## Prerequisites

- Java 21 or higher
- Maven 3.9+
- PostgreSQL 15+ (optional for development)

## Getting Started

### Running Locally

1. **Build the project:**
   ```bash
   mvn clean install
   ```

2. **Run the application:**
   ```bash
   mvn spring-boot:run
   ```

   The API will be available at:
   - **With nginx**: `https://localhost/api`
   - **Direct access**: `http://localhost:8081`

### Running with Docker

1. **Build the Docker image:**
   ```bash
   docker build -t point-rest:latest .
   ```

2. **Run the container:**
   ```bash
   docker run -p 8081:8081 point-rest:latest
   ```

## API Endpoints

### Population Data
```
GET /api/population
```
Returns population data by year.

**Response Example:**
```json
[
  {
    "year": 2023,
    "population": 10639726
  }
]
```

### Economic Data
```
GET /api/economic
```
Returns economic indicators by year (GDP, unemployment, inflation).

**Response Example:**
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

### Demographics Data
```
GET /api/demographics
```
Returns demographic data by age group.

**Response Example:**
```json
[
  {
    "ageGroup": "0-14",
    "population": 1383000,
    "percentage": 13.0
  }
]
```

### Summary Statistics
```
GET /api/summary
```
Returns summary statistics for Portugal.

**Response Example:**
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

### Health Check
```
GET /actuator/health
```
Returns application health status.

## Configuration

Configuration is managed through `application.properties`:

- **Server Port**: 8081
- **Database**: PostgreSQL (localhost:5432/point)
- **CORS**: Configured for localhost:3000 (point-data-viz)

## CORS Configuration

The API is configured to accept requests from:
- `https://localhost` (nginx reverse proxy)
- `http://localhost:3000` (development)
- `http://localhost:3001` (backoffice development)
- `https://point.dgterritorio.gov.pt` (production)

## Development

### Project Structure

```
point-rest/
├── src/
│   ├── main/
│   │   ├── java/pt/gov/dgt/point/rest/
│   │   │   ├── PointRestApplication.java
│   │   │   ├── config/
│   │   │   │   └── WebConfig.java
│   │   │   ├── controller/
│   │   │   │   ├── PopulationController.java
│   │   │   │   ├── EconomicController.java
│   │   │   │   ├── DemographicsController.java
│   │   │   │   └── SummaryController.java
│   │   │   └── dto/
│   │   │       ├── PopulationData.java
│   │   │       ├── EconomicData.java
│   │   │       ├── DemographicData.java
│   │   │       └── SummaryData.java
│   │   └── resources/
│   │       └── application.properties
│   └── test/
├── Dockerfile
├── pom.xml
└── README.md
```

### Adding New Endpoints

1. Create a DTO in `dto/` package
2. Create a controller in `controller/` package
3. Add `@RestController` and `@RequestMapping` annotations
4. Implement GET/POST methods as needed

### Database Integration

Currently using mock data. To integrate with PostgreSQL:

1. Create entity classes in a new `entity/` package
2. Create repository interfaces in a new `repository/` package
3. Create service classes in a new `service/` package
4. Update controllers to use services instead of mock data

## Testing

Run tests with:
```bash
mvn test
```

## Integration with point-web

The point-web frontend is configured to call these endpoints. To connect:

1. Start all services with `./start-services.sh`
2. Access the frontend at `https://localhost/`
3. The frontend calls the API via nginx at `https://localhost/api/*`

For local development without nginx:
1. Start point-integration-service on port 8081
2. Start point-web on port 3000
3. Configure `NEXT_PUBLIC_API_BASE_URL=http://localhost:8081`

## License

Copyright © 2025 Direção-Geral do Território

