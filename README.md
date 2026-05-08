# RunOps 📦

[![React Native](https://img.shields.io/badge/React_Native-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://reactnative.dev/)
[![Expo](https://img.shields.io/badge/Expo-1B1F23?style=for-the-badge&logo=expo&logoColor=white)](https://expo.dev/)
[![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)

**RunOps** is a production-ready mobile application for managing daily business operations. Built with React Native (Expo) and Supabase, it provides an offline-first experience for inventory tracking, task management, and order logging.

## ✨ Features

### 🎯 Multi-Template Support
- **Food Business** - Restaurant, catering, food truck operations
- **Student** - Assignment tracking, study tasks
- **Tailor** - Orders, fabric inventory, client management
- **Freelancer** - Project tracking, client billing
- **Household** - Chores, grocery inventory

### 📱 Core Functionality
- **Offline-First** - Full functionality without internet, automatic sync when back online
- **Stock Management** - Track quantities, set thresholds, view history logs
- **Prep Tasks** - Daily checklists with SOP instructions
- **Order Logging** - Record sales with revenue/profit tracking
- **Analytics** - Daily/weekly/monthly revenue summaries
- **Data Export** - PDF branded reports & JSON backups

### 🎨 User Experience
- **Dark Mode** - Persistent theme preference
- **Haptics** - Tactile feedback for actions
- **Responsive** - Works on iOS and Android
- **Accessible** - Clear typography and color contrast

## 🛠 Tech Stack

| Category | Technology |
|----------|------------|
| Framework | React Native (Expo) |
| Backend | Supabase (PostgreSQL) |
| Auth | Supabase Auth with email verification |
| Offline Sync | Custom action queue service |
| Navigation | React Navigation v6 |
| State Management | Context API |
| Styling | StyleSheet + Theme Context |
| Icons | Expo Vector Icons |
| Haptics | Expo Haptics |
| Print/Share | Expo Print + Sharing |

## 📱 Screens

- **Auth** - Sign up/sign in with email confirmation
- **Workspace Setup** - Choose template and name your workspace
- **Home Dashboard** - Daily stats, alerts, and quick actions
- **Prep** - Task management with sections and progress
- **Stock** - Inventory grouped by stock levels
- **Orders** - Quick order logging with product management
- **Daily Summary** - Revenue analytics by day/week/month
- **Settings** - Export data, dark mode, delete all data
- **Item Detail** - Stock history and quantity updates

## 🚀 Getting Started

### Prerequisites
- Node.js (v16+)
- npm or yarn
- Expo CLI
- Supabase account

### Installation

```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/runops-app.git

# Install dependencies
cd runops-app
npm install

# Set up environment variables
cp .env.example .env
# Add your Supabase credentials

# Start the app
npx expo start 
```

## 🎥 Demo
Here's RunOps in action:
![RunOps Demo](docs/demos/demo.gif)

## 🤝 Contact
- GitHub: https://github.com/alamin-omoyele/
- LinkedIn: https://www.linkedin.com/in/al-amin-mohammed/
- Email: alamin.omoyele@gmail.com