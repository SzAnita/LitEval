import { useState } from 'react'
import './App.css'
import DashBoard from './components/DashBoard'
import UserProfilePage from './components/UserProfile'
import Authentication from './components/Authentication'
import { getHeaders } from './utils'
import { BrowserRouter, Routes, Route, NavLink, Navigate, useNavigate } from 'react-router-dom';


function NavigationBar({ isAuthenticated, setIsAuthenticated }) {
    const navigate = useNavigate();
    const token = localStorage.getItem('token');

    const handleLogout = async () => {

        if (token) {
            try {
                await fetch('http://localhost:8000/api/auth/logout/', {
                    method: 'POST',
                    headers: getHeaders(),
                    credentials: 'include'
                });
            } catch (err) {
                console.error("Backend logout error:", err);
            }
        }
        localStorage.removeItem('token');
        setIsAuthenticated(false);
        navigate('/');
    };

    const navLinkStyles = ({ isActive }) => ({
        color: isActive ? '#0d6efd' : '#333',
        fontWeight: isActive ? 'bold' : '500',
        textDecoration: 'none',
        padding: '6px 12px',
        borderRadius: '6px',
        backgroundColor: isActive ? '#f8f9fa' : 'transparent'
    });

    return (
        <nav className="navbar navbar-light bg-white border-bottom py-3 px-4 mb-0 shadow-sm d-flex justify-content-between align-items-center">
            <div className="d-flex align-items-center gap-3">
                <NavLink to='/' style={navLinkStyles} className="navbar-brand h4 fw-bold mb-0 me-3 text-dark d-flex align-items-center gap-2">
                    <i className="bi bi-journal-check text-primary fs-4"></i>
                    <span>Lit<span className="text-primary">Eval</span></span>
                </NavLink>
                {isAuthenticated && (
                    <NavLink to='/profile' style={navLinkStyles}>Profile & History</NavLink>
                )}
            </div>

            <div className="d-flex align-items-center gap-3">
                {isAuthenticated ? (
                    <button 
                        onClick={handleLogout} 
                        className="btn btn-outline-danger btn-sm fw-semibold px-3"
                    >
                        Log Out
                    </button>
                ) : (
                    <NavLink to='/login' className="btn btn-dark btn-sm fw-semibold px-3">
                        Log In / Sign Up
                    </NavLink>
                )}
            </div>
        </nav>
    );
}

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(!!localStorage.getItem('token'));
  

  return (
    <BrowserRouter>
      <NavigationBar isAuthenticated={isAuthenticated} setIsAuthenticated={setIsAuthenticated}/>
  

      <Routes>
        <Route path='/' element={<DashBoard />}></Route>
        <Route 
            path='/profile' 
            element={isAuthenticated ? <UserProfilePage /> : <Navigate to="/login" replace />} 
        />
        <Route 
            path='/login' 
            element={!isAuthenticated ? <Authentication onAuthSuccess={() => setIsAuthenticated(true)} /> : <Navigate to="/" replace />} 
        />
      </Routes>
    </BrowserRouter>
    
  );
}
