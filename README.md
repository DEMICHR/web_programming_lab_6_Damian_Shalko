Лабораторна робота № 6 — Сервіс скорочення посилань

REST API сервіс для скорочення URL-адрес, реалізований за підходом **design-first** (OpenAPI 3.1) на базі **Express.js** та **PostgreSQL** у **Docker**.

Запуск проєкту

1. Створіть файл `.env` на основі шаблону `.env.sample` та задайте пароль для бази даних (`DB_PASSWORD`):
   ```bash
   cp .env.sample .env
   ```
2. Зберіть і запустіть контейнери:
   ```bash
   docker compose up --build
   ```
3. Після запуску сервіс доступний за адресою `http://localhost:8080`.

Документація та тестування

- **Інтерактивна документація Swagger UI:** `http://localhost:8080/docs`
- **Специфікація OpenAPI:** `openapi.yaml`
- **Перевірка специфікації лінтером:**
  ```bash
  npx @redocly/cli lint openapi.yaml
  ```
- **Команди для ручного тестування (`curl`):** зібрані у файлі `test.txt`.
Зупинка проєкту

- Зупинити контейнери зі збереженням даних у базі:
  ```bash
  docker compose down
  ```
- Зупинити контейнери та повністю очистити базу даних (видалити том):
  ```bash
  docker compose down --volumes
  ```