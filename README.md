# H2O – Early Water Contamination Alert System

**HackSync: GDG x Cynaptics**
**Name:** Nidarsana M
**Roll No.:** 230004031

---

## About the Project

H2O is a web-based early warning system designed to detect possible water contamination using hospital-reported waterborne disease cases.

Instead of responding after large outbreaks occur, the system focuses on **early detection**, helping authorities take action before the situation becomes severe.

The idea was inspired by the recent water contamination incident in Indore, which highlighted the lack of real-time monitoring and preventive systems in municipal water management.

---

## Problem Statement

Current water safety systems are mostly reactive.

* Contamination is detected only after people fall sick
* Action is taken based on hospital reports or surveys
* By the time authorities respond, the outbreak has already spread

There is no digital system that continuously monitors early warning signs at the city level.

---

## Proposed Solution

H2O uses **hospital symptom data** as an early indicator of possible water contamination.

When multiple patients from the same pincode report water-related symptoms within a short time window, the system:

* Automatically generates an alert
* Marks the affected area on a city map
* Notifies municipal authorities
* Displays the status on a public dashboard

This helps shift water safety management from **reactive response to preventive action**.

---

## How the System Works (Brief)

* Hospitals submit water-related symptom reports
* Data is grouped based on pincode and time
* If abnormal clustering is detected, an alert is triggered
* Municipal authorities inspect and update the status
* Public dashboard shows live area-wise water safety

(Detailed workflow is available in the project report.)

---

## Key Features

* Hospital dashboard for case reporting
* Municipal dashboard for inspection updates
* Public dashboard with map-based alerts
* Pincode-based contamination detection
* Time-window based alert logic
* Real-time updates using Firebase
* Role-based authentication

---

## Tech Stack

### Frontend

* React.js
* JavaScript (ES6)
* HTML5
* CSS3

### Backend & Cloud

* Firebase Authentication
* Firebase Firestore
* Firebase Realtime Sync

---

## Project Structure

```
H2O/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── HospitalAuth.jsx
│   │   │   ├── HospitalDashboard.jsx
│   │   │   ├── MunicipalDashboard.jsx
│   │   │   ├── PublicDashboard.jsx
│   │   │   ├── RiskMap.jsx
│   │   │   └── NotificationManager.jsx
│   │   │
│   │   ├── firebase.js
│   │   ├── App.js
│   │   └── index.js
│   │
│   ├── package.json
│   └── README.md
│
├── functions/        # Firebase cloud functions (if enabled)
└── package.json
```

---

## ⚙️ Installation & Setup

### 1️. Clone the repository

```bash
git clone https://github.com/Nidarsana02/H2O.git
cd H2O/frontend
```

### 2️. Install dependencies

```bash
npm install
```

### 3️. Firebase Configuration

Create a Firebase project and update the credentials in:

```
src/firebase.js
```

Enable:

* Firebase Authentication (Email/Password)
* Firestore Database

---

### 4️. Run the project

```bash
npm start
```

Open:

```
http://localhost:3000
```

---

## Project Report
Please find the detailed report of the project on [H2O Report](https://docs.google.com/document/d/16zGSLnvLv7Z5C4FD1ckbfEzDPeMMfN73-TWuJ8LwGcI/edit?usp=sharing)


---

## Future Scope

* Integration with hospital management systems
* Dynamic alert thresholds based on population
* SMS/app-based public notifications
* Pipeline-level contamination mapping
* Predictive analytics using historical data

---

## Developed By

**Nidarsana M**
For HackSync: GDG x Cynaptics
GitHub: [https://github.com/Nidarsana02](https://github.com/Nidarsana02)

---

## Note

This project is a **hackathon prototype** developed for academic and problem-solving purposes to demonstrate how technology can support public health and water safety monitoring.

---

