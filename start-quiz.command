#!/bin/bash
# Double-click to start the quiz helper and open the game in the browser
cd "$(dirname "$0")"
exec python3 quiz-server.py
