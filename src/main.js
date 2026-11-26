import 'dotenv/config';
import express from 'express';
import db from './db.js';

const app = express();
const PORT = Number(process.env.PORT) || 8080;

app.use(express.json());

// Перевірка стану сервера та підключення до БД
app.get('/health', async (req, res) => {
    try {
        await db.one('SELECT 1 AS ok');
        res.status(200).json({ status: 'ok', database: 'connected' });
    } catch (err) {
        res.status(503).json({ status: 'error', database: 'disconnected' });
    }
});

app.listen(PORT, () => {
    console.log(`Сервер працює на http://localhost:${PORT}`);
});