\# 🚀 Galaxy Pass \- Event Ticket Scanner

Galaxy Pass is a complete, full-stack event ticketing and check-in system. It features a Python backend that automates ticket generation from a Google Sheet and a React Native mobile app for scanning QR codes and managing attendee check-ins in real-time.

\!\[App Screenshot\](https://placehold.co/800x600/1A1A2E/FFFFFF?text=App+Screenshot+Here)  

\---

\#\# ✨ Features

\- \*\*📱 Mobile Scanner App:\*\* A cross-platform app built with React Native and Expo for scanning attendee QR codes.  
\- \*\*🐍 Automated Python Backend:\*\* A robust system that:  
    \- Monitors a Google Sheet for new registrations.  
    \- Generates unique tickets with personalized QR codes.  
    \- Stores all attendee data securely in MongoDB.  
    \- Automatically emails the generated tickets to attendees.  
\- \*\*🛰️ Real-time Check-in:\*\* Instantly mark attendees as present, with the status synced between the app, the database, and the Google Sheet.  
\- \*\*🎨 Fun, Animated UI:\*\* A playful "Galactic" theme with twinkling stars and shooting meteors to make the check-in process more engaging.  
\- \*\*🔍 Search & Manual Entry:\*\* Easily search for attendees by name or manually enter their ID if a QR code can't be scanned.  
\- \*\*🔐 Secure & Persistent Login:\*\* The scanner's login session is securely saved, so you don't have to log in every time you open the app.

\---

\#\# 🛠️ Tech Stack

\*\*Frontend (Mobile App):\*\*  
\- \*\*Framework:\*\* React Native with Expo  
\- \*\*Routing:\*\* Expo Router  
\- \*\*State Management:\*\* React Context  
\- \*\*Styling:\*\* React Native StyleSheet  
\- \*\*Build Service:\*\* EAS (Expo Application Services)

\*\*Backend (Automation & API):\*\*  
\- \*\*Framework:\*\* FastAPI & Python  
\- \*\*Database:\*\* MongoDB  
\- \*\*Data Source:\*\* Google Sheets API  
\- \*\*File Storage:\*\* Google Drive API  
\- \*\*Email:\*\* smtplib

\---

\#\# 📂 Project Structure

The project is split into two main parts: the \`ticket-generator\` and the \`ticket-scanner-app\`.

/ticket-generator/  
├── main\_app.py \# Main script for generating tickets  
├── mongo\_helper.py \# Helper for MongoDB interactions  
├── google\_auth.py \# Helper for Google API authentication  
├── config.py \# Configuration for the generator  
└── requirements.txt \# Python dependencies  
/ticket-scanner-app/  
├── app/  
│ ├── (tabs)/ \# Main app screens (Home, Scanner)  
│ ├── attendee.tsx \# Attendee details screen  
│ ├── login.tsx \# Login screen  
│ └── \_layout.tsx \# Root navigation layout  
├── api.ts \# Functions for calling the backend  
├── context/ \# Global state management (Auth)  
└── package.json \# Node.js dependencies  
\---

\#\# ⚙️ Setup and Installation

\#\#\# Prerequisites  
\- Node.js (LTS version)  
\- Python 3.8+  
\- An active MongoDB Atlas account  
\- A Google Cloud project with the Sheets and Drive APIs enabled  
\- EAS CLI (\`npm install \-g eas-cli\`)

\#\#\# Backend Setup

1\.  \*\*Clone the Repository:\*\*  
    \`\`\`bash  
    git clone \<git@github.com:UthkarshMandloi/ticketing_system_Backend.git\>  
    cd \<ticketing_system_Backend\>  
    \`\`\`

2\.  \*\*Create and Activate a Virtual Environment:\*\*  
    \`\`\`bash  
    python \-m venv venv  
    source venv/bin/activate  \# On Windows: venv\\Scripts\\activate  
    \`\`\`

3\.  \*\*Install Dependencies:\*\*  
    \`\`\`bash  
    pip install \-r requirements.txt  
    \`\`\`

4\.  \*\*Set Up Environment Variables:\*\*  
    Create a \`.env\` file in the root of the backend folder and add the following variables:  
    \`\`\`env  
    MONGO\_URI="your\_mongodb\_connection\_string"  
    MONGO\_DB\_NAME="your\_database\_name"  
    MONGO\_COLLECTION\_NAME="your\_collection\_name"  
    SCANNER\_ID="your\_scanner\_login\_id"  
    SCANNER\_PASSWORD="your\_scanner\_login\_password"  
    GOOGLE\_SERVICE\_ACCOUNT\_JSON='your\_google\_service\_account\_json\_content'  
    SHEETS\_SPREADSHEET\_ID="your\_google\_sheet\_id"  
    UPDATE\_SHEETS\_ON\_MARK="true"  
    \`\`\`

5\.  \*\*Run the Server Locally:\*\*  
    \`\`\`bash  
    uvicorn main:app \--reload  
    \`\`\`

\#\#\# Frontend (Mobile App) Setup

1\.  \*\*Clone the Repository:\*\*  
    \`\`\`bash  
    git clone \<your-frontend-repo-url\>  
    cd \<your-frontend-repo\>  
    \`\`\`

2\.  \*\*Install Dependencies:\*\*  
    \`\`\`bash  
    npm install  
    \`\`\`

3\.  \*\*Create a Development Build:\*\*  
    Since the app uses native camera features, you must create a custom development build.  
    \`\`\`bash  
    eas build \--profile development \--platform android  
    \`\`\`  
    Install the downloaded \`.apk\` file on your Android device or emulator.

4\.  \*\*Run the App:\*\*  
    Start the development server and connect to your custom app.  
    \`\`\`bash  
    npx expo start \--dev-client  
    \`\`\`

\---

\#\# 📦 Building the Final APK

To create a shareable \`.apk\` file for production:

1\.  \*\*Update \`app.json\`:\*\*  
    Make sure the \`name\`, \`slug\`, \`version\`, \`icon\`, and \`splash\` screen settings in your \`app.json\` file are finalized.

2\.  \*\*Run the Production Build Command:\*\*  
    \`\`\`bash  
    eas build \--profile production \--platform android  
    \`\`\`

3\.  \*\*Download and Share:\*\*  
    Download the final \`.apk\` from the build link provided by EAS. You can now share this file with anyone to install on their Android device.

\---

\#\# 👨‍💻 Author

Created with ❤️ by \*\*Uthkarsh Mandloi\*\*.  
