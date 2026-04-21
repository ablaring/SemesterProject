const express = require('express');
const Database = require('better-sqlite3');

const app = express();
const db = new Database('data.db');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cardName TEXT,
    cardNumber TEXT,
    expiry TEXT,
    cvv TEXT,
    billingZip TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static('public'));

// Reçoit le formulaire
app.post('/submit', (req, res) => {
  console.log('req.body reçu:', req.body);  // 👈 ajoute ça
  const { cardName, cardNumber, expiry, cvv, billingZip } = req.body;
  
  try {
    const stmt = db.prepare('INSERT INTO users (cardName, cardNumber, expiry, cvv, billingZip) VALUES (?, ?, ?, ?, ?)');
    const result = stmt.run(cardName, cardNumber, expiry, cvv, billingZip);
    console.log(`Nouvel enregistrement inséré, id: ${result.lastInsertRowid}`);
    res.send(`Sauvegardé ! <a href="/users">Voir les données</a>`);
  } catch (err) {
    console.error(err);
    res.status(500).send('Erreur serveur');
  }
});

// Voir les données sous forme de tableau HTML
app.get('/users', (req, res) => {
  const users = db.prepare('SELECT * FROM users ORDER BY created_at DESC').all();
  
  let html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Données</title>
      <style>
        body { font-family: sans-serif; padding: 20px; }
        table { border-collapse: collapse; width: 100%; }
        th, td { border: 1px solid #ccc; padding: 8px; text-align: left; }
        th { background: #f0f0f0; }
      </style>
    </head>
    <body>
      <h1>Données (${users.length})</h1>
      <a href="/">← Retour au formulaire</a>
      <table>
        <tr><th>ID</th><th>dd</th><th>ss</th><th>xx</th><th>cc</th><th>ccx</th><th>Date</th></tr>
  `;
  
  users.forEach(u => {
    html += `<tr><td>${u.id}</td><td>${u.cardName}</td><td>${u.cardNumber}</td><td>${u.expiry}</td><td>${u.cvv}</td><td>${u.billingZip}</td><td>${u.created_at}</td></tr>`;
  });
  
  html += '</table></body></html>';
  res.send(html);
});

// Aussi disponible en JSON si besoin
app.get('/users.json', (req, res) => {
  const users = db.prepare('SELECT * FROM users').all();
  res.json(users);
});

app.listen(3000, () => {
  console.log('Serveur démarré sur http://localhost:3000');
  console.log('Voir les données : http://localhost:3000/users');
});