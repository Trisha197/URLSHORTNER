require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const crypto = require('crypto');
const Url = require('./models/Url');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors()); // allow frontend calls
app.use(express.json());

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.log('MongoDB error:', err));

// ---------- ROUTES ----------

// 1. Shorten a URL
app.post('/api/shorten', async (req, res) => {
  try {
    const { longUrl } = req.body;
    if (!longUrl) return res.status(400).json({ error: 'Missing longUrl' });

    // Generate a unique short code (6 characters)
    let shortCode = crypto.randomBytes(3).toString('hex'); // 6 hex chars
    // Ensure uniqueness (very unlikely to collide, but we check)
    let existing = await Url.findOne({ shortCode });
    while (existing) {
      shortCode = crypto.randomBytes(3).toString('hex');
      existing = await Url.findOne({ shortCode });
    }

    const newUrl = new Url({ shortCode, longUrl });
    await newUrl.save();

    const shortUrl = `${req.protocol}://${req.get('host')}/${shortCode}`;
    res.json({ shortCode, shortUrl });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// 2. Redirect to original URL
app.get('/:shortCode', async (req, res) => {
  try {
    const { shortCode } = req.params;
    const urlEntry = await Url.findOne({ shortCode });
    if (!urlEntry) {
      return res.status(404).send('Short URL not found');
    }
    // Redirect (301 permanent)
    res.redirect(301, urlEntry.longUrl);
  } catch (error) {
    console.error(error);
    res.status(500).send('Server error');
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Backend running on http://localhost:${PORT}`);
});