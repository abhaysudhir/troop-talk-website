## Main Files
`Chat.tsx` - Main file with Chatting with the AI

## Troop Talk Website

Troop Talk is an AI-powered assistant specializing in scouting information, designed to help troops stand out and thrive in their scouting journey.

### Table of Contents
- [Main Files](#main-files)
- [Troop Talk Website](#troop-talk-website)
  - [Table of Contents](#table-of-contents)
- [Overview](#overview)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Key Components](#key-components)
  - [UI Components](#ui-components)
  - [Other Components](#other-components)
- [Pages](#pages)
- [Setup \& Installation](#setup--installation)
- [Development](#development)
- [Environment Variables](#environment-variables)

## Overview

Approved Troop 125 members can ask questions about archived notices, saved Scouting resources and rank requirements. The chat uses a Pinecone index with records through 2025. Confirm current events with troop leadership. There is no automatic import of new emails.

## Tech Stack

- **Frontend Framework**: React with TypeScript
- **Build Tool**: Vite
- **Styling**: TailwindCSS
- **Authentication**: Clerk
- **Routing**: React Router
- **UI Components**: Custom UI components, shadcn/ui style
- **Markdown Rendering**: Marked
- **State Management**: React Hooks

## Project Structure

```
troop-talk-website/
├── public/                # Static assets
├── src/                   # Source code
│   ├── api/               # API integration
│   ├── components/        # Reusable UI components
│   │   ├── ui/            # Base UI components
│   │   └── ...            # Other components
│   ├── pages/             # Application pages
│   ├── lib/               # Utility libraries
│   ├── hooks/             # Custom React hooks
│   ├── App.tsx            # Main application component
│   └── main.tsx           # Application entry point
├── .env.local             # Environment variables
└── package.json           # Project dependencies
```

## Key Components

### UI Components

The `src/components/ui/` directory contains a comprehensive set of UI components following the shadcn/ui style, including:

- **Button**: Customizable button component
- **Input**: Text input fields
- **Textarea**: Multi-line text input
- **Card**: Container component for content
- **Dialog/Modal**: Popup dialogs
- **Toast**: Notification system
- **Form**: Form handling components
- **And many more**: Various UI elements for building rich interfaces

### Other Components

- The token debugging component has no route. Keep session tokens out of the page and logs.
- **TypingIndicator.tsx**: Animation showing when AI is typing

## Pages

- **Landing.tsx**: Homepage and member sign-in link
- **Chat.tsx**: Main chat interface for interacting with the AI assistant
- **Login.tsx**: User login page
- **Signup.tsx**: User registration page (currently redirects to sign-in)
- **AdminDashboard.tsx**: Admin interface for managing the application
- **PendingApproval.tsx**: Legacy page outside the active routes

## Setup & Installation

1. Clone the repository
2. Install dependencies:
   ```
   npm ci
   ```
3. Configure environment variables (see [Environment Variables](#environment-variables))
4. Start the development server:
   ```
   npm run dev
   ```

## Development

- **Development Server**: `npm run dev`
- **Build for Production**: `npm run build`
- **Preview Production Build**: `npm run preview`
- **Linting**: `npm run lint`

## Environment Variables

Create `.env.local` with the Troop Talk development publishable key. A local API defaults to `http://127.0.0.1:8000`. Set `VITE_CHAT_API_URL` only for a trusted alternative. Browser environment variables are public.

```text
VITE_CLERK_PUBLISHABLE_KEY=<Clerk development publishable key>
```

## Production

DigitalOcean App Platform builds the main branch and publishes `dist` on https://trooptalk.ai. Use the production Clerk publishable key on that domain. Direct requests to app routes must fall back to `index.html`. The www hostname redirects to the main domain. The default production API is https://troop-talk-backend.vercel.app. The former DigitalOcean API is archived.

The login form supports the existing invite-only Clerk instance. A user must have an approved Troop 125 role to query the API. The client activates that organization before requesting a session token. The API verifies the token, issuer, origin and membership independently. The administrator page requires the administrator role.

Run `npm ci`, `npm run lint`, `npm run build` and `npm audit`. The build checks all TypeScript files before bundling. Test sign-in, one streamed answer, the administrator restriction and sign-out on the live domain. Never put secret keys or user tokens into the build environment for the frontend.

The published privacy policy is linked from sign-in. The January 2025 Terms file was missing sections 1 through 22. The original is kept in `docs` for reference only. The public Terms route provides the contact for a copy until the complete published document is available.
