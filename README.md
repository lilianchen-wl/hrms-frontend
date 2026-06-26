# tpe-doit-ict-hrms-frontend

## Deploy (Firebase Hosting)

### 1) Environment
- UAT: `.env.uat`
- PROD: `.env.production`

Example:

```env
VITE_API_BASE_URL=https://ict-hrms-api-uat-469590447264.asia-east1.run.app
```

### 2) Build

```bash
npm run build:uat
npm run build:prod
```

### 3) Deploy

```bash
# Deploy to current default project
firebase deploy --only hosting

# Deploy by alias
npm run deploy:uat
npm run deploy:prod
```

### 4) Firebase project mapping

`.firebaserc`:

```json
{
  "projects": {
    "default": "ict_hrms",
    "uat": "ict_hrms",
    "prod": "ict_hrms"
  }
}
```

Note: `uat`/`prod` currently point to the same Firebase project. Update `uat` after the UAT project is created.
