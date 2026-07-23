# LitEval

LitEval is a full-stack academic research and literature discovery web application designed to help researchers conduct efficient literature reviews. It integrates the OpenAlex API for scholarly metadata retrieval, supports Boolean-style search logic, and provides a review workflow for screening academic articles based on relevance and query fit.

The platform is built for the end-to-end research workflow:
- search for academic works using keyword and Boolean-style queries,
- review and approve or reject retrieved articles,
- explore related works,
- manage saved search sessions and history.

## Tech Stack

### Frontend
- React
- Vite
- Bootstrap
- Bootstrap Icons
- `@react-oauth/google`
- React Router

### Backend
- Django
- Django REST Framework
- `dj-rest-auth`
- `django-allauth`
- SQLite (default development database)

## Key Features

- User authentication with Django REST auth and token-based session handling
- Google OAuth2 login integration for social authentication
- Search session persistence and history management
- Boolean query handling with relevance screening
- Article review workflow for approving, rejecting, or leaving papers pending
- Related-work expansion via OpenAlex references
- Personal research dashboard for browsing saved search sessions and results

## Project Structure

```text
LitEval/
├── config/                     # Django project settings and URL routing
│   ├── settings.py
│   ├── urls.py
│   └── ...
├── liteval_backend/             # Django app: models, serializers, views, API routes
│   ├── models.py
│   ├── serializers.py
│   ├── views.py
│   ├── urls.py
│   └── migrations/
├── media/                      # Uploaded user avatars and media assets
├── db.sqlite3                  # Local development database
├── manage.py
└── requirements.txt

liteval_frontend/
├── src/                        # React application source code
│   ├── components/
│   ├── App.jsx
│   └── main.jsx
├── public/
├── index.html
├── package.json
└── vite.config.js
```

## Getting Started

### Prerequisites

Before running the project, make sure you have:
- Python 3.10+
- Node.js 18+
- npm
- A Google Cloud OAuth2 project for Google login
- Access to OpenAlex and optional AI/LLM tooling for relevance evaluation

### Backend Setup

1. Create and activate a virtual environment:

```bash
python -m venv .venv
.venv\Scripts\activate
```

2. Install Python dependencies:

```bash
pip install -r requirements.txt
```

3. Create a backend `.env` file in the project root with the required variables:

```env
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
```

4. Run database migrations:

```bash
python manage.py migrate
```

5. Start the Django development server:

```bash
python manage.py runserver
```

### Frontend Setup

1. Change into the frontend directory:

```bash
cd scholar_research_frontend
```

2. Install frontend dependencies:

```bash
npm install
```

3. Create a frontend `.env` file in the `scholar_research_frontend` directory:

```env
VITE_GOOGLE_CLIENT_ID=your-google-client-id
```

4. Start the Vite development server:

```bash
npm run dev
```

The frontend should then be available at:
- http://localhost:5173

The backend API should be available at:
- http://localhost:8000

## API Endpoint Reference

The API layer is served through Django REST Framework and is mounted under `/api/`.

### Authentication
- `GET /api/auth/user/` — retrieve the currently authenticated user profile
- `POST /api/auth/login/` — email or username login
- `POST /api/auth/logout/` — log out the current authenticated user
- `POST /api/auth/google/` — Google OAuth2 authentication endpoint
- `POST /api/registration/` — register a new user account

### Search and Articles
- `POST /api/search/start/` — start a new research search using a keyword query and save the initial article set
- `GET /api/search-sessions/` — list the authenticated user’s saved search sessions
- `GET /api/search-sessions/<id>/` — retrieve a specific search session
- `GET /api/articles/` — list articles for the current search context
- `GET /api/article/<id>/` — retrieve a specific article by ID
- `PUT /api/article/<id>/evaluate/` — run the relevance evaluation flow for the article
- `POST /api/article/<id>/fetch-related/` — fetch and store related OpenAlex works for a selected article

### Notes on the Core Flow

- `POST /api/search/start/` begins the search workflow and stores the resulting papers in the database.
- `GET /api/search-sessions/` exposes the session history for the authenticated user.
- `GET /api/article/<id>/` and related article endpoints are used to fetch article details for review and approval decisions.
- `GET /api/auth/user/` is the standard authenticated user endpoint used by the frontend to determine the session state.

## Development Notes

- The default development database is SQLite for simplicity.
- Google OAuth requires the client ID and client secret to match the configured OAuth redirect flow.
- The backend uses `dj-rest-auth` and `allauth` for account and social authentication.
- OpenAlex is used as the source of scholarly metadata, and the relevance screening workflow can use local Ollama.
