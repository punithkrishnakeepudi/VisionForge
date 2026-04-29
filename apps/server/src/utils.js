import path from 'path';

/**
 * Sanitizes a project ID or filename to prevent path traversal.
 * Only allows alphanumeric characters, hyphens, and underscores.
 */
export const sanitizeId = (id) => {
  return id.replace(/[^a-zA-Z0-9-_]/g, '');
};

/**
 * Validates that a path is within the intended base directory.
 */
export const isSafePath = (baseDir, targetPath) => {
  const relative = path.relative(baseDir, targetPath);
  return relative && !relative.startsWith('..') && !path.isAbsolute(relative);
};
