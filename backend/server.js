const express = require('express');
const mqtt = require('mqtt');
const db = require('./database.js');
const cors = require('cors');
const chalk = require('chalk');
const WebSocket = require('ws');

const app = express();
const port = 3000;

app.use(cors());
app.use(express.json());

const wss = new WebSocket.Server({ port: 8081 });

const mqttClient = mqtt.connect('ws://157.173.101.159:9001');

mqttClient.on('connect', () => {
  console.log(chalk.green.bold('🚀 Connected to MQTT via WebSockets'));
  mqttClient.subscribe('/work_group_01/room_temp/temperature');
  mqttClient.subscribe('/work_group_01/room_temp/humidity');
});

let latestTemp = null;
let latestHumidity = null;
let tempReceived = false;
let humidityReceived = false;
let isSaving = false;

mqttClient.on('message', (topic, message) => {
  const value = parseFloat(message.toString());
  console.log(chalk.cyan(`📡 Received: ${topic} → ${value}`));

  if (topic === '/work_group_01/room_temp/temperature') {
    latestTemp = value;
    tempReceived = true;
  } else if (topic === '/work_group_01/room_temp/humidity') {
    latestHumidity = value;
    humidityReceived = true;
  }

  if (tempReceived && humidityReceived && latestTemp !== null && latestHumidity !== null && !isSaving) {
    isSaving = true;
    const timestamp = new Date().toISOString();
    db.run(
      'INSERT INTO weather_data (timestamp, temperature, humidity) VALUES (?, ?, ?)',
      [timestamp, latestTemp, latestHumidity],
      (err) => {
        if (err) {
          console.error(chalk.red('❌ Insert error:', err));
        } else {
          console.log(chalk.blue(`💾 Saved: ${timestamp} - Temp: ${latestTemp}°C, Hum: ${latestHumidity}%`));
          broadcastAggregatedData();
        }
        isSaving = false;
        tempReceived = false;
        humidityReceived = false;
      }
    );
  }
});

function broadcastAggregatedData() {
  db.all(`
    SELECT 
      strftime('%Y-%m-%d %H:%M:00', timestamp, '+' || ((5 - strftime('%M', timestamp) % 5) % 5) || ' minutes') AS time_interval,
      AVG(temperature) AS avg_temp,
      AVG(humidity) AS avg_humidity
    FROM weather_data
    WHERE timestamp IS NOT NULL
    GROUP BY strftime('%Y-%m-%d %H:%M:00', timestamp, '+' || ((5 - strftime('%M', timestamp) % 5) % 5) || ' minutes')
    ORDER BY time_interval
  `, [], (err, rows) => {
    if (err) {
      console.error(chalk.red('❌ Aggregation error:', err));
      return;
    }
    console.log(chalk.yellow('Raw query result:', JSON.stringify(rows, null, 2)));
    const filteredRows = rows.filter(row => row.time_interval !== null);
    console.log(chalk.magenta('Filtered rows:', JSON.stringify(filteredRows, null, 2)));
    const data = JSON.stringify(filteredRows.map(row => ({
      time_interval: row.time_interval.replace(' ', 'T'),
      avg_temp: row.avg_temp,
      avg_humidity: row.avg_humidity
    })));
    console.log(chalk.cyan('Broadcasting:', data));
    wss.clients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(data);
      }
    });
  });
}

app.get('/api/weather', (req, res) => {
  db.all('SELECT * FROM weather_data ORDER BY timestamp', [], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

app.get('/api/weather/aggregated', (req, res) => {
  db.all(`
    SELECT 
      strftime('%Y-%m-%d %H:%M:00', timestamp, '+' || ((5 - strftime('%M', timestamp) % 5) % 5) || ' minutes') AS time_interval,
      AVG(temperature) AS avg_temp,
      AVG(humidity) AS avg_humidity
    FROM weather_data
    GROUP BY strftime('%Y-%m-%d %H:%M:00', timestamp, '+' || ((5 - strftime('%M', timestamp) % 5) % 5) || ' minutes')
    ORDER BY time_interval
  `, [], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

app.listen(port, () => {
  console.log(chalk.yellow.bold(`🌐 HTTP Server running at http://localhost:${port}`));
});

wss.on('connection', (ws) => {
  console.log(chalk.green('🔗 WebSocket client connected'));
  broadcastAggregatedData();
});