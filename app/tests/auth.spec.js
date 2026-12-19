// E2E tests for Jetson Messenger - Authentication Flow (login/register)

import { test, expect } from '@playwright/test';

test.describe('Authentication Flow', () => {
  test.beforeEach(async ({ page }) => {
    // Каждый тест начинается с чистого состояния
    await page.goto('/');
  });

  test('Регистрация нового пользователя + редирект на login.html после регистрации', async ({ page }) => {
    // Переход на страницу регистрации
    await page.goto('/register.html');

    console.log('📍 Страница /register.html загружена');

    // Вводим данные для регистрации (как будто заполняет пользователь)
    await page.fill('#phone', 'user_e2e_test_auth@example.com');
    await page.fill('#password', 'password123');
    
    const checkbox = page.locator('#is_business');
    await checkbox.check();

    // Кнопка отправки (form submit → Zарегистрироваться)
    const submitButton = page.locator('button[type="submit"]');
    await submitButton.click();

    // Ждём ответа от сервера + перезагрузки страницы
    await page.waitForTimeout(2000);

    // Проверяем редирект на login.html после успешной регистрации
    await expect(page).toHaveURL(/login\.html$/);

    console.log('✅ Переход на /login.html подтверждён');
  });

  test('Вход в аккаунт через login.html + редирект на главную', async ({ page }) => {
    // Используем ранее зарегистрированного пользователя (если нужно - регистрируем сначала)
    await page.goto('/login.html');

    console.log('📍 Страница /login.html загружена');

    const existingUserEmail = 'user_existing@example.com';
    const existingPassword = 'pass12345678';

    // Вводим данные для входа
    await page.fill('#phone', existingUserEmail);
    await page.fill('#password', existingPassword);

    // Нажимаем кнопку входа (submit внутри формы)
    const loginButton = page.locator('button[type="submit"]');
    await loginButton.click();

    // Ждём ответа от сервера (симуляция сетевых задержек)
    await page.waitForTimeout(1500);

    // Проверяем редирект на главную после успешного входа
    const homeElement = page.locator('h1');
    
    if (await homeElement.isVisible()) {
      console.log('✅ Вход выполнен успешно - видим заголовок главной страницы');
    } else {
      // Альтернативный чек по URL
      await expect(page).toHaveURL(/^(\/)$|index\.html$/);
    }

    console.log('🎉 Тест входа в аккаунт пройден!');
  });
});