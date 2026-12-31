# SPDX-License-Identifier: MIT
import os
import sys
from pathlib import Path

os.environ["AI_PROVIDER"] = "mock"
os.environ["AI_SERVICE_KEY"] = "test-key"
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
