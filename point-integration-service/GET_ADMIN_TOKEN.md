# How to Get Your Admin Token for CSV Import

This guide explains how to obtain an admin token to use the CSV import API.

## Prerequisites

- All services must be running (nginx, keycloak, point-integration-service)
- Start with: `docker-compose -f docker-compose.services.yml up -d`
- You need admin credentials for the `point-backoffice` realm

## Default Admin Credentials

Based on your setup script, the default admin user is:

- **Username**: `admin`
- **Password**: `admin123`
- **Realm**: `point-backoffice`

## Quick Start (Recommended)

Here's a complete working example using a one-line command:

```bash
# Get token and import CSV file in one command
TOKEN=$(curl -k -s -X POST "https://localhost/auth/realms/point-backoffice/protocol/openid-connect/token" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "client_id=point-backoffice" \
  -d "username=admin" \
  -d "password=admin123" \
  -d "grant_type=password" | jq -r '.access_token') && \
curl -k -X POST "https://localhost/api/admin/catalog/import/csv?mode=REPLACE" \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@BD_PERGUNTAS e Respostas - POiNT.csv"
```

**Note**: This requires `jq` to be installed for JSON parsing.

**That's it!** This will import your CSV file. Continue reading for alternative methods and troubleshooting.

---

## Method 1: Using cURL (Command Line)

### Step 1: Get the Access Token

```bash
curl -k -X POST "https://localhost/auth/realms/point-backoffice/protocol/openid-connect/token" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "client_id=point-backoffice" \
  -d "username=admin" \
  -d "password=admin123" \
  -d "grant_type=password"
```

**Note**: The `-k` flag is needed because the local SSL certificate is self-signed.

This will return a JSON response like:

```json
{
  "access_token": "eyJhbGciOiJSUzI1NiIsInR5cCIgOiAiSldUIiwia2lkIiA6ICJ...",
  "expires_in": 3600,
  "refresh_expires_in": 1800,
  "refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCIgOiAiSldUIiwia2lkIiA6ICJ...",
  "token_type": "Bearer"
}
```

### Step 2: Extract the Token

Copy the value of `access_token` from the response.

### Step 3: Use the Token for CSV Import

```bash
# Replace YOUR_ADMIN_TOKEN with the actual token from step 2
curl -k -X POST "https://localhost/api/admin/catalog/import/csv?mode=APPEND" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -F "file=@BD_PERGUNTAS e Respostas - POiNT.csv"
```

## Method 2: One-Line Command (Automatic)

This command automatically extracts the token and uses it:

```bash
TOKEN=$(curl -k -s -X POST "https://localhost/auth/realms/point-backoffice/protocol/openid-connect/token" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "client_id=point-backoffice" \
  -d "username=admin" \
  -d "password=admin123" \
  -d "grant_type=password" | jq -r '.access_token')

curl -k -X POST "https://localhost/api/admin/catalog/import/csv?mode=APPEND" \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@BD_PERGUNTAS e Respostas - POiNT.csv"
```

**Note**: This requires `jq` to be installed for JSON parsing.

## Method 3: Using Postman

1. **Get Token Request**:
   - Method: `POST`
   - URL: `https://localhost/auth/realms/point-backoffice/protocol/openid-connect/token`
   - Settings:
     - Disable SSL certificate verification (Settings → General → SSL certificate verification: OFF)
   - Headers:
     - `Content-Type: application/x-www-form-urlencoded`
   - Body (x-www-form-urlencoded):
     - `client_id`: `point-backoffice`
     - `username`: `admin`
     - `password`: `admin123`
     - `grant_type`: `password`
   - Send the request and copy the `access_token` from the response

2. **CSV Import Request**:
   - Method: `POST`
   - URL: `https://localhost/api/admin/catalog/import/csv?mode=APPEND`
   - Headers:
     - `Authorization: Bearer YOUR_TOKEN_HERE`
   - Body (form-data):
     - Key: `file` (type: File)
     - Value: Select your CSV file

## Method 4: Using the Backoffice UI

If you have the backoffice application running:

1. Open `http://localhost:3001` (or your backoffice URL)
2. Login with admin credentials
3. Open browser Developer Tools (F12)
4. Go to the Console tab
5. Run this JavaScript:
   ```javascript
   localStorage.getItem('kc_token')
   ```
6. Copy the token value (without quotes)
7. Use it in your cURL command

## Token Expiration

- Access tokens typically expire after **1 hour** (3600 seconds)
- If you get a `401 Unauthorized` error, your token has expired
- Simply request a new token using any of the methods above

## Troubleshooting

### Error: "401 Unauthorized"
- Your token has expired - get a new one
- You're not using an admin user - make sure you're using the `admin` account
- Wrong realm - make sure you're getting the token from `point-backoffice` realm

### Error: "Connection refused"
- Keycloak is not running - start it with `docker-compose -f docker-compose.services.yml up -d`
- Nginx is not running - make sure all services are up
- Wrong URL - Keycloak is accessible via nginx at `https://localhost/auth`

### Error: "Invalid credentials"
- Wrong username or password
- Check if the admin user exists in the `point-backoffice` realm
- Run the setup script: `./scripts/setup-keycloak.sh`

## Security Notes

⚠️ **Important**: 
- Never share your access tokens
- Never commit tokens to version control
- Tokens are sensitive credentials - treat them like passwords
- Use environment variables for automation scripts
- In production, use proper secret management

## Complete Example

Here's a complete example for importing the CSV file:

```bash
# 1. Get the token
TOKEN=$(curl -k -s -X POST "https://localhost/auth/realms/point-backoffice/protocol/openid-connect/token" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "client_id=point-backoffice" \
  -d "username=admin" \
  -d "password=admin123" \
  -d "grant_type=password" | grep -o '"access_token":"[^"]*' | cut -d'"' -f4)

# 2. Import the CSV file
curl -k -X POST "https://localhost/api/admin/catalog/import/csv?mode=REPLACE" \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@BD_PERGUNTAS e Respostas - POiNT.csv"
```

**Note**: The `-k` flag tells curl to skip SSL certificate verification (needed for self-signed certificates in development).

