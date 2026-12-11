
import sqlite3
import os

# Get the location of this file
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# Database path
DATABASE = os.path.join(BASE_DIR, "flowmint.db")


def get_db_connection():
    connection = sqlite3.connect(DATABASE)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def initialize_database():
    # Temporarily disable foreign keys for safe table migration
    connection = sqlite3.connect(DATABASE)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = OFF")

    connection.execute("BEGIN")

    # Create users table if it does not exist
    connection.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # Check existing users table structure
    columns = connection.execute(
        "PRAGMA table_info(users)"
    ).fetchall()

    column_names = [column["name"] for column in columns]

    # Migrate old email/password users table if necessary
    if "email" in column_names or "password_hash" in column_names:

        connection.execute("""
            CREATE TABLE users_new (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)

        if "created_at" in column_names:
            connection.execute("""
                INSERT INTO users_new (id, name, created_at)
                SELECT id, name, created_at FROM users
            """)
        else:
            connection.execute("""
                INSERT INTO users_new (id, name)
                SELECT id, name FROM users
            """)

        connection.execute("DROP TABLE users")
        connection.execute(
            "ALTER TABLE users_new RENAME TO users"
        )

    # Create tasks table if it does not exist
    connection.execute("""
        CREATE TABLE IF NOT EXISTS tasks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            description TEXT,
            due_date TEXT,
            priority TEXT DEFAULT 'Medium',
            status TEXT DEFAULT 'Pending',
            category TEXT DEFAULT 'General',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            user_id INTEGER,
            FOREIGN KEY (user_id) REFERENCES users(id)
                ON DELETE CASCADE
        )
    """)

    # Check existing tasks table structure
    task_columns = connection.execute(
        "PRAGMA table_info(tasks)"
    ).fetchall()

    task_column_names = [
        column["name"] for column in task_columns
    ]

    # Add user_id if it does not exist
    if "user_id" not in task_column_names:
        connection.execute("""
            ALTER TABLE tasks
            ADD COLUMN user_id INTEGER REFERENCES users(id)
        """)

    # Add category if it does not exist
    if "category" not in task_column_names:
        connection.execute("""
            ALTER TABLE tasks
            ADD COLUMN category TEXT DEFAULT 'General'
        """)

    # Index for faster user-specific task retrieval
    connection.execute("""
        CREATE INDEX IF NOT EXISTS idx_tasks_user_id
        ON tasks(user_id)
    """)

    connection.commit()

    # Re-enable foreign keys
    connection.execute("PRAGMA foreign_keys = ON")
    connection.close()
