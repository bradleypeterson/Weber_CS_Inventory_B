# Inventory Tracker

Weber State University's asset inventory application has a React frontend in `web`,
an Express API in `api`, and shared schemas in `@types`.

## Set up a local checkout

1. Install Node.js 22.x and MySQL. Check `node -v` in the terminal you will use.
   On Windows, choose a checkout path without an ampersand. npm's generated
   command files can split that character while installing native dependencies.
2. From the repository root, run `.\setup.ps1` on Windows or `bash setup.sh` on
   macOS/Linux. Setup runs `npm ci` in all three packages and creates `web/.env`
   with `VITE_API_URL=http://localhost:8080` if it is missing.
3. Create an empty local MySQL database named `tech_inventory`. Create
   `api/.env` with your own credentials and a local JWT secret.

```dotenv
PORT=8080
DB_HOST=localhost
DB_PORT=3306
DB_USER=your_local_user
DB_PASSWORD=your_local_password
DB_NAME=tech_inventory
JWT_SECRET=replace_with_a_random_local_secret
```

4. From `api`, run `npm run dbinit` and then `npm run dbseed`. **dbinit drops
   and recreates tables in the configured database.** The baseline seed creates
   reference data and accounts. To populate a demo inventory, run
   `npm run dbseed:analytics` afterward.
5. From the repository root, run `.\start_dev.ps1` on Windows or
   `bash start_dev.sh` on macOS/Linux. The Bash launcher uses `npx concurrently`
   and may prompt to install it on first use. Open the local URL printed by Vite.

See the [final handoff](Documents/FINAL_HANDOFF.md) for seed accounts and verification
commands and the [frontend guide](Documents/FRONTEND_GUIDE.md) for routing conventions.
