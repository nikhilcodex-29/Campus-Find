# CampusFind – Campus Lost and Found Portal

CampusFind is a web-based Lost and Found Management System designed to help students report missing belongings, discover found items and submit ownership claims within a campus community.

## Project Objectives

- Provide a centralized platform for lost and found reports.
- Help students search and discover reported belongings.
- Allow students to submit ownership claims.
- Enable administrators to review reports and claims.
- Suggest potentially matching lost and found items.

## Technologies Used

### Frontend
- HTML5
- CSS3
- JavaScript (ES6+)

### Backend
- Node.js
- Express.js
- MongoDB
- JWT Authentication

### Development and Testing
- Visual Studio Code
- Postman
- Git and GitHub

## Main Features

1. Student registration and login.
2. Lost item reporting.
3. Found item reporting.
4. Image upload.
5. Item browsing and search filters.
6. Item details.
7. Ownership claim requests.
8. Administrator report moderation.
9. Administrator claim review.
10. Smart item matching suggestions.

## Project Structure

```text
CampusFind/
│
├── client/
│   ├── index.html
│   ├── css/
│   ├── js/
│   └── pages/
│
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── uploads/
│   ├── .env
│   └── server.js
│
├── .gitignore
└── README.md
```

## Installation

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

### 2. Open the project

```bash
cd CampusFind
```

### 3. Install backend dependencies

```bash
cd server
npm install
```

### 4. Configure environment variables

Create a `.env` file inside the server folder.

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/CampusFind
JWT_SECRET=replace_with_a_secure_random_secret
```

### 5. Start the backend

```bash
npm run dev
```

If the project does not have a development script, use:

```bash
node server.js
```

### 6. Open the frontend

Open `client/index.html` using a local development server.

## API Base URL

```text
https://campus-find-1-7y4r.onrender.com0/api
```

## Security

- Authentication using JSON Web Tokens.
- Protected API routes.
- Administrator-only operations.
- Image upload validation.
- Environment variables for sensitive configuration.

## Future Enhancements

- Email notifications.
- Advanced matching algorithms.
- Mobile-friendly application improvements.
- Real-time claim notifications.

## Project Purpose

CampusFind aims to make campus lost-and-found management more organized, accessible and efficient.