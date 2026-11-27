# SIMCare

SIMCare is a backend prototype for reporting and tracking SIM card issues. It uses NestJS, TypeORM, MySQL, JWT and Postman.

## Run locally

1. Start MySQL. Import `simcare.sql` using MySQL Workbench, phpMyAdmin, or the MySQL client (run `source simcare.sql` from the MySQL shell with the project as your working directory).
2. Copy `.env.example` to `.env`. Enter the MySQL credentials, an administrator email, an administrator password of 8–128 characters, and a random JWT secret of at least 32 characters. The app creates the first admin on an empty database. Subsequent starts keep the saved admin account.
3. Run `npm ci`, then `npm run start:dev` using Node.js 20 or later. The API listens at `http://127.0.0.1:3000/api/v1`. To check the TypeScript build, run `npm run build`.
4. Import `SIMCare.postman_collection.json` into Postman. Set the collection variables `adminEmail`, `adminPassword` and `demoPassword` locally. Use a demo password of at least 8 characters. Run the collection from the beginning. It captures tokens and IDs, then removes the demo records.











