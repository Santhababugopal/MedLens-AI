# MedLens AI

## Run locally

The frontend and AI backend run as separate processes. In PowerShell, start the
backend from the project root (with its Python dependencies installed):

```powershell
.\backend\venv\Scripts\Activate.ps1
python .\backend\app.py
```

Wait until the model has loaded and Flask reports that it is serving on
`http://127.0.0.1:5000`. In a second terminal, start the frontend:

```powershell
npm run dev
```

Keep both terminals running while using the app. Check the backend at
`http://127.0.0.1:5000/api/health`.
