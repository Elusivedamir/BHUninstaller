# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: smoke.spec.js >> Smoke Tests - ВСЕ СТРАНИЦЫ >> Страница регистрации загружается и отображает форму
- Location: tests/smoke.spec.js:30:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('button[type="submit"]')
Expected: visible
Error: Test ended.

Call log:
  - Expect "toBeVisible" locator('button[type="submit"]') with timeout 5000ms
  - waiting for locator('button[type="submit"]')
  - Test ended.

```

# Test source

```ts
  1   | import { test, expect } from '@playwright/test';
  2   | 
  3   | // 🔥 Smoke tests - базовые проверки всех страниц
  4   | // Запуск: npx playwright test tests/smoke.spec.js --reporter=line
  5   | 
  6   | test.describe('Smoke Tests - ВСЕ СТРАНИЦЫ', () => {
  7   |   
  8   |   // 🔍 Проверка главной страницы (чат)
  9   |   test('Главная страница чат загружается корректно', async ({ page }) => {
  10  |     await page.goto('/');
  11  |     
  12  |     console.log('\\n📍 Главная страница / загрузилась');
  13  |     
  14  |     // Проверяем заголовок
  15  |     const h1 = await page.locator('h1').first();
  16  |     const titleText = await h1.innerText();
  17  |     
  18  |     console.log(`🔍 Заголовок: "${titleText}"`);
  19  |     
  20  |     expect(h1).not.toBe(null);
  21  |     if (typeof titleText === 'string') {
  22  |       // Проверяем, что заголовок существует
  23  |       expect(titleText.length).toBeGreaterThan(0);
  24  |     }
  25  |     
  26  |     console.log('✅ Главная страница отображается корректно');
  27  |   });
  28  |   
  29  |   // 🔍 Проверка регистрации
  30  |   test('Страница регистрации загружается и отображает форму', async ({ page }) => {
  31  |     await page.goto('/register.html');
  32  |     
  33  |     console.log('\\n📍 Страница /register.html загрузилась');
  34  |     
  35  |     // Проверяем наличие полей формы
  36  |     const phoneInput = await page.locator('#phone');
  37  |     const passwordInput = await page.locator('#password');
  38  |     const submitButton = await page.locator('button[type="submit"]');
  39  |     
  40  |     console.log('🔍 Поля формы:');
  41  |     console.log('  - phone:', await phoneInput.isVisible());
  42  |     console.log('  - password:', await passwordInput.isVisible());
  43  |     console.log('  - submitBtn:', await submitButton.isVisible());
  44  |     
  45  |     expect(phoneInput).toBeVisible();
  46  |     expect(passwordInput).toBeVisible();
> 47  |     expect(submitButton).toBeVisible();
      |                          ^ Error: expect(locator).toBeVisible() failed
  48  |     
  49  |     console.log('✅ Страница регистрации корректна');
  50  |   });
  51  |   
  52  |   // 🔍 Проверка входа
  53  |   test('Страница входа загружается и отображает форму', async ({ page }) => {
  54  |     await page.goto('/login.html');
  55  |     
  56  |     console.log('\\n📍 Страница /login.html загрузилась');
  57  |     
  58  |     // Проверяем наличие полей формы
  59  |     const phoneInput = await page.locator('#phone');
  60  |     const passwordInput = await page.locator('#password');
  61  |     const submitButton = await page.locator('button[type="submit"]');
  62  |     
  63  |     console.log('🔍 Поля формы входа:');
  64  |     console.log('  - phone:', await phoneInput.isVisible());
  65  |     console.log('  - password:', await passwordInput.isVisible());
  66  |     console.log('  - submitBtn:', await submitButton.isVisible());
  67  |     
  68  |     expect(phoneInput).toBeVisible();
  69  |     expect(passwordInput).toBeVisible();
  70  |     expect(submitButton).toBeVisible();
  71  |     
  72  |     console.log('✅ Страница входа корректна');
  73  |   });
  74  |   
  75  |   // 🔍 Проверка страницы интересов (checkboxes)
  76  |   test('Страница интересов загружается и отображает чекбоксы', async ({ page }) => {
  77  |     await page.goto('/interests.html');
  78  |     
  79  |     console.log('\\n📍 Страница /interests.html загрузилась');
  80  |     
  81  |     // Проверяем наличие чекбоксов интересов
  82  |     const checkboxes = page.locator('input[type="checkbox"]');
  83  |     const checkboxCount = await checkboxes.count();
  84  |     
  85  |     console.log(`🔍 Количество чекбоксов: ${checkboxCount}`);
  86  |     
  87  |     expect(checkboxCount).toBeGreaterThan(0);
  88  |     if (checkboxCount > 0) {
  89  |       // Проверяем, что все чекбоксы видимы
  90  |       for (let i = 0; i < checkboxCount; i++) {
  91  |         const checkbox = checkboxes.nth(i);
  92  |         expect(await checkbox.isVisible()).toBeTruthy();
  93  |       }
  94  |     }
  95  |     
  96  |     console.log('✅ Страница интересов корректна');
  97  |   });
  98  |   
  99  |   // 🔍 Проверка главной страницы с кнопками
  100 |   test('Главная страница содержит все кнопки навигации', async ({ page }) => {
  101 |     await page.goto('/');
  102 |     
  103 |     console.log('\\n📍 Проверяем навигационные кнопки на /');
  104 |     
  105 |     const registerBtn = page.locator('text="Зарегистрироваться"');
  106 |     const loginBtn = page.locator('text="Войти"');
  107 |     const interestsBtn = page.locator('text="Выбрать интересы"');
  108 |     
  109 |     console.log('🔍 Кнопки:');
  110 |     console.log('  - Регистрация:', await registerBtn.isVisible());
  111 |     console.log('  - Вход:', await loginBtn.isVisible());
  112 |     console.log('  - Интересы:', await interestsBtn.isVisible());
  113 |     
  114 |     expect(await registerBtn.isVisible()).toBeTruthy();
  115 |     expect(await loginBtn.isVisible()).toBeTruthy();
  116 |     expect(await interestsBtn.isVisible()).toBeTruthy();
  117 |     
  118 |     console.log('✅ Все навигационные кнопки доступны');
  119 |   });
  120 |   
  121 | });
  122 | 
  123 | // 🔥 smoke-тесты завершены
  124 | 
```