const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const path = require('path');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

app.use(express.static(path.join(__dirname, 'public')));

let currentPrice = 100;

setInterval(() => {
    const change = (Math.random() * 10) - 5; 
    currentPrice = Math.max(1, currentPrice + change);

    broadcast(JSON.stringify({
        type: 'price_update',
        price: currentPrice.toFixed(2)
    }));
}, 3000);

function broadcast(data) {
    wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(data);
        }
    });
}

wss.on('connection', (ws) => {
    ws.userState = {
        usd: 1000,
        crypto: 0
    };

    console.log('Новий трейдер підключився');

    ws.send(JSON.stringify({ type: 'price_update', price: currentPrice.toFixed(2) }));
    ws.send(JSON.stringify({ type: 'balance_update', ...ws.userState }));

    ws.on('message', (message) => {
        const data = JSON.parse(message);

        if (data.action === 'buy') {
            if (ws.userState.usd >= currentPrice) {
                ws.userState.usd -= currentPrice;
                ws.userState.crypto += 1;
            }
        } else if (data.action === 'sell') {
            if (ws.userState.crypto >= 1) {
                ws.userState.crypto -= 1;
                ws.userState.usd += currentPrice;
            }
        }

        ws.send(JSON.stringify({
            type: 'balance_update',
            usd: ws.userState.usd.toFixed(2),
            crypto: ws.userState.crypto
        }));
    });
});

server.listen(8080, () => {
    console.log('Crypto Exchange Server running at http://localhost:8080/exchange.html');
});