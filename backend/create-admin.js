const readline = require('readline');
const { db, hashPw } = require('./db');

const terminal = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
});

async function createAdmin() {
    try {
        const username = await new Promise((resolve) => {
            terminal.question('Username: ', resolve);
        });

        terminal._writeToOutput = () => {};

        const password = await new Promise((resolve) => {
            terminal.question(
                'Password (10+ characters, typing is hidden): ',
                resolve,
            );
        });

        terminal._writeToOutput = terminal.output.write.bind(
            terminal.output,
        );

        console.log();

        if (!username.trim() || password.length < 10) {
            console.log(
                'Not created: need a username and 10+ characters.',
            );
            return;
        }

        await db.query(
            `INSERT INTO admins(username, hash)
             VALUES($1, $2)
             ON CONFLICT(username)
             DO UPDATE SET hash = EXCLUDED.hash`,
            [username.trim(), hashPw(password)],
        );

        console.log('Admin saved successfully.');

    } catch (error) {
        console.error('Admin creation failed:', error.message);
    } finally {
        terminal.close();
        await db.end();
    }
}

createAdmin();