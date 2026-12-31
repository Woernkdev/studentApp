import React, { useState, useEffect, useMemo } from "react";
import axios from "axios";
import "./App.css";

// Replace with your live Render URL after deploying:
// const API = "https://jwt-student-app-backend.onrender.com/api";
const API = "http://localhost:5000/api";

function App() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [students, setStudents] = useState([]);
  const [name, setName] = useState("");
  const [course, setCourse] = useState("");
  const [message, setMessage] = useState("");
  const [popup, setPopup] = useState(null);
  const [toast, setToast] = useState(null);

  // Dashboard controls
  const [searchQuery, setSearchQuery] = useState("");
  const [courseFilter, setCourseFilter] = useState("ALL");
  const [editStudent, setEditStudent] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Dark / Light mode
  const [darkMode, setDarkMode] = useState(
    localStorage.getItem("theme") === "dark"
  );

  useEffect(() => {
    document.body.className = darkMode ? "dark" : "light";
    localStorage.setItem("theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  const showToast = (text, type = "info") => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 2800);
  };

  const uniqueCourses = useMemo(() => {
    const set = new Set(students.map((s) => s.course.trim()));
    return Array.from(set).sort();
  }, [students]);

  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      const matchesCourse =
        courseFilter === "ALL" || s.course.trim() === courseFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.course.toLowerCase().includes(q) ||
        String(s.id).includes(q);
      return matchesCourse && matchesQuery;
    });
  }, [students, searchQuery, courseFilter]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setMessage("");

    try {
      const response = await axios.post(`${API}/login`, {
        username,
        password,
      });

      const receivedToken = response.data.token;
      localStorage.setItem("token", receivedToken);
      setToken(receivedToken);
      showToast("Welcome to Battleground", "success");

      await fetchStudents(receivedToken);
    } catch (error) {
      setMessage(error.response?.data?.message || "Invalid credentials");
    }
  };

  const fetchStudents = async (jwtToken = token, notify = false) => {
    try {
      const response = await axios.get(`${API}/students`, {
        headers: {
          Authorization: `Bearer ${jwtToken}`,
        },
      });
      setStudents(response.data.students);
      if (notify) showToast("Battleground roster refreshed", "success");
    } catch (error) {
      setMessage(error.response?.data?.message || "Unable to fetch students");
    }
  };

  const addStudent = async (e) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedCourse = course.trim();

    try {
      await axios.post(
        `${API}/students`,
        { name: trimmedName, course: trimmedCourse },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setName("");
      setCourse("");
      setPopup({
        type: "success",
        title: "Registration Successful",
        text: `${trimmedName} has been enlisted in ${trimmedCourse}.`,
      });
      await fetchStudents();
    } catch (error) {
      const errorMsg =
        error.response?.data?.message || "Unable to add student";

      if (error.response?.status === 409) {
        setPopup({
          type: "error",
          title: "Duplicate Entry",
          text: errorMsg,
        });
      } else {
        showToast(errorMsg, "error");
      }
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editStudent) return;

    const trimmedName = editStudent.name.trim();
    const trimmedCourse = editStudent.course.trim();

    try {
      await axios.put(
        `${API}/students/${editStudent.id}`,
        { name: trimmedName, course: trimmedCourse },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setEditStudent(null);
      setPopup({
        type: "success",
        title: "Update Successful",
        text: `${trimmedName} has been updated to ${trimmedCourse}.`,
      });
      await fetchStudents();
    } catch (error) {
      const errorMsg =
        error.response?.data?.message || "Unable to update student";

      if (error.response?.status === 409) {
        setPopup({
          type: "error",
          title: "Duplicate Entry",
          text: errorMsg,
        });
      } else {
        showToast(errorMsg, "error");
      }
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;

    try {
      await axios.delete(`${API}/students/${deleteTarget.id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (editStudent?.id === deleteTarget.id) {
        setEditStudent(null);
      }

      setDeleteTarget(null);
      showToast("Record removed", "success");
      await fetchStudents();
    } catch (error) {
      showToast(error.response?.data?.message || "Delete failed", "error");
    }
  };

  const exportToCSV = () => {
    if (filteredStudents.length === 0) {
      showToast("No records to export", "error");
      return;
    }

    const headers = ["ID", "Name", "Course"];
    const rows = filteredStudents.map((s) => [
      s.id,
      `"${s.name.replace(/"/g, '""')}"`,
      `"${s.course.replace(/"/g, '""')}"`,
    ]);

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join(
      "\n"
    );
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = "battleground_roster.csv";
    link.click();
    URL.revokeObjectURL(url);

    showToast("Exported battleground_roster.csv", "success");
  };

  const logout = () => {
    localStorage.removeItem("token");
    setToken("");
    setStudents([]);
    setEditStudent(null);
    setDeleteTarget(null);
    setSearchQuery("");
    setCourseFilter("ALL");
    setMessage("");
    showToast("Logged out successfully", "info");
  };

  return (
    <div className="app-shell">
      {toast && <div className={`toast toast-${toast.type}`}>{toast.text}</div>}

      {/* Top Navigation Bar */}
      <header className="navbar">
        <div className="brand">
          <div className="brand-logo avengers-logo">
            <svg
              viewBox="0 0 64 64"
              xmlns="http://www.w3.org/2000/svg"
              aria-label="Avengers Battleground Logo"
            >
              <circle
                cx="32"
                cy="32"
                r="27"
                fill="none"
                stroke="currentColor"
                strokeWidth="5"
              />
              <path
                d="M34 11 L18 53 H25 L29 42 H41 L43 53 H50 L41 11 Z M31.5 35 L35.5 23 L39.5 35 Z"
                fill="currentColor"
              />
              <path d="M25 38 L46 31 L43 37 L23 44 Z" fill="currentColor" />
            </svg>
          </div>
          <div>
            <div className="brand-title">Battleground</div>
            <div className="brand-sub">Commanded by CEO Doom</div>
          </div>
        </div>

        <div className="nav-actions">
          <button
            className="btn-ghost"
            onClick={() => setDarkMode(!darkMode)}
            title="Toggle theme"
          >
            {darkMode ? "☀️ Light" : "🌙 Dark"}
          </button>

          {token && (
            <>
              <button
                className="btn-ghost"
                onClick={() => fetchStudents(token, true)}
              >
                ↻ Refresh
              </button>
              <button className="btn-danger-outline" onClick={logout}>
                Logout
              </button>
            </>
          )}
        </div>
      </header>

      {/* Main Content */}
      {!token ? (
        <main className="login-wrapper">
          <div className="login-card">
            <img
              src="/doom-login.jpg"
              alt="CEO Doom"
              className="login-banner-img"
            />
            <div className="login-badge">CEO Doom — Battleground</div>
            <h1>Enter Battleground</h1>
            <p className="login-subtitle">
              Authorized personnel only. Sign in to access the Battleground
              roster and student command portal.
            </p>

            {message && <div className="alert-inline">{message}</div>}

            <form onSubmit={handleLogin} className="login-form">
              <div className="field">
                <label>Username</label>
                <input
                  type="text"
                  placeholder="Enter username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                />
              </div>

              <div className="field">
                <label>Password</label>
                <input
                  type="password"
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              <button type="submit" className="btn-primary btn-full">
                Sign In
              </button>
            </form>
          </div>
        </main>
      ) : (
        <main className="dashboard">
          {/* Founders & Warriors Section */}
          <section className="hero-gallery four-col">
            <div className="hero-card ceo-card">
              <img src="/doom-login.jpg" alt="Doctor Doom" />
              <div className="hero-meta">
                <strong>Doctor Doom</strong>
                <span className="status-tag ceo">CEO • Battleground</span>
              </div>
            </div>

            <div className="hero-card">
              <img src="/card-2.avif" alt="Thor" />
              <div className="hero-meta">
                <strong>Thor</strong>
                <span className="status-tag valhalla">In Valhalla</span>
              </div>
            </div>

            <div className="hero-card">
              <img src="/card-1.webp" alt="Captain America aka Nomad" />
              <div className="hero-meta">
                <strong>Captain America (Nomad)</strong>
                <span className="status-tag warrior">Warrior</span>
              </div>
            </div>

            <div className="hero-card">
              <img src="/card-3.jpg" alt="Iron Man" />
              <div className="hero-meta">
                <strong>Iron Man</strong>
                <span className="status-tag lost">Status: Lost</span>
              </div>
            </div>
          </section>

          {/* KPI Summary Cards */}
          <section className="stats-grid">
            <div className="stat-card">
              <span className="stat-label">Total Students</span>
              <span className="stat-value">{students.length}</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Active Courses</span>
              <span className="stat-value">{uniqueCourses.length}</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Showing Results</span>
              <span className="stat-value">{filteredStudents.length}</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Session Status</span>
              <span className="stat-status">
                <span className="status-dot" /> Authenticated
              </span>
            </div>
          </section>

          {/* Add New Student Card */}
          <section className="panel">
            <div className="panel-header">
              <h2>Register New Student</h2>
              <span className="panel-hint">
                Duplicate names in the same course are automatically blocked.
              </span>
            </div>

            <form onSubmit={addStudent} className="add-form-row">
              <input
                type="text"
                placeholder="Student Name (e.g., Rahul Sharma)"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              <input
                type="text"
                placeholder="Course (e.g., ReactJS)"
                value={course}
                onChange={(e) => setCourse(e.target.value)}
                required
              />
              <button type="submit" className="btn-primary">
                + Add Student
              </button>
            </form>
          </section>

          {/* Student List Table Card */}
          <section className="panel">
            <div className="toolbar">
              <div>
                <h2>Battleground Directory</h2>
              </div>

              <div className="toolbar-controls">
                <input
                  type="text"
                  className="search-input"
                  placeholder="Search ID, name, or course..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />

                <select
                  className="filter-select"
                  value={courseFilter}
                  onChange={(e) => setCourseFilter(e.target.value)}
                >
                  <option value="ALL">All Courses</option>
                  {uniqueCourses.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>

                <button className="btn-secondary" onClick={exportToCSV}>
                  ↓ Export CSV
                </button>
              </div>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th style={{ width: "80px" }}>ID</th>
                    <th>Student Name</th>
                    <th>Course</th>
                    <th style={{ width: "170px", textAlign: "right" }}>
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.length === 0 ? (
                    <tr>
                      <td colSpan="4" className="empty-state">
                        No students match your search or filter.
                      </td>
                    </tr>
                  ) : (
                    filteredStudents.map((student) => (
                      <tr key={student.id}>
                        <td className="id-cell">#{student.id}</td>
                        <td className="name-cell">{student.name}</td>
                        <td>
                          <span className="course-badge">{student.course}</span>
                        </td>
                        <td>
                          <div className="action-btns">
                            <button
                              className="btn-edit"
                              onClick={() =>
                                setEditStudent({
                                  id: student.id,
                                  name: student.name,
                                  course: student.course,
                                })
                              }
                            >
                              Edit
                            </button>
                            <button
                              className="btn-delete"
                              onClick={() => setDeleteTarget(student)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      )}

      {/* Edit Student Pop-up Modal */}
      {editStudent && (
        <div className="modal-overlay" onClick={() => setEditStudent(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">Edit Student</h3>
            <p className="modal-text">Update details for ID #{editStudent.id}</p>

            <form onSubmit={handleSaveEdit} className="edit-modal-form">
              <div className="field">
                <label>Student Name</label>
                <input
                  type="text"
                  value={editStudent.name}
                  onChange={(e) =>
                    setEditStudent({ ...editStudent, name: e.target.value })
                  }
                  required
                />
              </div>

              <div className="field">
                <label>Course</label>
                <input
                  type="text"
                  value={editStudent.course}
                  onChange={(e) =>
                    setEditStudent({ ...editStudent, course: e.target.value })
                  }
                  required
                />
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn-ghost btn-flex"
                  onClick={() => setEditStudent(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary btn-flex">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="modal-overlay" onClick={() => setDeleteTarget(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-icon error">!</div>
            <h3 className="modal-title">Delete Student?</h3>
            <p className="modal-text">
              Are you sure you want to remove{" "}
              <strong>{deleteTarget.name}</strong> ({deleteTarget.course})?
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="btn-ghost btn-flex"
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-delete-solid btn-flex"
                onClick={confirmDelete}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Success / Duplicate Alert Modal */}
      {popup && (
        <div className="modal-overlay" onClick={() => setPopup(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className={`modal-icon ${popup.type}`}>
              {popup.type === "success" ? "✓" : "!"}
            </div>
            <h3 className="modal-title">{popup.title}</h3>
            <p className="modal-text">{popup.text}</p>
            <button
              className={`modal-btn ${popup.type}`}
              onClick={() => setPopup(null)}
            >
              OK
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;