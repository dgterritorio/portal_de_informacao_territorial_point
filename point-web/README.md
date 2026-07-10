# Point Data Visualization POC

A modern data visualization platform similar to Data USA, built with Next.js, TypeScript, Recharts, and **Ágora Design System**.

## Features

- 🔍 **Geographic Search**: Integration with DGTerritório OGC API for SNIG data
- 📊 **Interactive Charts**: Line charts, bar charts, pie charts, and more
- 📈 **Real-time Data**: Mock API endpoints simulating government data sources
- 🎨 **Ágora Design System**: Official Portuguese government design system
- 🇵🇹 **Portuguese UI**: Interface in Portuguese following government standards
- ⚡ **Fast Performance**: Built with Next.js for optimal performance
- 🔄 **Data Fetching**: SWR for efficient data fetching and caching
- ♿ **Accessible**: WCAG compliant following Ágora guidelines
- 🐳 **Docker Ready**: Containerized for easy deployment

## Tech Stack

- **Framework**: Next.js 14 with TypeScript
- **Design System**: Ágora Design System (@ama-pt/agora-design-system)
- **Styling**: Tailwind CSS with Ágora tokens
- **Charts**: Recharts (React wrapper for D3.js)
- **Data Fetching**: SWR
- **Containerization**: Docker

## Getting Started

### Prerequisites

- Node.js 20+ 
- npm or yarn
- Docker (optional, for containerized deployment)

### Local Development

1. **Install dependencies**:
   ```bash
   cd point-data-viz
   npm install
   ```

2. **Run the development server**:
   ```bash
   npm run dev
   ```

3. **Open your browser**:
   Navigate to [http://localhost:3000](http://localhost:3000)

### Docker Deployment

1. **Build the Docker image**:
   ```bash
   docker build -t point-data-viz:latest .
   ```

2. **Run the container**:
   ```bash
   docker run -p 3000:3000 point-data-viz:latest
   ```

3. **Or use Docker Compose**:
   ```bash
   docker-compose up -d
   ```

### Integration with Point Infrastructure

To integrate with the existing Point infrastructure:

1. Start all services with the convenience script:
   ```bash
   ./start-services.sh
   ```

2. Or use Docker Compose directly:
   ```bash
   docker-compose -f docker-compose.services.yml up -d
   ```

The service will be available at `https://localhost/` (via nginx reverse proxy)

## Project Structure

```
point-data-viz/
├── src/
│   ├── components/          # Reusable React components
│   │   ├── LineChart.tsx    # Line chart component
│   │   ├── BarChart.tsx     # Bar chart component
│   │   ├── PieChart.tsx     # Pie chart component
│   │   ├── StatCard.tsx     # Statistics card component
│   │   └── DataTable.tsx    # Data table component
│   ├── data/                # Mock data
│   │   └── mockData.ts      # Sample government statistics
│   ├── pages/               # Next.js pages
│   │   ├── api/             # API routes
│   │   │   ├── population.ts
│   │   │   ├── economic.ts
│   │   │   ├── demographics.ts
│   │   │   └── summary.ts
│   │   ├── _app.tsx         # App wrapper
│   │   └── index.tsx        # Main dashboard page
│   └── styles/              # Global styles
│       └── globals.css
├── public/                  # Static assets
├── Dockerfile              # Docker configuration
├── docker-compose.yml      # Docker Compose configuration
├── package.json            # Dependencies
├── tsconfig.json           # TypeScript configuration
├── tailwind.config.js      # Tailwind CSS configuration
└── next.config.js          # Next.js configuration
```

## Available API Endpoints

- `GET /api/population` - Population data over time
- `GET /api/economic` - Economic indicators (GDP, unemployment, inflation)
- `GET /api/demographics` - Demographic data by age and gender
- `GET /api/summary` - Summary statistics including regions, education, and industries

## Ágora Design System Integration

This POC uses the official **Ágora Design System** from the Portuguese government:

- **Official Package**: `@ama-pt/agora-design-system` v3.3.4
- **Design Tokens**: Primary colors, typography (Lato font), spacing
- **Components**: Custom components following Ágora guidelines
- **Accessibility**: WCAG 2.1 AA compliance
- **Portuguese Interface**: All labels and text in Portuguese
- **Documentation**: [Ágora on ZeroHeight](https://zeroheight.com/1be481dc2/p/460dbe-paginas-de-conteudos-generica/b/24ffcf)
- **Storybook**: [Ágora Storybook](https://react.agora.gov.pt/)

## Features Included

### Search Functionality
- **Geographic Search**: Search Portuguese geographic data via DGTerritório OGC API
- **SNIG Integration**: Access to Sistema Nacional de Informação Geográfica
- **Real-time Results**: Instant search with loading states
- **Error Handling**: Comprehensive error messages and recovery
- **Accessible**: Keyboard navigation and screen reader support

See [SEARCH-FEATURE.md](./SEARCH-FEATURE.md) for detailed documentation.

### Visualizations

1. **Cartões de Estatísticas**: Key metrics at a glance with Ágora styling
2. **Gráfico de Crescimento Populacional**: Line chart showing population trends
3. **Indicadores Económicos**: GDP, unemployment, and inflation trends
4. **Gráfico Demográfico**: Population by age group and gender
5. **Dados Regionais**: Population distribution by region
6. **Níveis de Educação**: Pie chart of education attainment
7. **Tabela de Emprego por Indústria**: Detailed employment statistics
8. **Tabela de Estatísticas Regionais**: Comprehensive regional data

## Customization

### Adding New Data Sources

1. Create a new data file in `src/data/`
2. Add a new API endpoint in `src/pages/api/`
3. Create or reuse visualization components
4. Update the main dashboard page

### Styling

The project uses Tailwind CSS. Customize colors and themes in `tailwind.config.js`.

### Charts

All chart components are in `src/components/`. They're built with Recharts and can be easily customized.

## Production Deployment

### Build for Production

```bash
npm run build
npm start
```

### Environment Variables

Create a `.env.local` file for environment-specific configuration:

```env
# Via nginx reverse proxy (recommended for Docker)
NEXT_PUBLIC_API_BASE_URL=https://localhost/api
NEXT_PUBLIC_KEYCLOAK_URL=https://localhost/auth
NEXT_PUBLIC_KEYCLOAK_REALM=point-frontend
NEXT_PUBLIC_KEYCLOAK_CLIENT_ID=point-web

# For local development without nginx
# NEXT_PUBLIC_API_BASE_URL=http://localhost:8081
# NEXT_PUBLIC_KEYCLOAK_URL=http://localhost:8180
```

## Performance Optimization

- Server-side rendering (SSR) for initial page load
- Static generation where possible
- SWR for client-side data fetching with caching
- Code splitting and lazy loading
- Optimized images and assets

## Future Enhancements

- [ ] Add real government data API integration
- [ ] Implement geographic map visualizations
- [ ] Add data filtering and search functionality
- [ ] Create detailed drill-down pages for each metric
- [ ] Add data export functionality (CSV, JSON, PDF)
- [ ] Implement user authentication
- [ ] Add data comparison tools
- [ ] Create custom dashboard builder
- [ ] Add real-time data updates via WebSocket
- [ ] Implement advanced analytics and predictions

## Contributing

This is a proof of concept. For production use, consider:

1. Integrating real data sources
2. Adding comprehensive error handling
3. Implementing proper authentication
4. Adding unit and integration tests
5. Setting up CI/CD pipelines
6. Implementing proper logging and monitoring

## License

[Add your license here]

## Support

For questions or issues, please contact the development team.

