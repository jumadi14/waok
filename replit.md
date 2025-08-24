# Overview

This is a WhatsApp Business automation platform built with a full-stack TypeScript architecture. The system enables businesses to manage WhatsApp devices, send bulk messages, create message templates, and track delivery status through a modern web interface. It features real-time WebSocket communication for live updates and supports contact management through Excel file uploads.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **UI Library**: Shadcn/ui components built on Radix UI primitives with Tailwind CSS for styling
- **State Management**: TanStack Query for server state management and caching
- **Routing**: Wouter for client-side routing
- **Real-time Updates**: WebSocket connection for live device status and message updates

## Backend Architecture
- **Runtime**: Node.js with Express.js server
- **Language**: TypeScript with ES modules
- **API Design**: RESTful API with WebSocket support for real-time features
- **File Handling**: Multer for multipart form data and file uploads
- **Excel Processing**: XLSX library for contact import functionality

## Database Architecture
- **Database**: PostgreSQL using Neon serverless hosting
- **ORM**: Drizzle ORM with connection pooling
- **Schema**: Relational design with tables for users, devices, templates, contacts, messages, message blasts, and message queues
- **Migrations**: Drizzle Kit for schema management and migrations

## Data Models
Key entities include:
- **Devices**: WhatsApp device connections with QR code management
- **Templates**: Reusable message templates with usage tracking
- **Contacts**: Contact management with phone number validation
- **Messages**: Individual messages with delivery status tracking
- **Message Blasts**: Bulk messaging campaigns with scheduling support
- **Message Queue**: Queued message processing system

## Authentication & Security
- User authentication system with username/password
- Session management for device connections
- Input validation using Zod schemas

## Real-time Features
- WebSocket server for live updates on device status changes
- Real-time message delivery status updates
- Live progress tracking for bulk message campaigns
- Automatic query invalidation for fresh data

# External Dependencies

## Database Services
- **Neon Database**: Serverless PostgreSQL hosting with connection pooling
- **Drizzle ORM**: Type-safe database operations with PostgreSQL dialect

## UI & Styling
- **Radix UI**: Accessible component primitives for complex UI elements
- **Tailwind CSS**: Utility-first CSS framework with custom design tokens
- **Lucide React**: Icon library for consistent iconography

## Development Tools
- **Vite**: Fast build tool with hot module replacement
- **TypeScript**: Type safety across the entire application
- **TanStack Query**: Server state management with caching and background refetching

## File Processing
- **Multer**: File upload middleware for contact imports
- **XLSX**: Excel file processing for contact management
- **UUID**: Unique identifier generation for file naming

## Real-time Communication
- **WebSocket (ws)**: Native WebSocket implementation for real-time updates
- **Socket.IO**: Enhanced WebSocket communication with fallbacks

The system is designed for scalability with a clear separation between client and server code, shared type definitions, and a modular component architecture that supports both development and production deployments.