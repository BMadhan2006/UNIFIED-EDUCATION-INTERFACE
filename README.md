# Unified Education Interface (UEI)

An AI-enabled Smart Campus Management System developed
using React, Java Spring Boot, MySQL and Machine Learning.

## Features

- Advanced Administrator Dashboard
- Student, Staff and Parent Portals
- Attendance and Academic Performance Analytics
- Course and Enrollment Management
- Fee, Library, Examination and Placement Management
- PDF, Excel and CSV Report Export
- Role-Based Authentication
- Account Registration and Activation

## AI/ML Integration

### NLP Education Assistant
Local intent-matching chatbot providing educational
guidance and contextual academic information.

### Placement Readiness
Rule-based academic readiness scoring using:
- 60% average marks
- 40% attendance

### Student Performance Prediction
Linear Regression model trained using Python and
scikit-learn to estimate external assessment marks.

| Metric | Result |
|---|---:|
| Dataset records | 5,048 |
| Training records | 4,040 |
| Testing records | 1,008 |
| Baseline MAE | 8.5362 |
| Model MAE | 7.4378 |
| RMSE | 9.1859 |
| R-squared | 0.2216 |
| Relative MAE reduction | 12.87% |

The model provides experimental academic guidance,
not guaranteed examination results.

## Technology Stack

- Frontend: React, Vite, Axios, Recharts
- Backend: Java 21, Spring Boot, Spring Security
- Database: MySQL
- ORM: Spring Data JPA, Hibernate
- AI/ML: Python, scikit-learn, NumPy
- Authentication: JWT and BCrypt

## Security

- Role-based authorization
- JWT signature and expiration validation
- External signing-key configuration
- Restricted database account
- CORS configuration
- Global exception handling
- Hibernate schema validation

## Testing Results

| Test Suite | Passed |
|---|---:|
| Role-based access | 28/28 |
| JWT security | 13/13 |
| Exception handling | 38/38 |
| AI/ML features | 17/17 |
| Total | 96/96 |

These results describe the verified local prototype.

## Local Setup

Requirements:
- Java 21
- Maven
- Node.js and npm
- Python
- MySQL

Configure an authorized UEI MySQL database and
private signing key before starting the backend.

Start backend:

    python scripts/start_backend.py

Start frontend:

    cd frontend
    npm install
    npm run dev

Frontend: http://localhost:5173
Backend: http://localhost:8081

Configure VITE_API_BASE_URL in your local frontend
environment file.

Private credentials and database backups are excluded
from this repository.

## Future Enhancements

- Cloud deployment
- HTTPS and production security review
- Improved machine learning models
- Automated end-to-end testing
- Mobile responsiveness and accessibility

## Developer

Madhan B
Computer Science Engineering (AI & ML)
