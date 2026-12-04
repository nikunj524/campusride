# 🚗 CampusRide – Campus Ride Sharing Platform

A microservices-based ride-sharing platform designed for college communities. CampusRide allows students to search and book rides, drivers to offer rides, and administrators to manage users and driver approval requests.

Built using **React, Spring Boot, Spring Cloud, MySQL, and Razorpay Test Mode**.

---

## 🚀 Quick Start

### 1. Setup Database

```bash
cd database
./setup_database.sh
```

### 2. Start Backend Services

```bash
cd ..
./start_services.sh
```

### 3. Start Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

### 4. Open Application

```text
http://localhost:5173
```

**Note:** Shell scripts (`.sh`) can be executed using Git Bash or WSL on Windows. Ensure Java, Maven, Node.js, and MySQL are installed and configured.

---

## ✨ Features

### 👨‍🎓 Student Features

- Student registration and login
- Search available rides
- View ride details
- Book available rides
- View booking history
- Profile management
- Request driver access
- Switch to Driver workspace after approval
- View payment history

### 🚗 Driver Features

- Driver registration and login
- Driver profile management
- Vehicle registration
- Create and manage ride offerings
- Manage ride bookings
- View payment history

### 👨‍💼 Admin Features

- Admin authentication
- Dashboard statistics
- View and manage users
- Approve or reject driver requests
- Monitor platform activity
- View payment records

### 💳 Payment Features

- Razorpay Test Mode integration
- Create payment orders
- Razorpay Checkout integration
- Server-side payment signature verification
- Payment status management
- Student, Driver, and Admin payment history

---

## 🏗️ System Architecture

CampusRide follows a microservices architecture in which application responsibilities are divided into independent services.

### Backend Microservices

| Service         | Port | Responsibility                      |
| --------------- | ---: | ----------------------------------- |
| Eureka Server   | 8761 | Service Discovery                   |
| API Gateway     | 8080 | Centralized API Routing             |
| Auth Service    | 8081 | Authentication and Authorization    |
| User Service    | 8082 | User, Driver and Vehicle Management |
| Ride Service    | 8083 | Ride Management                     |
| Booking Service | 8084 | Booking and Payment Management      |

### Frontend

- React
- Vite
- React Router
- Axios
- Tailwind CSS
- Lucide Icons

### Database

- MySQL
- Relational database
- Separate database tables for application entities and transactions

---

## 📦 Technology Stack

### Backend

- Java
- Spring Boot
- Spring Cloud
- Spring Security
- JWT Authentication
- Spring Data JPA
- Maven
- MySQL

### Frontend

- React
- Vite
- JavaScript
- React Router
- Axios
- Tailwind CSS
- Lucide React

### Payment Gateway

- Razorpay Test Mode
- Payment Order Creation
- Payment Signature Verification

### Development Tools

- Visual Studio Code
- IntelliJ IDEA
- Postman
- Git and GitHub
- MySQL Workbench

> Refer to the individual Maven `pom.xml` and frontend `package.json` files for the exact dependency versions.

---

## 📁 Project Structure

```text
campusride/
│
├── backend/
│   ├── eureka-server/
│   ├── api-gateway/
│   ├── auth-service/
│   ├── user-service/
│   ├── ride-service/
│   └── booking-service/
│
├── database/
│   ├── setup_database.sh
│   ├── SETUP_GUIDE.md
│   ├── README.md
│   └── SQL files
│
├── docs/
│
├── frontend/
│
├── .gitignore
├── README.md
├── QUICK_START.md
│
├── API_QUICK_REFERENCE.txt
├── PROJECT_LINKS.txt
├── PROJECT_STRUCTURE.txt
├── RESUME_DESCRIPTION.txt
│
├── CampusRide_Postman_Collection_FIXED.json
├── CampusRide_Postman_Collection.json
├── CampusRide_Working_Collection.json
│
├── POSTMAN_COLLECTION_GUIDE.txt
├── HOW_TO_USE_POSTMAN_COLLECTION.txt
├── FIXED_COLLECTION_CHANGES.txt
│
├── start_services.sh
├── start_all_services.sh
├── stop_services.sh
└── stop_all_services.sh
```

---

## 🔐 Environment Configuration

CampusRide uses environment variables to configure database connections, authentication, and payment integration.

Configure the required environment variables in the appropriate `.env` files or your local environment.

| Variable                 | Description               |
| ------------------------ | ------------------------- |
| `DB_USERNAME`            | MySQL username            |
| `DB_PASSWORD`            | MySQL password            |
| `JWT_SECRET`             | JWT signing secret        |
| `MAIL_USERNAME`          | Email account username    |
| `MAIL_PASSWORD`          | Email account password    |
| Razorpay Test Key ID     | Razorpay Test Mode Key ID |
| Razorpay Test Key Secret | Razorpay Test Mode secret |

**Important Security Notes:**

- Never upload `.env` files containing credentials to GitHub.
- Keep database passwords and JWT secrets private.
- Do not expose Razorpay secret keys in frontend code.
- Use Razorpay Test Mode credentials for testing.
- Configure your own environment variables before starting the application.

---

## 🌐 Service URLs

| Service          | URL                                            |
| ---------------- | ---------------------------------------------- |
| Frontend         | [http://localhost:5173](http://localhost:5173) |
| Eureka Dashboard | [http://localhost:8761](http://localhost:8761) |
| API Gateway      | [http://localhost:8080](http://localhost:8080) |
| Auth Service     | [http://localhost:8081](http://localhost:8081) |
| User Service     | [http://localhost:8082](http://localhost:8082) |
| Ride Service     | [http://localhost:8083](http://localhost:8083) |
| Booking Service  | [http://localhost:8084](http://localhost:8084) |

---

## 🔄 Key Application Workflows

### 1. Student Registration and Authentication

1. Student registers with the application.
2. Student logs in using credentials.
3. Backend authenticates the user.
4. JWT is used for authenticated API requests.
5. Student accesses the Student Dashboard.

### 2. Driver Approval Workflow

1. Student submits a driver access request.
2. Admin reviews the request.
3. Admin approves or rejects the request.
4. Approved students can switch to the Driver workspace.
5. Driver registers a vehicle.
6. Driver can create ride offerings.

### 3. Ride Booking Workflow

1. Student searches available rides.
2. Student views ride details.
3. Student submits a booking request.
4. Booking is managed through the Booking Service.
5. Student can view booking details and status.
6. Driver manages the ride and associated bookings.

### 4. Payment Workflow

1. Student initiates payment for a booking.
2. Booking Service creates a Razorpay payment order.
3. Razorpay Checkout handles the test payment.
4. Backend verifies the payment signature.
5. Payment status is updated.
6. Payment history is available to the relevant Student, Driver, and Admin.

### 5. Admin Management Workflow

1. Admin logs into the Admin Dashboard.
2. Admin views dashboard statistics.
3. Admin manages users and driver requests.
4. Admin approves or rejects driver applications.
5. Admin monitors payment records and platform activity.

---

## 💳 Razorpay Test Mode

CampusRide integrates Razorpay Test Mode for payment processing.

Implemented payment capabilities include:

- Payment order creation
- Razorpay Checkout
- Server-side HMAC-SHA256 signature verification
- Payment status tracking
- Payment history for Students, Drivers, and Admins

**Important:** This project uses Razorpay Test Mode. It is intended for testing and demonstration, not for processing real payments.

---

## 📚 Documentation

The repository includes additional documentation to help developers understand and test the project.

| Documentation                                   | Description                     |
| ----------------------------------------------- | ------------------------------- |
| [Quick Start Guide](QUICK_START.md)             | Application setup and execution |
| [Database Setup Guide](database/SETUP_GUIDE.md) | Database configuration          |
| [Database README](database/README.md)           | Database documentation          |
| `API_QUICK_REFERENCE.txt`                       | API reference                   |
| `PROJECT_STRUCTURE.txt`                         | Project structure               |
| `POSTMAN_COLLECTION_GUIDE.txt`                  | Postman collection guide        |
| `HOW_TO_USE_POSTMAN_COLLECTION.txt`             | Instructions for API testing    |
| `PROJECT_LINKS.txt`                             | Project-related links           |

---

## 🧪 API Testing with Postman

Postman collections are provided for testing CampusRide APIs.

Available collections:

- `CampusRide_Postman_Collection_FIXED.json`
- `CampusRide_Postman_Collection.json`
- `CampusRide_Working_Collection.json`

### How to Test

1. Open Postman.
2. Import the required JSON collection.
3. Start the required backend services.
4. Configure the required environment variables and API base URL.
5. Execute API requests and verify responses.

Refer to `POSTMAN_COLLECTION_GUIDE.txt` for detailed instructions.

---

## 🛠️ Development Setup

### Prerequisites

Install the following software:

- Java Development Kit (JDK)
- Apache Maven
- Node.js and npm
- MySQL Server
- Git
- Postman (for API testing)

Use the versions compatible with the backend Maven configuration and frontend package configuration.

### Clone Repository

```bash
git clone https://github.com/nikunj524/campusride.git

cd campusride
```

### Configure Database

```bash
cd database
./setup_database.sh
```

Configure your database credentials before starting the services.

### Start Backend

```bash
cd ..
./start_services.sh
```

### Start Frontend

Open a new terminal:

```bash
cd frontend
npm install
npm run dev
```

---

## 🛑 Stop Services

To stop running services, use:

```bash
./stop_services.sh
```

---

## 🔒 Security

CampusRide implements several security mechanisms:

- JWT-based authentication
- Spring Security
- BCrypt password hashing
- Role-based access control
- Protected backend APIs
- CORS configuration
- Secure password reset using email OTP
- Payment signature verification
- Environment-based secret configuration

Supported application roles:

- `STUDENT`
- `DRIVER`
- `ADMIN`

---

## 🚦 Running Individual Services

Each backend microservice can also be started independently.

```bash
# Eureka Server
cd backend/eureka-server
mvn spring-boot:run
```

```bash
# API Gateway
cd backend/api-gateway
mvn spring-boot:run
```

```bash
# Auth Service
cd backend/auth-service
mvn spring-boot:run
```

```bash
# User Service
cd backend/user-service
mvn spring-boot:run
```

```bash
# Ride Service
cd backend/ride-service
mvn spring-boot:run
```

```bash
# Booking Service
cd backend/booking-service
mvn spring-boot:run
```

```bash
# Frontend
cd frontend
npm run dev
```

---

## 🏗️ Build for Production

### Build Backend Services

Run the following command inside each backend service directory:

```bash
mvn clean package
```

### Build Frontend

```bash
cd frontend
npm install
npm run build
```

The generated backend JAR files are available in their respective `target/` directories. The frontend production build is generated in `frontend/dist/`.

---

## 🌟 Future Enhancements

Potential future improvements include:

- [ ] Real-time ride tracking
- [ ] In-app messaging
- [ ] Rating and review system
- [ ] Additional notification features
- [ ] Mobile application using React Native

---

## 📄 License

MIT License.

---

## 👨‍💻 Developer

**Nikunj Mevada**

MCA Student | MERN Stack Developer | Full Stack Developer

---

**CampusRide – Connecting Students Through Shared Rides. 🚗**
