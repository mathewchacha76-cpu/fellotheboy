const {DatabaseSync}=require('node:sqlite'),crypto=require('crypto'),path=require('path'),fs=require('fs');
const db=new DatabaseSync(process.env.DB_PATH||path.join(__dirname,'fello.db'));
db.exec(`CREATE TABLE IF NOT EXISTS admins(id INTEGER PRIMARY KEY,username TEXT UNIQUE,hash TEXT);
CREATE TABLE IF NOT EXISTS categories(name TEXT PRIMARY KEY);
CREATE TABLE IF NOT EXISTS products(id INTEGER PRIMARY KEY,name TEXT NOT NULL,category TEXT NOT NULL,description TEXT,available INTEGER DEFAULT 1,image TEXT,price REAL);
CREATE TABLE IF NOT EXISTS history(id INTEGER PRIMARY KEY,product TEXT,old REAL,new REAL,at TEXT,admin TEXT);
CREATE TABLE IF NOT EXISTS messages(id INTEGER PRIMARY KEY,name TEXT,contact TEXT,message TEXT,at TEXT);
CREATE TABLE IF NOT EXISTS settings(k TEXT PRIMARY KEY,v TEXT);`);
if(!db.prepare('SELECT 1 FROM categories').get()){
 for(const c of ['Engine Parts','Brake System','Electrical Parts','Tyres and Tubes','Transmission','Accessories','Lubricants','Other Spare Parts'])db.prepare('INSERT INTO categories VALUES(?)').run(c);
 const seed={'Tyres and Tubes':['Motorcycle Tyres','Inner Tubes'],'Brake System':['Brake Pads','Brake Shoes'],'Transmission':['Motorcycle Chains','Sprockets','Clutch Plates'],'Engine Parts':['Spark Plugs','Air Filters'],'Lubricants':['Engine Oil'],'Other Spare Parts':['Motorcycle Cables','Bearings'],'Accessories':['Side Mirrors'],'Electrical Parts':['Headlights','Indicators','Motorcycle Batteries']};
 for(const[c,list]of Object.entries(seed))for(const n of list){const f=n.toLowerCase().replace(/\W+/g,'-')+'.svg';
  fs.writeFileSync(path.join(__dirname,'../assets/images/products',f),`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#e8e8e6"/><circle cx="200" cy="125" r="60" fill="none" stroke="#222" stroke-width="18" stroke-dasharray="24 7"/><circle cx="200" cy="125" r="18" fill="#d7261e"/><text x="200" y="240" text-anchor="middle" font-family="sans-serif" font-size="24">${n}</text></svg>`);
  db.prepare('INSERT INTO products(name,category,description,image) VALUES(?,?,?,?)').run(n,c,`Ask us which ${n.toLowerCase()} fit your motorcycle model.`,f);}
}
const hashPw=(p,s=crypto.randomBytes(16).toString('hex'))=>s+':'+crypto.scryptSync(p,s,64).toString('hex');
const checkPw=(p,h)=>crypto.timingSafeEqual(Buffer.from(hashPw(p,h.split(':')[0])),Buffer.from(h));
module.exports={db,hashPw,checkPw};
