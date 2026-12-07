const {registerNewUser, validateUser} = require('../repositories/auth.js');
const {getUserChats} = require('../repositories/chats.js');

async function registerUser(req, res){
    const body = req.body;
    if(!body)
        return res.status(400).json({message: "Empty body"});
    const username = typeof body.username === 'string' ? body.username.trim() : body.username;
    const password = body.password;
    if(!username || typeof username != 'string' || username.length > 100)
        return res.status(400).json({message: "Invalid username"});
    if(!password || typeof password != 'string' || password.length > 128)
        return res.status(400).json({message: "Invalid password"});
    try{
        await registerNewUser(username, password);
        res.status(200).json({message: "User registered successfully! Please login."});
    }
    catch(error){
        if (error.number === 2601 || error.number === 2627)
            return res.status(409).json({message: "Username is already taken"});
        res.status(500).json({message: "Unable to register user, please try again"});
    }
}

async function loginUser(req, res) {
    const {username, password} = req.body || {};
    if (typeof username !== 'string' || !username || username.length > 100 ||
        typeof password !== 'string' || !password || password.length > 128) {
        return res.status(400).json({message: 'Invalid username or password'});
    }

    try {
        const user = await validateUser(username, password);
        if (!user) {
            return res.status(401).json({message: 'Invalid username or password'});
        }

        const chats = await getUserChats(user.UserId);

        req.session.regenerate((error) => {
            if (error) {
                return res.status(500).json({message: 'Unable to log in'});
            }
            req.session.userId = user.UserId;
            req.session.save((saveError) => {
                if (saveError) {
                    return res.status(500).json({message: 'Unable to log in'});
                }
                return res.status(200).json({message: 'Logged in successfully', chats});
            });
        });
    } catch (error) {
        return res.status(500).json({message: 'Unable to log in'});
    }
}

function logOutUser(req, res) {
    if (!req.session) {
        return res.status(200).json({message: 'Logged out successfully'});
    }

    req.session.destroy((error) => {
        if (error) {
            return res.status(500).json({message: 'Unable to log out'});
        }
        res.clearCookie('chat.sid');
        return res.status(200).json({message: 'Logged out successfully'});
    });
}

module.exports = {registerUser, loginUser, logOutUser};
