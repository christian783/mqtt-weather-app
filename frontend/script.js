const ctx = document.getElementById('weatherChart').getContext('2d');
const weatherChart = new Chart(ctx, {
    type: 'line',
    data: {
        labels: [],
        datasets: [{
            label: 'Temperature (°C)',
            data: [],
            borderColor: '#ff6b6b',
            backgroundColor: 'rgba(255, 107, 107, 0.3)',
            borderWidth: 3,
            pointRadius: 5,
            pointBackgroundColor: '#ff6b6b',
            pointBorderColor: '#fff',
            tension: 0.4,
            fill: false
        }, {
            label: 'Humidity (%)',
            data: [],
            borderColor: '#00f2fe',
            backgroundColor: 'rgba(0, 242, 254, 0.3)',
            borderWidth: 3,
            pointRadius: 5,
            pointBackgroundColor: '#00f2fe',
            pointBorderColor: '#fff',
            tension: 0.4,
            fill: false
        }]
    },
    options: {
        scales: {
            x: { 
                title: { display: true, text: 'Time (5-min intervals)', color: '#fff', font: { family: 'Orbitron', size: 14 } },
                ticks: { color: '#e0e0e0', font: { family: 'Roboto' } },
                grid: { color: 'rgba(255, 255, 255, 0.1)' }
            },
            y: { 
                beginAtZero: true, 
                title: { display: true, text: 'Value', color: '#fff', font: { family: 'Orbitron', size: 14 } },
                ticks: { color: '#e0e0e0', font: { family: 'Roboto' } },
                grid: { color: 'rgba(255, 255, 255, 0.1)' }
            }
        },
        plugins: {
            legend: { 
                labels: { color: '#fff', font: { family: 'Orbitron', size: 14 } }
            }
        },
        animation: {
            duration: 1500,
            easing: 'easeInOutQuart'
        }
    }
});

// WebSocket Setup
const ws = new WebSocket('ws://localhost:8081');

ws.onopen = () => {
    console.log('Connected to WebSocket server');
};

ws.onmessage = (event) => {
    const data = JSON.parse(event.data);
    console.log('Received WebSocket data:', JSON.stringify(data, null, 2));
    updateChart(data);
    updateLatestData();
};

ws.onerror = (error) => {
    console.error('WebSocket error:', error);
};

function updateLatestData() {
    fetch('http://localhost:3000/api/weather')
        .then(response => response.json())
        .then(data => {
            if (data.length > 0) {
                const latest = data[data.length - 1];
                document.getElementById('temp').innerText = latest.temperature;
                document.getElementById('humidity').innerText = latest.humidity;
            }
        })
        .catch(err => console.error('Error fetching latest data:', err));
}

function updateChart(data) {
    const validData = data.filter(row => row.time_interval !== null && row.time_interval !== undefined);
    const labels = validData.length ? validData.map(row => row.time_interval.slice(11, 16)) : ['No Data'];
    const tempData = validData.length ? validData.map(row => row.avg_temp || 0) : [0];
    const humidityData = validData.length ? validData.map(row => row.avg_humidity || 0) : [0];
    console.log('Labels:', labels, 'Temp:', tempData, 'Hum:', humidityData);

    weatherChart.data.labels = labels;
    weatherChart.data.datasets[0].data = tempData;
    weatherChart.data.datasets[1].data = humidityData;
    weatherChart.update();
}

function visualizeDatabase() {
    fetch('http://localhost:3000/api/weather')
        .then(response => response.json())
        .then(data => {
            const tableDiv = document.getElementById('dbTable');
            if (data.length > 0) {
                let html = '<table><tr><th>ID</th><th>Timestamp</th><th>Temperature (°C)</th><th>Humidity (%)</th></tr>';
                data.forEach(row => {
                    html += `<tr><td>${row.id}</td><td>${row.timestamp}</td><td>${row.temperature}</td><td>${row.humidity}</td></tr>`;
                });
                html += '</table>';
                tableDiv.innerHTML = html;
            } else {
                tableDiv.innerHTML = '<p>No data available.</p>';
            }
        })
        .catch(err => console.error('Error fetching database:', err));
}

function exportDatabase() {
    fetch('http://localhost:3000/api/weather')
        .then(response => response.json())
        .then(data => {
            let csvContent = "id,timestamp,temperature,humidity\n";
            data.forEach(row => {
                csvContent += `${row.id},${row.timestamp},${row.temperature},${row.humidity}\n`;
            });
            const blob = new Blob([csvContent], { type: 'text/csv' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `weather_data_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.csv`;
            a.click();
            URL.revokeObjectURL(url);
        })
        .catch(err => console.error('Error exporting database:', err));
}

updateLatestData();