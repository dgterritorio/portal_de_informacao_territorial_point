# Contributing to PoInT

Thank you for contributing to the PoInT (Portal de Informação Territorial) project! This guide will help you understand our development workflow and CI/CD processes.

## Table of Contents

- [Development Workflow](#development-workflow)
- [Branch Naming Convention](#branch-naming-convention)
- [Pull Request Process](#pull-request-process)
- [CI/CD Pipeline](#cicd-pipeline)
- [Local Development](#local-development)
- [Code Quality](#code-quality)

---

## Development Workflow

### 1. Create a Feature Branch

Always create a new branch from `main` for your work:

```bash
# Update main branch
git checkout main
git pull origin main

# Create feature branch
git checkout -b feature/your-feature-name
```

### 2. Make Your Changes

- Write clean, maintainable code
- Follow existing code style and conventions
- Add tests for new functionality
- Update documentation as needed

### 3. Commit Your Changes

Use clear, descriptive commit messages:

```bash
git add .
git commit -m "feat: add user authentication to backoffice"
```

**Commit message conventions:**
- `feat:` - New feature
- `fix:` - Bug fix
- `docs:` - Documentation changes
- `style:` - Code style changes (formatting, etc.)
- `refactor:` - Code refactoring
- `test:` - Adding or updating tests
- `chore:` - Maintenance tasks

### 4. Push Your Branch

```bash
git push origin feature/your-feature-name
```

### 5. Create a Pull Request

1. Go to GitHub repository
2. Click "New Pull Request"
3. Select your feature branch
4. Fill in PR template with:
   - Description of changes
   - Related issues
   - Testing performed
   - Screenshots (if UI changes)

---

## Branch Naming Convention

Use one of these prefixes for your branch names:

### `feature/*`
For new features or enhancements

**Examples:**
- `feature/user-authentication`
- `feature/analytics-dashboard`
- `feature/keycloak-integration`

### `bugfix/*`
For bug fixes

**Examples:**
- `bugfix/login-error`
- `bugfix/map-rendering`
- `bugfix/api-timeout`

### `hotfix/*`
For urgent production fixes

**Examples:**
- `hotfix/security-vulnerability`
- `hotfix/critical-crash`

### `docs/*`
For documentation-only changes

**Examples:**
- `docs/api-documentation`
- `docs/setup-guide`

---

## Pull Request Process

### Before Creating PR

1. **Ensure your branch is up to date:**
   ```bash
   git checkout main
   git pull origin main
   git checkout feature/your-feature-name
   git rebase main
   ```

2. **Run local tests:**
   ```bash
   # Backend
   cd point-integration-service
   mvn test
   
   # Backoffice
   cd point-backoffice
   npm run lint
   npm run build
   
   # Web
   cd point-web
   npm run lint
   npm run type-check
   npm run build
   ```

3. **Fix any issues** before pushing

### PR Requirements

✅ **Required for merge:**
- All CI checks must pass
- Code review approval from at least one team member
- No merge conflicts with `main`
- Branch is up to date with `main`

### PR Review Process

1. **Automated checks run** (Feature Validation workflow)
2. **Team member reviews** code
3. **Address feedback** if requested
4. **Approval granted** when ready
5. **Merge to main** (triggers Build workflow)

---

## CI/CD Pipeline

### Automated Workflows

#### On Pull Request (Feature Validation)

When you create or update a PR:

1. ✅ **Branch name validation** - Checks naming convention
2. ✅ **Changed files detection** - Identifies affected components
3. ✅ **Component validation** - Only validates changed components:
   - Backend: Maven compile + tests
   - Backoffice: Lint + build
   - Web: Lint + type-check + build
4. ✅ **Summary generation** - Shows validation results

**Time:** ~5-10 minutes (depending on changes)

#### On Merge to Main (Build and Test)

When PR is merged to `main`:

1. ✅ **Full backend build** - Maven package + tests
2. ✅ **Full backoffice build** - npm install + lint + build
3. ✅ **Full web build** - npm install + lint + type-check + build
4. ✅ **Docker images** - Build all Docker images
5. ✅ **Artifacts upload** - Store build artifacts (7 days)
6. ✅ **Summary generation** - Shows build results

**Time:** ~10-15 minutes

### Viewing CI Results

1. Go to **Actions** tab in GitHub
2. Click on your workflow run
3. View job details and logs
4. Check summary for quick overview

---

## Local Development

### Prerequisites

- **Java 21** (for backend)
- **Node.js 20** (for frontends)
- **Maven 3.9+** (for backend)
- **Docker & Docker Compose** (for full stack)

### Backend (Spring Boot)

```bash
cd point-integration-service

# Build
mvn clean package

# Run tests
mvn test

# Run locally
mvn spring-boot:run
```

**Runs on:** http://localhost:8081

### Backoffice (Next.js)

```bash
cd point-backoffice

# Install dependencies
npm ci

# Lint
npm run lint

# Build
npm run build

# Run dev server
npm run dev
```

**Runs on:** http://localhost:3001

### Web Frontend (Next.js)

```bash
cd point-web

# Install dependencies
npm ci

# Lint
npm run lint

# Type check
npm run type-check

# Build
npm run build

# Run dev server
npm run dev
```

**Runs on:** http://localhost:3000

### Full Stack (Docker Compose)

```bash
# Start all services
docker compose -f docker-compose.services.yml up -d

# View logs
docker compose -f docker-compose.services.yml logs -f

# Stop services
docker compose -f docker-compose.services.yml down
```

**Services:**
- Backend: http://localhost:8081
- Backoffice: http://localhost:3001
- Web: http://localhost:3000
- Keycloak: http://localhost:8180
- PostgreSQL: localhost:5432
- Redis: localhost:6379

---

## Code Quality

### Backend (Java)

- Follow Java naming conventions
- Use Lombok for boilerplate reduction
- Write unit tests for services
- Document public APIs with Javadoc
- Use Spring Boot best practices

### Frontend (TypeScript/React)

- Use TypeScript for type safety
- Follow React best practices
- Use functional components with hooks
- Keep components small and focused
- Write meaningful prop types

### General

- Keep functions small and focused
- Use meaningful variable names
- Add comments for complex logic
- Remove unused code
- Keep dependencies up to date

---

## Testing

### Backend Tests

```bash
cd point-integration-service
mvn test
```

**Test structure:**
- Unit tests: `src/test/java/**/*Test.java`
- Integration tests: `src/test/java/**/*IT.java`

### Frontend Tests

Currently, the frontends don't have automated tests. Consider adding:

```bash
# Install testing libraries
npm install --save-dev @testing-library/react @testing-library/jest-dom jest

# Run tests
npm test
```

---

## Common Issues

### Maven Build Fails

**Issue:** Dependencies not found

**Solution:**
```bash
mvn clean install -U
```

### npm Build Fails

**Issue:** Package lock out of sync

**Solution:**
```bash
rm -rf node_modules package-lock.json
npm install
```

### Docker Build Fails

**Issue:** Out of disk space

**Solution:**
```bash
docker system prune -a
```

### CI Checks Fail

**Issue:** Tests pass locally but fail in CI

**Solution:**
- Check Java/Node version matches CI
- Ensure all dependencies are in package.json/pom.xml
- Check for environment-specific issues

---

## Getting Help

- **Documentation:** Check `/docs` directory
- **Issues:** Create GitHub issue with details
- **Team:** Contact development team
- **CI/CD:** See `.github/workflows/README.md`

---

## Code of Conduct

- Be respectful and professional
- Provide constructive feedback
- Help others learn and grow
- Follow project guidelines
- Report issues responsibly

---

Thank you for contributing to PoInT! 🚀

