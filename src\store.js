import { DatabaseSync } from 'node:sqlite';
export class Store {
  constructor(path) { this.db = new DatabaseSync(path); this.db.exec(`PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS conversations (sender TEXT PRIMARY KEY, state TEXT NOT NULL DEFAULT 'bot', language TEXT NOT NULL DEFAULT 'tg'); CREATE TABLE IF NOT EXISTS leads (id INTEGER PRIMARY KEY, sender TEXT NOT NULL, details TEXT NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP); CREATE TABLE IF NOT EXISTS messages (mid TEXT PRIMARY KEY, status TEXT NOT NULL);`); }
  get(sender) { return this.db.prepare('SELECT * FROM conversations WHERE sender=?').get(sender) || {sender,state:'bot',language:'tg'}; }
  set(sender,state,language) { this.db.prepare('INSERT INTO conversations(sender,state,language) VALUES(?,?,?) ON CONFLICT(sender) DO UPDATE SET state=excluded.state,language=excluded.language').run(sender,state,language); }
  lead(sender,details) { this.db.prepare('INSERT INTO leads(sender,details) VALUES(?,?)').run(sender,details); }
  claim(mid) { return this.db.prepare('INSERT OR IGNORE INTO messages(mid,status) VALUES (?,?)').run(mid,'processing').changes === 1; }
  done(mid) { this.db.prepare('UPDATE messages SET status=? WHERE mid=?').run('done',mid); }
  release(mid) { this.db.prepare('DELETE FROM messages WHERE mid=? AND status=?').run(mid,'processing'); }
  leads() { return this.db.prepare('SELECT * FROM leads ORDER BY id DESC LIMIT 100').all(); }
  handoffs() { return this.db.prepare("SELECT * FROM conversations WHERE state='human'").all(); }
  close() { this.db.close(); }
}
