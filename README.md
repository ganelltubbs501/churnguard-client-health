# ChurnGuard — Predictive Client Health Dashboard

ChurnGuard is a predictive early-warning system that detects client churn risk before revenue drops.
It monitors behavioral signals, generates a health score, and triggers proactive intervention workflows.

## What it does
- Tracks client risk signals (response times, meeting behavior, payment velocity, sentiment, feature use)
- Calculates a dynamic health score + risk level
- Generates an intervention message and logs outcomes for continuous improvement

## Architecture
- Frontend: React (Firebase Hosting)
- Backend API: Node/Express (Google Cloud Run)
- AI/Scoring: backend-driven scoring + LLM-ready endpoints

## Live Demo
Frontend: (add your Firebase URL)
Backend health: /health

## How to run locally
Frontend:
1. npm install
2. npm run dev

Backend:
1. cd backend
2. npm install
3. npm start

## Notes
This project is designed to be adapted to real client stacks (CRM, Stripe, support desk, email, task tools) via webhooks and automation platforms (Make/Zapier).
