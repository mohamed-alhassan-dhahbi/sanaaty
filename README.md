# Sana3ty 🛠️

**Sana3ty** is a platform that connects customers with skilled artisans and service providers in Tunisia.

Customers can find professionals, request services, receive quotations and manage appointments. Artisans can showcase their skills, manage service requests and grow their businesses.

## 🏗️ Project Architecture

Sana3ty consists of three applications sharing a common backend:

| Application | Technology | Description |
|---|---|---|
| Frontend | Next.js, TypeScript, Tailwind CSS | Web application |
| Mobile | React Native, Expo, TypeScript | Mobile application |
| Backend | Spring Boot, Java | REST API |
| Database | PostgreSQL, PostGIS | Data persistence and geospatial queries |
| Infrastructure | Docker, Docker Compose | Containerization and services |

## 📁 Project Structure

```text
sanaaty/
├── sanaaty-front-end/     # Next.js application
├── sanaaty-mobile/        # React Native application
├── sanaaty-back-end/      # Spring Boot REST API
├── infrastructure/
│   ├── docker-compose.yml
│   └── db/
│       └── init/
│           └── 01-postgis.sql
├── sanaaty-back-end/
│   └── src/main/resources/db/migration/  # Flyway migrations
├── .env.example
├── .gitignore
└── README.md
```

## ⚙️ Prerequisites

Before running the project, make sure you have installed:

- [Git](https://git-scm.com/)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/)
- [Node.js](https://nodejs.org/) (LTS recommended)
- npm (included with Node.js)
- JDK 25 (only for local backend development; Docker builds the backend otherwise)

For mobile development:
- [Expo Go](https://expo.dev/go/) on your Android or iOS device.

Java and Maven are not required to run the backend through Docker because the Dockerfile builds the Spring Boot application.

## 🚀 Getting Started

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd sanaaty
```

### 2. Configure environment variables

Copy the example environment file:

**Windows (CMD):**

```cmd
copy .env.example .env
```

**Linux / macOS:**

```bash
cp .env.example .env
```

Open `.env` and configure your local database credentials.

Example:

```dotenv
POSTGRES_DB=sanaaty_db
POSTGRES_USER=sanaaty_user
POSTGRES_PASSWORD=your_secure_password

SPRING_DATASOURCE_URL=jdbc:postgresql://db:5432/sanaaty_db
SPRING_DATASOURCE_USERNAME=sanaaty_user
SPRING_DATASOURCE_PASSWORD=your_secure_password

SPRING_JPA_HIBERNATE_DDL_AUTO=validate
```

**Important:** The PostgreSQL credentials must match the Spring Boot datasource credentials.

Configure `JWT_SECRET` with a Base64-encoded key of at least 256 bits. Configure
`SPRING_MAIL_*` with an SMTP server reachable from the backend container; the example
uses localhost on port 1025 and does not provide an SMTP server itself. Real email
verification and password recovery require a working SMTP configuration.

Customer and artisan registration now returns HTTP 202 and sends an eight-digit email
verification code. The frontend must ask the user to verify the email before login;
registration no longer returns an access token. The code expires after 10 minutes,
and password recovery uses the same email delivery setup.

Never commit your `.env` file to Git.

### 3. Start the backend and database

Make sure Docker Desktop is running.

From the project root directory, execute:

```bash
docker compose --env-file .env -f infrastructure/docker-compose.yml up --build
```

Docker Compose will:

1. Build the Spring Boot application.
2. Start PostgreSQL with PostGIS.
3. Initialize the PostGIS extension.
4. Wait for PostgreSQL to become healthy.
5. Apply versioned database migrations with Flyway, then start Spring Boot.
6. Start the Next.js frontend.

On an empty database Flyway applies the versioned migrations starting with
`V1__initial_schema.sql`. A non-empty legacy database without Flyway history is
baselined at version 1 to preserve its data; Flyway does not apply V1 to that
database, but subsequent migrations (such as V2) still run. Before first
startup against an existing database, back it up and confirm its schema
matches V1.

### 4. Access the applications

| Service | URL |
|---|---|
| Web frontend | http://localhost:3000 |
| Spring Boot backend | http://localhost:8082 (port hôte `BACKEND_PORT`) |
| PostgreSQL | localhost:5433 |

The PostgreSQL host port assumes Docker Compose maps `5433:5432`. The backend connects internally through `db:5432`.

### 5. Run the mobile application

The React Native application runs locally using Expo rather than Docker.

Open another terminal:

```bash
cd sanaaty-mobile
npm install
npx expo start
```

Scan the QR code using Expo Go, or press `a` to launch an Android emulator.

### 6. Lancer les tests E2E web

La suite Playwright vit dans `e2e/` et démarre sa propre stack isolée (PostgreSQL/PostGIS, Mailpit, backend Spring Boot et deux instances Next.js) :

```bash
cd e2e
npm install
npm test
```

Prérequis, ports utilisés, scénarios couverts et options (`E2E_REBUILD_BACKEND`, `E2E_KEEP`, `E2E_CHANNEL`, etc.) : voir [`e2e/README.md`](e2e/README.md).

### 7. Remplir la base avec des données de démonstration

Avec la stack locale démarrée (`sanaaty-db`, `sanaaty-backend`, `sanaaty-frontend`) :

```bash
node infrastructure/db/seed/seed-demo.mjs
```

Le script insère des données réalistes réparties sur les 6 derniers mois (comptes, artisans, boutiques, produits, demandes, favoris, signalements, campagnes et événements, journal admin) et ajoute des photos de démo via l'API. Il est idempotent et utilise `BACKEND_PORT` (défaut `8082`) ou `BACKEND_URL`.

Comptes de démonstration (mot de passe `Sanaaty2026!`) : `admin@sanaaty.demo`, `client1@sanaaty.demo` à `client8@sanaaty.demo`, `artisan1@sanaaty.demo` à `artisan8@sanaaty.demo`.

## 🐳 Docker Commands

Run all services:

```bash
docker compose --env-file .env -f infrastructure/docker-compose.yml up --build
```

Run in detached mode:

```bash
docker compose --env-file .env -f infrastructure/docker-compose.yml up --build -d
```

Stop all services:

```bash
docker compose --env-file .env -f infrastructure/docker-compose.yml down
```

View running containers:

```bash
docker ps
```

View backend logs:

```bash
docker logs -f sanaaty-backend
```

View frontend logs:

```bash
docker logs -f sanaaty-frontend
```

**Warning:** To stop the services and delete the database volume and its stored data:

```bash
docker compose --env-file .env -f infrastructure/docker-compose.yml down -v
```

Do not use this command unless you intend to delete the database data.

## 🛠️ Development Notes

- The web and mobile applications communicate with the same Spring Boot backend.
- PostgreSQL is managed through Docker.
- PostGIS is used to support location-based artisan searches.
- The mobile application is developed locally using Expo.
- Database initialization scripts run when the PostgreSQL volume is first created.
- The project currently uses a modular monolith architecture.

## 🔧 Troubleshooting

**Docker cannot start PostgreSQL**

Check whether another PostgreSQL installation is already using port `5433` (or whichever host port is configured in Docker Compose).

**Backend cannot connect to PostgreSQL**

Check that the database container is healthy and that the datasource credentials in `.env` match the PostgreSQL credentials.

Inside Docker, use `db:5432`, not `localhost:5433`, for the backend database connection.

**Frontend is not accessible**

Make sure the frontend container is running and port `3000` is available.

**Expo cannot connect to the phone**

Make sure your phone and computer are connected to the same Wi-Fi network. If necessary, try:

```bash
npx expo start --tunnel
```

## 👨‍💻 Contributors

Sana3ty is developed as a collaborative project.

Contributions, suggestions and improvements are welcome!
