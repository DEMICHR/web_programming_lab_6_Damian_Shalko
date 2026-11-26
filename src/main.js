import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import YAML from 'yaml';
import swaggerUi from 'swagger-ui-express';
import db from './db.js';
import linksRouter from './routes/links.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 8080;

// 1. Завантаження специфікації OpenAPI під час запуску сервера (єдине джерело правди)
const openapiPath = path.join(__dirname, '..', 'openapi.yaml');
const openapiSpec = YAML.parse(fs.readFileSync(openapiPath, 'utf8'));

// 2. Розбір JSON-тіла запитів
app.use(express.json());

// 3. Інтерактивна документація Swagger UI
app.use('/docs', swaggerUi.serve, swaggerUi.setup(openapiSpec));

// 4. Службовий маршрут перевірки стану
app.get('/health', async (req, res) => {
    try {
        await db.one('SELECT 1 AS ok');
        res.status(200).json({ status: 'ok', database: 'connected' });
    } catch {
        res.status(503).json({ status: 'error', database: 'disconnected' });
    }
});

// 5. Основні маршрути API
app.use('/api/links', linksRouter);

// 6. Перенаправлення за коротким кодом (реєструється ПІСЛЯ /docs, /health та /api/links!)
app.get('/:code', async (req, res) => {
    // Атомарно збільшуємо лічильник переходів і повертаємо original_url одним SQL-запитом
    const row = await db.oneOrNone(
        'UPDATE links SET clicks = clicks + 1 WHERE code = $1 RETURNING original_url',
        [req.params.code]
    );

    if (!row) {
        return res.status(404).json({ error: 'Посилання не знайдено' });
    }

    res.set('Cache-Control', 'no-store');
    res.redirect(302, row.original_url);
});

// 7. Обробник невідомих маршрутів (404)
app.use((req, res) => {
    res.status(404).json({ error: 'Маршрут не знайдено' });
});

// 8. Глобальний middleware обробки помилок (Express 5 сам передає сюди відхилені Promise)
app.use((err, req, res, next) => {
    // Якщо клієнт надіслав битий JSON
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
        return res.status(400).json({ error: 'Некоректний формат JSON у тілі запиту' });
    }
    console.error(err);
    res.status(500).json({ error: 'Внутрішня помилка сервера' });
});

app.listen(PORT, () => {
    console.log(`Сервер запущено на http://localhost:${PORT}`);
    console.log(`Swagger UI доступний на http://localhost:${PORT}/docs`);
});