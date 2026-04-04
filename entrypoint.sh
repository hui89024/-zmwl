#!/bin/bash
set -e

if [ "$1" == "production" ]; then
  echo "Building frontend..."
  npm run build
  echo "Starting preview server..."
  npm run preview &
  cd server && npm start &
  wait
else
  echo "Starting backend..."
  cd server && npm run dev &
  echo "Starting frontend dev server..."
  cd .. && npm run dev &
  wait
fi
