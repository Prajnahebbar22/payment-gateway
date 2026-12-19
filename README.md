# PayFlow – React Payment Gateway

🚀 **Live Demo:** https://payment-gateway-zeta-wine.vercel.app

A frontend payment gateway simulation built using React and Vite.

# PayFlow – React Payment Gateway

A frontend payment gateway simulation built using React and Vite.

This project demonstrates payment form validation, card detection, payment processing, retry handling, and transaction history.

## Features

- Payment form with cardholder name, card number, expiry, CVV and amount.
- Real-time form validation.
- Automatic card number formatting.
- Visa, Mastercard and American Express detection.
- Live card preview.
- INR and USD currency selection.
- Mock payment gateway with randomized outcomes.
- Payment states: Idle, Processing, Success, Failed and Timeout.
- AbortController-based timeout handling.
- Retry mechanism with a maximum of 3 attempts per transaction.
- Unique transaction IDs using crypto.randomUUID().
- Transaction history stored in localStorage.
- Zustand for global payment state management.
- Responsive user interface.

## Tech Stack

- React
- JavaScript
- Vite
- Zustand
- HTML
- CSS
- Browser localStorage

## Project Setup

### Prerequisites

- Node.js
- npm

### Installation

Clone the repository:

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

Navigate into the project:

```bash
cd payment-gateway
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open the local URL shown in the terminal.

## Payment Simulation

This application does not connect to a real payment provider.

It uses a mock gateway service to simulate:

- Successful payments
- Failed payments
- Delayed responses and timeouts

No real money is transferred.

## State Management

Zustand manages the global payment lifecycle, transaction history, transaction ID and attempt count.

React useState manages local form inputs.

## Data Persistence

Transaction history is stored in browser localStorage and remains available after refreshing the page.

Card numbers and CVV values are not stored in transaction history.

## Assumptions and Limitations

- Payments are simulated on the frontend.
- No real banking or payment API is connected.
- Transaction history is stored locally in the browser.
- Frontend transaction IDs support retry identification in this demo; they do not provide server-side payment idempotency.
- This project is intended for demonstration and learning purposes only.

## Author

Prajna Hebbar