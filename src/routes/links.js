import express from 'express';
import db from '../db.js';
import { generateCode, isValidHttpUrl, isValidAlias, formatLink } from '../utils.js';

const router = express.Router();

// GET /api/links — отримати перелік усіх посилань
router.get('/', async (req, res) => {
    const rows = await db.any(
        'SELECT code, original_url, created_at, clicks FROM links ORDER BY created_at DESC'
    );
    res.status(200).json(rows.map(formatLink));
});

// POST /api/links — створити нове коротке посилання
router.post('/', async (req, res) => {
    const { url, alias } = req.body || {};

    if (!isValidHttpUrl(url)) {
        return res.status(400).json({
            error: 'Некоректний URL: поле url обовʼязкове і має починатися з http:// або https://',
        });
    }

    // Якщо користувач передав власний alias
    if (alias !== undefined && alias !== '') {
        if (!isValidAlias(alias)) {
            return res.status(400).json({
                error: 'Некоректний alias: дозволено 3–20 латинських літер, цифр, _ або - (крім службових слів)',
            });
        }

        try {
            const row = await db.one(
                'INSERT INTO links (code, original_url) VALUES ($1, $2) RETURNING code, original_url, created_at, clicks',
                [alias, url]
            );
            return res
                .status(201)
                .location(`/api/links/${row.code}`)
                .json(formatLink(row));
        } catch (err) {
            // Код 23505 у PostgreSQL означає порушення унікальності (unique_violation)
            if (err.code === '23505') {
                return res.status(409).json({
                    error: `Код "${alias}" уже використовується`,
                });
            }
            throw err;
        }
    }

    // Якщо alias не передано — генеруємо код автоматично (до 5 спроб на випадок колізії)
    for (let attempt = 0; attempt < 5; attempt++) {
        const code = generateCode(6);
        try {
            const row = await db.one(
                'INSERT INTO links (code, original_url) VALUES ($1, $2) RETURNING code, original_url, created_at, clicks',
                [code, url]
            );
            return res
                .status(201)
                .location(`/api/links/${row.code}`)
                .json(formatLink(row));
        } catch (err) {
            if (err.code === '23505') continue; // колізія — пробуємо інший код
            throw err;
        }
    }

    res.status(500).json({ error: 'Не вдалося згенерувати унікальний код' });
});

// GET /api/links/:code — інформація про одне посилання
router.get('/:code', async (req, res) => {
    const row = await db.oneOrNone(
        'SELECT code, original_url, created_at, clicks FROM links WHERE code = $1',
        [req.params.code]
    );
    if (!row) {
        return res.status(404).json({ error: 'Посилання не знайдено' });
    }
    res.status(200).json(formatLink(row));
});

// PATCH /api/links/:code — змінити оригінальну адресу
router.patch('/:code', async (req, res) => {
    const { url } = req.body || {};

    if (!isValidHttpUrl(url)) {
        return res.status(400).json({
            error: 'Некоректний URL: поле url обовʼязкове і має починатися з http:// або https://',
        });
    }

    const row = await db.oneOrNone(
        'UPDATE links SET original_url = $1 WHERE code = $2 RETURNING code, original_url, created_at, clicks',
        [url, req.params.code]
    );
    if (!row) {
        return res.status(404).json({ error: 'Посилання не знайдено' });
    }
    res.status(200).json(formatLink(row));
});

// DELETE /api/links/:code — видалити коротке посилання
router.delete('/:code', async (req, res) => {
    const result = await db.result('DELETE FROM links WHERE code = $1', [req.params.code]);
    if (result.rowCount === 0) {
        return res.status(404).json({ error: 'Посилання не знайдено' });
    }
    res.sendStatus(204);
});

export default router;