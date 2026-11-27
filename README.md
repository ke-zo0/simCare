# SIMCare

SIMCare is an ITEC 116 backend prototype for reporting and tracking SIM card issues. It uses NestJS, TypeORM, MySQL, JWT and Postman.

## Run locally

1. Start MySQL. Import `simcare.sql` using MySQL Workbench, phpMyAdmin, or the MySQL client (run `source simcare.sql` from the MySQL shell with the project as your working directory).
2. Copy `.env.example` to `.env`. Enter the MySQL credentials, an administrator email, an administrator password of 8–128 characters, and a random JWT secret of at least 32 characters. The app creates the first admin on an empty database. Subsequent starts keep the saved admin account.
3. Run `npm ci`, then `npm run start:dev` using Node.js 20 or later. The API listens at `http://127.0.0.1:3000/api/v1`. To check the TypeScript build, run `npm run build`.
4. Import `SIMCare.postman_collection.json` into Postman. Set the collection variables `adminEmail`, `adminPassword` and `demoPassword` locally. Use a demo password of at least 8 characters. Run the collection from the beginning. It captures tokens and IDs, then removes the demo records.

## Live demo and recording

Use the Postman requests individually for the recording. The **Accounts and login** folder sets up the customer and staff and signs them in. In **Issue categories**, create the category the ticket will use.

| Time | Show |
| --- | --- |
| 0:00–0:45 | Run `npm run start:dev` and show that NestJS starts. |
| 0:45–1:30 | Run admin login and explain the JWT. Create and sign in the demo accounts and create the category. |
| 1:30–3:00 | Create a ticket, read it as the customer, assign it and update its status as staff, then delete it as the customer. Save a second ticket if you want a remaining row for the database view. |
| 3:00–4:30 | Open `src/tickets.ts`. Trace `POST /support-tickets` from the controller through `TicketsService.create` and `Repository<Ticket>.insert`. Show the `Ticket` entity in `src/entities.ts`, then explain how the service reads back the row and returns JSON with HTTP 201. |
| 4:30–5:15 | Run **Reject missing token** and show HTTP 401. |
| 5:15–6:00 | In MySQL Workbench or phpMyAdmin, show the category and ticket tables. Query the deleted ID to show that the row is gone. |

For the 10–15 minute live presentation, explain the problem and three roles, show the architecture and ERD, demonstrate the same workflow, and leave time for authentication and database questions. The recording requires the student's spoken narration.

## Browser frontend

After starting the backend, open http://127.0.0.1:3000 in your browser (use the port from .env if you changed it). Sign in with your SIMCare admin account. Add an issue category and create a Customer and a Staff account using the forms. Sign out and sign in as the customer to submit a ticket. Sign in as staff to update the ticket status and send a reply. The customer can then open the ticket to see both changes.

The guest form lets a person submit an issue or follow up on a report without signing in. New guest reports require a Philippine mobile number (`09XXXXXXXXX` or `+639XXXXXXXXX`) and a subject and description. The phone is stored in normalized `+639XXXXXXXXX` form. To follow up, enter the report reference and the same phone number; the message is saved and the current status is returned. Staff and admins can read guest follow-up messages in the ticket view.

For an existing database, run `guest-reports-migration.sql` once if it has not already been applied, then run `guest-followups-migration.sql` once in MySQL Workbench before restarting the backend. A fresh database gets the updated columns and table from `simcare.sql`.

## Customer sign-in by mobile number

For an existing database, apply customer-phone-migration.sql once. A customer can sign in with email, save a Philippine mobile number from their dashboard, and then use either the email or saved mobile number with their existing password. The format is validated and normalized to +63. Staff and administrators use email.
