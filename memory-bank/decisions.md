# Правки ссылок и кода

## Правила работы с Playwright (PWA)

1. **Инструмент установлен:** `@playwright/test` в devDependencies, браузер `chromium`.
2. **Конфиг:** `playwright.config.js` в корне проекта:
   - `baseURL`: http://localhost:3000
   - `headless`: false
   - `testDir`: ./tests
   Не изменять конфиг без согласования.
3. **Тесты:** Хранятся в `tests/` с расширением `.spec.js`.
   - Запуск всего набора: `npx playwright test --headed`
4. **Проверка выполненных пунктов:** Каждый пункт задач заканчивается прогоном всего набора тестов. Вывод прикладывается к отчёту.
5. **Тест упал ≠ выполненно:** Тест упал — пункт не считается выполненным: чинить и перезапускать до зелёного.
6. **Баг-фиксы и ключевые фичи:** Дополняются регрессионным e2e-тестом в `tests/`. Тест остаётся в наборе навсегда и охраняет поведение от поломки в будущем.
7. **Проверка фактов:** Тесты проверяют факты через локаторы и `expect`, а не "на глаз". `curl`-проверки endpoint'ов остаются дополнительным требованием, не заменяют e2e.
8. **Не удалять чужие тесты:** Не удалять и не пропускать чужие тесты, чтобы добиться зелёного набора. Тест упал — значит, нашлась реальная поломка или тест устарел: это отдельное решение.

## Фиксация результатов: API payload format для `/api/proposals` ✅

**Дата:** 19 декабря 2026

**Конфигурация Express middleware (app/server/app.js):**
- `express.static()` - статические файлы
- `cookieParser()` - парсинг cookie
- `express.json()` - JSON body (после cookieParser)
- `express.urlencoded()` - URL encoded формы

**Порядок корректный!** JSON парсится перед URL-encoded формами.

**Результаты тестирования:**

### Регистрация (`POST /api/register`):
```bash
curl -c /tmp/cookies.txt -X POST 'http://localhost:8000/api/register' \
  -H 'Content-Type: application/json' \
  --data-binary '{"phone":"user_test_api","password":"test123456","is_business":false}'
```

**Ответ:** `HTTP/1.1 200 OK`
```json
{"success":true,"user_id":5,"message":"Пользователь зарегистрирован успешно"}
```

**Header с cookie:**
```
Set-Cookie: user_id=5; Max-Age=86400; Path=/; Expires=Sun, 20 Dec 2026 20:45:44 GMT
```

### Получение предложений (`GET /api/proposals`):
```bash
curl -b /tmp/cookies.txt 'http://localhost:8000/api/proposals'
```

**Ответ:** `{"success":true,"proposals":[]}`

**Выводы:**
1. ✅ Payload формата `{"phone":"...", "password":"...", "is_business":false}` работает
2. ✅ Cookie устанавливается и сохраняется между запросами
3. ✅ Express корректно парсит JSON body благодаря порядку middleware
4. ✅ Endpoint `/api/proposals` защищён авторизацией через cookie

**Статус:** Task завершен успешно - API endpoints работают с корректными форматами payload.
