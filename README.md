# Football Express Generator

Express Generator - Football match coupon generator with statistics.

## Deployment on Vercel

This project is configured to run on Vercel using serverless functions.

### Environment Variables

Add these environment variables in Vercel dashboard:

- `MONGO_URI` - MongoDB connection string
- `DB_NAME` - Database name

### Project Structure

```
/
├── api/                 # Vercel serverless functions
│   ├── teams.js        # GET /api/teams
│   └── updateAll.js    # POST /api/updateAll
├── public/             # Static files
│   ├── index.html
│   ├── main.js
│   ├── style.css
│   └── ...
├── vercel.json         # Vercel configuration
└── package.json
```

### API Endpoints

- `GET /api/teams` - Get all teams data
- `POST /api/updateAll` - Update match results

### Local Development

For local development, use the Express server:

```bash
npm install
npm start
```

Server runs on `http://localhost:5800`

### Vercel Deployment

1. Push code to GitHub
2. Import project to Vercel
3. Add environment variables
4. Deploy

The API will be available at:
- `https://your-domain.vercel.app/api/teams`
- `https://your-domain.vercel.app/api/updateAll`

