# **App Name**: Cogito Diary

## Core Features:

- Notebook UI: Realistic notebook interface with spiral binding, ruled paper, and margin line.
- JWT Authentication: Secure user authentication using JWT tokens stored in httpOnly cookies.
- REST API for Entries: Full REST API for managing diary entries: create, read, update, delete. All data access is via REST routes.
- Dashboard: Display recent entries and mood quick-add.
- Live word count, timestamp insert, tags chip input, mood slider: Provide interactive elements such as live word count, timestamp insertion, tag management and a mood slider to record entries.
- Toast Notifications: Display react-hot-toast notifications for user feedback on actions such as saving, submitting, login, and logout.
- In-App API Documentation: Auto generate API docs within the app to allow for developers to learn how the data layer works.

## Style Guidelines:

- Primary color: Blue (#2563EB) for the main interactive elements.
- Background color: Light blue (#F8FAFC) for a clean and modern look.
- Accent color: Cyan (#06B6D4) for highlighting and interactive elements, creating a smooth color transition (Blue to Cyan).
- Font pairing: 'Inter' (sans-serif) for both headlines and body text, ensuring readability and consistency.
- Simple and clear icons for mood indication, timestamp, and other toolbar functionalities.
- Mobile-first design using flexbox for a responsive layout.
- Subtle transitions and hover effects for an engaging user experience.