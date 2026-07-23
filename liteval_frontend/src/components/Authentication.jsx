import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { getHeaders } from "../utils";
import { useGoogleLogin } from "@react-oauth/google";

export default function Authentication({ onAuthSuccess }) {
    const navigate = useNavigate();
    
    const [loginIdentifier, setLoginIdentifier] = useState('');
    const [email, setEmail] = useState('');
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [password2, setPassword2] = useState('');
    const [isSignUp, setIsSignUp] = useState(false);

    const [loading, setLoading] = useState(false);
    const [serverErrors, setServerErrors] = useState([]);
    const [successMsg, setSuccessMsg] = useState('');

    const specialCharRegex = /[!@#$%^&*()_+\-=\[\]{};:,.<>?\/|]/;
    const passwordChecks = {
        length: password.length >= 8,
        upper: /[A-Z]/.test(password),
        lower: /[a-z]/.test(password),
        number: /\d/.test(password),
        special: specialCharRegex.test(password),
        match: password === password2 && password2.length > 0
    };

    const isFormValid = isSignUp 
        ? Object.values(passwordChecks).every(Boolean) && email.length > 0
        : loginIdentifier.length > 0 && password.length > 0;

    const loginWithGoogle = useGoogleLogin({
        onSuccess: async (tokenResponse) => {
            try {
                const response = await fetch('http://localhost:8000/api/auth/google/', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    credentials: 'include',
                    body: JSON.stringify({
                        access_token: tokenResponse.access_token // 👈 Send access_token
                    })
                });

                const data = await response.json();

                if (response.ok && data.key) {
                    localStorage.setItem('token', data.key);
                    if (onAuthSuccess) onAuthSuccess();
                } else {
                    console.error("Backend login error:", data);
                }
            } catch (err) {
                console.error("Google authentication error:", err);
            }
        },
        onError: (error) => console.error("Google Login Failed:", error)
    });

    const handleAuth = async (e) => {
        e.preventDefault();
        setServerErrors([]);
        setSuccessMsg('');

        if (isSignUp && password !== password2) {
            setServerErrors(['Passwords do not match.']);
            return;
        }

        setLoading(true);

        const endpoint = isSignUp 
            ? 'http://localhost:8000/api/registration/' 
            : 'http://localhost:8000/api/auth/login/';

        let payload = {};

        if (isSignUp) {
            payload = {
                email: email,
                username: username || undefined,
                password1: password,
                password2: password2
            };
        } else {
            const isEmail = loginIdentifier.includes('@');
            payload = {
                [isEmail ? 'email' : 'username']: loginIdentifier,
                password: password
            };
        }

        try {
            const response = await fetch(endpoint, {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(payload),
                credentials: 'include'
            });

            const data = await response.json();

            if (response.ok) {
                const token = data.key;
                if (token) {
                    localStorage.setItem('token', token);
                }
                
                setSuccessMsg(isSignUp ? 'Registration successful! Directing to workspace...' : 'Login successful!');
                
                setTimeout(() => {
                    if (onAuthSuccess) onAuthSuccess();
                    navigate('/');
                }, 800);
            } else {
                const errors = [];
                Object.keys(data).forEach(key => {
                    if (Array.isArray(data[key])) {
                        data[key].forEach(msg => errors.push(`${key !== 'non_field_errors' && key !== 'detail' ? key + ': ' : ''}${msg}`));
                    } else if (typeof data[key] === 'string') {
                        errors.push(data[key]);
                    }
                });
                setServerErrors(errors.length > 0 ? errors : ['Authentication failed. Please check your credentials.']);
            }
        } catch (err) {
            setServerErrors(['Server connection error. Please try again later.']);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="d-flex justify-content-center align-items-center my-4">
            <div className="card auth-card shadow border-0 p-4 text-start bg-white">
                
                <h4 className="fw-bold text-dark mb-1">
                    {isSignUp ? 'Create Your Account' : 'Sign In'}
                </h4>
                <p className="text-secondary small mb-3">
                    {isSignUp 
                        ? 'Register to save custom research bibliographies and history.' 
                        : 'Access your saved queries and workspace configuration.'}
                </p>

                {serverErrors.length > 0 && (
                    <div className="alert alert-danger p-2 small mb-3">
                        <ul className="mb-0 ps-3">
                            {serverErrors.map((err, idx) => <li key={idx}>{err}</li>)}
                        </ul>
                    </div>
                )}

                {successMsg && (
                    <div className="alert alert-success p-2 small mb-3 text-center fw-semibold">
                        {successMsg}
                    </div>
                )}

                <form onSubmit={handleAuth} className="d-flex flex-column gap-3">
                    
                    {!isSignUp ? (
                        <div>
                            <label className="form-label text-secondary fw-semibold small text-uppercase mb-1">
                                Email or Username
                            </label>
                            <input 
                                type="text" 
                                className="form-control" 
                                required 
                                value={loginIdentifier} 
                                onChange={e => setLoginIdentifier(e.target.value)} 
                            />
                        </div>
                    ) : (
                        <>
                            <div>
                                <label className="form-label text-secondary fw-semibold small text-uppercase mb-1">
                                    Email Address <span className="text-danger">*</span>
                                </label>
                                <input 
                                    type="email" 
                                    className="form-control" 
                                    required 
                                    value={email} 
                                    onChange={e => setEmail(e.target.value)} 
                                />
                            </div>

                            <div>
                                <label className="form-label text-secondary fw-semibold small text-uppercase mb-1">
                                    Username <span className="text-muted text-lowercase fw-normal">(optional)</span>
                                </label>
                                <input 
                                    type="text" 
                                    className="form-control" 
                                    value={username} 
                                    onChange={e => setUsername(e.target.value)} 
                                />
                            </div>
                        </>
                    )}

                    <div>
                        <label className="form-label text-secondary fw-semibold small text-uppercase mb-1">
                            Password
                        </label>
                        <input 
                            type="password" 
                            className="form-control" 
                            required 
                            value={password} 
                            onChange={e => setPassword(e.target.value)} 
                        />
                    </div>

                    {isSignUp && (
                        <>
                            <div>
                                <label className="form-label text-secondary fw-semibold small text-uppercase mb-1">
                                    Confirm Password
                                </label>
                                <input 
                                    type="password" 
                                    className="form-control" 
                                    required 
                                    value={password2} 
                                    onChange={e => setPassword2(e.target.value)} 
                                />
                            </div>

                            <div className="p-3 bg-light rounded border small">
                                <span className="fw-semibold text-dark d-block mb-1">Password Requirements:</span>
                                <div className="d-flex flex-column gap-1 auth-checklist-text">
                                    <span className={passwordChecks.length ? 'text-success fw-bold' : 'text-muted'}>
                                        {passwordChecks.length ? '✓' : '○'} At least 8 characters
                                    </span>
                                    <span className={passwordChecks.upper ? 'text-success fw-bold' : 'text-muted'}>
                                        {passwordChecks.upper ? '✓' : '○'} At least 1 uppercase letter
                                    </span>
                                    <span className={passwordChecks.lower ? 'text-success fw-bold' : 'text-muted'}>
                                        {passwordChecks.lower ? '✓' : '○'} At least 1 lowercase letter
                                    </span>
                                    <span className={passwordChecks.number ? 'text-success fw-bold' : 'text-muted'}>
                                        {passwordChecks.number ? '✓' : '○'} At least 1 number
                                    </span>
                                    <span className={passwordChecks.special ? 'text-success fw-bold' : 'text-muted'}>
                                        {passwordChecks.special ? '✓' : '○'} At least 1 special char (e.g. !@#$%^&*)
                                    </span>
                                    <span className={passwordChecks.match ? 'text-success fw-bold' : 'text-muted'}>
                                        {passwordChecks.match ? '✓' : '○'} Passwords match
                                    </span>
                                </div>
                            </div>
                        </>
                    )}

                    <button 
                        type="submit" 
                        disabled={loading || !isFormValid} 
                        className="btn btn-primary w-100 py-2 fw-semibold shadow-sm mt-2"
                    >
                        {loading ? 'Processing...' : (isSignUp ? 'Sign Up' : 'Log In')}
                    </button>
                </form>

                <div className="border-top mt-4 pt-3 text-center small">
                    <span className="text-secondary">
                        {isSignUp ? 'Already registered?' : "Don't have an account yet?"}
                    </span>{' '}
                    <button 
                        type="button"
                        onClick={() => {
                            setIsSignUp(!isSignUp);
                            setServerErrors([]);
                        }} 
                        className="btn btn-link p-0 fw-semibold text-primary text-decoration-none border-0 align-baseline ms-1"
                    >
                        {isSignUp ? 'Log In here' : 'Sign Up here'}
                    </button>
                </div>
                <div className="my-3 text-center text-muted">— OR —</div>
                <button 
                    type="button" 
                    onClick={() => loginWithGoogle()}
                    className="btn btn-google d-flex align-items-center justify-content-center gap-2 fw-semibold px-4 py-2 rounded-2 border text-dark"
                    onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = '#e5e7eb';
                        e.currentTarget.style.borderColor = '#9ca3af';
                    }}
                    onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = '#f5f5f5';
                        e.currentTarget.style.borderColor = '#d1d5db';
                    }}
                >
                    <svg width="18" height="18" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">
                        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
                        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
                        <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
                        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
                    </svg>
                    Sign in with Google
                </button>
            </div>
        </div>
    );
}