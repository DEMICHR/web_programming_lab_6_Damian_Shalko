import crypto from 'crypto';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const ALIAS_REGEX = /^[a-zA-Z0-9_-]{3,20}$/;
const RESERVED_CODES = new Set(['api', 'docs', 'health', 'openapi.json']);

// Генерація випадкового 6-символьного коду
export function generateCode(length = 6) {
    const bytes = crypto.randomBytes(length);
    let result = '';
    for (let i = 0; i < length; i++) {
        result += ALPHABET[bytes[i] % ALPHABET.length];
    }
    return result;
}

// Перевірка, що URL є коректним і використовує безпечний протокол http/https
export function isValidHttpUrl(value) {
    if (typeof value !== 'string') return false;
    try {
        const parsed = new URL(value);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
        return false;
    }
}

// Перевірка формату alias та відсутності конфлікту зі службовими шляхами
export function isValidAlias(alias) {
    if (typeof alias !== 'string') return false;
    return ALIAS_REGEX.test(alias) && !RESERVED_CODES.has(alias.toLowerCase());
}

// Форматування рядка з PostgreSQL у формат схеми Link із openapi.yaml
export function formatLink(row) {
    const baseUrl = (process.env.BASE_URL || 'http://localhost:8080').replace(/\/$/, '');
    return {
        code: row.code,
        originalUrl: row.original_url,
        shortUrl: `${baseUrl}/${row.code}`,
        createdAt: row.created_at,
        clicks: row.clicks,
    };
}