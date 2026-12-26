# 2048 Race (Angular + Tailwind + Node/MongoDB)

A two-board race version of **2048**: you and an AI opponent start with the same opening tile on separate 4×4 boards driven by a shared seeded random sequence. Reach the target tile (`1024`, `2048`, `4096`, ...) before the AI does. If both reach it on the same turn, it's a tie.

## Features
- **Race rules:** Player moves first each turn; AI plays only its own board with no peeking.
- **3 AI levels:** `Easy` (random legal move), `Medium` (highest merge score, tie-broken by empty cells), and `Hard` (expectimax lookahead).
- **Controls:** Arrow keys, `WASD`, Vim keys (`H`/`J`/`K`/`L`), swipe gestures on touch devices, and `R` to start a new game.
- **Accounts & history:** Optional registration/login with match history saved in MongoDB.

## Prerequisites
- Node.js (v20+ recommended)
- MongoDB running locally on `127.0.0.1:27017` (or a `MONGO_URI` connection string)

## How to Run

### 1. Start the backend (`2048/server/`)
```bash
cd server
npm install
node index.js
```

### 2. Start the Angular frontend (`2048/`)
In a second terminal from the project root:
```bash
cd ..
npm install
npx ng serve --proxy-config proxy.conf.json
```
Open http://localhost:4200

### 3. Run the unit tests
```bash
npx ng test --watch=false
```
<p align="center">
  <img width="980" height="773" alt="image" src="https://github.com/user-attachments/assets/ca356bba-27f8-4dab-b809-c8964f4c2033" />
</p>
