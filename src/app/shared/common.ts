export const getFileType = (url: string): 'image' | 'video' | 'unknown' => {
    if (!url) {return 'unknown';}

    // Check for base64 data format
    if (url.startsWith('data:image/')) {
        return 'image';
    } else if (url.startsWith('data:video/')) {
        return 'video';
    }

    // Extract file extension (before query params or fragments)
    const extensionMatch = url.split('/').pop()?.split('.').pop()?.split('?')[0]?.split('#')[0];
    if (!extensionMatch) {return 'unknown';}

    const extension = extensionMatch.toLowerCase();

    const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'];
    const videoExtensions = ['mp4', 'mov', 'avi', 'wmv', 'flv', 'mkv', 'webm'];

    if (imageExtensions.includes(extension)) {
        return 'image';
    } else if (videoExtensions.includes(extension)) {
        return 'video';
    } else {
        return 'unknown';
    }
};
