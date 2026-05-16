const express = require('express');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');
const jwt = require('jsonwebtoken');

const DATA_DIR = path.join(__dirname, 'data');
const MEMBERS_FILE = path.join(DATA_DIR, 'members.json');
const ANN_FILE = path.join(DATA_DIR, 'announcements.json');
const ACT_FILE = path.join(DATA_DIR, 'activities.json');

function readJSON(file, fallback){ try { return JSON.parse(fs.readFileSync(file)); } catch(e){ return fallback; } }
function writeJSON(file, d){ fs.writeFileSync(file, JSON.stringify(d, null, 2)); }

const app = express();
app.use(bodyParser.json());
app.use((req,res,next)=>{ res.setHeader('Access-Control-Allow-Origin','*'); res.setHeader('Access-Control-Allow-Headers','Content-Type,Authorization'); next(); });

const ADMIN_USER = process.env.ADMIN_USER || 'admin';
const ADMIN_PWD  = process.env.ADMIN_PWD  || 'changeme';
const ADMIN_JWT_SECRET = process.env.ADMIN_JWT_SECRET || 'replace_this_secret';
const MEMBER_JWT_SECRET = process.env.MEMBER_JWT_SECRET || 'member_secret';

// ensure data files
if(!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR);
if(!fs.existsSync(MEMBERS_FILE)) writeJSON(MEMBERS_FILE, { members: [] });
if(!fs.existsSync(ANN_FILE)) writeJSON(ANN_FILE, { announcements: [] });
if(!fs.existsSync(ACT_FILE)) writeJSON(ACT_FILE, { activities: [] });

// Helpers
function makeMemberJWT(openid, memberId){ return jwt.sign({ openid, id: memberId }, MEMBER_JWT_SECRET, { expiresIn: '30d' }); }
function makeAdminJWT(){ return jwt.sign({ role: 'admin' }, ADMIN_JWT_SECRET, { expiresIn: '12h' }); }
function verifyAdmin(req, res, next){ const auth = req.headers.authorization; if(!auth) return res.status(401).json({ error: 'missing token' }); const token = auth.split(' ')[1]; try{ const payload = jwt.verify(token, ADMIN_JWT_SECRET); if(payload.role==='admin') return next(); }catch(e){} return res.status(403).json({ error: 'forbidden' }); }

// Auth: simulate exchange of wx code for openid
app.post('/api/auth/login', (req, res) => {
  const { code } = req.body;
  if(!code) return res.status(400).json({ error: 'missing code' });
  const openid = 'wx_' + code; // stub: replace with real WeChat server call
  const db = readJSON(MEMBERS_FILE, { members: [] });
  let member = db.members.find(m => m.openid === openid);
  if(!member){
    member = { id: 'm' + (db.members.length+1), openid, nickname: '', phone: '', status: 'pending', createdAt: Date.now() };
    db.members.push(member);
    writeJSON(MEMBERS_FILE, db);
  }
  const token = makeMemberJWT(openid, member.id);
  res.json({ member, token });
});

// Admin login (returns JWT)
app.post('/api/admin/login', (req, res) => {
  const { username, password } = req.body;
  if(username===ADMIN_USER && password===ADMIN_PWD){
    const token = makeAdminJWT();
    return res.json({ token });
  }
  res.status(401).json({ error: 'invalid credentials' });
});

// Members API
app.get('/api/members', (req, res) => { const db = readJSON(MEMBERS_FILE, { members: [] }); res.json(db.members); });
app.get('/api/members/:id', (req, res) => { const db = readJSON(MEMBERS_FILE, { members: [] }); const m = db.members.find(x => x.id === req.params.id); if(!m) return res.status(404).json({ error: 'not found' }); res.json(m); });
app.post('/api/members', (req, res) => { const { openid, nickname, phone } = req.body; if(!openid) return res.status(400).json({ error: 'missing openid' }); const db = readJSON(MEMBERS_FILE, { members: [] }); const member = { id: 'm' + (db.members.length+1), openid, nickname: nickname||'', phone: phone||'', status: 'pending', createdAt: Date.now() }; db.members.push(member); writeJSON(MEMBERS_FILE, db); res.status(201).json(member); });
// Approve member (admin only)
app.put('/api/members/:id/approve', verifyAdmin, (req, res) => { const db = readJSON(MEMBERS_FILE, { members: [] }); const m = db.members.find(x => x.id === req.params.id); if(!m) return res.status(404).json({ error: 'not found' }); m.status = 'active'; writeJSON(MEMBERS_FILE, db); res.json(m); });

// Announcements
app.get('/api/announcements', (req, res) => { const db = readJSON(ANN_FILE, { announcements: [] }); res.json(db.announcements); });
app.post('/api/announcements', verifyAdmin, (req, res) => { const { title, content } = req.body; if(!title) return res.status(400).json({ error: 'missing title' }); const db = readJSON(ANN_FILE, { announcements: [] }); const a = { id: 'a' + (db.announcements.length+1), title, content: content||'', createdAt: Date.now() }; db.announcements.push(a); writeJSON(ANN_FILE, db); res.status(201).json(a); });

// Activities
app.get('/api/activities', (req, res) => { const db = readJSON(ACT_FILE, { activities: [] }); res.json(db.activities); });
app.post('/api/activities', verifyAdmin, (req, res) => { const { title, desc, date } = req.body; if(!title) return res.status(400).json({ error: 'missing title' }); const db = readJSON(ACT_FILE, { activities: [] }); const act = { id: 'act' + (db.activities.length+1), title, desc: desc||'', date: date||'', createdAt: Date.now() }; db.activities.push(act); writeJSON(ACT_FILE, db); res.status(201).json(act); });

// Signup to activity
app.post('/api/activities/:id/signup', (req, res) => { const { name, phone } = req.body; if(!name||!phone) return res.status(400).json({ error: 'missing fields' }); const db = readJSON(ACT_FILE, { activities: [] }); const act = db.activities.find(a=>a.id===req.params.id); if(!act) return res.status(404).json({ error: 'activity not found' }); act.signups = act.signups||[]; act.signups.push({ id: 's' + (act.signups.length+1), name, phone, createdAt: Date.now() }); writeJSON(ACT_FILE, db); res.json({ ok: true }); });

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Server running on port', PORT));
