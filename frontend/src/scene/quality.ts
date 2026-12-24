// keep the shader variants fixed through resize and orientation changes
export const desktop = typeof screen !== 'undefined' && Math.min(screen.width, screen.height) >= 700
