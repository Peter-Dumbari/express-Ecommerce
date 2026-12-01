import asyncHandler from "express-async-handler";
import { WishList } from "../models/wishlist.js";
import { Product } from "../models/product.js";
import crypto from "crypto";

export const addToWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.body;

  if (!productId) {
    return res.status(400).json({ message: "Product ID is required" });
  }

  // Optional: check if product exists
  const productExists = await Product.findById(productId);
  if (!productExists) {
    return res.status(404).json({ message: "Product not found" });
  }

  // Find user's wishlist
  let wishlist;
  if (req.user) {
    const userID = req.user._id;
    wishlist = await WishList.findOne({ user: req.user._id });

    // If wishlist does not exist, create one
    if (!wishlist) {
      wishlist = await WishList.create({
        user: req.user._id,
        products: [{ product: productId }],
      });

      return res.status(201).json({
        success: true,
        message: "Product added to wishlist",
        wishlist,
      });
    }
  } else {
    let guestId = req.cookies.guestId;
    if (!guestId) {
      guestId = crypto.randomUUID();

      res.cookie("guestId", guestId, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
      });
    }
    wishlist = await WishList.findOne({ guestId });

    // If wishlist does not exist, create one
    if (!wishlist) {
      wishlist = await WishList.create({
        guestId,
        products: [{ product: productId }],
      });

      return res.status(201).json({
        success: true,
        message: "Product added to wishlist",
        wishlist,
      });
    }
  }

  // Check if product already exists in wishlist
  const alreadyExists = wishlist.products.some(
    (item) => item.product.toString() === productId,
  );

  if (alreadyExists) {
    return res.status(400).json({
      message: "Product already in wishlist",
    });
  }

  // Add product to wishlist
  wishlist.products.push({ product: productId });
  await wishlist.save();

  return res.status(200).json({
    success: true,
    message: "Product added to wishlist",
    wishlist,
  });
});

export const getWishlist = asyncHandler(async (req, res) => {
  let wishlist;
  try {
    if (req.user) {
      wishlist = await WishList.findOne({ user: req.user._id }).populate(
        "products.product",
      );
    } else {
      const guestId = req.cookies.guestId;
      if (!guestId) {
        return res.json({ items: [] });
      }
      wishlist = await WishList.findOne({
        guestId,
      }).populate("products.product");
    }
  } catch (error) {
    console.log("error", error);
    return res.status(500).json({
      message: "Server error",
    });
  }

  // const wishlist = await WishList.findOne({ user: req.user._id }).populate(
  //   "products.product",
  // );

  if (!wishlist) {
    return res.status(200).json({
      count: 0,
      items: [],
    });
  }

  return res.status(200).json({
    count: wishlist.products.length,
    items: wishlist.products,
  });
});

export const removeFromWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.params;

  let wishlist;

  if (req.user) {
    wishlist = await WishList.findOneAndUpdate(
      { user: req.user._id },
      { $pull: { products: { product: productId } } },
      { new: true },
    );
  } else {
    const guestId = req.cookies.guestId;

    if (!guestId) {
      return res.status(400).json({
        success: false,
        message: "Guest ID not found",
      });
    }

    wishlist = await WishList.findOneAndUpdate(
      { guestId },
      { $pull: { products: { product: productId } } },
      { new: true },
    );
  }
  // }
  // const wishlist = await WishList.findOneAndUpdate(
  //   { user: req.user._id },
  //   { $pull: { products: { product: productId } } },
  //   { new: true },
  // );

  if (!wishlist) {
    return res.status(404).json({
      success: false,
      message: "Wishlist not found",
    });
  }

  return res.status(200).json({
    success: true,
    message: "Product removed from wishlist",
    wishlist,
  });
});
