import os
from dotenv import load_dotenv

load_dotenv()

MAP_KEY = "702d39e75574f0d12b96aa58190d8154"


if not MAP_KEY:
    raise RuntimeError("MAP_KEY environment variable is not set")
