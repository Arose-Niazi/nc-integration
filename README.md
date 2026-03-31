# Numerical Integration Calculator

Free online numerical integration calculator with step-by-step solutions.

## Methods

- **Trapezoidal Rule** — Linear approximation using trapezoids
- **Simpson's 1/3 Rule** — Parabolic approximation (requires even n)
- **Simpson's 3/8 Rule** — Cubic approximation (requires n divisible by 3)

## Features

- Function input f(x) with bounds [a,b] and subintervals n
- Tabular data point input
- Step-by-step calculation breakdown
- Canvas visualization of approximation areas
- Error estimation formulas
- Compare mode (all 3 methods side by side)
- Dark/light theme
- Calculation history
- Share links via URL parameters
- LaTeX export
- Print-friendly output
- Responsive design
- Full SEO (meta tags, OG, Twitter cards, JSON-LD)
- Docker deployment ready

## Tech Stack

- Vanilla HTML/CSS/JS
- [math.js](https://mathjs.org/) for expression parsing
- Canvas API for visualization
- nginx for serving

## Development

Open `index.html` in a browser. No build step required.

## Deployment

```bash
docker compose up -d --build
```

## License

MIT
