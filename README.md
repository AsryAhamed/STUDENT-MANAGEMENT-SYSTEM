# Student Management System

A complete, production-ready Student Management System built with React, Vite, Tailwind CSS, and Supabase.

## Features

### Admin Features
- Dashboard with analytics and charts
- Manage students (add, edit, delete)
- Manage teachers (add, edit, delete)
- Manage classes
- Fee management and tracking
- Reports and statistics

### Teacher Features
- Dashboard with class overview
- Mark attendance for students
- Enter and manage marks
- Upload documents for students
- View assigned classes

### Student Features
- Dashboard with personal stats
- View attendance records
- View results and grades
- Check fee status
- Download documents

## Tech Stack

- **Frontend**: React 18, Vite
- **Styling**: Tailwind CSS
- **Charts**: Recharts
- **Routing**: React Router v6
- **Backend**: Supabase (PostgreSQL, Auth, Storage)
- **Icons**: Lucide React

## Prerequisites

- Node.js 18+ and npm
- Supabase account

## Installation

### 1. Clone the repository
```bash
git clone <your-repo-url>
cd student-management-system
```

### 2. Install dependencies
```bash
npm install
```

### 3. Set up Supabase

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to SQL Editor and run the entire schema SQL (from this README)
3. Run the RLS policies SQL
4. Go to Storage and create a bucket named `documents` (make it public)
5. Copy your project URL and anon key

### 4. Configure environment variables

Create `.env.local` file in the root directory:
```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 5. Run the development server
```bash
npm run dev
```

The application will be available at `http://localhost:3000`

## Creating Demo Users

After setting up the database, create demo users directly in Supabase:

### Admin User
1. Go to Authentication → Users → Add User
2. Email: `admin@school.com`, Password: `admin123`
3. Go to Table Editor → profiles
4. Add row: id (copy from auth.users), full_name: "Admin User", role: "ADMIN"

### Teacher User
1. Authentication → Add User
2. Email: `teacher@school.com`, Password: `teacher123`
3. Table Editor → profiles → Add row with role: "TEACHER"
4. Table Editor → teachers → Add row linking to user

### Student User
1. Authentication → Add User
2. Email: `student@school.com`, Password: `student123`
3. Table Editor → profiles → Add row with role: "STUDENT"
4. Table Editor → students → Add row with admission number and class

## Deployment

### Deploy to Vercel

1. Push your code to GitHub
2. Go to [vercel.com](https://vercel.com)
3. Import your repository
4. Add environment variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Deploy

### Build for Production
```bash
npm run build
```

The build output will be in the `dist` folder.

## Project Structure
```
src/
├── components/          # Reusable components
├── pages/
│   ├── admin/          # Admin pages
│   ├── teacher/        # Teacher pages
│   └── student/        # Student pages
├── routes/             # Route configuration
├── hooks/              # Custom React hooks
├── services/           # API services
├── utils/              # Helper functions
└── App.jsx             # Main app component
```

## Security Features

- Row Level Security (RLS) enabled on all tables
- Role-based access control
- Protected routes
- Secure file storage
- Authentication required for all operations

## Key Features

### Authentication
- Email/password authentication via Supabase Auth
- Role-based redirects (Admin/Teacher/Student)
- Protected routes with automatic redirects

### Database
- PostgreSQL with proper foreign keys
- Automatic timestamps
- Data integrity constraints
- Efficient indexes

### Storage
- Supabase Storage for document management
- Public URL generation
- File metadata tracking

## Default Credentials

Use these for testing (create them first):
- **Admin**: admin@school.com / admin123
- **Teacher**: teacher@school.com / teacher123
- **Student**: student@school.com / student123

## Troubleshooting

### Database Connection Issues
- Verify `.env.local` has correct Supabase credentials
- Check Supabase project is active

### RLS Policy Errors
- Ensure all RLS policies are created
- Check user role is set correctly in profiles table

### File Upload Issues
- Verify Storage bucket `documents` exists
- Check bucket is set to public
- Verify user has upload permissions

## Support

For issues or questions:
1. Check the Supabase logs
2. Review browser console for errors
3. Verify database schema is complete

## License

MIT

## Contributing

Pull requests are welcome. For major changes, please open an issue first.