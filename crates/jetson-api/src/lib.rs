//! HTTP API сервер Jetson Messenger (Rust + Axum)
//!
//! Эндпоинты:
//! - GET /api/users — список пользователей
//! - GET /api/chats/:id — информация о чате
//! - POST /api/messages — отправка сообщения

use axum::{
    extract::Path, Json, Router,
};
use jetson_core::{User, Chat, Message};
use serde_json::Value;
use tokio::sync::Mutex;

/// Хранилище в памяти (для MVP)
#[derive(Clone)]
struct InMemoryStore {
    users: Vec<User>,
    chats: Vec<Chat>,
    messages: Vec<Message>,
}

impl InMemoryStore {
    fn new() -> Self {
        let mut store = Self {
            users: Vec::new(),
            chats: Vec::new(),
            messages: Vec::new(),
        };

        // Добавляем демо-данные
        let u1 = User {
            id: 1,
            username: "alice".to_string(),
            email: Some("alice@example.com".to_string()),
            is_business: false,
            created_at: chrono::Utc::now(),
        };

        let u2 = User {
            id: 2,
            username: "bob".to_string(),
            email: Some("bob@example.com".to_string()),
            is_business: true,
            created_at: chrono::Utc::now(),
        };

        store.users.push(u1);
        store.users.push(u2);

        // Добавляем чаты
        let chat = Chat {
            id: 1,
            name: "Alice & Bob".to_string(),
            chat_type: String::from("direct"),
            members: vec![1, 2],
            created_at: chrono::Utc::now(),
        };
        store.chats.push(chat);

        // Добавляем сообщения
        let msg = Message {
            id: 1,
            chat_id: 1,
            sender_id: 1,
            text: "Привет! Это тестовое сообщение.".to_string(),
            timestamp: chrono::Utc::now(),
            is_read: false,
        };
        store.messages.push(msg);

        store
    }
}

#[tokio::main]
async fn main() {
    let store = Mutex::new(InMemoryStore::new());

    let app = Router::new()
        .route("/api/users", axum::routing::get(|_| async {
            let users = store.lock().await.users.clone();
            Json(users)
        }))
        .route("/api/chats/:id", axum::routing::get(move |Path(id): Path<String>, state: Mutex<InMemoryStore>| async move {
            let id = id.parse::<i32>().unwrap_or(1);
            store.lock().await.chats.iter()
                .find(|c| c.id == id as i32)
                .map(|c| Json(Value::json(& {
                    "id": c.id,
                    "name": c.name.clone(),
                    "type": c.chat_type.clone(),
                    "members": c.members.clone(),
                    "created_at": c.created_at
                })))
                .unwrap_or(Json(Value::String("not found".to_string())))
        }))
        .route("/api/messages", axum::routing::post(|Json(payload): Json<Value>, state: Mutex<InMemoryStore>| async move {
            let text = payload["text"].as_str().unwrap_or("");
            println!("Message: {}", text);

            // В будущем — сохранение в store.messages
            Json(Value::json(& {
                "status": Value::String("ok".to_string()),
                "message": Value::String(text.to_string())
            }))
        }))
        .route("/api/health", axum::routing::get(|_| async {
            Json(Value::json(& {
                "status": Value::String("ok".to_string()),
                "service": Value::String("Jetson Messenger API".to_string())
            }))
        }));

    let listener = tokio::net::TcpListener::bind("0.0.0.0:8080").await.unwrap();
    axum::serve(listener, app).await.unwrap();
}

/// Модуль для использования как библиотеки (в будущем)
pub fn create_router() -> Router<InMemoryStore> {
    // В реальности здесь используется Mutex<InMemoryStore>
    Router::new()
        .route("/api/users", axum::routing::get(|_| async { Json(Vec::<User>::new()) }))
        .route("/api/chats/:id", axum::routing::get(|_: Path<String>| async {
            Json(Value::json(& {
                "type": Value::String("direct".to_string())
            }))
        }))
        .route("/api/messages", axum::routing::post(|Json(payload): Json<Value>, _| async move {
            let text = payload["text"].as_str().unwrap_or("");
            println!("Message: {}", text);
            Json(Value::json(& {
                "status": Value::String("ok".to_string())
            }))
        }))
}

