# AI Worker

Celery worker that runs the modular multimodal pipeline:

Preprocess → OCR → Embedding → Vision/LLM (default **Groq**) → Context → Memory → Semantic Event

## Run

```bash
uv sync --extra dev
uv run celery -A worker.app.celery worker -l INFO
```
