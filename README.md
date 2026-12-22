# Fello The Boy Motorcycle Repair Parts

A Node.js/Express website with a public spare-parts catalogue, WhatsApp inquiries, a protected admin dashboard, SQLite storage and price-change history.

## Requirements
- Node.js 22.13 or newer (uses the built-in `node:sqlite` module)
- npm

## Run locally (Windows PowerShell or macOS/Linux)
1. Open a terminal in the project root.
2. Copy `.env.example` to `.env` (optional for local use).
3. Run:
   ```bash
   cd backend
   npm install
   npm run create-admin
   npm start
   ```
4. Open `http://localhost:3000` for the public website and `http://localhost:3000/admin` for the admin dashboard.

The admin creation command asks for a username and a password of at least 10 characters. Run it again with the same username to reset that account's password.

## Admin features
- Add, edit and delete catalogue products.
- Upload JPG, PNG or WebP product photos (maximum 3 MB).
- Manage categories and availability.
- View and change prices. Price changes are recorded with the admin username and timestamp.
- View contact-form messages.

Product prices are only returned by the authenticated admin API. The public catalogue does not include prices; customers are directed to WhatsApp to request a quote.

## Important before going live
- The SVG product illustrations are placeholders. Replace them with real shop product photographs when available.
- Confirm the exact shop map pin in the admin dashboard after logging in. Until then, the map points to the general Nyabohanse area.
- Contact form messages are saved in SQLite; this project does not send email notifications.
- Admin sessions are held in server memory and will be cleared when the server restarts. Admins can log in again.
- Use HTTPS in production. Set `NODE_ENV=production`, `SITE_URL` to the public HTTPS URL, and set a strong, unique admin password.
- Set `DB_PATH` to a writable path on a persistent disk. The database and uploaded product photos must survive restarts and deployments. Back up the database and `assets/images/products/` regularly.
- Do not commit `.env`, database files, passwords, or production secrets to GitHub.

## Deployment
This is a full Node.js application, not a static-only site. Deploy it to a Node.js host that supports persistent disk storage. Set the build/install command to `cd backend && npm install` and the start command to `cd backend && npm start` (or configure the service root directory as `backend` and use `npm install` / `npm start`).

Configure environment variables in the hosting dashboard:
- `NODE_ENV=production`
- `SITE_URL=https://your-live-domain`
- `DB_PATH=/absolute/path/on/persistent-disk/fello.db`
- `PORT` is normally provided automatically by the host.

Mount persistent storage so that the SQLite database path above and the project's `assets/images/products/` directory are retained. If your host cannot persist both locations, move uploaded images to object storage before launch. Create the administrator on the deployed service using its shell/console: `node create-admin.js` from the backend directory. Never expose the admin creation command as a public web route.

## Project layout
- `backend/` - Express server, SQLite database and admin creation script.
- `frontend/` - admin dashboard files.
- `assets/images/` - logo, hero artwork and product images.
