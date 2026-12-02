import os

# app.main builds the app at import time, so the required setting must exist first.
os.environ.setdefault("APP_API_KEY", "test-key-not-secret")
