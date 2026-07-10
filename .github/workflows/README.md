# GitHub Actions Workflows

## Available Workflows

### 1. Build and Test (`build.yml`)
**Trigger**: Manual (`workflow_dispatch`)

Builds and tests all components in the PoInT platform:
- Integration Service (Spring Boot)
- Backoffice (Next.js)
- Web Frontend (Next.js)
- Auth Server (Custom Keycloak)

Pushes all Docker images to GHCR when run on the main branch.

**Usage**:
```
GitHub UI: Actions → Build and Test → Run workflow
```

---

### 2. Build Specific Component (`build-component.yml`) ⭐ NEW
**Trigger**: Manual (`workflow_dispatch`)

Build only specific components instead of building everything.

**Parameters**:
- **Component**: Choose which component to build
  - `backend` - Integration Service only
  - `backoffice` - Backoffice only
  - `web` - Web Frontend only
  - `auth-server` - Auth Server only
  - `all` - All components
- **Push to GHCR**: Whether to push the built images to GitHub Container Registry (default: false)

**Usage**:
```
GitHub UI: Actions → Build Specific Component → Run workflow
  → Select component from dropdown
  → Check "Push to GHCR" if you want to publish
```

**Examples**:
- Build only auth-server for testing: Select `auth-server`, leave "Push to GHCR" unchecked
- Build and publish backend: Select `backend`, check "Push to GHCR"
- Build all without publishing: Select `all`, leave "Push to GHCR" unchecked

---

### 3. Backend Tests (`backend-tests.yml`)
**Trigger**: Manual (`workflow_dispatch`)

Runs comprehensive tests for the Spring Boot backend.

---

### 4. Code Quality (`code-quality.yml`)
**Trigger**: Manual (`workflow_dispatch`)

Runs code quality checks across all components.

---

### 5. Feature Validation (`feature-validation.yml`)
**Trigger**: Manual (`workflow_dispatch`)

Validates feature implementations and requirements.

---

### 6. Promote Versions (`promote-versions.yml`) 🆕

**Trigger:**
- Pull request closed on `main` branch (only when merged from `develop`)

**Purpose:**
Automatically removes the `-stage` suffix from all `VERSION` files when a PR from `develop` to `main` is merged. This promotes staging versions to production-ready versions.

**How it works:**
1. Detects PR merge from `develop` to `main`
2. Runs `scripts/strip-stage-suffix.sh` to find all `VERSION` files and strip the `-stage` suffix
3. Commits the changes with `chore: promote VERSION files to production [skip ci]`
4. Pushes the commit to `main`

**Key behaviors:**
- Only runs when `github.event.pull_request.merged == true` and `head.ref == 'develop'`
- Skips files that don't have the `-stage` suffix
- Uses `[skip ci]` to prevent triggering downstream workflows
- Idempotent: running twice has no effect on the second run

**Files affected:**
All `VERSION` files in the repository (e.g., `point-web/VERSION`, `point-integration-service/VERSION`, `point-backoffice/VERSION`, `point-auth-server/VERSION`, `point-intelligence/VERSION`).

---

This directory contains GitHub Actions workflows for the PoInT (Portal de Informação Territorial) project.

## Workflows

### 1. Build and Test (`build.yml`)

**Triggers:**
- Push to `main` branch
- Pull requests targeting `main` branch

**Purpose:**
Builds and tests all three components of the application after code is merged to main.

**Jobs:**

#### `build-backend`
- Builds the Spring Boot backend (`point-integration-service`)
- Uses Java 21 with Maven
- Runs unit tests
- Uploads JAR artifact

**Steps:**
1. Checkout code
2. Set up JDK 21 (Temurin distribution)
3. Build with Maven (`mvn clean package -DskipTests`)
4. Run tests (`mvn test`)
5. Upload artifact (retained for 7 days)

#### `build-backoffice`
- Builds the Next.js backoffice application
- Uses Node.js 20
- Runs linting
- Uploads build artifacts

**Steps:**
1. Checkout code
2. Set up Node.js 20
3. Install dependencies (`npm ci`)
4. Lint code (`npm run lint`)
5. Build application (`npm run build`)
6. Upload artifact (retained for 7 days)

#### `build-web`
- Builds the Next.js web frontend
- Uses Node.js 20
- Runs linting and type checking
- Uploads build artifacts

**Steps:**
1. Checkout code
2. Set up Node.js 20
3. Install dependencies (`npm ci`)
4. Lint code (`npm run lint`)
5. Type check (`npm run type-check`)
6. Build application (`npm run build`)
7. Upload artifact (retained for 7 days)

#### `build-docker`
- Builds Docker images for all components
- Only runs on push to `main` (not on PRs)
- Uses Docker Buildx with caching

**Steps:**
1. Checkout code
2. Set up Docker Buildx
3. Build Backend Docker image
4. Build Backoffice Docker image
5. Build Web Docker image

**Note:** Images are built but not pushed. To push to a registry, configure Docker login and change `push: false` to `push: true`.

#### `build-summary`
- Generates a summary of all build results
- Always runs (even if previous jobs fail)
- Creates a markdown summary in GitHub Actions UI

---

### 2. Feature Branch Validation (`feature-validation.yml`)

**Triggers:**
- Pull requests targeting `main` branch
- Events: opened, synchronize, reopened

**Purpose:**
Validates code changes in feature branches before merging. Optimized to only build components that have changed.

**Jobs:**

#### `check-branch`
- Validates branch naming convention
- Recommends patterns: `feature/*`, `bugfix/*`, `hotfix/*`
- Provides warnings if convention is not followed

#### `quick-validation`
- Lists all changed files
- Provides overview of what components are affected
- Uses `tj-actions/changed-files` to detect changes

#### `validate-backend`
- Only runs if backend files changed
- Validates Maven project structure
- Compiles code
- Runs unit tests

**Conditional execution:** Only runs if files in `point-integration-service/**` changed.

#### `validate-backoffice`
- Only runs if backoffice files changed
- Installs dependencies
- Lints code
- Builds application

**Conditional execution:** Only runs if files in `point-backoffice/**` changed.

#### `validate-web`
- Only runs if web frontend files changed
- Installs dependencies
- Lints code
- Type checks TypeScript
- Builds application

**Conditional execution:** Only runs if files in `point-web/**` changed.

#### `pr-summary`
- Generates validation summary
- Shows status of all validation jobs
- Fails if any validation fails

---

## Workflow Behavior

### On Feature Branch → Main PR

1. **Feature Validation** workflow runs
2. Only changed components are validated
3. Branch naming is checked
4. Summary is generated

### On Merge to Main

1. **Build and Test** workflow runs
2. All components are built (regardless of changes)
3. Docker images are built
4. Artifacts are uploaded
5. Summary is generated

---

## Caching

Both workflows use caching to speed up builds:

- **Maven:** Dependencies cached by `setup-java` action
- **npm:** Dependencies cached by `setup-node` action
- **Docker:** Build cache stored in GitHub Actions cache

---

## Artifacts

Build artifacts are uploaded and retained for 7 days:

- **Backend:** `point-integration-service/*.jar`
- **Backoffice:** `.next/` and `public/` directories
- **Web:** `.next/` and `public/` directories

To download artifacts:
1. Go to Actions tab in GitHub
2. Click on a workflow run
3. Scroll to "Artifacts" section
4. Download desired artifact

---

## Configuration

### Required Secrets

Currently, no secrets are required. If you want to push Docker images to a registry, add:

- `DOCKER_USERNAME` - Docker Hub username
- `DOCKER_PASSWORD` - Docker Hub password or access token

### Environment Variables

No environment variables are currently required for builds.

---

## Customization

### Adding Docker Push

To push Docker images to a registry, modify `build-docker` job in `build.yml`:

```yaml
- name: Log in to Docker Hub
  uses: docker/login-action@v3
  with:
    username: ${{ secrets.DOCKER_USERNAME }}
    password: ${{ secrets.DOCKER_PASSWORD }}

- name: Build and Push Backend Docker Image
  uses: docker/build-push-action@v5
  with:
    context: ./point-integration-service
    file: ./point-integration-service/Dockerfile
    push: true  # Changed from false
    tags: |
      your-registry/point-integration-service:latest
      your-registry/point-integration-service:${{ github.sha }}
```

### Adding Deployment

To add automatic deployment after successful build, add a new job:

```yaml
deploy:
  name: Deploy to Environment
  runs-on: ubuntu-latest
  needs: [build-backend, build-backoffice, build-web]
  if: github.event_name == 'push' && github.ref == 'refs/heads/main'
  
  steps:
    - name: Deploy to production
      run: |
        # Add your deployment commands here
        echo "Deploying to production..."
```

---

## Troubleshooting

### Build Fails on Maven

- Check Java version (must be 21)
- Verify `pom.xml` is valid
- Check for missing dependencies

### Build Fails on npm

- Check Node.js version (must be 20)
- Verify `package.json` and `package-lock.json` are in sync
- Try running `npm ci` locally

### Docker Build Fails

- Check Dockerfile syntax
- Verify all required files are in context
- Check for missing dependencies

---

## Best Practices

1. **Always create PRs from feature branches** - Use naming convention `feature/*`, `bugfix/*`, or `hotfix/*`
2. **Wait for validation to pass** - Don't merge PRs with failing checks
3. **Review build logs** - Check for warnings even if build succeeds
4. **Keep dependencies updated** - Regularly update Maven and npm dependencies
5. **Test locally first** - Run builds locally before pushing

---

## Monitoring

To monitor workflow runs:

1. Go to **Actions** tab in GitHub repository
2. Select a workflow from the left sidebar
3. View recent runs and their status
4. Click on a run to see detailed logs

---

## Support

For issues with GitHub Actions workflows:

1. Check workflow logs for error messages
2. Review this documentation
3. Check GitHub Actions documentation: https://docs.github.com/en/actions
4. Contact the development team

---

---

### 3. Backend Tests & Coverage (`backend-tests.yml`) 🆕

**Triggers:**
- Push to `main`/`develop` branches (backend changes only)
- Pull requests targeting `main`/`develop` (backend changes only)

**Purpose:**
Comprehensive backend testing with code coverage analysis using JaCoCo.

**Jobs:**

#### `test`
- Runs all unit tests with JaCoCo instrumentation
- Generates coverage reports (HTML, XML, CSV)
- Uploads coverage to PR comments
- Checks coverage thresholds
- Generates test summary

**Steps:**
1. Checkout code
2. Set up JDK 21
3. Run tests with coverage (`mvn clean test jacoco:report`)
4. Generate coverage badge
5. Upload JaCoCo report (30 days retention)
6. Upload test results (30 days retention)
7. Add coverage comment to PR
8. Check coverage threshold (minimum 50%)
9. Generate test summary

#### `quality-gate`
- Downloads coverage report
- Validates coverage against quality standards
- Fails if coverage < 50%

**Coverage Standards:**
- ✅ **Excellent:** ≥ 80%
- ✅ **Good:** ≥ 60%
- ⚠️ **Acceptable:** ≥ 50%
- ❌ **Below Threshold:** < 50%

#### `publish`
- Generates and commits coverage badge (main branch only)
- Updates `.github/badges/jacoco.svg`
- Auto-commits with `[skip ci]` tag

**Artifacts:**
- `jacoco-report` - HTML coverage report
- `test-results` - Surefire test results

---

### 4. Code Quality Analysis (`code-quality.yml`) 🆕

**Triggers:**
- Push to `main`/`develop` branches
- Pull requests targeting `main`/`develop`
- Weekly schedule (Monday 00:00 UTC)

**Purpose:**
Comprehensive code quality and security analysis for all components.

**Jobs:**

#### `backend-quality`
- Runs Maven verify
- Executes SpotBugs (if configured)
- Executes Checkstyle (if configured)
- Analyzes dependencies
- Generates dependency tree and analysis reports

**Steps:**
1. Checkout code
2. Set up JDK 21
3. Run Maven verify
4. Run SpotBugs check
5. Run Checkstyle check
6. Analyze dependencies
7. Upload dependency reports

#### `backoffice-quality`
- Runs ESLint on backoffice code
- Checks for security vulnerabilities (npm audit)
- Generates quality reports

**Steps:**
1. Checkout code
2. Set up Node.js 20
3. Install dependencies
4. Run ESLint with JSON output
5. Run npm security audit
6. Upload reports

#### `web-quality`
- Runs ESLint on web frontend code
- Checks for security vulnerabilities (npm audit)
- Generates quality reports

**Steps:**
1. Checkout code
2. Set up Node.js 20
3. Install dependencies
4. Run ESLint with JSON output
5. Run npm security audit
6. Upload reports

#### `security-scan`
- Runs Trivy vulnerability scanner
- Scans filesystem for security issues
- Uploads results to GitHub Security tab
- Generates SARIF report

**Steps:**
1. Checkout code
2. Run Trivy scanner
3. Upload SARIF to GitHub Security
4. Generate security summary

#### `quality-summary`
- Aggregates results from all quality jobs
- Generates comprehensive summary
- Shows status of each component

**Artifacts:**
- `dependency-reports` - Maven dependency analysis
- `backoffice-eslint-report` - ESLint results (JSON)
- `web-eslint-report` - ESLint results (JSON)
- `backoffice-security-audit` - npm audit results
- `web-security-audit` - npm audit results

---

## 📊 Coverage Reports

### Viewing Coverage Reports

1. **In GitHub Actions:**
   - Go to Actions → Backend Tests & Coverage
   - Click on a workflow run
   - Download `jacoco-report` artifact
   - Extract and open `index.html`

2. **In Pull Requests:**
   - Coverage report automatically added as comment
   - Shows overall coverage and changed files coverage
   - Updates on each push

3. **Coverage Badge:**
   - Located at `.github/badges/jacoco.svg`
   - Auto-updated on main branch
   - Add to README: `![Coverage](.github/badges/jacoco.svg)`

### Local Coverage Generation

```bash
cd point-integration-service
mvn clean test jacoco:report
open target/site/jacoco/index.html
```

---

## 🔒 Security Scanning

### Trivy Scanner

Scans for:
- OS package vulnerabilities
- Application dependency vulnerabilities
- Configuration issues
- Secrets in code

### Viewing Security Results

1. Go to **Security** tab in GitHub repository
2. Click **Code scanning alerts**
3. View Trivy findings
4. Filter by severity, status, etc.

### npm Audit

Checks for:
- Known vulnerabilities in npm packages
- Outdated dependencies
- Security advisories

---

## 🎯 Quality Gates

All workflows enforce quality gates:

| Gate | Threshold | Action |
|------|-----------|--------|
| Tests Pass | 100% | ❌ Fail build |
| Code Coverage | ≥ 50% | ❌ Fail build |
| Coverage (Changed Files) | ≥ 60% | ⚠️ Warning |
| Security Vulnerabilities | 0 critical | ⚠️ Warning |
| Build Success | All components | ❌ Fail build |

---

## Version History

- **v2.0** (2025-11-23) - Enhanced testing and quality workflows 🆕
  - Added Backend Tests & Coverage workflow
  - Added Code Quality Analysis workflow
  - Integrated JaCoCo coverage reporting
  - Added Trivy security scanning
  - Enhanced build workflow with coverage reports
  - Added coverage badges and PR comments

- **v1.0** (2025-11-11) - Initial workflows created
  - Build and Test workflow
  - Feature Branch Validation workflow
  - Support for all three components (backend, backoffice, web)

