# FAST Academic Hub

**Live demo:** [https://fast-academic-hub.vercel.app/](https://fast-academic-hub.vercel.app/)

FAST Academic Hub is a React and Node.js academic-portal prototype originally developed for the Web Technologies semester project by **Muhammad Numan Asghar, [Muhammad Sohaib](https://github.com/muhammadsohaib902) and Fahad Javaid**. It organizes class marks, student queries and teacher/course management through separate role-oriented dashboards. This recovered edition is a local educational demonstration, not an official university service.

This link points to the existing deployment; its revision has not been verified against this recovered repository.

## Features

- Student dashboard: course marks and academic summaries, submit and review queries.
- Teacher dashboard: manage courses, assessment columns, student marks, Excel imports and query replies.
- Admin dashboard: manage demo teacher profiles.
- React/Vite front end, Express API and Mongoose models backed by a dedicated MongoDB database.

## Local run setup

Clone the repository (or download its ZIP and open the extracted folder):

```sh
git clone https://github.com/fahadjavaid114/FAST-Academic-Hub.git
cd FAST-Academic-Hub
```

Requirements: Node.js 20.19+ or 22.12+ (tested on Node.js 24), npm, local MongoDB. Use a **new, isolated** MongoDB database called `academic_hub_demo` and invented records only. The API refuses remote MongoDB connections and listens on loopback. Outgoing mail is disabled.

1. Copy `backend/.env.example` to `backend/.env` and set a fresh local `ADMIN_PASS`. The demo admin address defaults to `admin@example.test`. Do not reuse any real account credentials.
2. Install pinned dependencies and start the API:
   ```sh
   cd backend
   npm ci
   npm run dev
   ```
3. From a separate terminal at the repository root:
   ```sh
   cd frontend
   npm ci
   npm run dev
   ```
4. Open <http://localhost:5173>. The admin can create a fictitious teacher such as `teacher@example.test`, then the teacher can create a sample course and add `99F-0001` as a synthetic student. Use that ID on the student login panel to open the local dashboard. No email is sent. Do not import real records.

## Verification

```sh
npm ci --prefix backend
npm ci --prefix frontend
npm test --prefix backend
npm run build --prefix frontend
```

The regression suite checks salted password verification, model validation, the disabled mailer, and actual loopback HTTP responses with database configuration deliberately absent. Full database-backed workflows need a separate local MongoDB instance. No production deployment or real academic system has been tested.

## Structure

- `frontend/src/pages/`: student, teacher, admin and home views.
- `backend/routes/`: Express route modules.
- `backend/models/`: Mongoose schemas.
- `backend/tests/`: isolated local tests.

## Privacy and limitations

The recovered source excludes archived Git history, private configuration files, personal account addresses, credentials, university data, original unverified artwork, and packaged dependencies. The replacement icon is a neutral locally authored SVG. Demo identifiers use the `99F-` prefix and emails use the reserved example.test domain.

This is an offline/local prototype and must not be exposed to the public internet. The original role-oriented flow does not constitute full production authorization: it would require verified server-side role/ownership enforcement, institutional identity integration, session protection, secure deployment and further review before handling actual records. Keep all records synthetic. No actual external email notification or verification occurs in this recovered edition.

The initial import preserves original project authorship; subsequent maintenance commits document repairs made for this public-source candidate.
