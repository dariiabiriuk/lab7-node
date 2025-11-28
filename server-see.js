const express = require('express');
const bodyParser = require('body-parser');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

let clients = [];

function getColor(username) {
    let hash = 0;
    for (let i = 0; i < username.length; i++) {
        hash = username.charCodeAt(i) + ((hash << 5) - hash);
    }
    const c = (hash & 0x00FFFFFF).toString(16).toUpperCase();
    return '#' + '00000'.substring(0, 6 - c.length) + c;
}

app.get('/events', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    const clientId = Date.now();
    const newClient = {
        id: clientId,
        res
    };
    clients.push(newClient);

    console.log(`Клієнт ${clientId} підключився`);

    req.on('close', () => {
        console.log(`Клієнт ${clientId} відключився`);
        clients = clients.filter(client => client.id !== clientId);
    });
});

app.post('/chat', (req, res) => {
    const { username, message } = req.body;
    
    if (!username || !message) {
        return res.status(400).send('Missing fields');
    }

    const newMessage = {
        username,
        text: message,
        time: new Date().toLocaleTimeString(),
        color: getColor(username)
    };

    clients.forEach(client => {
        client.res.write(`data: ${JSON.stringify(newMessage)}\n\n`);
    });

    res.status(200).send({ status: 'Message sent' });
});

app.listen(PORT, () => {
    console.log(`SSE Server running at http://localhost:${PORT}`);
    console.log(`Відкрийте http://localhost:${PORT}/chat.html`);
});