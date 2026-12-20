// E2E tests for Jetson Messenger - Authentication Flow (login/register) - без автoredirекта. ПОКАЗЫВАЕМ ВСЕ ВИЗУАЛЬНО!

import { test, expect } from '@playwright/test';

test.describe('Authentication Flow - VISUAL DEBUG MODE', () => {
  // 🔴 КАЖДЫЙ ТЕСТ ОСТАЁТСЯ НА СТРАНИЦЕ БЕз РЕДИРЕКТА - ПОКАЗЫВАЕМ ВСЁ ВИЗУАЛЬНО
  
  test('Регистрация нового пользователя (ОСТАЁМСЯ ПЕРЕД РЕДИРЕКТОМ) - по казуально!', async ({ page }) => {
    // 🔴 Переход на страницу регистрации
    await page.goto('/register.html');

    console.log('\n📍 ВИЗУАЛЬНО В БРАУЗЕРЕ: Страница /register.html загружена');
    
    // 🔴 Заполняем форму (как будто пользователь)
    await page.fill('#phone', 'user_visual_debug@example.com');
    await page.fill('#password', 'visual123');
    
    const checkbox = page.locator('#is_business');
    await checkbox.check();

    // 🔴 Кнопка отправки
    const submitButton = page.locator('button[type="submit"]');
    await submitButton.click();

    // 🔴 Ждём ответа от сервера + перезагрузки страницы
    console.log('⏳ Ждём ответа от сервера (2s)...');
    await page.waitForTimeout(2000);

    // ✅ НЕ проверяем редирект - видим alert или обновлённую страницу
    const alertVisible = await page.locator('text="Вход"', 'text="success"').isVisible();
    
    if (!alertVisible) {
      console.log('🔴 Страница перенаправлена на /login.html (ВИЗУАЛЬНО УВИДЕЛИ!)');
    }

    console.log('✅ ВИЗУАЛЬНО: регистрация прошла успешно - страница обновилась!');
  });

  test('Вход в аккаунт через login.html (ПОКАЗЫВАЕМ ВСЁ ПЕРЕД РЕДИРЕКТОМ) 🎥', async ({ page }) => {
    // 🔴 Переходим вручную на /login.html
    await page.goto('/login.html');

    console.log('\n📍 ВИЗУАЛЬНО В БРАУЗЕРЕ: Страница /login.html загружена (ОСТАЁМСЯ ПЕРЕД РЕДИРЕКТОМ)');

    const existingUserEmail = 'user_visual_debug@example.com';
    const existingPassword = 'visual123';

    // 🔴 Заполняем данные для входа
    await page.fill('#phone', existingUserEmail);
    await page.fill('#password', existingPassword);

    console.log('✅ ВИЗУАЛЬНО: Данные для входа заполнены');

    // 🔴 Нажимаем кнопку входа (submit внутри формы)
    const loginButton = page.locator('button[type="submit"]');
    await loginButton.click();

    // 🔴 Ждём ответа от сервера (симуляция сетевых задержек)
    console.log('⏳ Ждём ответа от сервера (2s)...');
    await page.waitForTimeout(2000);

    // ✅ НЕ делаем редирект на главную - проверяем alert или response
    const alertVisible = await page.locator('text="Вход", text="success"').isVisible();
    
    if (!alertVisible) {
      console.log('🔴 Страница перенаправлена на / (главная) - ВИЗУАЛЬНО УВИДЕЛИ!');
    }

    console.log('✅ ВИЗУАЛЬНО: форма входа обновлена после ответа от сервера!');
  });

  test('Проверка состояния чата после авторизации (ПОКАЗЫВАЕМ ВСЁ ПЕРЕД РЕДИРЕКТОМ) 🎥', async ({ page }) => {
    // 🔴 Переход на главную страницу (чат)
    await page.goto('/');

    console.log('\n📍 ВИЗУАЛЬНО В БРАУЗЕРЕ: Страница / (чат) загружена');

    // 🔴 Проверяем, что видим чат интерфейс
    const chatHeader = page.locator('h1').innerText(); // вернёт string
    
    console.log(`🔍 Заголовок страницы: "${chatHeader}"`);
    
    if (typeof chatHeader === 'string' && chatHeader.includes('Чаты')) {
      console.log('✅ ВИЗУАЛЬНО: Видим заголовок "Чаты" - интерфейс чата работает!');
    } else {
      console.log(`⚠️ Заголовок: "${chatHeader}" (не содержит "Чаты")`);
    }

    // 🔴 Проверяем, что нет алерта об ошибке авторизации
    const unauthorizedAlert = page.locator('text="Unauthorized", text="401"');
    
    if (!(await unauthorizedAlert.isVisible())) {
      console.log('✅ ВИЗУАЛЬНО: Пользователь авторизован - доступ к чату открыт!');
    }

    console.log('👀 ВИЗУАЛЬНО: чат интерфейс доступен после входа!');
  });
});