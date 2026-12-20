import { test, expect } from '@playwright/test';

// 🔥 Smoke tests - базовые проверки всех страниц
// Запуск: npx playwright test tests/smoke.spec.js --reporter=line

test.describe('Smoke Tests - ВСЕ СТРАНИЦЫ', () => {
  
  // 🔍 Проверка главной страницы (чат)
  test('Главная страница чат загружается корректно', async ({ page }) => {
    await page.goto('/');
    
    console.log('\\n📍 Главная страница / загрузилась');
    
    // Проверяем заголовок
    const h1 = await page.locator('h1').first();
    const titleText = await h1.innerText();
    
    console.log(`🔍 Заголовок: "${titleText}"`);
    
    expect(h1).not.toBe(null);
    if (typeof titleText === 'string') {
      // Проверяем, что заголовок существует
      expect(titleText.length).toBeGreaterThan(0);
    }
    
    console.log('✅ Главная страница отображается корректно');
  });
  
  // 🔍 Проверка регистрации
  test('Страница регистрации загружается и отображает форму', async ({ page }) => {
    await page.goto('/register.html');
    
    console.log('\\n📍 Страница /register.html загрузилась');
    
    // Проверяем наличие полей формы
    const phoneInput = await page.locator('#phone');
    const passwordInput = await page.locator('#password');
    const submitButton = await page.locator('button[type="submit"]');
    
    console.log('🔍 Поля формы:');
    console.log('  - phone:', await phoneInput.isVisible());
    console.log('  - password:', await passwordInput.isVisible());
    console.log('  - submitBtn:', await submitButton.isVisible());
    
    expect(phoneInput).toBeVisible();
    expect(passwordInput).toBeVisible();
    expect(submitButton).toBeVisible();
    
    console.log('✅ Страница регистрации корректна');
  });
  
  // 🔍 Проверка входа
  test('Страница входа загружается и отображает форму', async ({ page }) => {
    await page.goto('/login.html');
    
    console.log('\\n📍 Страница /login.html загрузилась');
    
    // Проверяем наличие полей формы
    const phoneInput = await page.locator('#phone');
    const passwordInput = await page.locator('#password');
    const submitButton = await page.locator('button[type="submit"]');
    
    console.log('🔍 Поля формы входа:');
    console.log('  - phone:', await phoneInput.isVisible());
    console.log('  - password:', await passwordInput.isVisible());
    console.log('  - submitBtn:', await submitButton.isVisible());
    
    expect(phoneInput).toBeVisible();
    expect(passwordInput).toBeVisible();
    expect(submitButton).toBeVisible();
    
    console.log('✅ Страница входа корректна');
  });
  
  // 🔍 Проверка страницы интересов (checkboxes)
  test('Страница интересов загружается и отображает чекбоксы', async ({ page }) => {
    await page.goto('/interests.html');
    
    console.log('\\n📍 Страница /interests.html загрузилась');
    
    // Проверяем наличие чекбоксов интересов
    const checkboxes = page.locator('input[type="checkbox"]');
    const checkboxCount = await checkboxes.count();
    
    console.log(`🔍 Количество чекбоксов: ${checkboxCount}`);
    
    expect(checkboxCount).toBeGreaterThan(0);
    if (checkboxCount > 0) {
      // Проверяем, что все чекбоксы видимы
      for (let i = 0; i < checkboxCount; i++) {
        const checkbox = checkboxes.nth(i);
        expect(await checkbox.isVisible()).toBeTruthy();
      }
    }
    
    console.log('✅ Страница интересов корректна');
  });
  
  // 🔍 Проверка главной страницы с кнопками
  test('Главная страница содержит все кнопки навигации', async ({ page }) => {
    await page.goto('/');
    
    console.log('\\n📍 Проверяем навигационные кнопки на /');
    
    const registerBtn = page.locator('text="Зарегистрироваться"');
    const loginBtn = page.locator('text="Войти"');
    const interestsBtn = page.locator('text="Выбрать интересы"');
    
    console.log('🔍 Кнопки:');
    console.log('  - Регистрация:', await registerBtn.isVisible());
    console.log('  - Вход:', await loginBtn.isVisible());
    console.log('  - Интересы:', await interestsBtn.isVisible());
    
    expect(await registerBtn.isVisible()).toBeTruthy();
    expect(await loginBtn.isVisible()).toBeTruthy();
    expect(await interestsBtn.isVisible()).toBeTruthy();
    
    console.log('✅ Все навигационные кнопки доступны');
  });
  
});

// 🔥 smoke-тесты завершены
