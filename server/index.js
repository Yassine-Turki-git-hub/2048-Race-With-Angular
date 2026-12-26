import express from 'express';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import cookieParser from 'cookie-parser';

const app = express();
app.use(express.json());
app.use(cookieParser());

const MONGO_URI = process.env.MONGO_URI ?? 'mongodb://127.0.0.1:27017/game2048';
const PORT = process.env.PORT ?? 3000;
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

await mongoose.connect(MONGO_URI);

// Schemas
const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  displayName: { type: String, required: true, trim: true },
  passwordHash: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

const sessionSchema = new mongoose.Schema({
  tokenHash: { type: String, required: true, unique: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  expiresAt: { type: Date, required: true },
});

const matchSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  goal: { type: Number, required: true },
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'], required: true },
  result: { type: String, enum: ['player', 'opponent', 'tie'], required: true },
  playerScore: { type: Number, required: true },
  opponentScore: { type: Number, required: true },
  playerMaxTile: { type: Number, required: true },
  opponentMaxTile: { type: Number, required: true },
  playedAt: { type: Date, default: Date.now },
});

const User = mongoose.model('User', userSchema);
const Session = mongoose.model('Session', sessionSchema);
const Match = mongoose.model('Match', matchSchema);

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

async function getSessionUser(req) {
  const token = req.cookies.session;
  if (!token) return null;
  const session = await Session.findOne({
    tokenHash: hashToken(token),
    expiresAt: { $gt: new Date() },
  });
  if (!session) return null;
  return User.findById(session.userId);
}

app.post('/api/register', async (req, res) => {
  const { displayName, email, password } = req.body;
  if (!displayName || !email || !password) {
    return res.status(400).json({ error: 'All fields are required' });
  }
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    return res.status(409).json({ error: 'Email already registered' });
  }
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ displayName, email, passwordHash });

  const token = crypto.randomBytes(32).toString('hex');
  await Session.create({
    tokenHash: hashToken(token),
    userId: user._id,
    expiresAt: new Date(Date.now() + SESSION_TTL_MS),
  });

  res.cookie('session', token, {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: SESSION_TTL_MS,
  });
  res.json({ id: user._id, email: user.email, displayName: user.displayName });
});

app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: (email ?? '').toLowerCase() });
  if (!user || !(await bcrypt.compare(password ?? '', user.passwordHash))) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const token = crypto.randomBytes(32).toString('hex');
  await Session.create({
    tokenHash: hashToken(token),
    userId: user._id,
    expiresAt: new Date(Date.now() + SESSION_TTL_MS),
  });

  res.cookie('session', token, {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: SESSION_TTL_MS,
  });
  res.json({ id: user._id, email: user.email, displayName: user.displayName });
});

app.post('/api/logout', async (req, res) => {
  const token = req.cookies.session;
  if (token) {
    await Session.deleteOne({ tokenHash: hashToken(token) });
  }
  res.clearCookie('session');
  res.json({ ok: true });
});

app.get('/api/me', async (req, res) => {
  const user = await getSessionUser(req);
  if (!user) return res.json(null);
  res.json({ id: user._id, email: user.email, displayName: user.displayName });
});

app.post('/api/matches', async (req, res) => {
  const user = await getSessionUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });

  const {
    goal,
    difficulty,
    result,
    playerScore,
    opponentScore,
    playerMaxTile,
    opponentMaxTile,
  } = req.body;

  const saved = await Match.create({
    userId: user._id,
    goal,
    difficulty,
    result,
    playerScore,
    opponentScore,
    playerMaxTile,
    opponentMaxTile,
  });
  res.status(201).json(saved);
});

app.get('/api/matches', async (req, res) => {
  const user = await getSessionUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });

  const matches = await Match.find({ userId: user._id }).sort({ playedAt: -1 }).lean();
  res.json(matches);
});

app.listen(PORT, () => console.log(`Server listening on http://localhost:${PORT}`));