
import { useState, useEffect } from 'react'
import './App.css'
const API_BASE_URL = 'https://flowmint-i8f6.onrender.com'

function App() {
  const [showForm, setShowForm] = useState(false)

  // Connect this browser to its saved profile.
  const [userId, setUserId] = useState(() => {
    const savedUserId = localStorage.getItem('flowmintUserId')

    if (savedUserId) {
      return savedUserId
    }

    // Restore the existing profile for this previously used browser.
    const savedName = localStorage.getItem('flowmintUserName_v2')

    if (savedName) {
      localStorage.setItem('flowmintUserId', '1')
      return '1'
    }

    // A completely new browser has no profile yet.
    return null
  })

  const [userName, setUserName] = useState(
    () => localStorage.getItem('flowmintUserName_v2') || ''
  )

  const [nameInput, setNameInput] = useState('')
  const [profileError, setProfileError] = useState('')
  const [isCreatingProfile, setIsCreatingProfile] = useState(false)

  // Task form and editing.
  const [editingTaskId, setEditingTaskId] = useState(null)

  // Search, filters and sorting.
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [priorityFilter, setPriorityFilter] = useState('All')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [sortOption, setSortOption] = useState('recent')
  const [activeView, setActiveView] = useState('Dashboard')

  // Calendar.
  const [displayedMonth, setDisplayedMonth] = useState(new Date())
  const [selectedDate, setSelectedDate] = useState(null)

  // Task form fields.
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    due_date: '',
    priority: 'Medium',
    category: 'General'
  })

  // Tasks and confirmation messages.
  const [tasks, setTasks] = useState([])
  const [toastMessage, setToastMessage] = useState('')
  const [toastType, setToastType] = useState('success')

  const showToast = (message, type = 'success') => {
    setToastType(type)
    setToastMessage(message)
  }

  useEffect(() => {
    if (userId) {
      localStorage.setItem('flowmintUserId', userId)
    } else {
      localStorage.removeItem('flowmintUserId')
    }
  }, [userId])

  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => setToastMessage(''), 3000)
      return () => clearTimeout(timer)
    }
  }, [toastMessage])

  // Falling flowers for the first 10 seconds.
  const [showFlowers, setShowFlowers] = useState(true)

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowFlowers(false)
    }, 10000)

    return () => clearTimeout(timer)
  }, [])

  // Save the displayed name.
  useEffect(() => {
    if (userName.trim()) {
      localStorage.setItem('flowmintUserName_v2', userName.trim())
    }
  }, [userName])

  // Fetch only this user's tasks.
  useEffect(() => {
    if (!userId) {
      setTasks([])
      return
    }

    const fetchTasks = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/tasks?user_id=${userId}`)

        if (!response.ok) {
          throw new Error('Failed to fetch tasks')
        }

        const data = await response.json()
        setTasks(data)
      } catch (error) {
        console.error('Error fetching tasks:', error)
        showToast('Could not load your tasks.', 'error')
      }
    }

    fetchTasks()
  }, [userId])

  // First-time welcome screen.
  if (!userName.trim()) {
    return (
      <div className="name-welcome-screen">
        {showFlowers && (
          <div className="flower-shower">
            {Array.from({ length: 20 }, (_, i) => (
              <span
                key={i}
                className="falling-flower"
                style={{
                  left: `${(i * 47) % 100}%`,
                  animationDelay: `${(i % 10) * 0.35}s`,
                  animationDuration: `${4 + (i % 4)}s`
                }}
              >
                {i % 2 === 0 ? '✿' : '❀'}
              </span>
            ))}
          </div>
        )}

        <div className="name-welcome-card">
          <span className="name-flower">✿</span>
          <p className="eyebrow">WELCOME TO FLOWMINT</p>

          <h1>Let's make this space yours!</h1>

          <p>What should we call you?</p>

          <form
            onSubmit={async (e) => {
              e.preventDefault()

              const enteredName = nameInput.trim()

              if (!enteredName) {
                setProfileError('Please enter your name.')
                return
              }

              if (isCreatingProfile) return

              setIsCreatingProfile(true)
              setProfileError('')

              try {
                const response = await fetch(`${API_BASE_URL}/users`, {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json'
                  },
                  body: JSON.stringify({ name: enteredName })
                })

                const responseText = await response.text()

                let data

                try {
                  data = JSON.parse(responseText)
                } catch {
                  throw new Error(
                    'The server returned an invalid response. Please try again.'
                  )
                }

                if (!response.ok) {
                  throw new Error(
                    data.error || 'Could not create your profile.'
                  )
                }

                const newUserId = data.user_id

                if (!newUserId) {
                  throw new Error(
                    'Profile ID was not returned by the server.'
                  )
                }

                localStorage.setItem(
                  'flowmintUserId',
                  String(newUserId)
                )

                localStorage.setItem(
                  'flowmintUserName_v2',
                  enteredName
                )

                setUserId(String(newUserId))
                setUserName(enteredName)

              } catch (error) {
                console.error('Profile creation error:', error)
                setProfileError(error.message)

              } finally {
                setIsCreatingProfile(false)
              }
            }}
          >
            <input
              type="text"
              placeholder="Enter your name..."
              value={nameInput}
              onChange={(e) => {
                setNameInput(e.target.value)
                setProfileError('')
              }}
              required
            />

            <button
              type="submit"
              className="add-task-btn"
              disabled={isCreatingProfile}
            >
              {isCreatingProfile
                ? 'Creating your space...'
                : "Let's get started →"}
            </button>

            {profileError && (
              <p style={{ color: '#a83232', marginTop: '12px' }}>
                {profileError}
              </p>
            )}
          </form>

          <span className="name-welcome-footer">
            Your little space to bloom ♡
          </span>
        </div>
      </div>
    )
  }

  const formatDateKey = (year, month, day) => {
    const mm = String(month + 1).padStart(2, '0')
    const dd = String(day).padStart(2, '0')
    return `${year}-${mm}-${dd}`
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData({ ...formData, [name]: value })
  }

  const handleAddTask = () => {
    setFormData({
      title: '',
      description: '',
      due_date: '',
      priority: 'Medium',
      category: 'General'
    })

    setEditingTaskId(null)
    setShowForm(true)
  }

  const handleEdit = (task) => {
    setFormData({
      title: task.title,
      description: task.description,
      due_date: task.due_date || '',
      priority: task.priority,
      category: task.category || 'General'
    })

    setEditingTaskId(task.id)
    setShowForm(true)

    setTimeout(() => {
      document.getElementById('task-form-section')?.scrollIntoView({
        behavior: 'smooth',
        block: 'center'
      })
    }, 100)
  }

  // Add or update a task.
  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!formData.title.trim()) {
      showToast('Please enter a task title.', 'error')
      return
    }

    try {
      const existingTask = tasks.find(
        (task) => task.id === editingTaskId
      )

      const url = editingTaskId !== null
        ? `${API_BASE_URL}/tasks/${editingTaskId}`
        : `${API_BASE_URL}/tasks`

      const method = editingTaskId !== null ? 'PUT' : 'POST'

      const response = await fetch(url, {
        method: method,
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...formData,
          user_id: Number(userId),
          status: existingTask?.status || 'Pending'
        })
      })

      if (!response.ok) {
        throw new Error('Unable to save task')
      }

      const tasksResponse = await fetch(
        `${API_BASE_URL}/tasks?user_id=${userId}`
      )

      if (!tasksResponse.ok) {
        throw new Error('Unable to refresh tasks')
      }

      const updatedTasks = await tasksResponse.json()
      setTasks(updatedTasks)

      const wasEditing = editingTaskId !== null
      handleCancel()

      showToast(
        wasEditing
          ? 'Task updated successfully!'
          : 'Task added successfully!'
      )
    } catch (error) {
      console.error('Error saving task:', error)
      showToast('Something went wrong while saving your task.', 'error')
    }
  }

  const handleCancel = () => {
    setFormData({
      title: '',
      description: '',
      due_date: '',
      priority: 'Medium',
      category: 'General'
    })

    setEditingTaskId(null)
    setShowForm(false)
  }

  // Mark a task as completed or pending.
  const handleToggleStatus = async (taskId) => {
    const task = tasks.find((task) => task.id === taskId)

    if (!task) return

    const updatedStatus =
      task.status === 'Completed' ? 'Pending' : 'Completed'

    try {
      const response = await fetch(`${API_BASE_URL}/tasks/${taskId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          title: task.title,
          description: task.description,
          due_date: task.due_date,
          priority: task.priority,
          category: task.category || 'General',
          status: updatedStatus,
          user_id: Number(userId)
        })
      })

      if (!response.ok) {
        throw new Error('Failed to update task status')
      }

      const tasksResponse = await fetch(
        `${API_BASE_URL}/tasks?user_id=${userId}`
      )

      if (!tasksResponse.ok) {
        throw new Error('Failed to refresh tasks')
      }

      const updatedTasks = await tasksResponse.json()
      setTasks(updatedTasks)

      showToast(
        updatedStatus === 'Completed'
          ? 'Task marked as completed!'
          : 'Task marked as pending!'
      )
    } catch (error) {
      console.error('Error updating task:', error)
      showToast('Could not update task status.', 'error')
    }
  }

  // Delete a task.
  const handleDelete = async (taskId) => {
    const confirmDelete = window.confirm(
      'Are you sure you want to delete this task?'
    )

    if (!confirmDelete) return

    try {
      const response = await fetch(
        `${API_BASE_URL}/tasks/${taskId}?user_id=${userId}`,
        { method: 'DELETE' }
      )

      if (!response.ok) {
        throw new Error('Failed to delete task')
      }

      const tasksResponse = await fetch(
        `${API_BASE_URL}/tasks?user_id=${userId}`
      )

      if (!tasksResponse.ok) {
        throw new Error('Failed to refresh tasks')
      }

      const updatedTasks = await tasksResponse.json()
      setTasks(updatedTasks)

      showToast('Task deleted successfully!')
    } catch (error) {
      console.error('Error deleting task:', error)
      showToast('Could not delete task.', 'error')
    }
  }

  const totalTasks = tasks.length

  const completedTasks = tasks.filter(
    (task) => task.status === 'Completed'
  ).length

  const pendingTasks = tasks.filter(
    (task) => task.status === 'Pending'
  ).length

  const completionPercentage = totalTasks === 0
    ? 0
    : Math.round((completedTasks / totalTasks) * 100)

  const filteredTasks = tasks.filter((task) => {
    const matchesSearch = task.title
      .toLowerCase()
      .includes(searchTerm.toLowerCase())

    const matchesStatus =
      statusFilter === 'All' || task.status === statusFilter

    const matchesPriority =
      priorityFilter === 'All' || task.priority === priorityFilter

    const matchesCategory =
      categoryFilter === 'All' ||
      (task.category || 'General') === categoryFilter

    const matchesView =
      activeView === 'Completed'
        ? task.status === 'Completed'
        : true

    return matchesSearch &&
      matchesStatus &&
      matchesPriority &&
      matchesCategory &&
      matchesView
  })

  const sortedTasks = [...filteredTasks].sort((a, b) => {
    if (sortOption === 'earliest') {
      if (!a.due_date) return 1
      if (!b.due_date) return -1
      return a.due_date.localeCompare(b.due_date)
    }

    if (sortOption === 'latest') {
      if (!a.due_date) return 1
      if (!b.due_date) return -1
      return b.due_date.localeCompare(a.due_date)
    }

    if (sortOption === 'priority') {
      const priorityOrder = { High: 3, Medium: 2, Low: 1 }
      return priorityOrder[b.priority] - priorityOrder[a.priority]
    }

    return b.id - a.id
  })

  const calendarYear = displayedMonth.getFullYear()
  const calendarMonth = displayedMonth.getMonth()

  const firstDay = new Date(
    calendarYear,
    calendarMonth,
    1
  ).getDay()

  const startingDay = (firstDay + 6) % 7

  const daysInMonth = new Date(
    calendarYear,
    calendarMonth + 1,
    0
  ).getDate()

  const calendarDays = [
    ...Array(startingDay).fill(null),
    ...Array.from(
      { length: daysInMonth },
      (_, index) => index + 1
    )
  ]

  const monthName = displayedMonth.toLocaleString('default', {
    month: 'long',
    year: 'numeric'
  })

  const today = new Date()

  const todayKey = formatDateKey(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  )

  const selectedDateTasks = selectedDate
    ? tasks.filter((task) => task.due_date === selectedDate)
    : []

  const upcomingTasks = [...tasks]
    .filter((task) =>
      task.status === 'Pending' &&
      task.due_date &&
      task.due_date >= todayKey
    )
    .sort((a, b) => a.due_date.localeCompare(b.due_date))
    .slice(0, 4)

  const previousMonth = () => {
    setDisplayedMonth(new Date(calendarYear, calendarMonth - 1, 1))
    setSelectedDate(null)
  }

  const nextMonth = () => {
    setDisplayedMonth(new Date(calendarYear, calendarMonth + 1, 1))
    setSelectedDate(null)
  }

  const navigationItems = [
    { name: 'Dashboard', icon: '⌂' },
    { name: 'My Tasks', icon: '▤' },
    { name: 'Completed', icon: '✓' },
    { name: 'Calendar', icon: '▦' }
  ]

  const handleNavigation = (view) => {
    setActiveView(view)

    if (view === 'Dashboard') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } else if (view === 'Calendar') {
      document.getElementById('calendar-section')?.scrollIntoView({
        behavior: 'smooth'
      })
    } else {
      document.getElementById('tasks-section')?.scrollIntoView({
        behavior: 'smooth'
      })
    }
  }

  return (
    <div className="app">

      {/* Falling Lavender Flowers */}
      {showFlowers && (
        <div className="flower-shower">
          {Array.from({ length: 20 }, (_, i) => (
            <span
              key={i}
              className="falling-flower"
              style={{
                left: `${(i * 47) % 100}%`,
                animationDelay: `${(i % 10) * 0.35}s`,
                animationDuration: `${4 + (i % 4)}s`
              }}
            >
              {i % 2 === 0 ? '✿' : '❀'}
            </span>
          ))}
        </div>
      )}

      {/* Sidebar */}
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">✿</div>
          <h2>FlowMint</h2>
        </div>

        <p className="sidebar-label">WORKSPACE</p>

        <nav className="nav-links">
          {navigationItems.map((item) => (
            <button
              key={item.name}
              className={`nav-item ${
                activeView === item.name ? 'active' : ''
              }`}
              onClick={() => handleNavigation(item.name)}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.name}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-note">
            <span className="note-icon">✦</span>
            <p>Small steps every day lead to big results.</p>
          </div>
          <p className="sidebar-footer">Made with care · FlowMint</p>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">

        {/* In-app confirmation message */}
        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            style={{
              position: 'fixed',
              top: '24px',
              right: '24px',
              zIndex: 9999,
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '14px 20px',
              borderRadius: '12px',
              background: toastType === 'success' ? '#edf7ef' : '#fff0f0',
              color: toastType === 'success' ? '#28633a' : '#a83232',
              border: `1px solid ${
                toastType === 'success' ? '#c9e8d0' : '#f0caca'
              }`,
              boxShadow: '0 8px 24px rgba(40, 30, 60, 0.12)',
              fontWeight: 600
            }}
          >
            <span>{toastType === 'success' ? '✓' : '!'}</span>
            {toastMessage}
          </div>
        )}

        {/* Welcome Banner */}
        {activeView === 'Dashboard' && (
          <section className="welcome-banner">
            <div className="welcome-text">
              <span className="welcome-tag">A LITTLE MOMENT OF JOY ✨</span>

              <h2>
                HELLO!
                <br />
                WELCOME BACK,
              </h2>

              <h3>{userName} ♡</h3>

              <p>
                Ready to make today wonderful? Let's plan, focus and
                celebrate every little win.
              </p>

              <button
                className="welcome-btn"
                onClick={handleAddTask}
              >
                Plan my day →
              </button>
            </div>

            <div className="welcome-decoration">
              <div className="decoration-circle">
                <span>✿</span>
              </div>
              <span className="decoration-star star-one">✦</span>
              <span className="decoration-star star-two">✧</span>
              <span className="decoration-dot"></span>
            </div>
          </section>
        )}

        {/* Top Bar */}
        <header className="topbar">
          <div className="page-heading">
            <p className="eyebrow">YOUR PERSONAL WORKSPACE</p>
            <h1>
              {activeView === 'Dashboard'
                ? 'My Dashboard'
                : activeView}
            </h1>
            <p className="page-subtitle">
              A little progress each day adds up to big results.
            </p>
          </div>

          <div className="topbar-actions">
            <div className="date-display">
              <span>☼</span>
              {today.toLocaleDateString('en-US', {
                weekday: 'short',
                month: 'short',
                day: 'numeric'
              })}
            </div>

            <button
              className="add-task-btn"
              onClick={handleAddTask}
            >
              <span>＋</span> Add Task
            </button>
          </div>
        </header>

        {/* Add / Edit Form */}
        {showForm && (
          <section className="form-section" id="task-form-section">
            <div className="section-heading">
              <div>
                <p className="eyebrow">TASK DETAILS</p>
                <h2>
                  {editingTaskId !== null
                    ? 'Edit your task'
                    : 'Create a new task'}
                </h2>
              </div>

              <button
                className="close-form-btn"
                onClick={handleCancel}
                type="button"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label>Task Title</label>
              <input
                type="text"
                name="title"
                placeholder="What needs to get done?"
                value={formData.title}
                onChange={handleChange}
              />

              <label>Description</label>
              <textarea
                name="description"
                placeholder="Add a few details..."
                value={formData.description}
                onChange={handleChange}
              />

              <div className="form-row">
                <div>
                  <label>Due Date</label>
                  <input
                    type="date"
                    name="due_date"
                    value={formData.due_date}
                    onChange={handleChange}
                  />
                </div>

                <div>
                  <label>Priority</label>
                  <select
                    name="priority"
                    value={formData.priority}
                    onChange={handleChange}
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>

                <div>
                  <label>Category</label>
                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                  >
                    <option value="General">General</option>
                    <option value="Work">Work</option>
                    <option value="Study">Study</option>
                    <option value="Personal">Personal</option>
                    <option value="Health">Health</option>
                  </select>
                </div>
              </div>

              <div className="form-buttons">
                <button type="submit" className="add-task-btn">
                  {editingTaskId !== null ? 'Save Changes' : 'Create Task'}
                </button>

                <button
                  type="button"
                  className="cancel-btn"
                  onClick={handleCancel}
                >
                  Cancel
                </button>
              </div>
            </form>
          </section>
        )}

        {/* Dashboard Statistics */}
        {activeView === 'Dashboard' && (
          <>
            <section className="summary">
              <div className="summary-card total-card">
                <div className="stat-top">
                  <span className="stat-icon">▤</span>
                  <span className="stat-caption">ALL YOUR WORK</span>
                </div>
                <p>Total Tasks</p>
                <h2>{totalTasks}</h2>
                <span className="stat-foot">Tasks in your workspace</span>
              </div>

              <div className="summary-card pending-card">
                <div className="stat-top">
                  <span className="stat-icon">◷</span>
                  <span className="stat-caption">IN PROGRESS</span>
                </div>
                <p>Pending</p>
                <h2>{pendingTasks}</h2>
                <span className="stat-foot">Ready for your attention</span>
              </div>

              <div className="summary-card completed-card">
                <div className="stat-top">
                  <span className="stat-icon">✓</span>
                  <span className="stat-caption">WELL DONE</span>
                </div>
                <p>Completed</p>
                <h2>{completedTasks}</h2>
                <span className="stat-foot">Tasks you've finished</span>
              </div>
            </section>

            {/* Progress and Upcoming Tasks */}
            <section className="dashboard-widgets">
              <div className="widget progress-widget">
                <div className="widget-heading">
                  <div>
                    <p className="eyebrow">YOUR ACHIEVEMENTS</p>
                    <h2>Progress overview</h2>
                  </div>
                  <span className="widget-symbol">✧</span>
                </div>

                <div className="progress-content">
                  <div
                    className="progress-ring"
                    style={{
                      '--progress': `${completionPercentage}%`
                    }}
                  >
                    <div className="progress-ring-inner">
                      <strong>{completionPercentage}%</strong>
                      <span>Complete</span>
                    </div>
                  </div>

                  <div className="progress-details">
                    <p>
                      <span className="legend-dot completed-dot"></span>
                      Completed <strong>{completedTasks}</strong>
                    </p>
                    <p>
                      <span className="legend-dot pending-dot"></span>
                      Pending <strong>{pendingTasks}</strong>
                    </p>
                    <p className="progress-message">
                      {totalTasks === 0
                        ? 'Add your first task to begin!'
                        : completionPercentage === 100
                          ? 'Amazing! All tasks completed.'
                          : 'Keep going. You are making progress!'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="widget upcoming-widget">
                <div className="widget-heading">
                  <div>
                    <p className="eyebrow">STAY ON TRACK</p>
                    <h2>Upcoming deadlines</h2>
                  </div>
                  <span className="widget-symbol">♡</span>
                </div>

                {upcomingTasks.length === 0 ? (
                  <p className="widget-empty">
                    No upcoming deadlines. Enjoy the breathing room!
                  </p>
                ) : (
                  <div className="upcoming-list">
                    {upcomingTasks.map((task) => (
                      <div className="upcoming-item" key={task.id}>
                        <div className="upcoming-date">
                          {new Date(
                            `${task.due_date}T00:00:00`
                          ).toLocaleDateString('en-US', {
                            day: '2-digit',
                            month: 'short'
                          })}
                        </div>

                        <div className="upcoming-info">
                          <strong>{task.title}</strong>
                          <span>{task.priority} priority</span>
                        </div>

                        <button
                          className="upcoming-edit"
                          onClick={() => handleEdit(task)}
                        >
                          Edit
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </>
        )}

        {/* Calendar */}
        {(activeView === 'Dashboard' || activeView === 'Calendar') && (
          <section className="calendar-section" id="calendar-section">
            <div className="section-heading">
              <div>
                <p className="eyebrow">PLAN AHEAD</p>
                <h2>Task calendar</h2>
              </div>

              <div className="calendar-navigation">
                <button
                  onClick={previousMonth}
                  className="calendar-nav-btn"
                >
                  ‹
                </button>

                <h3>{monthName}</h3>

                <button
                  onClick={nextMonth}
                  className="calendar-nav-btn"
                >
                  ›
                </button>
              </div>
            </div>

            <div className="calendar-grid">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(
                (day) => (
                  <div className="calendar-weekday" key={day}>
                    {day}
                  </div>
                )
              )}

              {calendarDays.map((day, index) => {
                if (day === null) {
                  return (
                    <div
                      className="calendar-empty"
                      key={`empty-${index}`}
                    />
                  )
                }

                const dateKey = formatDateKey(
                  calendarYear,
                  calendarMonth,
                  day
                )

                const dayTasks = tasks.filter(
                  (task) => task.due_date === dateKey
                )

                const isToday = dateKey === todayKey
                const isSelected = dateKey === selectedDate

                return (
                  <button
                    key={dateKey}
                    className={`calendar-day
                      ${isToday ? 'today' : ''}
                      ${isSelected ? 'selected-day' : ''}
                      ${dayTasks.length > 0 ? 'has-tasks' : ''}
                    `}
                    onClick={() => setSelectedDate(dateKey)}
                  >
                    <span>{day}</span>

                    {dayTasks.length > 0 && (
                      <span className="calendar-task-count">
                        {dayTasks.length}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>

            <div className="selected-date-section">
              {selectedDate === null ? (
                <p>Select a date to see its scheduled tasks.</p>
              ) : (
                <>
                  <h3>Tasks for {selectedDate}</h3>

                  {selectedDateTasks.length === 0 ? (
                    <p>No tasks scheduled for this date.</p>
                  ) : (
                    <div className="calendar-task-list">
                      {selectedDateTasks.map((task) => (
                        <div
                          className="calendar-task-item"
                          key={task.id}
                        >
                          <div>
                            <strong>{task.title}</strong>
                            <p>
                              {task.category || 'General'} · {task.priority} Priority · {task.status}
                            </p>
                          </div>

                          <button
                            className="edit-btn"
                            onClick={() => handleEdit(task)}
                          >
                            Edit
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </section>
        )}

        {/* Search, Filters and Task List */}
        {(activeView === 'Dashboard' ||
          activeView === 'My Tasks' ||
          activeView === 'Completed') && (
          <section className="tasks-section" id="tasks-section">
            <div className="section-heading task-section-heading">
              <div>
                <p className="eyebrow">YOUR TO-DO LIST</p>
                <h2>
                  {activeView === 'Completed'
                    ? 'Completed tasks'
                    : 'My tasks'}
                </h2>
              </div>

              <span className="task-count-label">
                {sortedTasks.length} tasks
              </span>
            </div>

            <section className="filter-section">
              <input
                type="text"
                className="search-input"
                placeholder="⌕  Search tasks..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />

              <select
                className="filter-select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="All">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="Completed">Completed</option>
              </select>

              <select
                className="filter-select"
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
              >
                <option value="All">All Priorities</option>
                <option value="Low">Low Priority</option>
                <option value="Medium">Medium Priority</option>
                <option value="High">High Priority</option>
              </select>

              <select
                className="filter-select"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <option value="All">All Categories</option>
                <option value="General">General</option>
                <option value="Work">Work</option>
                <option value="Study">Study</option>
                <option value="Personal">Personal</option>
                <option value="Health">Health</option>
              </select>

              <select
                className="filter-select"
                value={sortOption}
                onChange={(e) => setSortOption(e.target.value)}
              >
                <option value="recent">Recently Added</option>
                <option value="earliest">Earliest Due Date</option>
                <option value="latest">Latest Due Date</option>
                <option value="priority">High Priority First</option>
              </select>
            </section>

            {sortedTasks.length === 0 ? (
              <div className="empty-state">
                <span className="empty-illustration">✿</span>

                <h3>
                  {tasks.length === 0
                    ? 'Your task list is waiting!'
                    : 'No matching tasks found'}
                </h3>

                <p>
                  {tasks.length === 0
                    ? 'Add your first task and make today productive.'
                    : 'Try changing your search or filter settings.'}
                </p>

                {tasks.length === 0 && (
                  <button
                    className="add-task-btn"
                    onClick={handleAddTask}
                  >
                    ＋ Create your first task
                  </button>
                )}
              </div>
            ) : (
              <div className="task-list">
                {sortedTasks.map((task) => (
                  <div
                    className={`task-card ${
                      task.status === 'Completed'
                        ? 'completed-task'
                        : ''
                    }`}
                    key={task.id}
                  >
                    <div className="task-content">
                      <div className="task-title-row">
                        <h3>{task.title}</h3>

                        <span
                          style={{
                            padding: '5px 10px',
                            borderRadius: '20px',
                            background: '#f0eafa',
                            color: '#65518a',
                            fontSize: '12px',
                            fontWeight: 600
                          }}
                        >
                          {task.category || 'General'}
                        </span>

                        <span
                          className={`priority-badge ${
                            task.priority.toLowerCase()
                          }`}
                        >
                          {task.priority}
                        </span>
                      </div>

                      <p>
                        {task.description || 'No description provided'}
                      </p>

                      <div className="task-details">
                        <span>▦ {task.due_date || 'No due date'}</span>
                        <span>
                          {task.status === 'Completed'
                            ? '✓ Completed'
                            : '◷ Pending'}
                        </span>
                      </div>
                    </div>

                    <div className="task-actions">
                      <button
                        className="complete-btn"
                        onClick={() => handleToggleStatus(task.id)}
                      >
                        {task.status === 'Completed'
                          ? 'Mark Pending'
                          : 'Complete'}
                      </button>

                      <button
                        className="edit-btn"
                        onClick={() => handleEdit(task)}
                      >
                        Edit
                      </button>

                      <button
                        className="delete-btn"
                        onClick={() => handleDelete(task.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        <footer className="main-footer">
          <p>One task at a time. You've got this! ✿</p>
          <span>FLOWMINT · YOUR SPACE TO BLOOM</span>
        </footer>
      </main>
    </div>
  )
}

export default App
