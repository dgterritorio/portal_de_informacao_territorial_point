# Quick Start Guide

Get the Point Data Visualization POC running in minutes!

**🇵🇹 This POC uses the Ágora Design System - the official Portuguese government design system.**

## Option 1: Quick Start (Recommended for Development)

```bash
cd point-data-viz
./start.sh
```

That's it! The script will:
1. Install dependencies if needed
2. Start the development server
3. Open the dashboard at http://localhost:3000

## Option 2: Manual Setup

### Step 1: Install Dependencies
```bash
cd point-data-viz
npm install --legacy-peer-deps
```

**Note**: The `--legacy-peer-deps` flag is required due to React type version differences between Next.js and Ágora Design System.

### Step 2: Run Development Server
```bash
npm run dev
```

### Step 3: Open Browser
Navigate to [http://localhost:3000](http://localhost:3000)

## Option 3: Docker Deployment

### Standalone Docker
```bash
cd point-data-viz
docker build -t point-data-viz:latest .
docker run -p 3000:3000 point-data-viz:latest
```

### With Docker Compose
```bash
cd point-data-viz
docker-compose up -d
```

## What You'll See

The dashboard includes (with **Ágora Design System** styling):

✅ **Barra de Pesquisa** - Search Portuguese geographic data
- Integration with DGTerritório OGC API
- Real-time search of SNIG (Sistema Nacional de Informação Geográfica)
- Displays schema properties, GeoJSON features, or raw results
- Full error handling and loading states

✅ **Cartões de Estatísticas** - Key US metrics at a glance
- População Total: 334.9M
- Idade Mediana: 38.7 anos
- Rendimento Médio: $74,580
- Taxa de Desemprego: 3.7%

✅ **Gráficos Interativos** (styled with Ágora colors)
- Crescimento populacional (2015-2023)
- Indicadores económicos (PIB, desemprego, inflação)
- Demografia por idade e género
- Distribuição populacional por região
- Níveis de educação
- Estatísticas de emprego por indústria

✅ **Tabelas de Dados** (with Ágora table styling)
- Emprego por indústria
- Estatísticas regionais com PIB e rendimento

✅ **Ágora Design System Features**
- Portuguese government color palette
- Lato typography
- Accessible components (WCAG 2.1 AA)
- Responsive design
- Portuguese language interface

## API Endpoints

Test the API endpoints directly:

- http://localhost:3000/api/population
- http://localhost:3000/api/economic
- http://localhost:3000/api/demographics
- http://localhost:3000/api/summary

## Troubleshooting

### Port 3000 Already in Use
```bash
# Use a different port
npm run dev -- -p 3001
```

### Dependencies Installation Issues
```bash
# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm install --legacy-peer-deps
```

**Important**: Always use `--legacy-peer-deps` when installing dependencies for this project.

### Docker Build Issues
```bash
# Clean build
docker-compose down
docker-compose build --no-cache
docker-compose up
```

## Next Steps

1. **Explore the Code**: Check out the components in `src/components/`
2. **Customize Data**: Modify `src/data/mockData.ts` with your own data
3. **Add Charts**: Create new visualization components
4. **Integrate APIs**: Replace mock data with real API calls
5. **Deploy**: Build for production with `npm run build`

## Production Build

```bash
# Build the application
npm run build

# Start production server
npm start
```

## Need Help?

- Check the main [README.md](./README.md) for detailed documentation
- Review the code in `src/` directory
- Examine the API routes in `src/pages/api/`

---

**Built with**: Next.js 14, TypeScript, Recharts, Tailwind CSS, **Ágora Design System**

**Ágora Resources**:
- [Ágora Design System Documentation](https://zeroheight.com/1be481dc2/p/460dbe-paginas-de-conteudos-generica/b/24ffcf)
- [Ágora Storybook](https://react.agora.gov.pt/)
- [Ágora NPM Package](https://www.npmjs.com/package/@ama-pt/agora-design-system)

