const express = require('express');
const mongoose = require('mongoose');
const Order = require('../models/Order');
const Produce = require('../models/Produce');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();
const deliveryStatuses = ['Pending', 'Processing', 'Dispatched', 'Delivered'];

function calculateDistanceKm([lng1, lat1], [lng2, lat2]) {
  const toRadians = (degrees) => degrees * Math.PI / 180;
  const latitudeDifference = toRadians(lat2 - lat1);
  const longitudeDifference = toRadians(lng2 - lng1);
  const haversine = Math.min(1, Math.sin(latitudeDifference / 2) ** 2
    + Math.cos(toRadians(lat1))
    * Math.cos(toRadians(lat2))
    * Math.sin(longitudeDifference / 2) ** 2);
  const distance = 6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
  return Math.round(distance * 10) / 10;
}

function validCoordinates(coordinates) {
  return Array.isArray(coordinates)
    && coordinates.length === 2
    && coordinates.every((coordinate) => typeof coordinate === 'number' && Number.isFinite(coordinate))
    && coordinates[0] >= -180
    && coordinates[0] <= 180
    && coordinates[1] >= -90
    && coordinates[1] <= 90;
}

router.use(protect);

router.post('/', async (req, res, next) => {
  if (req.user.role !== 'buyer') {
    return res.status(403).json({ message: 'Only buyers can place orders.' });
  }

  const { listingId, quantityKg } = req.body || {};
  if (!mongoose.isValidObjectId(listingId)) {
    return res.status(400).json({ message: 'A valid listingId is required.' });
  }
  if (typeof quantityKg !== 'number' || !Number.isFinite(quantityKg) || quantityKg <= 0) {
    return res.status(400).json({ message: 'quantityKg must be a positive number.' });
  }

  try {
    const buyerCoordinates = req.body.buyerCoordinates ?? req.user.location?.coordinates ?? [90.4125, 23.8103];
    if (!validCoordinates(buyerCoordinates)) {
      return res.status(400).json({ message: 'Buyer coordinates must be [longitude, latitude].' });
    }

    const listing = await Produce.findOneAndUpdate(
      { _id: listingId, quantityKg: { $gte: quantityKg } },
      { $inc: { quantityKg: -quantityKg } },
      { returnDocument: 'after' }
    );

    if (!listing) {
      const listingExists = await Produce.exists({ _id: listingId });
      return listingExists
        ? res.status(409).json({ message: 'Not enough stock is available for this order.' })
        : res.status(404).json({ message: 'Listing not found.' });
    }

    try {
      const order = await Order.create({
        listingId: listing._id,
        cropType: listing.cropType,
        quantityKg,
        pricePerKg: listing.pricePerKg,
        totalPrice: Number((quantityKg * listing.pricePerKg).toFixed(2)),
        farmerId: listing.farmerId,
        farmerName: listing.farmerName,
        farmDistrict: listing.district,
        farmCoordinates: listing.location.coordinates,
        buyerId: req.user._id.toString(),
        buyerName: req.user.name,
        buyerShopName: req.user.retailShopName,
        buyerAddress: req.user.retailAddress,
        buyerCoordinates,
        distanceKm: calculateDistanceKm(listing.location.coordinates, buyerCoordinates),
        deliveryStatus: 'Pending'
      });

      return res.status(201).json(order);
    } catch (error) {
      await Produce.updateOne({ _id: listing._id }, { $inc: { quantityKg } });
      return next(error);
    }
  } catch (error) {
    return next(error);
  }
});

router.get('/my-orders', async (req, res, next) => {
  if (!['buyer', 'farmer'].includes(req.user.role)) {
    return res.status(403).json({ message: 'Only buyers and farmers can view their orders.' });
  }

  try {
    const ownerField = req.user.role === 'buyer' ? 'buyerId' : 'farmerId';
    const orders = await Order.find({ [ownerField]: req.user._id.toString() }).sort({ createdAt: -1 });
    return res.status(200).json(orders);
  } catch (error) {
    return next(error);
  }
});

router.put('/:id/status', async (req, res, next) => {
  const { deliveryStatus } = req.body || {};
  if (!deliveryStatuses.includes(deliveryStatus)) {
    return res.status(400).json({ message: 'Invalid delivery status.' });
  }
  if (!['farmer', 'admin'].includes(req.user.role)) {
    return res.status(403).json({ message: 'Only the listing farmer or an Admin can update delivery status.' });
  }
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid order ID.' });
  }

  try {
    const ownerFilter = req.user.role === 'farmer'
      ? { farmerId: req.user._id.toString() }
      : {};
    const existingOrder = await Order.findOne({ _id: req.params.id, ...ownerFilter });
    if (!existingOrder) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    if (req.user.role === 'farmer') {
      const currentIndex = deliveryStatuses.indexOf(existingOrder.deliveryStatus);
      if (deliveryStatuses.indexOf(deliveryStatus) !== currentIndex + 1) {
        return res.status(400).json({ message: 'Delivery status must advance one step at a time.' });
      }
    }

    const updatedOrder = await Order.findOneAndUpdate(
      { _id: existingOrder._id, deliveryStatus: existingOrder.deliveryStatus, ...ownerFilter },
      { deliveryStatus },
      { returnDocument: 'after', runValidators: true }
    );
    if (!updatedOrder) {
      return res.status(409).json({ message: 'Order status changed. Refresh and try again.' });
    }

    return res.status(200).json(updatedOrder);
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
module.exports.calculateDistanceKm = calculateDistanceKm;
