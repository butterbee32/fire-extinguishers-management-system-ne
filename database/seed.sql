-- Default admin: admin@tzw.ltd / Admin@123
INSERT INTO users (first_name, last_name, email, password_hash, role)
VALUES (
    'System',
    'Administrator',
    'admin@tzw.ltd',
    '$2b$12$Tybh99jhaZAH/Zai1r9lweIGui0brFciKvR1c/Mn4dLvuXqQWXT2G',
    'ADMIN'
) ON CONFLICT (email) DO NOTHING;

-- Sample inspector and user (password: Admin@123)
INSERT INTO users (first_name, last_name, email, password_hash, role)
VALUES (
    'Jane',
    'Inspector',
    'inspector@tzw.ltd',
    '$2b$12$Tybh99jhaZAH/Zai1r9lweIGui0brFciKvR1c/Mn4dLvuXqQWXT2G',
    'INSPECTOR'
) ON CONFLICT (email) DO NOTHING;

INSERT INTO users (first_name, last_name, email, password_hash, role)
VALUES (
    'John',
    'User',
    'user@tzw.ltd',
    '$2b$12$Tybh99jhaZAH/Zai1r9lweIGui0brFciKvR1c/Mn4dLvuXqQWXT2G',
    'USER'
) ON CONFLICT (email) DO NOTHING;
