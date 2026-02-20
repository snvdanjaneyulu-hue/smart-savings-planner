const express = require('express');
const mysql = require('mysql2');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const dotenv = require('dotenv');
const { body, validationResult } = require('express-validator');

dotenv.config();
const app = express();

/* =========================
   CORS
========================= */
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

/* =========================
   DATABASE
========================= */
const db = mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME
});

db.connect(err => {
    if (err) {
        console.error("Database connection failed:", err);
        return;
    }
    console.log("Connected to MySQL");
});

/* =========================
   AUTH MIDDLEWARE
========================= */
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) return res.status(401).json({ error: 'Access denied' });

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) return res.status(403).json({ error: 'Invalid token' });
        req.user = user;
        next();
    });
};

/* =========================
   REGISTER
========================= */
app.post('/api/register', async (req, res) => {
    const { username, email, password } = req.body;

    try {
        const [existing] = await db.promise().query(
            'SELECT * FROM users WHERE username=? OR email=?',
            [username, email]
        );

        if (existing.length > 0) {
            return res.status(400).json({ error: 'User already exists' });
        }

        const hashed = await bcrypt.hash(password, 10);

        const [result] = await db.promise().query(
            'INSERT INTO users (username,email,password) VALUES (?,?,?)',
            [username, email, hashed]
        );

        const token = jwt.sign(
            { id: result.insertId, username },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.status(201).json({ token, userId: result.insertId });

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

/* =========================
   LOGIN
========================= */
app.post('/api/login', async (req, res) => {
    const { username, password } = req.body;

    try {
        const [users] = await db.promise().query(
            'SELECT * FROM users WHERE username=?',
            [username]
        );

        if (users.length === 0) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const user = users[0];
        const valid = await bcrypt.compare(password, user.password);

        if (!valid) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const token = jwt.sign(
            { id: user.id, username: user.username },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.json({ token, userId: user.id });

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

/* =========================
   SAVE PROFILE
========================= */
app.post('/api/profile', authenticateToken, async (req, res) => {

    const { fullName, occupation, monthlyIncome, monthlyExpenses, savingsGoal, targetPeriod } = req.body;

    try {
        await db.promise().query(
            `UPDATE user_profiles 
             SET full_name=?, occupation=?, monthly_income=?, 
                 monthly_expenses=?, savings_goal=?, target_period=? 
             WHERE user_id=?`,
            [fullName, occupation, monthlyIncome, monthlyExpenses, savingsGoal, targetPeriod, req.user.id]
        );

        res.json({ message: 'Profile saved successfully' });

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to save profile' });
    }
});

/* =========================
   DASHBOARD DATA
========================= */
app.get('/api/dashboard', authenticateToken, async (req, res) => {

    try {
        const [profileRows] = await db.promise().query(
            'SELECT * FROM user_profiles WHERE user_id=?',
            [req.user.id]
        );

        if (profileRows.length === 0) {
            return res.status(404).json({ error: 'Profile not found' });
        }

        const profile = profileRows[0];

        const monthlySavings = profile.monthly_income - profile.monthly_expenses;
        const monthsNeeded = profile.savings_goal / monthlySavings;

        const calculations = {
            monthlySavings,
            monthsNeeded,
            isOnTrack: monthsNeeded <= profile.target_period
        };

        res.json({ profile, calculations, suggestions: [] });

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Dashboard error' });
    }
});

/* =========================
   CREATE GOAL
========================= */
app.post('/api/goals', authenticateToken, async (req, res) => {

    const { goalName, targetAmount, targetDate } = req.body;

    try {
        await db.promise().query(
            'INSERT INTO goals (user_id, goal_name, target_amount, target_date) VALUES (?,?,?,?)',
            [req.user.id, goalName, targetAmount, targetDate]
        );

        res.json({ message: 'Goal created successfully' });

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Goal creation failed' });
    }
});

/* =========================
   SERVER START
========================= */
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});