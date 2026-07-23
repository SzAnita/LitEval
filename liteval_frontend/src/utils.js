export const getHeaders = (extraHeaders = {'Content-Type': 'application/json'}) => {
    const headers = {
        ...extraHeaders
    }
    const token = localStorage.getItem('token');
    if (token && token !== 'null' && token !== 'undefined') {
        headers['Authorization'] = `Token ${token}`;
    }
    
    return headers;
};