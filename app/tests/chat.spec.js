import { test, expect } from '@playwright/test';

// 💬 Chat Tests - проверка чат функциональности
// Запуск: npx playwright test tests/chat.spec.js --reporter=line

test.describe('Chat Features - Чат фичи', () => {
  
  // 🔍 Проверка главной страницы (чат-интерфейс)
  test('Главная страница содержит элементы чата', async ({ page }) => {
    await page.goto('/');
    
    console.log('\\n📍 Проверяем элементы чата на /');
    
    // Основной заголовок
    const h1 = await page.locator('h1').first();
    const title = await h1.innerText();
    
    console.log(`🔍 Заголовок чата: "${title}"`);
    
    expect(title.length).toBeGreaterThan(0);
    
    // Проверяем наличие списка чатов (если есть)
    const chatList = page.locator('.chat-list, ul.chats, .chat-container');
    console.log('🔍 Чат список:', await chatList.count());
    
    // Проверяем заголовки кнопок/ссылок
    const welcomeText = await page.locator('p').first().innerText();
    console.log(`🔍 Приветственное сообщение: "${welcomeText}"`);
    
    expect(title).toContain('Messenger');
    expect(welcomeText.length).toBeGreaterThan(0);
    
    console.log('✅ Чат интерфейс отображается корректно');
  });
  
  // 🔍 Проверка переходов между чатами
  test('Кнопки навигации работают корректно', async ({ page }) => {
    await page.goto('/');
    
    console.log('\\n📍 Проверяем кнопки навигации чата');
    
    const registerBtn = page.locator('text="Зарегистрироваться"');
    const loginBtn = page.locator('text="Войти"');
    const interestsBtn = page.locator('text="Выбрать интересы"');
    
    await expect(registerBtn).toBeVisible();
    await expect(loginBtn).toBeVisible();
    await expect(interestsBtn).toBeVisible();
    
    console.log('✅ Все навигационные кнопки чата доступны');
  });
  
});