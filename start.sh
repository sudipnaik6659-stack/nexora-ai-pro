#!/bin/bash
pkill -f server.py 2>/dev/null
git add . && git commit -m "Daily backup $(date +%F)" 2>/dev/null
python3 backend/server.py &
sleep 2
echo "✅ NEXORA AI PRO चालू झाले आहे! Chrome मध्ये http://127.0.0.1:5000 उघडा."
