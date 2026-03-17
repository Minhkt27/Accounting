/**
 * Parses error responses from the backend (Django Rest Framework) 
 * into a human-readable string.
 */
export const parseError = (error: any, defaultMessage: string = 'Đã có lỗi xảy ra'): string => {
  if (!error.response || !error.response.data) {
    return error.message || defaultMessage;
  }

  const data = error.response.data;

  // 0. If data is a string and looks like HTML
  if (typeof data === 'string' && (data.trim().startsWith('<!DOCTYPE') || data.trim().startsWith('<html'))) {
    return `Lỗi hệ thống (500). Vui lòng liên hệ quản trị viên hoặc kiểm tra log server.`;
  }

  // 1. If it's a simple string 'error' or 'detail' field
  if (data.error && typeof data.error === 'string') return data.error;
  if (data.detail && typeof data.detail === 'string') return data.detail;

  // 2. If it's a validation error object (DRF style)
  // Example: { "code": ["Trường này là bắt buộc"], "name": ["Tên quá dài"] }
  if (typeof data === 'object' && !Array.isArray(data)) {
    const errorMessages: string[] = [];
    
    for (const key in data) {
      if (Array.isArray(data[key])) {
        // Handle array of messages for a field
        errorMessages.push(`${key}: ${data[key].join(', ')}`);
      } else if (typeof data[key] === 'string') {
        // Handle single message for a field
        errorMessages.push(`${key}: ${data[key]}`);
      } else if (typeof data[key] === 'object') {
        // Handle nested objects (recursive-ish)
        errorMessages.push(`${key}: ${JSON.stringify(data[key])}`);
      }
    }

    if (errorMessages.length > 0) {
      return errorMessages.join(' | ');
    }
  }

  // 3. Fallback to basic error string representation
  return JSON.stringify(data) || defaultMessage;
};
