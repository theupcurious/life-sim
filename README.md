# IF: One Year in a Global City

One suitcase, twelve months, nine global cities. IF is a browser game about a year abroad as a young professional: make rent, build a career, find your people, and decide in December whether to stay.

![React](https://img.shields.io/badge/React-19-61dafb) ![TypeScript](https://img.shields.io/badge/TypeScript-5-blue) ![License](https://img.shields.io/badge/license-MIT-green) ![Made by Upcurious](https://img.shields.io/badge/by-Upcurious-00ffff)

## How it works

- **Pick a life:** one of nine cities, one of four roles, two strengths and a goal for the year.
- **Play 23 chapters:** an early and a late chapter each month, then a final choice in December. Each has three cards, picked by tap or with A to C.
- **Balance four things:** cash, energy, career and belonging. Salary comes in and rent goes out at the end of each month.
- **Use your weekends:** two weekend actions a month to prepare, freelance, see people or rest.
- **Take risks:** some cards roll the dice. A Fate Spark can rescue a miss, and What If? rewinds to an earlier month.
- **Share the ending:** the Year in Review makes a picture of your year.

Progress is saved in the browser, so a refresh picks up where you left off.

## Run it

```bash
npm install
npm run dev
```

Then open `http://localhost:5173`.

| Command | What it does |
|---------|--------------|
| `npm run dev` | Starts the development server |
| `npm run build` | Checks types and builds for production |
| `npm test` | Plays the game's rules from start to finish (Node 22.15 or newer) |
| `npm run lint` | Runs ESLint |
| `npm run preview` | Serves the production build locally |

## Where things are

```
src/
├── data/oneYearEngine.ts     # Cities' costs, roles, chapters, cards, goals and scoring
├── data/cityProfiles.ts      # City details used in the story
├── store/oneYearStore.ts     # Game state, dice, month-end money, saves and rewinds
├── lib/yearShareCard.ts      # The share picture
├── components/screens/       # Title, create, game and ending screens
├── components/panels/        # Roll result
└── components/visuals/       # Portraits, backdrops and season cards
tests/oneYear.test.ts         # Tests for the rules and saves
```

Built with React, TypeScript, Zustand, Framer Motion, Tailwind CSS and Vite.

---

Made with ♥ by [Upcurious](https://theupcurious.com)
