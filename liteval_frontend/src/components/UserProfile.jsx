import React, { useState, useEffect } from 'react';
import BibliographyOverview from './BibliographyOverview.jsx'; 
import AvatarSelector from './AvatarSelector.jsx'
import { getHeaders } from '../utils.js'

export default function UserProfilePage() {
    const [loading, setLoading] = useState(false);
    
    const [profileData, setProfileData] = useState({
        name: '',
        email: '',
        old_pwd: '',
        new_pwd: '',
        new_pwd2: '',
        avatar_icon: 'person',
        avatar_image: null
    });

    const [profileDisplayData, setProfileDisplayData] = useState({
        name: '',
        email: '',
    })
    
    const [editingPassword, setEditingPassword] = useState(false)
    const [editProfileErrors, setEditProfileErrors] = useState([])
    const [editPwdErrors, setEditPwdErrors] = useState([])
    const [passwordChangeSuccessMsg, setPasswordChangeSuccessMsg] = useState('')
    const [profileEditSuccessMsg, setProfileEditSuccessMsg] = useState('')
    const [profileServerErrors, setProfileServerErrors] = useState([])
    const [serverErrors, setServerErrors] = useState([])
    const [avatarPayload, setAvatarPayload] = useState(null);

    const [historySessions, setHistorySessions] = useState([]);
    const [expandedSessions, setExpandedSessions] = useState({});
    const [editingSessionId, setEditingSessionId] = useState(null);
    const [editTitleValue, setEditTitleValue] = useState('');
    const [editHistoryServerErrors, setEditHistoryServerErrors] = useState([])
   
    const token = localStorage.getItem('token');
    
    useEffect(() => {
        const fetchUserHistory = async () => {
            setLoading(true);
            try {
                const responseHistory = await fetch('http://localhost:8000/api/search-sessions/', {
                    method: 'GET',
                    headers: getHeaders(),
                    credentials: 'include'
                });
                if (responseHistory.ok) {
                    const data = await responseHistory.json();
                    setHistorySessions(data || []);
                }
            } catch (err) {
                console.error("Could not sync account historical datasets.", err);
            } finally {
                setLoading(false);
            }
        };
        fetchUserHistory();
    }, []);

    useEffect(() => {
        const fetchUserData = async () => {
            try {
                const responseUserData = await fetch('http://localhost:8000/api/auth/user/', {
                    method: 'GET',
                    headers: getHeaders(),
                    credentials: 'include'
                });
                const data = await responseUserData.json()
                if (responseUserData.ok) {
                    setProfileData((prevProfileData) => ({
                        ...prevProfileData,
                        name: data.username, 
                        email: data.email,
                        avatar_icon: data.avatar_icon || 'person',
                        avatar_image: data.avatar_file || null
                    }));
                    setProfileDisplayData((prevProfileDisplayData) => ({
                        name: data.username,
                        email: data.email
                    }));
                }
            } catch (err) {
                alert(err)
            }
        }
        fetchUserData();
    }, [])

    const handleProfileUpdate = async (e) => {
        e.preventDefault();
        setProfileEditSuccessMsg('');
        setProfileServerErrors([]);
        setEditProfileErrors([]);
        const formData = new FormData();
        formData.append('username', profileData.name);
        formData.append('email', profileData.email);

        if (avatarPayload) {
            if (avatarPayload.type === 'file') {
                formData.append('avatar_file', avatarPayload.file);
            } else if (avatarPayload.type === 'icon') {
                formData.append('avatar_icon', avatarPayload.iconId);

            }
        }

        try {
            const response = await fetch('http://localhost:8000/api/auth/user/', {
                method: 'PATCH',
                headers: {
                    'Authorization': `Token ${token}`
                },
                credentials: 'include',
                body: formData
            });

            const data = await response.json();

            if (response.ok) {
                setProfileEditSuccessMsg('Account details saved successfully.')
                if (data.avatar_image || data.avatar_icon) {
                    setProfileData(prev => ({
                        ...prev,
                        avatar_image: data.avatar_image,
                        avatar_icon: data.avatar_icon
                    }));
                    setProfileDisplayData((prevProfileDisplayData) => ({
                        ...prevProfileDisplayData,
                        name: data.username,
                        email: data.email
                    }))
                }
            } else {
                const errors = [];
                Object.keys(data).forEach(key => {
                    if (Array.isArray(data[key])) {
                        data[key].forEach(msg => errors.push(`${key !== 'non_field_errors' && key !== 'detail' ? key + ': ' : ''}${msg}`));
                    } else if (typeof data[key] === 'string') {
                        errors.push(data[key]);
                    }
                })
                setProfileServerErrors(errors.length > 0 ? errors : ['Failed to update profile.']);
            }
        } catch (err) {
            setProfileServerErrors(["Server error while updating profile."]);
        }
    };

    const specialCharRegex = /[!@#$%^&*()_+\-=\[\]{};:,.<>?\/|]/;
    const passwordChecks = {
        length: [profileData.new_pwd.length >= 8, 'Password must have at least 8 characters.'],
        upper: [/[A-Z]/.test(profileData.new_pwd), 'Password must contain at least 1 uppercase letter.'],
        lower: [/[a-z]/.test(profileData.new_pwd), 'Password must have at least 1 lowercase letter.'],
        number: [/\d/.test(profileData.new_pwd), 'Password must have at least 1 number.'],
        special: [specialCharRegex.test(profileData.new_pwd), 'Password must contain at least 1 of the following special characters: !@#$%^&*()_+-=[]{};:,.<>?/|'],
        match: [profileData.new_pwd === profileData.new_pwd2 && profileData.new_pwd2.length > 0, 'The passwords must match.']
    };

    const handlePwdUpdate = async (e) => {
        e.preventDefault()
        setEditPwdErrors([])
        setServerErrors([])
        setPasswordChangeSuccessMsg('')
        const validation_errors = []
        for (const key in passwordChecks) {
            if (!passwordChecks[key][0]) {validation_errors.push(passwordChecks[key][1])}
        }
        setEditPwdErrors(validation_errors)
        if (validation_errors.length == 0) {
            try {
                const response = await fetch('http://localhost:8000/api/auth/password/change/', {
                    method: 'POST',
                    headers: getHeaders(),
                    body: JSON.stringify({ 
                        old_password: profileData.old_pwd, 
                        new_password1:profileData.new_pwd, 
                        new_password2:profileData.new_pwd2 
                    }),
                    credentials: 'include'
                })
                const data = await response.json()
                if (response.ok) {
                    setPasswordChangeSuccessMsg('Password changed successfully.')
                } else {
                    const errors = [];
                    Object.keys(data).forEach(key => {
                        if (Array.isArray(data[key])) {
                            data[key].forEach(msg => errors.push(`${key !== 'non_field_errors' && key !== 'detail' ? key + ': ' : ''}${msg}`));
                        } else if (typeof data[key] === 'string') {
                            errors.push(data[key]);
                        }
                    })
                    setServerErrors(errors.length > 0 ? errors : ['Authentication failed. Please check your credentials.']);
                }
            } catch(err) {
                setServerErrors((prevErrors) => [...prevErrors, 'Server connection error. Please try again later.']);
            }
            
        }
            
    }

    const handleApproveHistoryArticle = async (sessionId, articleId) => {
        try {
            const response = await fetch(`http://localhost:8000/api/article/${articleId}/?status=All`, {
                method: 'PATCH',
                headers: getHeaders(),
                credentials: 'include',
                body: JSON.stringify({ approval_status: 'Approved' })
            });
            const data = await response.json()
            if (response.ok) {
                setHistorySessions(prev => prev.map(session => {
                    if (session.id === sessionId) {
                        return {
                            ...session,
                            articles: session.articles.map(a => 
                                a.id === articleId ? { ...a, approval_status: 'Approved' } : a
                            )
                        };
                    }
                    return session;
                }));
            }
        } catch (err) {
            setEditHistoryServerErrors((prev) => [...prev, "Could not approve article."]);
        }
    };

    const handleUpdateSessionTitle = async (sessionId) => {
        try {
            const response = await fetch(`http://localhost:8000/api/search-sessions/${sessionId}/`, {
                method: 'PATCH',
                headers: getHeaders(),
                credentials: 'include',
                body: JSON.stringify({ title: editTitleValue })
            });
            if (response.ok) {
                setHistorySessions(prev => prev.map(s => s.id === sessionId ? { ...s, title: editTitleValue } : s));
                setEditingSessionId(null);
            }
        } catch (err) {
            setEditHistoryServerErrors((prevHistoryErrors) => [...prevHistoryErrors, "Failed updating session title."]);
        }
    };

    const handleRemoveHistoryArticle = async (sessionId, articleId) => {
        try {
            const response = await fetch(`http://localhost:8000/api/article/${articleId}/?status=All`, {
                method: 'PATCH',
                headers: getHeaders(),
                credentials: 'include',
                body: JSON.stringify({ approval_status: 'Rejected' })
            });
            if (response.ok) {
                setHistorySessions(prev => prev.map(session => {
                    if (session.id === sessionId) {
                        return {
                            ...session,
                            articles: session.articles.filter(a => a.id !== articleId)
                        };
                    }
                    return session;
                }));
            }
        } catch (err) {
            setEditHistoryServerErrors((prevHistoryErrors) => [...prevHistoryErrors, "Could not remove item from database registry."])
        }
    };

    return (
        <div className="container-fluid max-w-7xl mx-auto p-4 p-md-5">
            <div className="row g-5 align-items-start">
                <div className="col-12 col-lg-4">
                    <div className="card shadow-sm border-0 p-4 text-start bg-white">
                        <div className="d-flex flex-column align-items-center text-center pb-3 mb-4 border-bottom">
                            <AvatarSelector 
                                currentIcon={profileData.avatar_icon}
                                currentImage={profileData.avatar_image}
                                onAvatarChange={(selectedData) => setAvatarPayload(selectedData)}
                            />
                            <h4 className="fw-bold text-dark mb-0">{profileDisplayData.name}</h4>
                            <p className="text-secondary small mb-0">{profileDisplayData.email}</p>
                        </div>
                        <form onSubmit={handleProfileUpdate} className="d-flex flex-column gap-3">
                            <h6 className="text-uppercase text-muted fw-bold mb-0 font-size-xs tracking-wider">
                                Account Details
                            </h6>
                            {profileEditSuccessMsg && (
                                <div className="alert alert-success alert-dismissible p-2 small mb-0 fade show">
                                    {profileEditSuccessMsg}
                                </div>
                            )}

                            {editProfileErrors.length > 0 && (
                                <div className="alert alert-danger p-2 small mb-0">
                                    <ul className="mb-0 ps-3">
                                        {editProfileErrors.map((err, i) => <li key={i}>{err}</li>)}
                                    </ul>
                                </div>
                            )}

                            {profileServerErrors.length > 0 && (
                                <div className="alert alert-danger p-2 small mb-0">
                                    <ul className="mb-0 ps-3">
                                        {profileServerErrors.map((err, i) => <li key={i}>{err}</li>)}
                                    </ul>
                                </div>
                            )}
                            <div>
                                <label className="form-label small fw-semibold text-secondary mb-1">Username</label>
                                <input 
                                    type="text" 
                                    value={profileData.name} 
                                    onChange={e => setProfileData({...profileData, name: e.target.value})}
                                    className="form-control" 
                                    required 
                                />
                            </div>
                            <div>
                                <label className="form-label small fw-semibold text-secondary mb-1">Email </label>
                                <input 
                                    type="email" 
                                    value={profileData.email} 
                                    onChange={e => setProfileData({...profileData, email: e.target.value})}
                                    className="form-control" 
                                    required 
                                />
                            </div>
                            
                            <div className="pt-2 mt-2">
                                <button type="submit" className="btn btn-dark w-100 fw-semibold">
                                    Save Profile Settings
                                </button>
                            </div>
                        </form>

                        <div className="pt-3 mt-4 border-top">
                            <button type="button" className="btn btn-sm btn-outline-secondary w-100 fw-semibold my-2" onClick={() => setEditingPassword(!editingPassword)}>
                                        <span>🔑</span> {editingPassword ? 'Cancel Password Change' : 'Change Password'}
                            </button>
                            {editingPassword && (
                                <form onSubmit={handlePwdUpdate} className="mt-3 p-3 bg-light rounded border d-flex flex-column gap-2">
                                    {passwordChangeSuccessMsg && (
                                        <div className="alert alert-success p-2 small mb-0 text-center fw-semibold">
                                            {passwordChangeSuccessMsg}
                                        </div>
                                    )}

                                    {editPwdErrors.length > 0 && (
                                        <div className="alert alert-danger p-2 small mb-0">
                                            <ul className="mb-0 ps-3">
                                                {editPwdErrors.map((err, i) => <li key={i}>{err}</li>)}
                                            </ul>
                                        </div>
                                    )}

                                    {serverErrors.length > 0 && (
                                        <div className="alert alert-danger p-2 small mb-0">
                                            <ul className="mb-0 ps-3">
                                                {serverErrors.map((err, i) => <li key={i}>{err}</li>)}
                                            </ul>
                                        </div>
                                    )}
                                    <div>
                                        <label className="form-label extra-small fw-semibold text-secondary mb-1">Old Password </label>
                                        <input 
                                            type="password" 
                                            value={profileData.old_pwd || ''} 
                                            onChange={e => setProfileData({...profileData, old_pwd: e.target.value})}
                                            className="form-control" 
                                            required 
                                        />
                                    </div>
                                    <div>
                                        <label className="form-label extra-small fw-semibold text-secondary mb-1">New Password </label>
                                        <input 
                                            type="password" 
                                            value={profileData.new_pwd || ''} 
                                            onChange={e => setProfileData({...profileData, new_pwd: e.target.value})}
                                            className="form-control" 
                                            required 
                                        />
                                    </div>
                                    <div>
                                        <label className="form-label extra-small fw-semibold text-secondary mb-1">Confirm new Password </label>
                                        <input 
                                            type="password" 
                                            value={profileData.new_pwd2 || ''} 
                                            onChange={e => setProfileData({...profileData, new_pwd2: e.target.value})}
                                            className="form-control" 
                                            required 
                                        />
                                    </div>
                                    <button type="submit" className="btn btn-sm btn-primary w-100 fw-semibold mt-2">
                                        Update Password
                                    </button>
                                </form>
                            )}
                        </div>

                    </div>
                </div>

                <div className="col-12 col-lg-8">
                    <div className="card shadow-sm border-0 p-4 text-start bg-white">
                        <div className="border-bottom pb-3 mb-4">
                            <h4 className="fw-bold text-dark mb-1">Search History</h4>
                            <p className="text-muted small mb-0">Expand your search history to manage individual references.</p>
                        </div>

                        {loading ? (
                            <p className="text-primary fw-medium small mb-0">Syncing collection metrics...</p>
                        ) : historySessions.length === 0 ? (
                            <div className="p-5 text-center border border-dashed rounded text-muted small">
                                You haven't run any searches yet. Start a search to build your collection!
                            </div>
                        ) : (
                            <div className="d-flex flex-column gap-4">
                                {historySessions.map((session) => (
                                    <div key={session.id} className="p-3 bg-white rounded border">
                                        <div className="d-flex justify-content-between align-items-center border-bottom pb-2 mb-2 flex-wrap gap-2">
                                            <div className="d-flex align-items-center gap-2 flex-grow-1">
                                                {editingSessionId === session.id ? (
                                                    <div className="d-flex flex-wrap align-items-center gap-2">
                                                        <input 
                                                            type="text" 
                                                            value={editTitleValue} 
                                                            onChange={e => setEditTitleValue(e.target.value)}
                                                            className="form-control form-control-sm"
                                                        />
                                                        <button onClick={() => handleUpdateSessionTitle(session.id)} className="btn btn-sm btn-success py-1">Save</button>
                                                        <button onClick={() => setEditingSessionId(null)} className="btn btn-sm btn-light py-1">Cancel</button>
                                                    </div>
                                                ) : (
                                                    <>
                                                        <h5 className="fw-bold mb-0 text-dark">{session.title || session.keywords}</h5>
                                                        <button 
                                                            onClick={() => { setEditingSessionId(session.id); setEditTitleValue(session.title || session.keywords); }}
                                                            className="btn btn-link p-0 text-muted small text-decoration-none ms-1"
                                                        >
                                                            ✏️
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                            <button 
                                                onClick={() => setExpandedSessions(p => ({ ...p, [session.id]: !p[session.id] }))}
                                                className="btn btn-sm btn-outline-dark fw-semibold px-3"
                                            >
                                                {expandedSessions[session.id] ? 'Hide Articles' : `View Articles (${session.articles?.length || 0})`}
                                            </button>
                                        </div>
                                        
                                        <div className="text-muted small mb-2">
                                            <strong>OpenAlex Syntax:</strong> <code>{session.keywords}</code>
                                        </div>

                                        {expandedSessions[session.id] && (
                                            <div className="mt-2 pt-2 border-top">
                                                <BibliographyOverview
                                                    bibliography={session.articles || []} 
                                                    onRemoveArticle={(artId) => handleRemoveHistoryArticle(session.id, artId)}
                                                    onApproveArticle={(artId) => handleApproveHistoryArticle(session.id, artId)}
                                                />
                                            </div>
                                        )}
                                        
                                    </div>
                                ))}
                            </div>
                        )}

                    </div>
                </div>

            </div>
        </div>
    );
}