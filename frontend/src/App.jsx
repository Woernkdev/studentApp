import React, { useState } from "react";
import axios from "axios";
import "./App.css";

// Replace with your live Render URL after deploying:
// const API = "https://jwt-student-app-backend.onrender.com/api";
const API = "http://localhost:5000/api";

function App() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState(
    localStorage.getItem("token") || ""
  );
  const [students, setStudents] = useState([]);
  const [name, setName] = useState("");
  const [course, setCourse] = useState("");
  const [message, setMessage] = useState("");
  const [popup, setPopup] = useState(null); // { type: "success" | "error", title: "", text: "" }

  // Login and receive the JWT from Express
  const handleLogin = async (e) => {
    e.preventDefault();

    try {
      const response = await axios.post(
        `${API}/login`,
        { username, password }
      );

      const receivedToken = response.data.token;

      localStorage.setItem("token", receivedToken);
      setToken(receivedToken);
      setMessage("Login successful!");

      await fetchStudents(receivedToken);
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Login failed"
      );
    }
  };

  // Call a protected API with the Bearer token
  const fetchStudents = async (jwtToken = token) => {
    try {
      const response = await axios.get(
        `${API}/students`,
        {
          headers: {
            Authorization: `Bearer ${jwtToken}`,
          },
        }
      );

      setStudents(response.data.students);
    } catch (error) {
      setMessage(
        error.response?.data?.message ||
          "Unable to fetch students"
      );
    }
  };

  // Add a student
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
      setMessage("Student added successfully!");
      setPopup({
        type: "success",
        title: "Registration Successful",
        text: `${trimmedName} has been registered for ${trimmedCourse}!`,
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
        setMessage("");
      } else {
        setMessage(errorMsg);
      }
    }
  };

  // Delete a student
  const deleteStudent = async (id) => {
    try {
      await axios.delete(
        `${API}/students/${id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      await fetchStudents();
      setMessage("Student deleted successfully!");
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Delete failed"
      );
    }
  };

  // Logout
  const logout = () => {
    localStorage.removeItem("token");
    setToken("");
    setStudents([]);
    setMessage("Logged out successfully");
  };

  return (
    <div className="container">
      <h1>Secure Student Management</h1>
      <p className="message">{message}</p>

      {!token ? (
        <form onSubmit={handleLogin} className="login">
          <h2>User Login</h2>

          <input
            type="text"
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <button type="submit" className="btn-full">
            Login
          </button>
        </form>
      ) : (
        <div>
          <h2>Student Dashboard</h2>
          <p className="subtitle">JWT Authentication Successful!</p>

          <div className="btn-group">
            <button onClick={logout}>Logout</button>
            <button onClick={() => fetchStudents()}>
              Get Students
            </button>
          </div>

          <form onSubmit={addStudent} className="add-form">
            <h3>Add New Student</h3>

            <input
              type="text"
              placeholder="Student Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />

            <input
              type="text"
              placeholder="Course"
              value={course}
              onChange={(e) => setCourse(e.target.value)}
              required
            />

            <button type="submit" className="btn-full">
              Add Student
            </button>
          </form>

          <h3>Student List</h3>

          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Course</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {students.map((student) => (
                <tr key={student.id}>
                  <td>{student.id}</td>
                  <td>{student.name}</td>
                  <td>{student.course}</td>
                  <td>
                    <button
                      className="btn-delete"
                      onClick={() => deleteStudent(student.id)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Custom Pop-up Modal (Success & Error) */}
      {popup && (
        <div
          className="modal-overlay"
          onClick={() => setPopup(null)}
        >
          <div
            className="modal-box"
            onClick={(e) => e.stopPropagation()}
          >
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