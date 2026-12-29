# CaterPro – Catering Service Management Platform

## Project Overview
CaterPro is a full-stack catering service management platform that connects customers with professional catering businesses. Customers can explore catering packages, submit booking requests, track event progress, and make secure online payments after service completion.

## Live Websites

- **Frontend (Live Website):** https://caterpro-two.vercel.app/
- **Backend (Live API):** https://api-nu-eight-78.vercel.app/

## GitHub Repository
- **Client & Server:** https://github.com/meherinamukta03/caterpro

## Project Structure
```text
CaterPro/
├── web/          # Next.js Frontend
├── api/          # Express.js Backend
└── README.md
```

## Key Features

### Authentication & Authorization
- Email and Password Authentication
- Google Social Login
- Better Auth Integration
- JWT Verification
- Role-Based Access Control

### Customer Features
- Browse and search catering packages
- Filter and sort packages
- Submit booking requests
- Track booking and event status
- Manage personal profile
- Pay after service completion
- View payment history

### Catering Manager Features
- Manage catering packages (CRUD)
- Add and manage menu items
- Accept or reject booking requests
- Update event progress
- Monitor payments and revenue
- Manage business profile

### Admin Features
- Manage customers and catering managers
- Manage catering packages and categories
- Manage all bookings
- Monitor payment transactions
- View platform analytics

### Payment Integration
- Stripe Payment Gateway
- Pay After Service Completion
- Server-Side Payment Verification
- Stripe Webhook Integration
- Transaction History

### AI Integration
- CaterPro AI Assistant
- AI-Based Catering Package Recommendations
- Budget-Based Package Suggestions
- Menu Recommendations
- Booking and Payment FAQs

### Additional Features
- Responsive Design
- Loading and Error States
- Form Validation
- Toast Notifications
- Dashboard Analytics

## Technology Stack

### Frontend
- Next.js
- React
- TypeScript
- Tailwind CSS
- DaisyUI / ShadCN UI
- Framer Motion

### Backend
- Node.js
- Express.js
- MongoDB
- Better Auth
- JWT

### Payment & AI
- Stripe
- Gemini API

## NPM Packages Used

Update the following lists according to the actual dependencies in your package.json files.

### Frontend
- next
- react
- better-auth
- tailwindcss
- framer-motion

### Backend
- express
- mongodb
- better-auth
- stripe
- cors
- dotenv
- jsonwebtoken

## Environment Variables

### Frontend (.env.local)
```env
NEXT_PUBLIC_API_URL=
```

### Backend (.env)
```env
PORT=
MONGODB_URI=
DB_NAME=
BETTER_AUTH_SECRET=
BETTER_AUTH_URL=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
GEMINI_API_KEY=
CLIENT_URL=
```

Never upload actual secret keys or credentials to GitHub.

## Installation & Setup

### 1. Clone Repository
```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd CaterPro
```

### 2. Setup Backend
```bash
cd api
npm install
npm run dev
```

### 3. Setup Frontend
Open another terminal:
```bash
cd web
npm install
npm run dev
```

## User Roles
- **Admin:** Manages the entire platform.
- **Catering Manager:** Manages packages, bookings, and events.
- **Customer:** Explores packages, books services, and makes payments.

## Payment Workflow
1. Customer submits a booking request.
2. Catering Manager accepts the request.
3. Manager completes the catering service.
4. Customer makes the full payment through Stripe.
5. Backend verifies the payment and updates the status to Paid.

## Author
Meherina Mukta

GitHub: https://github.com/meherinamukta03/caterpro/


