# MQTT Weather Data Storage & Visualization

Assignment submission for storing MQTT weather data in SQLite and visualizing it with 5-minute averages in real-time using WebSockets.

## Repository Structure
- **`backend/`**: Node.js backend with SQLite and WebSocket server
  - `server.js`: Handles MQTT, SQLite, and WebSocket broadcasting
  - `database.js`: SQLite setup
  - `package.json`: Dependencies
  - `weather_data.db`: Sample SQLite database
- **`frontend/`**: Real-time visualization
  - `index.html`: Main page
  - `script.js`: WebSocket-driven graph and data fetching
  - `style.css`: Stylish UI

## Setup Instructions
1. **Backend**:
   - `cd backend`
   - Install: `npm install`
   - Run: `npm start`
   - HTTP: `http://localhost:3000`
   - WebSocket: `ws://localhost:8081`
   - Connects to MQTT: `ws://157.173.101.159:9001`
2. **Frontend**:
   - `cd frontend`
   - Serve: `npx http-server`
   - Open: `http://localhost:8080`

## Features
- **Data Storage**: Saves MQTT temperature/humidity to `weather_data.db`.
- **Real-Time Visualization**: Graph updates instantly via WebSockets with 5-minute averages.
- **Extras**: View raw data table, export as CSV.

## Notes
- Requires active MQTT broker at `ws://157.173.101.159:9001`.
- Graph shows 5-minute averages from all data.
