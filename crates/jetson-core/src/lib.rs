//! Jetson Messenger — Ядро мессенджера
//!
//! Модуль определяет базовые структуры данных: пользователи, чаты, сообщения.

use chrono::Utc;

/// Структура пользователя в системе
#[derive(Debug, Clone)]
pub struct User {
    pub id: i32,
    pub username: String,
    pub email: Option<String>,
    pub is_business: bool,
    pub created_at: chrono::DateTime<Utc>,
}

/// Тип чата (личный или групповой)
#[derive(Debug, Clone, Copy, PartialEq)]
pub enum ChatType {
    Direct,
    Group,
}

/// Структура чата
#[derive(Debug, Clone)]
pub struct Chat {
    pub id: i32,
    pub name: String,
    chat_type: String,  // хранится как строка "direct"/"group"
    pub members: Vec<i32>,  // вектор ID пользователей
    pub created_at: chrono::DateTime<Utc>,
}

/// Сообщение в чате
#[derive(Debug, Clone)]
pub struct Message {
    pub id: i32,
    pub chat_id: i32,
    pub sender_id: i32,
    pub text: String,
    pub timestamp: chrono::DateTime<Utc>,
    pub is_read: bool,
}

/// Краткая форма сообщения (для списка)
#[derive(Debug, Clone)]
pub struct ShortMessage {
    pub sender_username: String,
    pub text_preview: String,
    pub timestamp: chrono::DateTime<Utc>,
}

/// Базовая структура для базы данных мессенджера
pub struct MessengerDb {
    // в реальности здесь SQLite/Rust SQLx
    _db: Option<String>,
}

impl Default for MessengerDb {
    fn default() -> Self {
        Self { _db: None }
    }
}

/// Утилита для форматирования времени
pub fn format_time(dt: &chrono::DateTime<Utc>) -> String {
    let date = dt.format("%d.%m.%Y").to_string();
    let time = dt.format("%H:%M").to_string();
    format!("{} {}", date, time)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_user_creation() {
        let user = User {
            id: 1,
            username: "alice".to_string(),
            email: Some("alice@example.com".to_string()),
            is_business: false,
            created_at: Utc::now(),
        };
        assert_eq!(user.username, "alice");
    }

    #[test]
    fn test_message_creation() {
        let msg = Message {
            id: 1,
            chat_id: 1,
            sender_id: 1,
            text: "Привет!".to_string(),
            timestamp: Utc::now(),
            is_read: false,
        };
        assert_eq!(msg.text, "Привет!");
    }

    #[test]
    fn test_format_time() {
        let now = Utc::now();
        let formatted = format_time(&now);
        assert!(!formatted.is_empty());
    }
}
