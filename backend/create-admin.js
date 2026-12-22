const rl=require('readline').createInterface({input:process.stdin,output:process.stdout});
const {db,hashPw}=require('./db');
rl.question('Username: ',u=>{rl.question('Password (10+ characters, typing is hidden): ',p=>{
 console.log();if(!u.trim()||p.length<10)console.log('Not created: need a username and 10+ characters.');
 else{db.prepare('INSERT INTO admins(username,hash) VALUES(?,?) ON CONFLICT(username) DO UPDATE SET hash=excluded.hash').run(u.trim(),hashPw(p));console.log('Admin saved.');}
 rl.close();});rl._writeToOutput=()=>{};});
