use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};

/// Карточка клиента в CRM Jetson Messenger
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ClientCard {
    /// Уникальный ID клиента
    pub id: String,
    /// Имя клиента
    pub name: String,
    /// Компания/организация
    pub company: Option<String>,
    /// Электронная почта
    pub email: Option<String>,
    /// Телефон
    pub phone: Option<String>,
    /// Интересы (работа, учёба и т.д.)
    pub interests: Vec<String>,
    /// Текущий статус взаимодействия
    pub status: ClientStatus,
    /// История сообщений с клиентом
    pub message_history: Vec<MessageRecord>,
    /// Заметки менеджера
    pub notes: Option<String>,
    /// Дата создания карточки
    pub created_at: DateTime<Utc>,
}

/// Статусы взаимодействия с клиентом
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub enum ClientStatus {
    /// Новое знакомство
    New,
    /// Активный диалог
    Active,
    /// Успешная сделка
    Won,
    /// Потерянный клиент
    Lost,
    /// В режиме ожидания
    Pending,
}

/// Запись в истории переписки
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MessageRecord {
    pub id: String,
    pub from_user_id: String,
    pub to_user_id: Option<String>,
    pub text: String,
    pub is_read: bool,
    pub timestamp: DateTime<Utc>,
}

impl ClientCard {
    /// Создаёт новую карточку клиента
    pub fn new(
        id: impl Into<String>,
        name: impl Into<String>,
        company: Option<impl Into<String>>,
        email: Option<impl Into<String>>,
        phone: Option<impl Into<String>>,
        interests: Vec<String>,
        status: ClientStatus,
        message_history: Vec<MessageRecord>,
        notes: Option<impl Into<String>>,
    ) -> Self {
        Self {
            id: id.into(),
            name: name.into(),
            company: company.map(Into::into),
            email: email.map(Into::into),
            phone: phone.map(Into::into),
            interests,
            status,
            message_history,
            notes: notes.map(Into::into),
            created_at: Utc::now(),
        }
    }

    /// Добавить сообщение в историю
    pub fn add_message(&mut self, from_user_id: impl Into<String>, text: impl Into<String>) {
        self.message_history.push(MessageRecord {
            id: uuid::Uuid::new_v4().to_string(),
            from_user_id: from_user_id.into(),
            to_user_id: None,
            text: text.into(),
            is_read: false,
            timestamp: Utc::now(),
        });
    }
}

/// Запрос на создание карточки (POST /api/clients)
#[derive(Debug, Serialize, Deserialize)]
pub struct CreateClientRequest {
    pub name: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub company: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub email: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub phone: Option<String>,
    pub interests: Vec<String>,
    pub status: String,
    pub message_history: Vec<MessageRecord>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub notes: Option<String>,
}

/// Ответ на создание карточки (201 Created)
#[derive(Debug, Serialize, Deserialize)]
pub struct ClientCreated {
    pub id: String,
    pub name: String,
    pub created_at: DateTime<Utc>,
}

/// Запрос на обновление карточки (PUT /api/clients/{id})
#[derive(Debug, Serialize, Deserialize)]
pub struct UpdateClientRequest {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub name: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub company: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub email: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub phone: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub status: Option<ClientStatus>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub notes: Option<String>,
}

/// Запрос на получение карточки (GET /api/clients/{id})
#[derive(Debug, Serialize, Deserialize)]
pub struct GetClientResponse {
    pub client: ClientCard,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_client_card_creation() {
        let card = ClientCard::new(
            "client-001",
            "Иван Иванов",
            Some("ООО Пример"),
            Some("ivan@example.com"),
            Some("+1234567890"),
            vec!["работа", "технологии"],
            ClientStatus::New,
            vec![],
            None,
        );

        assert_eq!(card.id, "client-001");
        assert_eq!(card.name, "Иван Иванов");
        assert_eq!(card.company, Some("ООО Пример".to_string()));
    }

    #[test]
    fn test_add_message() {
        let mut card = ClientCard::new(
            "client-001",
            "Тест Клиент",
            None,
            None,
            None,
            vec![],
            ClientStatus::Active,
            vec![],
            None,
        );

        card.add_message("user-123", "Привет!");
        assert_eq!(card.message_history.len(), 1);
    }
}