Finora — Personal Finance Manager
Finora is a personal finance management application designed to help users organize their money in one place. It brings together everyday expense tracking, budgeting, savings, recurring transactions, reports, and financial activity in a single workspace.

Live application:  https://webtrackerapp.netlify.app/login        


Features
- User authentication — Register and sign in to access a personal finance workspace.
- Dashboard — Get an overview of financial activity and key money insights.
- Transaction management — Record, review, and organize income and expenses.
- Budgets — Create budgets and monitor spending against planned limits.
- Categories — Organize transactions into meaningful expense and income categories.
- Recurring transactions — Keep track of transactions that repeat over time.
- Savings — Track savings goals and progress.
- Reports — Review financial summaries and spending patterns.
- Notifications — Keep up with relevant account and finance activity.
- Shared expenses — Organize expenses shared with other people.
- Banking workspace — A dedicated area for banking-related records and workflows, including accounts, bank transactions, credit cards, statements, transfers, and reconciliation.
Tech Stack
Layer	Technologies
Frontend	React, Vite, JavaScript
Styling	CSS
Backend	Node.js, Express.js
Database	MongoDB
API style	REST API
The technology list reflects the project's known stack. Update it if the current repository uses additional libraries or different versions.
Getting Started
Prerequisites
- Node.js and npm
- MongoDB connection
- Git
1. Clone the repository
git clone <your-repository-url>
cd <your-project-folder>
2. Install dependencies
If the project has separate client and backend folders, install dependencies in both:
cd backend
npm install
cd ../client
npm install
3. Configure environment variables
Create the required .env files using the project's existing environment-variable examples.

Typical backend configuration may include:
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
Use the exact variable names expected by the existing application. Never commit real credentials or secret keys.
4. Run the application
Start the backend in one terminal:
cd backend
npm run dev
Start the frontend in another terminal:
cd client
npm run dev
Use the scripts defined in each folder's package.json if they differ from these examples.
Project Structure
The repository may be organized differently; use the actual project folders as the source of truth.
expense_tracker/
├── client/
│   └── src/
│       ├── components/
│       ├── pages/
│       ├── utils/
│       └── ...
├── backend/
│   ├── routes/
│   ├── models/
│   ├── controllers/
│   └── ...
└── README.md
Application
Visit the deployed application here:

https://webtrackerapp.netlify.app/login



Security
- Keep database credentials and authentication secrets in environment variables.
- Do not commit .env files.
- Validate incoming data on the server.
- Protect authenticated routes and user-specific financial records.
- Verify authorization before allowing access to or modification of financial data.
Author
Sristi Gupta
Full-Stack Developer
Finora — Personal Finance Manager.
