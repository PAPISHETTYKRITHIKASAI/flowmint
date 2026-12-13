
from flask import Flask, request, jsonify
from flask_cors import CORS

from database import (
    initialize_database,
    get_db_connection,
    USE_POSTGRES
)

app = Flask(__name__)

# Allow the deployed FlowMint frontend to access the backend.
CORS(
    app,
    resources={
        r"/*": {
            "origins": ["https://flowmint-frontend.onrender.com"]
        }
    },
    allow_headers=["Content-Type"],
    methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"]
)

# Initialize database
initialize_database()


@app.route("/")
def home():
    return "Welcome to Flowmint API!"


# Create a new user profile
@app.route("/users", methods=["POST"])
def create_user():

    data = request.get_json(silent=True) or {}
    name = data.get("name", "")

    if not isinstance(name, str) or not name.strip():
        return jsonify({"error": "Name is required"}), 400

    name = name.strip()
    connection = get_db_connection()

    try:
        if USE_POSTGRES:
            cursor = connection.execute(
                """
                INSERT INTO users (name)
                VALUES (?)
                RETURNING id
                """,
                (name,)
            )
            user_id = cursor.fetchone()["id"]

        else:
            cursor = connection.execute(
                "INSERT INTO users (name) VALUES (?)",
                (name,)
            )
            user_id = cursor.lastrowid

        user_count = connection.execute(
            "SELECT COUNT(*) AS total FROM users"
        ).fetchone()["total"]

        if user_count == 1:
            connection.execute(
                "UPDATE tasks SET user_id = ? WHERE user_id IS NULL",
                (user_id,)
            )

        connection.commit()

        return jsonify({
            "message": "Profile created successfully!",
            "user_id": user_id,
            "name": name
        }), 201

    except Exception as error:
        connection.rollback()
        print("PROFILE CREATION ERROR:", repr(error))

        return jsonify({
            "error": str(error)
        }), 500

    finally:
        connection.close()


# Retrieve a user profile
@app.route("/users/<int:user_id>", methods=["GET"])
def get_user(user_id):

    connection = get_db_connection()

    try:
        user = connection.execute(
            "SELECT id, name FROM users WHERE id = ?",
            (user_id,)
        ).fetchone()

        if user is None:
            return jsonify({"error": "User not found"}), 404

        return jsonify(dict(user)), 200

    finally:
        connection.close()


# Create a new task for a specific user
@app.route("/tasks", methods=["POST"])
def create_task():

    data = request.get_json(silent=True) or {}

    user_id = data.get("user_id")
    title = data.get("title")
    description = data.get("description", "")
    due_date = data.get("due_date")
    priority = data.get("priority", "Medium")
    category = data.get("category", "General")

    if not user_id:
        return jsonify({"error": "User ID is required"}), 400

    if not isinstance(title, str) or not title.strip():
        return jsonify({"error": "Task title is required"}), 400

    connection = get_db_connection()

    try:
        user = connection.execute(
            "SELECT id FROM users WHERE id = ?",
            (user_id,)
        ).fetchone()

        if user is None:
            return jsonify({"error": "User not found"}), 404

        if USE_POSTGRES:
            cursor = connection.execute(
                """
                INSERT INTO tasks
                (title, description, due_date, priority, category, user_id)
                VALUES (?, ?, ?, ?, ?, ?)
                RETURNING id
                """,
                (
                    title.strip(), description, due_date,
                    priority, category, user_id
                )
            )
            task_id = cursor.fetchone()["id"]

        else:
            cursor = connection.execute(
                """
                INSERT INTO tasks
                (title, description, due_date, priority, category, user_id)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (
                    title.strip(), description, due_date,
                    priority, category, user_id
                )
            )
            task_id = cursor.lastrowid

        connection.commit()

        return jsonify({
            "message": "Task created successfully!",
            "task_id": task_id
        }), 201

    finally:
        connection.close()


# Retrieve tasks belonging to a specific user
@app.route("/tasks", methods=["GET"])
def get_tasks():

    user_id = request.args.get("user_id", type=int)

    if not user_id:
        return jsonify({"error": "User ID is required"}), 400

    connection = get_db_connection()

    try:
        user = connection.execute(
            "SELECT id FROM users WHERE id = ?",
            (user_id,)
        ).fetchone()

        if user is None:
            return jsonify({"error": "User not found"}), 404

        tasks = connection.execute(
            """
            SELECT * FROM tasks
            WHERE user_id = ?
            ORDER BY created_at DESC
            """,
            (user_id,)
        ).fetchall()

        return jsonify([dict(task) for task in tasks]), 200

    finally:
        connection.close()


# Update a task belonging to a specific user
@app.route("/tasks/<int:task_id>", methods=["PUT"])
def update_task(task_id):

    data = request.get_json(silent=True) or {}
    user_id = data.get("user_id")

    if not user_id:
        return jsonify({"error": "User ID is required"}), 400

    connection = get_db_connection()

    try:
        task = connection.execute(
            """
            SELECT * FROM tasks
            WHERE id = ? AND user_id = ?
            """,
            (task_id, user_id)
        ).fetchone()

        if task is None:
            return jsonify({"error": "Task not found"}), 404

        title = data.get("title", task["title"])
        description = data.get("description", task["description"])
        due_date = data.get("due_date", task["due_date"])
        priority = data.get("priority", task["priority"])
        status = data.get("status", task["status"])
        category = data.get("category", task["category"])

        if not isinstance(title, str) or not title.strip():
            return jsonify({"error": "Task title is required"}), 400

        connection.execute(
            """
            UPDATE tasks
            SET title = ?, description = ?, due_date = ?,
                priority = ?, status = ?, category = ?
            WHERE id = ? AND user_id = ?
            """,
            (
                title.strip(), description, due_date,
                priority, status, category, task_id, user_id
            )
        )

        connection.commit()

        return jsonify({
            "message": "Task updated successfully!",
            "task_id": task_id
        }), 200

    finally:
        connection.close()


# Delete a task belonging to a specific user
@app.route("/tasks/<int:task_id>", methods=["DELETE"])
def delete_task(task_id):

    user_id = request.args.get("user_id", type=int)

    if not user_id:
        return jsonify({"error": "User ID is required"}), 400

    connection = get_db_connection()

    try:
        cursor = connection.execute(
            """
            DELETE FROM tasks
            WHERE id = ? AND user_id = ?
            """,
            (task_id, user_id)
        )

        connection.commit()

        if cursor.rowcount == 0:
            return jsonify({"error": "Task not found"}), 404

        return jsonify({
            "message": "Task deleted successfully!",
            "task_id": task_id
        }), 200

    finally:
        connection.close()


if __name__ == "__main__":
    app.run(debug=True)
