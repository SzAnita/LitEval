import React, { useState, useEffect } from 'react';

const GENERIC_ICONS = [
    { id: 'person', label: 'Person', iconClass: 'bi bi-person-fill' },
    { id: 'man', label: 'Male', iconClass: 'bi bi-person-standing' },
    { id: 'woman', label: 'Female', iconClass: 'bi bi-person-standing-dress' },
    { id: 'man2', label: 'Male2', iconClass:"bi bi-gender-male" },
    { id: 'woman2', label: 'Female2', iconClass:"bi bi-gender-female" },
    { id: 'academic', label: 'Academic', iconClass: 'bi bi-mortarboard-fill' },
    { id: 'tech', label: 'Tech', iconClass: 'bi bi-laptop' },
    { id: 'books', label: 'Library', iconClass: 'bi bi-book-fill' },
    { id: 'brain', label: 'Knowledge', iconClass: 'bi bi-cpu-fill' },
    { id: 'star', label: 'Featured', iconClass: 'bi bi-star-fill' }
];

export default function AvatarSelector({ currentIcon, currentImage, onAvatarChange }) {
    const [selectedIcon, setSelectedIcon] = useState(currentIcon || 'person');
    const [previewUrl, setPreviewUrl] = useState(currentImage || null);
    const [selectedFile, setSelectedFile] = useState(null);

    useEffect(() => {
        if (currentImage) {
            setPreviewUrl(currentImage);
            setSelectedIcon(null); 
        } else if (currentIcon) {
            setSelectedIcon(currentIcon);
            setPreviewUrl(null);
        }
    }, [currentIcon, currentImage]);

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setSelectedFile(file);
            setPreviewUrl(URL.createObjectURL(file)); // Create local preview
            onAvatarChange({ type: 'file', file });
        }
    };

    const handleIconSelect = (iconId) => {
        setSelectedIcon(iconId);
        setSelectedFile(null);
        setPreviewUrl(null); 
        onAvatarChange({ type: 'icon', iconId });
    };

    const activeIconClass = GENERIC_ICONS.find(i => i.id === selectedIcon)?.iconClass || GENERIC_ICONS[0].iconClass;

    return (
        <div className="d-flex flex-column align-items-center mb-4">
            <div 
                className="bg-dark text-white rounded-circle d-flex align-items-center justify-content-center mb-3 fw-bold border border-3 shadow-sm avatar-circle-preview"
            >
                {previewUrl ? (
                    <img src={previewUrl} alt="User Avatar" className="w-100 h-100 object-fit-cover" />
                ) : (
                    <span><i className={activeIconClass}></i></span>
                )}
            </div>

            <div className="d-flex flex-column align-items-center gap-2">
                <span className="small text-muted fw-semibold">Choose Preset Icon:</span>
                <div className='avatar-icon-grid'>
                    {GENERIC_ICONS.map((icon) => (
                        <button
                            key={icon.id}
                            type="button"
                            onClick={() => handleIconSelect(icon.id)}
                            className={`btn btn-sm d-flex align-items-center justify-content-center avatar-icon-btn ${selectedIcon === icon.id && !previewUrl ? 'btn-primary' : 'btn-light border'}`}
                            title={icon.label}
                        >
                            <i className={icon.iconClass}></i>
                        </button>
                    ))}
                </div>

                <div className="text-muted small my-1">— OR —</div>

                <label className="btn btn-sm btn-outline-dark fw-semibold cursor-pointer">
                    📷 Upload Custom Photo
                    <input 
                        type="file" 
                        accept="image/*" 
                        onChange={handleFileChange} 
                        className="d-none" 
                    />
                </label>
            </div>
        </div>
    );
}