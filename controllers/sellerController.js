import SellerProfile from '../models/SellerProfile.js';
import Service from '../models/Service.js';
import User from '../models/User.js';

export const getSellers = async (req, res, next) => {
  try {
    const {
      q,
      category,
      country,
      experienceLevel,
      availability,
      minRate,
      maxRate,
      minRating,
      sort = 'rating',
      page = 1,
      limit = 12,
    } = req.query;

    const filter = {};
    if (category) filter.skillCategory = category;
    if (country) filter.country = new RegExp(country, 'i');
    if (experienceLevel) filter.experienceLevel = experienceLevel;
    if (availability) filter.availabilityStatus = availability;
    if (minRating) filter.rating = { $gte: Number(minRating) };
    if (minRate || maxRate) {
      filter.hourlyRate = {};
      if (minRate) filter.hourlyRate.$gte = Number(minRate);
      if (maxRate) filter.hourlyRate.$lte = Number(maxRate);
    }

    if (q) {
      const regex = new RegExp(q.trim(), 'i');
      filter.$or = [
        { fullName: regex },
        { username: regex },
        { professionalTitle: regex },
        { skillCategory: regex },
        { skills: regex },
        { country: regex },
      ];
    }

    const sortMap = {
      rating: { rating: -1, completedProjects: -1 },
      rate_asc: { hourlyRate: 1 },
      rate_desc: { hourlyRate: -1 },
      projects: { completedProjects: -1 },
      newest: { createdAt: -1 },
    };

    const pageNum = Math.max(1, Number(page));
    const limitNum = Math.min(50, Math.max(1, Number(limit)));

    const [sellers, total] = await Promise.all([
      SellerProfile.find(filter)
        .sort(sortMap[sort] || sortMap.rating)
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .populate('user', 'isOnline lastSeen'),
      SellerProfile.countDocuments(filter),
    ]);

    res.json({
      sellers,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getSellerByUsername = async (req, res, next) => {
  try {
    const seller = await SellerProfile.findOne({
      $or: [{ username: req.params.identifier.toLowerCase() }, { sellerId: req.params.identifier }],
    }).populate('user', 'isOnline lastSeen createdAt');

    if (!seller) {
      return res.status(404).json({ message: 'Seller profile not found' });
    }

    const services = await Service.find({ seller: seller.user._id, isActive: true });

    res.json({ seller, services });
  } catch (error) {
    next(error);
  }
};

export const getMySellerProfile = async (req, res, next) => {
  try {
    const profile = await SellerProfile.findOne({ user: req.user._id });
    if (!profile) {
      return res.status(404).json({ message: 'Seller profile not found' });
    }
    res.json({ seller: profile });
  } catch (error) {
    next(error);
  }
};

export const upsertSellerProfile = async (req, res, next) => {
  try {
    const {
      professionalTitle,
      skillCategory,
      skills,
      bio,
      country,
      languages,
      experienceLevel,
      hourlyRate,
      availabilityStatus,
      portfolioItems,
    } = req.body;

    let profile = await SellerProfile.findOne({ user: req.user._id });

    if (!profile) {
      const count = await SellerProfile.countDocuments();
      const sellerId = `SC-${String(count + 101).padStart(3, '0')}`;
      profile = await SellerProfile.create({
        user: req.user._id,
        sellerId,
        fullName: req.user.fullName,
        username: req.user.username,
        avatar: req.user.profileImage,
        professionalTitle: professionalTitle || 'Freelance Specialist',
        skillCategory: skillCategory || 'Web Development',
        skills: Array.isArray(skills) ? skills : [],
        bio: bio || req.user.bio || 'Skilled professional on Skill Connect.',
        country: country || req.user.country || 'Global',
        languages: Array.isArray(languages) ? languages : ['English'],
        experienceLevel: experienceLevel || 'Intermediate',
        hourlyRate: Number(hourlyRate) || 30,
        availabilityStatus: availabilityStatus || 'Available',
        portfolioItems: Array.isArray(portfolioItems) ? portfolioItems : [],
        isSampleData: false,
      });

      if (req.user.role === 'buyer') {
        await User.findByIdAndUpdate(req.user._id, { role: 'both' });
      }
    } else {
      if (professionalTitle) profile.professionalTitle = professionalTitle;
      if (skillCategory) profile.skillCategory = skillCategory;
      if (skills) profile.skills = Array.isArray(skills) ? skills : profile.skills;
      if (bio !== undefined) profile.bio = bio;
      if (country) profile.country = country;
      if (languages) profile.languages = Array.isArray(languages) ? languages : profile.languages;
      if (experienceLevel) profile.experienceLevel = experienceLevel;
      if (hourlyRate) profile.hourlyRate = Number(hourlyRate);
      if (availabilityStatus) profile.availabilityStatus = availabilityStatus;
      if (portfolioItems) profile.portfolioItems = portfolioItems;
      await profile.save();
    }

    res.json({ message: 'Seller profile saved', seller: profile });
  } catch (error) {
    next(error);
  }
};
