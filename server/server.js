require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('./db');

const app = express();

// --- Multer Configuration ---
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadDir = 'uploads/';
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir);
        }
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage: storage });

app.use(cors({
    origin: '*', // Allow all for mobile testing
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true
}));
app.use(express.json());
app.use('/uploads', express.static('uploads'));

const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'your_super_secret_key';

// --- Middleware ---

const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    if (!token) return res.status(401).json({ message: 'Access Denied: No Token Provided' });

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            console.error('JWT Verification Error:', err.message); // Logs 'invalid signature' if secret is wrong
            return res.status(403).json({ message: 'Invalid or Expired Token' });
        }
        req.user = user;
        next();
    });
};

const verifyAdmin = (req, res, next) => {
    if (!req.user || !req.user.isAdmin) {
        console.warn(`Admin access denied for user ID: ${req.user?.id || 'Unknown'}. isAdmin: ${req.user?.isAdmin}`);
        return res.status(403).json({ message: 'Forbidden: Admin Access Required' });
    }
    next();
};

// --- Authentication Routes ---

// User Registration
app.post('/api/auth/register', async (req, res) => {
    const { id, email, password, displayName, address } = req.body;
    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        await db.query(
            'INSERT INTO users (id, email, password, displayName, address) VALUES (?, ?, ?, ?, ?)',
            [id, email, hashedPassword, displayName, address]
        );
        res.status(201).json({ message: 'User registered successfully' });
    } catch (err) {
        console.error('Registration Error:', err);
        res.status(500).json({ error: err.message });
    }
});

// User Login
app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;
    try {
        const [rows] = await db.query('SELECT id, email, password, displayName, isAdmin, photoURL FROM users WHERE email = ?', [email]);
        if (rows.length === 0) return res.status(401).json({ message: 'Invalid email or password' });

        const user = rows[0];
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(401).json({ message: 'Invalid email or password' });

        const token = jwt.sign(
            { id: user.id, isAdmin: user.isAdmin },
            JWT_SECRET,
            { expiresIn: '7d' }
        );

        res.json({
            token,
            user: {
                id: user.id,
                email: user.email,
                displayName: user.displayName,
                isAdmin: user.isAdmin,
                photoURL: user.photoURL
            }
        });
    } catch (err) {
        console.error('Login Error:', err);
        res.status(500).json({ error: err.message });
    }
});

// --- Motorcycle Routes ---

// Get all motorcycles
app.get('/api/motorcycles', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM motorcycles ORDER BY createdAt DESC');
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get motorcycle by ID
app.get('/api/motorcycles/:id', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM motorcycles WHERE id = ?', [req.params.id]);
        if (rows.length === 0) return res.status(404).json({ message: 'Not found' });
        res.json(rows[0]);
    } catch (err) {
        console.error('Get Motorcycle Error:', err);
        res.status(500).json({ error: err.message });
    }
});

// Add New Motorcycle (Admin Only)
app.post('/api/motorcycles', authenticateToken, verifyAdmin, async (req, res) => {
    const { name, description, price, imageUrl, engine, power, torque } = req.body;
    try {
        const [result] = await db.query(
            'INSERT INTO motorcycles (name, description, price, imageUrl, engine, power, torque) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [name, description, price, imageUrl, engine, power, torque]
        );
        res.status(201).json({ id: result.insertId, message: 'Motorcycle added successfully' });
    } catch (err) {
        console.error('Add Motorcycle Error:', err);
        res.status(500).json({ error: err.message });
    }
});

// Update Motorcycle (Admin Only)
app.put('/api/motorcycles/:id', authenticateToken, verifyAdmin, async (req, res) => {
    const { name, description, price, imageUrl, engine, power, torque } = req.body;
    try {
        const [result] = await db.query(
            'UPDATE motorcycles SET name = ?, description = ?, price = ?, imageUrl = ?, engine = ?, power = ?, torque = ? WHERE id = ?',
            [name, description, price, imageUrl, engine, power, torque, req.params.id]
        );
        if (result.affectedRows === 0) return res.status(404).json({ message: 'Motorcycle not found' });
        res.json({ message: 'Motorcycle updated successfully' });
    } catch (err) {
        console.error('Update Motorcycle Error:', err);
        res.status(500).json({ error: err.message });
    }
});

// Delete Motorcycle (Admin Only)
app.delete('/api/motorcycles/:id', authenticateToken, verifyAdmin, async (req, res) => {
    try {
        const [result] = await db.query('DELETE FROM motorcycles WHERE id = ?', [req.params.id]);
        if (result.affectedRows === 0) return res.status(404).json({ message: 'Motorcycle not found' });
        res.json({ message: 'Motorcycle deleted successfully' });
    } catch (err) {
        console.error('Delete Motorcycle Error:', err);
        res.status(500).json({ error: err.message });
    }
});

// --- Booking Routes ---

// Create a new booking
app.post('/api/bookings', authenticateToken, async (req, res) => {
    const { motorcycleId, startDate, endDate, totalCost } = req.body;
    const userId = req.user.id;
    try {
        const [result] = await db.query(
            'INSERT INTO bookings (userId, motorcycleId, startDate, endDate, totalCost) VALUES (?, ?, ?, ?, ?)',
            [userId, motorcycleId, startDate, endDate, totalCost]
        );
        res.status(201).json({ id: result.insertId, status: 'pending', message: 'Booking submitted for approval' });
    } catch (err) {
        console.error('Create Booking Error:', err);
        res.status(500).json({ error: err.message });
    }
});

// Get bookings for a specific user
app.get('/api/bookings/my-bookings', authenticateToken, async (req, res) => {
    const userId = req.user.id;
    try {
        const [rows] = await db.query(
            `SELECT b.*, m.name as motorcycleName, m.imageUrl 
             FROM bookings b 
             JOIN motorcycles m ON b.motorcycleId = m.id 
             WHERE b.userId = ? ORDER BY b.createdAt DESC`,
            [userId]
        );
        res.json(rows);
    } catch (err) {
        console.error('Get User Bookings Error:', err);
        res.status(500).json({ error: err.message });
    }
});

// Get all bookings (Admin Only)
app.get('/api/bookings', authenticateToken, verifyAdmin, async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT b.*, m.name as motorcycleName, m.imageUrl, u.email as userEmail, u.displayName as userName
             FROM bookings b 
             JOIN motorcycles m ON b.motorcycleId = m.id
             JOIN users u ON b.userId = u.id
             ORDER BY b.createdAt DESC`
        );
        res.json(rows);
    } catch (err) {
        console.error('Get All Bookings Error:', err);
        res.status(500).json({ error: err.message });
    }
});

// Get single booking by ID (Admin Only)
app.get('/api/bookings/:id', authenticateToken, verifyAdmin, async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT b.*, m.name as motorcycleName, m.imageUrl, u.email as userEmail, u.displayName as userName
             FROM bookings b 
             JOIN motorcycles m ON b.motorcycleId = m.id
             JOIN users u ON b.userId = u.id
             WHERE b.id = ?`,
            [req.params.id]
        );
        if (rows.length === 0) return res.status(404).json({ message: 'Booking not found' });
        res.json(rows[0]);
    } catch (err) {
        console.error('Get Single Booking Error:', err);
        res.status(500).json({ error: err.message });
    }
});

// Update Booking Status (Admin Only)
app.patch('/api/bookings/:id', authenticateToken, verifyAdmin, async (req, res) => {
    const { status, rejectionReason } = req.body;
    try {
        await db.query('UPDATE bookings SET status = ?, rejectionReason = ? WHERE id = ?', [status, rejectionReason, req.params.id]);
        res.json({ message: `Booking ${status}` });
    } catch (err) { 
        console.error('Update Booking Status Error:', err);
        res.status(500).json({ error: err.message });
    }
});

// Delete Booking (Admin Only)
app.delete('/api/bookings/:id', authenticateToken, verifyAdmin, async (req, res) => {
    try {
        const [result] = await db.query('DELETE FROM bookings WHERE id = ?', [req.params.id]);
        if (result.affectedRows === 0) return res.status(404).json({ message: 'Booking not found' });
        res.json({ message: 'Booking deleted successfully' });
    } catch (err) {
        console.error('Delete Booking Error:', err);
        res.status(500).json({ error: err.message });
    }
});

// --- User Management ---

// Get current user details (protected)
app.get('/api/users/me', authenticateToken, async (req, res) => {
    try {
        // req.user is populated by authenticateToken middleware
        const [rows] = await db.query('SELECT id, email, displayName, photoURL, address, isAdmin FROM users WHERE id = ?', [req.user.id]);
        if (rows.length === 0) {
            return res.status(404).json({ message: 'User not found' });
        }
        res.json(rows[0]);
    } catch (err) {
        console.error('Get User Me Error:', err);
        res.status(500).json({ error: err.message });
    }
});

// Get all users (Admin Only)
app.get('/api/users', authenticateToken, verifyAdmin, async (req, res) => {
    try {
        const [rows] = await db.query('SELECT id, email, displayName, photoURL, address, fcmToken, isAdmin, createdAt FROM users ORDER BY createdAt DESC');
        res.json(rows);
    } catch (err) {
        console.error('Get All Users Error:', err);
        res.status(500).json({ error: err.message });
    }
});

// Get single user by ID (Admin Only, or user themselves)
app.get('/api/users/:id', authenticateToken, async (req, res) => {
    if (req.user.id !== req.params.id && !req.user.isAdmin) {
        return res.status(403).json({ message: 'Forbidden: You can only view your own profile' });
    }
    try {
        const [rows] = await db.query('SELECT id, email, displayName, photoURL, address, fcmToken, isAdmin, createdAt FROM users WHERE id = ?', [req.params.id]);
        if (rows.length === 0) return res.status(404).json({ message: 'User not found' });
        res.json(rows[0]);
    } catch (err) {
        console.error('Get Single User Error:', err);
        res.status(500).json({ error: err.message });
    }
});

// Update user details (Admin Only)
app.put('/api/users/:id', authenticateToken, verifyAdmin, async (req, res) => {
    const { email, displayName, photoURL, address, fcmToken, isAdmin } = req.body;
    try {
        const [result] = await db.query(
            'UPDATE users SET email = ?, displayName = ?, photoURL = ?, address = ?, fcmToken = ?, isAdmin = ? WHERE id = ?',
            [email, displayName, photoURL, address, fcmToken, isAdmin, req.params.id]
        );
        if (result.affectedRows === 0) return res.status(404).json({ message: 'User not found' });
        res.json({ message: 'User updated successfully' });
    } catch (err) {
        console.error('Update User Error:', err);
        res.status(500).json({ error: err.message });
    }
});

// Delete user (Admin Only)
app.delete('/api/users/:id', authenticateToken, verifyAdmin, async (req, res) => {
    try {
        const [result] = await db.query('DELETE FROM users WHERE id = ?', [req.params.id]);
        if (result.affectedRows === 0) return res.status(404).json({ message: 'User not found' });
        res.json({ message: 'User deleted successfully' });
    } catch (err) {
        console.error('Delete User Error:', err);
        res.status(500).json({ error: err.message });
    }
});

// --- Dashboard Stats ---
app.get('/api/dashboard/stats', authenticateToken, verifyAdmin, async (req, res) => {
    try {
        const [totalMotorcycles] = await db.query('SELECT COUNT(*) as count FROM motorcycles');
        const [pendingBookings] = await db.query("SELECT COUNT(*) as count FROM bookings WHERE status = 'pending'");
        const [approvedBookings] = await db.query("SELECT COUNT(*) as count FROM bookings WHERE status = 'approved'");
        const [rejectedBookings] = await db.query("SELECT COUNT(*) as count FROM bookings WHERE status = 'rejected'");
        const [totalUsers] = await db.query('SELECT COUNT(*) as count FROM users');
        const [totalRevenue] = await db.query("SELECT SUM(totalCost) as sum FROM bookings WHERE status = 'approved'");

        res.json({
            totalMotorcycles: totalMotorcycles[0].count,
            pendingBookings: pendingBookings[0].count,
            approvedBookings: approvedBookings[0].count,
            rejectedBookings: rejectedBookings[0].count,
            totalUsers: totalUsers[0].count,
            totalRevenue: totalRevenue[0].sum || 0, // Handle null if no approved bookings
        });
    } catch (err) {
        console.error('Dashboard Stats Error:', err);
        res.status(500).json({ error: err.message });
    }
});

// Get Monthly Revenue Data (Admin Only)
app.get('/api/dashboard/monthly-revenue', authenticateToken, verifyAdmin, async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT
                DATE_FORMAT(startDate, '%Y-%m') as month,
                SUM(totalCost) as revenue
            FROM bookings
            WHERE status = 'approved'
            GROUP BY month
            ORDER BY month ASC
        `);
        res.json(rows);
    } catch (err) {
        console.error('Monthly Revenue Error:', err);
        res.status(500).json({ error: err.message });
    }
});

// Get Top Rented Motorcycles (Admin Only)
app.get('/api/dashboard/top-motorcycles', authenticateToken, verifyAdmin, async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT m.name, COUNT(b.id) as rentalCount
            FROM motorcycles m
            JOIN bookings b ON m.id = b.motorcycleId
            GROUP BY m.id
            ORDER BY rentalCount DESC
            LIMIT 5
        `);
        res.json(rows);
    } catch (err) {
        console.error('Top Motorcycles Error:', err);
        res.status(500).json({ error: err.message });
    }
});


// --- Notifications ---

app.get('/api/notifications', authenticateToken, async (req, res) => {
    const userId = req.user.id;
    try {
        const [rows] = await db.query(
            'SELECT * FROM notifications WHERE userId = ? ORDER BY timestamp DESC',
            [userId]
        );
        res.json(rows);
    } catch (err) {
        console.error('Get Notifications Error:', err);
        res.status(500).json({ error: err.message });
    }
});

// --- Stories ---

app.get('/api/stories', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM stories ORDER BY createdAt DESC');
        res.json(rows);
    } catch (err) {
        console.error('Get Stories Error:', err);
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/stories/author/:authorId', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM stories WHERE authorId = ? ORDER BY createdAt DESC', [req.params.authorId]);
        res.json(rows);
    } catch (err) {
        console.error('Get Author Stories Error:', err);
        res.status(500).json({ error: err.message });
    }
});

// --- User Profile ---

app.post('/api/users/:id/avatar', authenticateToken, upload.single('avatar'), async (req, res) => {
    if (req.user.id !== req.params.id && !req.user.isAdmin) {
        return res.status(403).json({ message: 'Forbidden' });
    }
    const imageUrl = req.file ? `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}` : null;
    try {
        await db.query('UPDATE users SET photoURL = ? WHERE id = ?', [imageUrl, req.params.id]);
        res.json({ url: imageUrl, message: 'Profile picture updated' });
    } catch (err) {
        console.error('Update Avatar Error:', err);
        res.status(500).json({ error: err.message });
    }
});

// Update Story route to use full URL
app.post('/api/stories', authenticateToken, upload.single('image'), async (req, res) => {
    const { title, description, authorId, authorName, authorAvatarUrl } = req.body;
    const imageUrl = req.file ? `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}` : null;

    try {
        const [result] = await db.query(
            'INSERT INTO stories (title, description, imageUrl, authorId, authorName, authorAvatarUrl) VALUES (?, ?, ?, ?, ?, ?)',
            [title, description, imageUrl, authorId, authorName, authorAvatarUrl]
        );
        res.status(201).json({ id: result.insertId, message: 'Story created successfully' });
    } catch (err) {
        console.error('Create Story Error:', err);
        res.status(500).json({ error: err.message });
    }
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});