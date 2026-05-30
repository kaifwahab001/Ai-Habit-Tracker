import jwt from 'jsonwebtoken'
import User from '../models/User.js'


export const protect = async (req, res, next) => {
    try {
        let token;
        if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
            token = req.headers.authorization.split(" ")[1]
        }

        if (!token) {
            res.status(401).json({ mesaage: 'Not Authorized, no token!' });
        }
        
        const decode = jwt.verify(token, process.env.JWT_SECRET)
        const user = await User.findById(decode.id)
        if(!user){
            res.status(401).json({message : 'User no longer exist.'})
        }
        req.user = user;
        next()
    } catch (error) {
        return res.status(401).json({message : 'Not authorized, token invalid'})
    }
}