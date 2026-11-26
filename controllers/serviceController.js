import Service from '../models/Service.js';
import SellerProfile from '../models/SellerProfile.js';
import Review from '../models/Review.js';
import { CATEGORIES } from '../config/categories.js';

const slugify = (text) =>
  `${text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')}-${Date.now().toString(36)}`;

export const getCategoriesWithCounts = async (req, res, next) => {
  try {
    const counts = await Service.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(counts.map((c) => [c._id, c.count]));

    const categories = CATEGORIES.map((cat) => ({
      ...cat,
      serviceCount: countMap.get(cat.name) || 0,
    }));

    res.json({ categories });
  } catch (error) {
    next(error);
  }
};

export const getServices = async (req, res, next) => {
  try {
    const {
      q,
      category,
      minPrice,
      maxPrice,
      minRating,
      maxDelivery,
      sellerId,
      sort = 'popular',
      page = 1,
      limit = 12,
    } = req.query;

    const filter = { isActive: true };
    if (category) filter.category = category;
    if (sellerId) filter.seller = sellerId;
    if (minRating) filter.rating = { $gte: Number(minRating) };
    if (maxDelivery) filter.deliveryTime = { $lte: Number(maxDelivery) };
    if (minPrice || maxPrice) {
      filter.startingPrice = {};
      if (minPrice) filter.startingPrice.$gte = Number(minPrice);
      if (maxPrice) filter.startingPrice.$lte = Number(maxPrice);
    }

    if (q) {
      const regex = new RegExp(q.trim(), 'i');
      const matchingSellers = await SellerProfile.find({
        $or: [{ fullName: regex }, { username: regex }, { skills: regex }],
      }).select('_id');
      const sellerProfileIds = matchingSellers.map((s) => s._id);

      filter.$or = [
        { title: regex },
        { description: regex },
        { category: regex },
        { tags: regex },
        { sellerProfile: { $in: sellerProfileIds } },
      ];
    }

    const sortMap = {
      popular: { orderCount: -1, rating: -1 },
      rating: { rating: -1, reviewCount: -1 },
      price_asc: { startingPrice: 1 },
      price_desc: { startingPrice: -1 },
      newest: { createdAt: -1 },
    };

    const pageNum = Math.max(1, Number(page));
    const limitNum = Math.min(50, Math.max(1, Number(limit)));

    const [services, total] = await Promise.all([
      Service.find(filter)
        .sort(sortMap[sort] || sortMap.popular)
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .populate(
          'sellerProfile',
          'sellerId fullName username avatar professionalTitle country rating reviewCount isVerified experienceLevel'
        ),
      Service.countDocuments(filter),
    ]);

    res.json({
      services,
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

export const getSearchSuggestions = async (req, res, next) => {
  try {
    const q = (req.query.q || '').trim();
    if (!q) return res.json({ suggestions: [] });

    const regex = new RegExp(q, 'i');
    const [services, sellers] = await Promise.all([
      Service.find({ isActive: true, $or: [{ title: regex }, { tags: regex }] })
        .select('title category slug')
        .limit(5),
      SellerProfile.find({ $or: [{ fullName: regex }, { skills: regex }] })
        .select('fullName username professionalTitle')
        .limit(4),
    ]);

    res.json({
      suggestions: [
        ...services.map((s) => ({ type: 'service', label: s.title, sub: s.category, id: s._id })),
        ...sellers.map((s) => ({
          type: 'seller',
          label: s.fullName,
          sub: s.professionalTitle,
          username: s.username,
        })),
      ],
    });
  } catch (error) {
    next(error);
  }
};

export const getServiceById = async (req, res, next) => {
  try {
    const service = await Service.findById(req.params.id).populate(
      'sellerProfile',
      'sellerId fullName username avatar professionalTitle bio country languages experienceLevel rating reviewCount completedProjects isVerified availabilityStatus'
    );

    if (!service) {
      return res.status(404).json({ message: 'Service not found' });
    }

    const reviews = await Review.find({ service: service._id })
      .populate('buyer', 'fullName username profileImage country')
      .sort({ createdAt: -1 })
      .limit(20);

    res.json({ service, reviews });
  } catch (error) {
    next(error);
  }
};

export const getMyServices = async (req, res, next) => {
  try {
    const services = await Service.find({ seller: req.user._id }).sort({ createdAt: -1 });
    res.json({ services });
  } catch (error) {
    next(error);
  }
};

export const createService = async (req, res, next) => {
  try {
    const sellerProfile = await SellerProfile.findOne({ user: req.user._id });
    if (!sellerProfile) {
      return res.status(400).json({ message: 'Please complete your seller profile first' });
    }

    const { title, description, category, images, packages, requirements, tags, revisionPolicy } =
      req.body;

    if (!title || !description || !category || !packages?.basic || !packages?.standard || !packages?.premium) {
      return res.status(400).json({ message: 'Title, description, category, and all 3 packages are required' });
    }

    const startingPrice = Number(packages.basic.price);
    const deliveryTime = Number(packages.basic.deliveryTime);

    const service = await Service.create({
      seller: req.user._id,
      sellerProfile: sellerProfile._id,
      title: title.trim(),
      slug: slugify(title),
      description,
      category,
      images: Array.isArray(images) ? images : [],
      startingPrice,
      deliveryTime,
      revisionPolicy: revisionPolicy || 'Revisions included per package tier.',
      packages,
      requirements: Array.isArray(requirements) ? requirements : [],
      tags: Array.isArray(tags) ? tags : [],
      isSampleData: false,
    });

    res.status(201).json({ message: 'Service created', service });
  } catch (error) {
    next(error);
  }
};

export const updateService = async (req, res, next) => {
  try {
    const service = await Service.findById(req.params.id);
    if (!service) {
      return res.status(404).json({ message: 'Service not found' });
    }

    if (service.seller.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to edit this service' });
    }

    const allowedFields = [
      'title',
      'description',
      'category',
      'images',
      'packages',
      'requirements',
      'tags',
      'revisionPolicy',
      'isActive',
    ];
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        service[field] = req.body[field];
      }
    }

    if (req.body.packages?.basic) {
      service.startingPrice = Number(req.body.packages.basic.price);
      service.deliveryTime = Number(req.body.packages.basic.deliveryTime);
    }

    await service.save();
    res.json({ message: 'Service updated', service });
  } catch (error) {
    next(error);
  }
};

export const deleteService = async (req, res, next) => {
  try {
    const service = await Service.findById(req.params.id);
    if (!service) {
      return res.status(404).json({ message: 'Service not found' });
    }

    if (service.seller.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to delete this service' });
    }

    await service.deleteOne();
    res.json({ message: 'Service deleted' });
  } catch (error) {
    next(error);
  }
};
