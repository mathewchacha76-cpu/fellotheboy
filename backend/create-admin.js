const readline = require('readline');
const { db, hashPw } = require('./db');

const terminal = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
});

terminal.question('Username: ', (username) => {
    terminal.question(
        'Password (10+ characters, typing is hidden): ',
        (password) => {
            console.log();

            if (!username.trim() || password.length < 10) {
                console.log(
                    'Not created: need a username and 10+ characters.',
                );
            } else {
                db.prepare(`
                    INSERT INTO admins(username, hash)
                    VALUES(?, ?)
                    ON CONFLICT(username)
                    DO UPDATE SET hash = excluded.hash
                `).run(username.trim(), hashPw(password));
                console.log('Admin saved.');
            }

            terminal.close();
        },
    );

    terminal._writeToOutput = () => {};
});
