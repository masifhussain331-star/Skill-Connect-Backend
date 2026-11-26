import crypto from 'crypto';
import validator from 'validator';
import User from '../models/User.js';
import SellerProfile from '../models/SellerProfile.js';
import { generateJWT, generateRandomToken } from '../utils/token.js';

const sanitizeUser = (user) => ({
  _id: user._id,
  fullName: user.fullName,
  username: user.username,
  email: user.email,
  country: user.country,
  profileImage: user.profileImage,
  role: user.role,
  bio: user.bio,
  isEmailVerified: user.isEmailVerified,
  favorites: user.favorites,
  isOnline: user.isOnline,
  createdAt: user.createdAt,
});

export const register = async (req, res, next) => {
  try {
    const { fullName, username, email, password, confirmPassword, country, role, profileImage } =
      req.body;

    if (!fullName || !username || !email || !password) {
      return res.status(400).json({ message: 'All required fields must be provided' });
    }
    if (!validator.isEmail(email)) {
      return res.status(400).json({ message: 'Please provide a valid email address' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }
    if (confirmPassword !== undefined && password !== confirmPassword) {
      return res.status(400).json({ message: 'Passwords do not match' });
    }

    const allowedRegisterRoles = ['buyer', 'seller', 'both'];
    const assignedRole = allowedRegisterRoles.includes(role) ? role : 'buyer';

    const existing = await User.findOne({
      $or: [{ email: email.toLowerCase() }, { username: username.toLowerCase() }],
    });
    if (existing) {
      return res.status(409).json({ message: 'Email or username is already registered' });
    }

    const { raw: verifyToken, hashed: verifyTokenHash } = generateRandomToken();

    const user = await User.create({
      fullName: fullName.trim(),
      username: username.trim().toLowerCase(),
      email: email.trim().toLowerCase(),
      password,
      country: country?.trim() || 'Global',
      role: assignedRole,
      profileImage: profileImage || '',
      emailVerificationToken: verifyTokenHash,
    });

    if (assignedRole === 'seller' || assignedRole === 'both') {
      const count = await SellerProfile.countDocuments();
      const sellerId = `SC-${String(count + 101).padStart(3, '0')}`;
      await SellerProfile.create({
        user: user._id,
        sellerId,
        fullName: user.fullName,
        username: user.username,
        avatar: user.profileImage,
        professionalTitle: 'Freelance Professional',
        skillCategory: 'Web Development',
        skills: ['Consultation'],
        bio: `Professional freelancer on Skill Connect from ${user.country}.`,
        country: user.country,
        hourlyRate: 25,
        isSampleData: false,
      });
    }

    const token = generateJWT(user._id);

    res.status(201).json({
      message: 'Registration successful. Please verify your email.',
      token,
      user: sanitizeUser(user),
      ...(process.env.NODE_ENV !== 'production' && { verificationToken: verifyToken }),
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (user.isSuspended) {
      return res.status(403).json({ message: 'Your account has been suspended' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    user.isOnline = true;
    user.lastSeen = new Date();
    await user.save({ validateBeforeSave: false });

    const token = generateJWT(user._id);

    res.json({
      message: 'Login successful',
      token,
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

export const logout = async (req, res, next) => {
  try {
    if (req.user) {
      await User.findByIdAndUpdate(req.user._id, {
        isOnline: false,
        lastSeen: new Date(),
      });
    }
    res.json({ message: 'Logged out successfully' });
  } catch (error) {
    next(error);
  }
};

export const getMe = async (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
};

export const updateProfile = async (req, res, next) => {
  try {
    const { fullName, country, bio, profileImage } = req.body;
    const updates = {};
    if (fullName) updates.fullName = fullName.trim();
    if (country) updates.country = country.trim();
    if (bio !== undefined) updates.bio = bio;
    if (profileImage !== undefined) updates.profileImage = profileImage;

    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    });

    res.json({ message: 'Profile updated', user: sanitizeUser(user) });
  } catch (error) {
    next(error);
  }
};

export const verifyEmail = async (req, res, next) => {
  try {
    const { token } = req.params;
    const hashed = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({ emailVerificationToken: hashed });
    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired verification token' });
    }

    user.isEmailVerified = true;
    user.emailVerificationToken = undefined;
    await user.save({ validateBeforeSave: false });

    res.json({ message: 'Email verified successfully' });
  } catch (error) {
    next(error);
  }
};

export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) {
      return res.json({
        message: 'If an account exists for that email, reset instructions have been generated.',
      });
    }

    const { raw, hashed } = generateRandomToken();
    user.resetPasswordToken = hashed;
    user.resetPasswordExpire = new Date(Date.now() + 30 * 60 * 1000);
    await user.save({ validateBeforeSave: false });

    res.json({
      message: 'Password reset instructions generated.',
      ...(process.env.NODE_ENV !== 'production' && { resetToken: raw }),
    });
  } catch (error) {
    next(error);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    const { token } = req.params;
    const { password, confirmPassword } = req.body;

    if (!password || password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }
    if (confirmPassword !== undefined && password !== confirmPassword) {
      return res.status(400).json({ message: 'Passwords do not match' });
    }

    const hashed = crypto.createHash('sha256').update(token).digest('hex');
    const user = await User.findOne({
      resetPasswordToken: hashed,
      resetPasswordExpire: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired reset token' });
    }

    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    res.json({ message: 'Password has been reset successfully. You can now log in.' });
  } catch (error) {
    next(error);
  }
};

export const toggleFavorite = async (req, res, next) => {
  try {
    const { serviceId } = req.params;
    const user = await User.findById(req.user._id);
    const exists = user.favorites.some((id) => id.toString() === serviceId);

    if (exists) {
      user.favorites = user.favorites.filter((id) => id.toString() !== serviceId);
    } else {
      user.favorites.push(serviceId);
    }
    await user.save({ validateBeforeSave: false });

    res.json({
      favorites: user.favorites,
      isFavorite: !exists,
    });
  } catch (error) {
    next(error);
  }
};

export const getFavorites = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).populate({
      path: 'favorites',
      populate: { path: 'sellerProfile', select: 'fullName username avatar rating country isVerified' },
    });
    res.json({ favorites: user?.favorites || [] });
  } catch (error) {
    next(error);
  }
};
