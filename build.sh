#!/bin/bash
set -e
cd "$(dirname "$0")"
cp index.html style.css app.js backend/public/
echo "copied to backend/public"
