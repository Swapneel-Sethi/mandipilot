# Optional Python engine

This FastAPI service mirrors the allocation model used by the Next.js application.

Run it locally with:

```text
cd engine
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

The web application does not require this service for the local demo. It has its own route so the full product can run with one command.
